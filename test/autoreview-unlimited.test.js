import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {defaults,eligibleMode} from '../autoreview-core.js';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('AutoReview default has no daily quota and still requires enabled eligible mode',()=>{const c=defaults();assert.equal(Object.hasOwn(c,'daily'),false);assert.equal(eligibleMode({mode:'automatic'},c),false);c.enabled=true;assert.equal(eligibleMode({mode:'manual'},c),false);assert.equal(eligibleMode({mode:'hybrid'},c),true);});
test('event creation has no count quota but requires Premium and open ticket',()=>{const s=src('autoreview.js');const insert=s.slice(s.indexOf('INSERT INTO autoreview_events'),s.indexOf('if(!event)return'));assert.doesNotMatch(insert,/count\(\*\)|interval '24 hours'|\$7|\$8/);assert.match(insert,/premium_until>now\(\)/);assert.match(insert,/status='open'/);assert.match(s,/if\(!latest\|\|hash\(latest.p\)!==event.policy_hash\)/);assert.match(s,/busy.has\(lock\)/);assert.match(s,/queue.pending>=9/);assert.doesNotMatch(s,/AUTOREVIEW_GLOBAL_DAILY_LIMIT/);});
test('review settings have no stale quota controls',()=>{const s=src('settings.js'),a=src('autoreview.js');assert.doesNotMatch(s,/modal-open:daily|Daily review limit|v\.daily/);assert.doesNotMatch(a,/getInteger\('daily'\)|config\.daily=|Daily limit:/);assert.match(a,/Reviews: Unlimited/);assert.match(s,/Reviews: Unlimited/);});
