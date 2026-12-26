import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('root setup and quick setup register interactive routes with explicit apply',()=>{const a=src('setup.js'),b=src('setup-panel.js');assert.match(a,/setupCommand=new SlashCommandBuilder\(\).setName\('setup'\)/);assert.match(a,/quickCommand=.*setName\('setup'\).setDescription\('Open the interactive quick setup panel'\)/);assert.match(b,/if\(action==='apply'\)/);assert.match(b,/await runSetup\(i,'quick',options\)/);assert.match(b,/s.nonce!==nonce/);assert.match(b,/Manage Server required/);});
test('general settings routes to real setup, Scout, AI and cooldown handlers',()=>{const s=src('settings.js');for(const name of ['Setup Settings','Partnerships','Star Scout','AI AutoReview','Re-partnership Cooldown','Premium & Subscription'])assert.ok(s.includes(name));assert.match(s,/await scoutPanel\(i,action,value\)/);assert.match(s,/await autoReview.panel\(i,action,value\)/);assert.match(s,/await setCooldown\(q,s.id/);assert.match(s,/if\(!paid\)return payload\('([*]{2})Premium required/);});
