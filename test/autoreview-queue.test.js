import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReviewQueue} from '../autoreview-queue.js';
import {providerError,retryDelay,reviewImage,cloudflareReady} from '../autoreview-core.js';
test('queue serializes proof calls in FIFO order',async()=>{
 const queue=createReviewQueue();let release;const seq=[];
 const a=queue.run(async()=>{seq.push(1);await new Promise(r=>release=r);seq.push(2);return 'a';});
 const b=queue.run(async()=>{seq.push(3);return 'b';});
 await new Promise(r=>setImmediate(r));assert.deepEqual(seq,[1]);assert.equal(queue.pending,2);release();assert.deepEqual(await Promise.all([a,b]),['a','b']);assert.deepEqual(seq,[1,2,3]);
});
test('429 retries honor Retry-After, notify, and revalidate each attempt',async()=>{
 let clock=0,calls=0,valid=0;const delays=[],notices=[];
 const q=createReviewQueue({now:()=>clock,pause:async ms=>{delays.push(ms);clock+=ms;}});
 const r=await q.run(async()=>{if(++calls===1)throw providerError(429,'rate_limit_exceeded',12000);return 'ok';},{validate:async()=>{valid++},notice:async ms=>{notices.push(ms)}});
 assert.equal(r,'ok');assert.equal(calls,2);assert.equal(valid,2);assert.deepEqual(delays,[12000]);assert.deepEqual(notices,[12000]);assert.equal(retryDelay('12'),12000);
});
test('long provider limit fails closed and applies shared cooldown',async()=>{
 const q=createReviewQueue({now:()=>0,pause:async()=>assert.fail('must not sleep')});let calls=0;
 await assert.rejects(q.run(async()=>{calls++;throw providerError(429,'rate_limit_exceeded',86400000)}),/rate limit/);
 await assert.rejects(q.run(async()=>{calls++}),/wait is too long/);assert.equal(calls,1);
});
test('invalid credentials are not retried',async()=>{
 const q=createReviewQueue();let calls=0;await assert.rejects(q.run(async()=>{calls++;throw providerError(401,'invalid_api_key')}),/API token/);assert.equal(calls,1);
});
test('waiting queue is bounded, expired entries do not run',async()=>{
 const q=createReviewQueue({maxWaiting:1,maxWait:10});let release;
 const a=q.run(async()=>new Promise(r=>release=r));
 const b=q.run(async()=>assert.fail('expired job ran'));
 await assert.rejects(q.run(async()=>assert.fail('full job ran')),/queue is full/);
 await assert.rejects(b,/queue timed out/);release();await a;
});
test('Cloudflare token is the only runtime provider key, and a changed disclosure requires new proof',()=>{
 const files=['autoreview.js','autoreview-core.js','settings.js','tickets.js','.env.example'].map(f=>readFileSync(new URL('../'+f,import.meta.url),'utf8')).join('\n');
 assert.doesNotMatch(files,/OPENAI_API_KEY|OPENAI_MODEL|GROQ_API_KEY|GROQ_MODEL|api\.groq\.com|api\.openai\.com/);
 assert.match(files,/t\.ai_notice_hash!==hash\(v\.p\)/);assert.match(files,/provider:'cloudflare'/);assert.match(files,/CLOUDFLARE_API_TOKEN/);
});
test('Cloudflare daily free allocation errors pause subsequent jobs until reset',async()=>{
 let calls=0;
 const queue=createReviewQueue({now:()=>0,pause:async()=>assert.fail('must not retry exhausted free allocation')});
 await assert.rejects(queue.run(async()=>{calls++;throw providerError(429,3036)}),/daily free AI allocation exhausted/);
 await assert.rejects(queue.run(async()=>{calls++}),/daily free AI allocation exhausted/);
 assert.equal(calls,1);
});
