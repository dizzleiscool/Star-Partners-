import test from 'node:test';
import assert from 'node:assert/strict';
import {defaults,eligibleMode,policy,decision,screenshot,reviewImage,hash} from '../autoreview-core.js';
const result={ad_matches:true,invite_matches:true,server_matches:true,complete:true,suspicious:false,requirements_met:true,observed_ping:'here',confidence:'high',reason:'Visible match'};
test('only enabled automatic and hybrid modes are AI eligible',()=>{
 const c=defaults();assert.equal(eligibleMode({mode:'automatic'},c),false);c.enabled=true;
 for(const mode of ['automatic','hybrid'])assert.equal(eligibleMode({mode},c),true);
 for(const mode of ['manual','disabled'])assert.equal(eligibleMode({mode},c),false);
});
test('safe defaults and configurable ping brackets; policy changes invalidate reviews',()=>{
 const c=defaults(),server={ad:'Our ad',invite:'https://discord.gg/a',mode:'hybrid',channel:'1'};
 assert.equal(policy(server,c,250).required,'none');
 c.rules['251-750']={required:'here',outgoing:'everyone'};
 const p=policy(server,c,251);assert.equal(p.required,'here');assert.equal(p.outgoing,'everyone');
 assert.notEqual(hash(p),hash(policy({...server,mode:'automatic'},c,251)));
 assert.notEqual(hash(p),hash(policy({...server,channel:'2'},c,251)));
});
test('AI only passes complete high confidence matches with correct visible ping',()=>{
 assert.equal(decision(result,'here'),'pass');
 for(const bad of [{ad_matches:false},{invite_matches:false},{server_matches:false},{complete:false},{requirements_met:false},{suspicious:true},{observed_ping:'unclear'},{observed_ping:'everyone'},{confidence:'medium'}])assert.equal(decision({...result,...bad},'here'),'review');
 assert.throws(()=>decision({...result,ad_matches:'true'},'here'));
});
const bytes=Buffer.from([137,80,78,71,13,10,26,10,1,2]);
const att={size:bytes.length,url:'https://cdn.discordapp.com/attachments/1/2/proof.png'};
test('screenshot accepts allowed Discord CDN, checks actual image type, rejects arbitrary URL',async()=>{
 const img=await screenshot(att,async()=>new Response(bytes));assert.equal(img.mime,'image/png');
 await assert.rejects(screenshot({...att,url:'https://example.com/attachments/x'},async()=>{throw Error('should not fetch')}),/Discord screenshot/);
 await assert.rejects(screenshot(att,async()=>new Response('not picture')),/Unsupported/);
 await assert.rejects(screenshot({...att,size:9*1024*1024}),/8 MB/);
});
test('Cloudflare vision request uses JSON mode and fails closed on refusal',async()=>{
 const img={mime:'image/png',data:bytes},p={required:'here',ad:'Our ad',invite:'https://discord.gg/a',requirements:''};
 const mock=async(url,req)=>{assert.equal(url,'https://api.cloudflare.com/client/v4/accounts/0123456789abcdef0123456789abcdef/ai/v1/chat/completions');const body=JSON.parse(req.body);assert.equal(body.model,'@cf/google/gemma-4-26b-a4b-it');assert.equal(body.response_format.type,'json_object');assert.equal(req.headers.Authorization,'Bearer fake-test-key');assert.match(body.messages[0].content,/exact schema/);assert.match(body.messages[1].content[1].image_url.url,/^data:image\/png;base64,/);return new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{content:JSON.stringify(result)}}]}));};
 assert.equal((await reviewImage(img,p,{name:'Test SMP'},mock,'fake-test-key','0123456789abcdef0123456789abcdef')).decision,'pass');
 await assert.rejects(reviewImage(img,p,{name:'Test'},async()=>new Response(JSON.stringify({choices:[{finish_reason:'stop',message:{refusal:'no'}}]})),'fake-test-key','0123456789abcdef0123456789abcdef'),/incomplete/);
});
