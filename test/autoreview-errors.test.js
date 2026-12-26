import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewImage,providerError,reviewDiagnostic,storedDiagnostic} from '../autoreview-core.js';
const image={mime:'image/png',data:Buffer.from('image')},p={required:'here'},ticket={name:'Test'};
test('provider errors identify billing, auth, model and image issues without exposing provider body',async()=>{
 for(const [status,code,pattern] of [[401,'invalid_api_key',/API key/],[429,'insufficient_quota',/quota exhausted/],[429,'rate_limit_exceeded',/rate limit/],[404,'model_not_found',/model unavailable/],[400,'invalid_image',/rejected the image/]]){
 await assert.rejects(reviewImage(image,p,ticket,async()=>new Response(JSON.stringify({error:{code,message:'sk-secret'}}),{status}),'fake-key'),e=>pattern.test(e.message)&&!e.message.includes('sk-secret'));
 }
});
test('incomplete, network and invalid provider results fail safely',async()=>{
 for(const [fetcher,pattern] of [[async()=>{throw Error('sk-private')},/network request failed/],[async()=>new Response('bad json'),/invalid response data/],[async()=>new Response(JSON.stringify({choices:[{finish_reason:'length'}]})),/token budget/],[async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:'{}'}}]})),/invalid review format/]])await assert.rejects(reviewImage(image,p,ticket,fetcher,'fake-key'),e=>pattern.test(e.message)&&!e.message.includes('sk-private'));
});
test('safe error messages and historical HTTP failures are visible',()=>{
 assert.match(storedDiagnostic('AI provider returned HTTP 401'),/API key/);
 assert.match(storedDiagnostic(providerError(429,'insufficient_quota').message),/quota exhausted/);
 assert.match(storedDiagnostic('Bearer sk-private'),/Historical/);
 assert.equal(reviewDiagnostic(Error('sk-private'),'ticket notification'),'Unexpected failure during ticket notification. Check bot configuration and retry.');
});
