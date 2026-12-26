import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {allowedAttachmentUrl,screenshot,proofInstructions} from '../autoreview-core.js';
const bytes=Buffer.from([137,80,78,71,13,10,26,10,1,2]);
test('slash-command ephemeral attachment path is accepted and signed query retained',async()=>{
 const url='https://cdn.discordapp.com/ephemeral-attachments/123/456/proof.png?ex=abc&is=def&hm=ghi';
 const image=await screenshot({size:bytes.length,url},async(u,opts)=>{assert.equal(u.href,url);assert.equal(opts.redirect,'error');return new Response(bytes)});
 assert.equal(image.mime,'image/png');
 assert.ok(allowedAttachmentUrl('https://cdn.discordapp.com/ephemeral-attachments/123/proof.png'));
});
test('valid Discord media proxy URL is used if original download fails',async()=>{
 const url='https://cdn.discordapp.com/ephemeral-attachments/123/456/proof.png',proxyURL='https://media.discordapp.net/ephemeral-attachments/123/456/proof.png?ex=abc';
 let calls=0;const image=await screenshot({url,proxyURL,size:bytes.length},async(u)=>{calls++;return u.href===url?new Response('',{status:404}):new Response(bytes);});
 assert.equal(image.mime,'image/png');assert.equal(calls,2);
});
test('attachment validation blocks foreign hosts, credentials and non-attachment routes',()=>{
 for(const url of ['http://cdn.discordapp.com/attachments/1/2/a.png','https://cdn.discordapp.com.evil.test/attachments/1/2/a.png','https://x@cdn.discordapp.com/attachments/1/2/a.png','https://cdn.discordapp.com/avatars/1/foo.png','https://media.discordapp.net:444/attachments/1/2/a.png'])assert.equal(allowedAttachmentUrl(url),null);
});
test('greeting instructions distinguish automatic, hybrid, no-ping and mention fallback',()=>{
 const auto=proofInstructions({required:'here',mode:'automatic'},'123',true);assert.match(auto,/@here/);assert.match(auto,/automatically post/);assert.match(auto,/directly here/);assert.match(auto,/Cloudflare/);
 const hybrid=proofInstructions({required:'none',mode:'hybrid'},'123',false);assert.match(hybrid,/no ping/);assert.match(hybrid,/<@123>/);assert.match(hybrid,/staff to approve/);
});
test('direct upload listens only for original applicant private open ticket and reuses proof service',()=>{
 const s=readFileSync(new URL('../tickets.js',import.meta.url),'utf8'),a=readFileSync(new URL('../autoreview.js',import.meta.url),'utf8'),i=readFileSync(new URL('../index.js',import.meta.url),'utf8');
 assert.match(s,/client.on\('messageCreate'/);assert.match(s,/channel=\$2 AND applicant=\$3 AND status='open'/);assert.match(s,/if\(!t\)return/);assert.match(s,/ai_notice_hash!==hash\(v.p\)/);assert.match(s,/m.attachments.first\(\),m/);assert.match(a,/sourceMessage\?\?await i.channel.send/);assert.match(a,/async directPolicy\(s,t\)/);assert.match(i,/directUploadEnabled\(\)\?\[GatewayIntentBits.MessageContent\]/);
});
