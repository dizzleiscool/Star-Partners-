import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewImage,providerError,reviewDiagnostic,storedDiagnostic} from '../autoreview-core.js';
const image={mime:'image/png',data:Buffer.from('image')},p={required:'here'},ticket={name:'Test'};
test('provider errors identify billing, auth, model and image issues without exposing provider body',async()=>{
 for(const [status,code,pattern] of [[401,'invalid_api_key',/API token/],[429,'insufficient_quota',/allocation exhausted/],[429,'rate_limit_exceeded',/rate limit/],[404,'model_not_found',/model or account unavailable/],[400,'invalid_image',/rejected the image/]]){
 await assert.rejects(reviewImage(image,p,ticket,async()=>new Response(JSON.stringify({error:{code,message:'sk-secret'}}),{status}),'fake-key','0123456789abcdef0123456789abcdef'),e=>pattern.test(e.message)&&!e.message.includes('sk-secret'));
 }
});
test('incomplete, network and invalid provider results fail safely',async()=>{
 for(const [fetcher,pattern] of [[async()=>{throw Error('sk-private')},/network request failed/],[async()=>new Response('bad json'),/invalid response data/],[async()=>new Response(JSON.stringify({choices:[{finish_reason:'length'}]})),/token budget/],[async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'{}'}}]})),/invalid review format/]])await assert.rejects(reviewImage(image,p,ticket,fetcher,'fake-key','0123456789abcdef0123456789abcdef'),e=>pattern.test(e.message)&&!e.message.includes('sk-private'));
});
test('safe error messages and historical HTTP failures are visible',()=>{
 assert.match(storedDiagnostic('AI provider returned HTTP 401'),/HTTP 401/);
 assert.match(storedDiagnostic(providerError(429,'insufficient_quota').message),/allocation exhausted/);
 assert.match(storedDiagnostic('Bearer sk-private'),/Historical/);
 assert.equal(reviewDiagnostic(Error('sk-private'),'ticket notification'),'Unexpected failure during ticket notification. Check bot configuration and retry.');
});
test('Cloudflare error 3036 is a daily free quota failure, not a retry loop',async()=>{
 const key='fake-token',account='0123456789abcdef0123456789abcdef';
 for(const status of [429,200]){
 await assert.rejects(reviewImage(image,p,ticket,async()=>new Response(JSON.stringify({success:false,errors:[{code:3036,message:'private token'}]}),{status}),key,account),e=>/daily free AI allocation exhausted/.test(e.message)&&!e.retryable&&e.blockFor>0&&!e.message.includes('private token'));
 }
});
test('missing or malicious account ID and non-vision model are rejected before credentials are sent',async()=>{
 const never=async()=>assert.fail('must not send API request');
 await assert.rejects(reviewImage(image,p,ticket,never,'fake-token','https://evil.test'),/account ID/);
 await assert.rejects(reviewImage(image,{...p,model:'@cf/unsupported'},ticket,never,'fake-token','0123456789abcdef0123456789abcdef'),/unsupported/);
});
