import {ReviewError} from './autoreview-core.js';
import {setTimeout as sleep} from 'node:timers/promises';
// One worker per process, bounded in-memory waiting queue; no daily review quota.
export function createReviewQueue({maxWaiting=8,maxWait=180000,retryBudget=120000,now=Date.now,pause=sleep}={}){
 let running=false,waiting=[],cooldownUntil=0,blockedUntil=0;
 async function execute(job){
 const deadline=now()+retryBudget;let expanded=false;
 for(let attempt=0;attempt<3;attempt++){
 if(now()<blockedUntil)throw new ReviewError('Cloudflare daily free AI allocation exhausted. Try again after 00:00 UTC or ask staff.');
 const wait=Math.max(0,cooldownUntil-now());
 if(wait){if(now()+wait>=deadline)throw new ReviewError('Cloudflare rate limit wait is too long. Staff review or retry later.');await job.notice(wait);await pause(wait);}
 await job.validate();
 try{return await job.work({expanded});}
 catch(e){
 if(e.blockFor)blockedUntil=Math.max(blockedUntil,now()+e.blockFor);
 if(e.retryKind==='length'){
 // Retry a truncated output once with a larger budget, without globally slowing other tickets.
 if(expanded||attempt===2||now()>=deadline)throw e;
 expanded=true;await job.notice(0,'length');continue;
 }
 if(!e.retryable)throw e;
 const delay=Math.max(e.delay||0,5000*2**attempt);
 cooldownUntil=Math.max(cooldownUntil,now()+delay);
 if(attempt===2||now()+delay>=deadline)throw e;
 }
 }
 }
 async function pump(){
 if(running)return;running=true;
 try{while(waiting.length){const job=waiting.shift();clearTimeout(job.timer);try{job.resolve(await execute(job));}catch(e){job.reject(e);}}}
 finally{running=false;}
 }
 return {get pending(){return waiting.length+(running?1:0);},run(work,{validate=async()=>{},notice=async()=>{}}={}){
 if(waiting.length>=maxWaiting)return Promise.reject(new ReviewError('Cloudflare review queue is full. Retry later or ask staff.'));
 return new Promise((resolve,reject)=>{
 const job={work,validate,notice,resolve,reject,timer:null};
 job.timer=setTimeout(()=>{const i=waiting.indexOf(job);if(i>=0){waiting.splice(i,1);reject(new ReviewError('Cloudflare review queue timed out. Retry later or ask staff.'));}},maxWait);
 waiting.push(job);void pump();
 });
 }};
}
