import test from 'node:test';
import assert from 'node:assert/strict';
import {scoutPremium,requireScoutPremium,PREMIUM_REQUIRED} from '../scout-premium.js';
import {readFileSync} from 'node:fs';
test('checks current per-guild database entitlement using database clock',async()=>{
 const q=async(sql,args)=>{assert.match(sql,/id=\$1 AND premium_until>now\(\)/);assert.deepEqual(args,['guild-a']);return {rows:[{active:true}]};};
 assert.equal(await scoutPremium(q,'guild-a'),true);
 await requireScoutPremium(q,'guild-a');
});
test('expired, revoked, free, and unknown entitlements are denied',async()=>{
 for(const rows of [[{active:false}],[],[{active:null}],[{active:'true'}]])await assert.rejects(requireScoutPremium(async()=>({rows}),'guild-b'),e=>e.message===PREMIUM_REQUIRED);
});
test('database failures fail closed',async()=>{await assert.rejects(requireScoutPremium(async()=>{throw Error('DB unavailable')},'guild-c'),/DB unavailable/);});
test('premium guard wired before command and lead dispatch and scan; scheduler filters before scans',()=>{
 const s=readFileSync(new URL('../scout.js',import.meta.url),'utf8');
 assert.match(s,/await requireScoutPremium\(q,id\);\s*const r=await get\(id\),s=await load\(id\),action=/);
 assert.match(s,/async function scan\(g,r,s\)\{\s*await requireScoutPremium\(q,g.id\)/);
 assert.match(s,/JOIN servers s ON s.id=sc.guild WHERE s.premium_until>now\(\)/);
 assert.match(s,/await requireScoutPremium\(q,g.id\);\s*const lead=/);
 assert.match(s,/async function post\(g,r,s,key,content,components=\[\]\)\{\s*await requireScoutPremium\(q,g.id\)/);
});
