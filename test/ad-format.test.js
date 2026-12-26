import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {partnershipPayload,adFormatLabel,initAdFormat} from '../ad-format.js';
const ad={name:'Nova SMP',ad:'**Join Nova!**\nVanilla Minecraft',invite:'https://discord.gg/example'};
test('default preserves embed style, title, description and invite',()=>{
 const p=partnershipPayload({ping:'none'},ad);assert.equal(p.embeds[0].title,ad.name);assert.equal(p.embeds[0].description,ad.ad);assert.equal(p.embeds[0].fields[0].value,ad.invite);assert.equal(p.content,undefined);assert.equal(adFormatLabel(null),'Embed');
});
test('receiving server selects its own format, plain ads preserve Markdown and suppress previews',()=>{
 const a=partnershipPayload({ad_format:'message',ping:'none'},ad),b=partnershipPayload({ad_format:'embed',ping:'none'},ad);
 assert.equal(a.content,ad.ad+'\n\n'+ad.invite);assert.equal(a.embeds,undefined);assert.equal(a.flags,4);assert.equal(b.embeds.length,1);
 assert.equal(partnershipPayload({ad_format:'message'},{...ad,ad:ad.ad+'\n'+ad.invite}).content,ad.ad+'\n'+ad.invite);
});
test('plain messages only allow the configured ping prefix',()=>{
 const text={...ad,ad:'@everyone @here <@123456789012345678> <@&123456789012345678>'};
 const p=partnershipPayload({ad_format:'message',ping:'here'},text);assert.ok(p.content.startsWith('@here\n\n'));assert.equal((p.content.match(/@here/g)||[]).length,1);assert.ok(!p.content.includes('@everyone'));assert.deepEqual(p.allowedMentions,{parse:['everyone']});
 const r=partnershipPayload({ad_format:'message'},text,{ping:'role',roleId:'123456789012345678'});assert.ok(r.content.startsWith('<@&123456789012345678>\n\n'));assert.equal((r.content.match(/<@&123456789012345678>/g)||[]).length,1);assert.deepEqual(r.allowedMentions,{parse:[],roles:['123456789012345678']});
 assert.throws(()=>partnershipPayload({},ad,{ping:'role',roleId:'everyone'}));
});
test('oversized plain ad throws rather than splitting or silently truncating',()=>{assert.throws(()=>partnershipPayload({ad_format:'message'},{...ad,ad:'x'.repeat(2000)}),/2,000/);});
test('migration retains embed default and both publication paths use shared builder',async()=>{
 await initAdFormat(async sql=>assert.match(sql,/DEFAULT 'embed'/));
 const i=readFileSync(new URL('../index.js',import.meta.url),'utf8'),t=readFileSync(new URL('../tickets.js',import.meta.url),'utf8'),s=readFileSync(new URL('../settings.js',import.meta.url),'utf8');
 assert.match(i,/partnershipPayload\(recipient,advertiser\)/);assert.match(t,/partnershipPayload\(s,t,\{ping,roleId:role\?\.id,footer:false\}\)/);assert.match(s,/field='ad_format'/);assert.match(s,/format:'type'/);
});
