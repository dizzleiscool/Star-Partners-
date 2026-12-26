import {SlashCommandBuilder,PermissionFlagsBits as P,MessageFlags,ActionRowBuilder,ButtonBuilder,ButtonStyle} from 'discord.js';
import {scoutPremium,requireScoutPremium} from './scout-premium.js';
import {defaults,brackets,pings,policy,hash,eligibleMode,screenshot,reviewImage,proofInstructions,reviewDiagnostic,storedDiagnostic,cloudflareReady,cloudflareModel} from './autoreview-core.js';
import {createReviewQueue} from './autoreview-queue.js';
const safe={parse:[]};
export const autoReviewCommand=new SlashCommandBuilder().setName('autoreview').setDescription('Premium AI partnership screenshot review').setDMPermission(false).setDefaultMemberPermissions(P.ManageGuild);
const sub=(n,d,fn=x=>x)=>autoReviewCommand.addSubcommand(s=>fn(s.setName(n).setDescription(d)));
sub('setup','Enable AI review with no-ping defaults');
sub('settings','View AI review settings');
sub('pings','Set required and outgoing pings for a member bracket',s=>s.addStringOption(o=>o.setName('bracket').setDescription('Target member bracket').setRequired(true).addChoices(...brackets.map(value=>({name:value,value})))).addStringOption(o=>o.setName('required').setDescription('Ping applicant must visibly show').setRequired(true).addChoices(...pings.map(value=>({name:value,value})))).addStringOption(o=>o.setName('outgoing').setDescription('Ping your bot posts').setRequired(true).addChoices(...pings.map(value=>({name:value,value})))));
sub('requirements','Set additional screenshot review criteria',s=>s.addStringOption(o=>o.setName('text').setDescription('Criteria; none to clear').setRequired(true).setMaxLength(500)));
sub('toggle','Enable or disable AI review',s=>s.addBooleanOption(o=>o.setName('enabled').setDescription('AI review enabled').setRequired(true)));
sub('logs','View recent review outcomes');
export async function initAutoReview(q){await q(`ALTER TABLE partner_tickets ADD COLUMN IF NOT EXISTS ai_notice_hash text; CREATE TABLE IF NOT EXISTS autoreview_config(guild text PRIMARY KEY,config jsonb NOT NULL);
CREATE TABLE IF NOT EXISTS autoreview_events(id bigserial PRIMARY KEY,guild text NOT NULL,ticket bigint NOT NULL,applicant text NOT NULL,created timestamptz NOT NULL DEFAULT now(),outcome text NOT NULL DEFAULT 'pending',reason text,policy_hash text,outgoing text,proof_message text); CREATE INDEX IF NOT EXISTS autoreview_events_guild ON autoreview_events(guild,created); CREATE INDEX IF NOT EXISTS autoreview_events_ticket ON autoreview_events(ticket,created);`);}
const busy=new Set();
const queue=createReviewQueue();
export function autoReviewService({client,q,get,maintenance,isDev}){
 const load=async id=>{const config=(await q('SELECT config FROM autoreview_config WHERE guild=$1',[id])).rows[0]?.config||defaults();delete config.daily;return config;};
 const save=(id,s)=>q('INSERT INTO autoreview_config(guild,config) VALUES($1,$2::jsonb) ON CONFLICT(guild) DO UPDATE SET config=EXCLUDED.config',[id,JSON.stringify(s)]);
 async function current(s,t){
 const config=await load(s.id);
 if(!eligibleMode(s,config)||!await scoutPremium(q,s.id))return null;
 const inv=await client.fetchInvite(t.invite,{withCounts:true});
 if(inv.guild?.id!==t.target||inv.memberCount==null||inv.memberCount<s.min_members)throw Error('Target invite or member count no longer valid.');
 return {config,p:policy(s,config,inv.memberCount)};
 }
 async function guard(s,t,event,expectedMode){
 if(await maintenance())throw Error('Maintenance mode; staff review required.');
 const fresh=await get(s.id);
 if(!fresh||fresh.mode!==expectedMode)throw Error('Partnership mode changed; staff review required.');
 const v=await current(fresh,t);
 if(!v||hash(v.p)!==event.policy_hash||v.p.outgoing!==event.outgoing)throw Error('Premium or review policy changed; staff review required.');
 const last=(await q('SELECT id,outcome FROM autoreview_events WHERE guild=$1 AND ticket=$2 ORDER BY id DESC LIMIT 1',[s.id,t.id])).rows[0];
 if(String(last?.id)!==String(event.id)||last?.outcome!=='pass')throw Error('Review is no longer current.');
 return fresh;
 }
 client.on('interactionCreate',async i=>{
 if(!i.isChatInputCommand()||i.commandName!=='autoreview')return;
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const reply=content=>i.editReply({content:String(content).slice(0,1900),allowedMentions:safe});
 try{
 if(!i.guildId||!i.memberPermissions?.has(P.ManageGuild))throw Error('Manage Server required.');
 if(await maintenance()&&!isDev(i.user.id))throw Error('Maintenance mode.');
 await requireScoutPremium(q,i.guildId);
 const s=await get(i.guildId),config=await load(i.guildId),o=i.options,a=o.getSubcommand();
 if(!s)throw Error('Run /quick setup first.');
 if(a==='logs'){const events=(await q('SELECT id,ticket,outcome,created,reason FROM autoreview_events WHERE guild=$1 ORDER BY id DESC LIMIT 8',[s.id])).rows;return reply(events.map(e=>'Review #'+e.id+' • Ticket '+e.ticket+' • '+e.outcome+' • '+new Date(e.created).toISOString()+(e.outcome==='error'?'\n'+storedDiagnostic(e.reason):'')).join('\n')||'No AI reviews.');}
 if(a==='setup'){if(!cloudflareReady())throw Error('The bot operator must configure CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID first.');config.enabled=true;}
 if(a==='toggle'){if(o.getBoolean('enabled')&&!cloudflareReady())throw Error('AI API key not configured.');config.enabled=o.getBoolean('enabled');}
 if(a==='pings')config.rules[o.getString('bracket')]={required:o.getString('required'),outgoing:o.getString('outgoing')};
 if(a==='requirements'){const v=o.getString('text');config.requirements=v==='none'?'':v;}
 await save(s.id,config);
 return reply('AI review: '+(config.enabled?'Enabled':'Disabled')+' • Mode: '+s.mode+' • Reviews: Unlimited • Cloudflare model: '+cloudflareModel()+'\n'+brackets.map(b=>b+': applicant '+config.rules[b].required+' / your server '+config.rules[b].outgoing).join('\n')+'\nManual mode never runs AI. Screenshots are not authenticated message evidence.');
 }catch(e){await reply('AutoReview: '+String(e.message).slice(0,350)).catch(console.error);}
 });
 return {
 async panel(i,action,value){
 if(!i.memberPermissions?.has(P.ManageGuild))throw Error('Manage Server required.');await requireScoutPremium(q,i.guildId);const config=await load(i.guildId);
 if(action==='toggle'){if(!config.enabled&&!cloudflareReady())throw Error('Operator must configure CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID.');config.enabled=!config.enabled;}
 if(action==='pings'){const [b,required,outgoing]=value;if(!brackets.includes(b)||!pings.includes(required)||!pings.includes(outgoing))throw Error('Invalid bracket or ping');config.rules[b]={required,outgoing};}
 if(action==='requirements'){if(value.length>500)throw Error('Requirements must be at most 500 characters');config.requirements=value==='none'?'':value;}
 if(action!=='view')await save(i.guildId,config);return {...config,provider:'Cloudflare',model:cloudflareModel()};
 },
 async welcome(channel,s,t){
 let v=null;try{v=await current(s,t);}catch{}
 await channel.send({content:v?'**Hello! Welcome to '+s.name+'!**\nI’m Star Partners, and I’ll guide you through your partnership. Here is our advertisement:':'**Hello! Welcome to '+s.name+'!**\nThank you for requesting a partnership. Here is our advertisement for staff review:',allowedMentions:safe});
 await channel.send({content:'**Our advertisement:**\n'+s.ad+'\n'+s.invite,allowedMentions:safe});
 await channel.send({content:v?proofInstructions(v.p,client.user.id):'Post our advertisement and attach your screenshot proof. Our partnership staff will review it. You can also use /ticket proof.',allowedMentions:safe});
 if(v)await q('UPDATE partner_tickets SET ai_notice_hash=$2 WHERE id=$1 AND guild=$3',[t.id,hash(v.p),s.id]);
 },
 async directPolicy(s,t){if(!cloudflareReady()||!s||!['automatic','hybrid'].includes(s.mode))return null;return current(s,t);},
 async proof(i,s,t,publish,attachment=null,sourceMessage=null){
 if(t.applicant!==i.user.id)throw Error('Only the original applicant can submit proof.');
 if(t.status!=='open')throw Error('Ticket is not open.');
 if(!i.channel?.permissionsFor(i.guild.roles.everyone)||i.channel.permissionsFor(i.guild.roles.everyone).has(P.ViewChannel))throw Error('Ticket channel must be private before uploading proof.');
 const lock=s.id+':'+t.id;if(busy.has(lock))throw Error('A proof review is already running.');busy.add(lock);
 let event,stage='eligibility check';
 try{
 const image=await screenshot(attachment??i.options.getAttachment('screenshot',true));
 const proof=sourceMessage??await i.channel.send({content:'Screenshot proof submitted by <@'+i.user.id+'>.',files:[{attachment:image.data,name:'partnership-proof.'+image.ext}],allowedMentions:safe});
 let v;try{v=await current(s,t);}catch(e){await i.channel.send({content:'AI review unavailable: staff must verify the screenshot.',allowedMentions:safe});return 'Proof saved for staff review.';}
 if(!v)return 'Proof saved. Staff will review it.';
 if(!cloudflareReady())return 'Proof saved. AI is not configured; staff will review it.';
 if(sourceMessage&&(await q('SELECT 1 FROM autoreview_events WHERE guild=$1 AND ticket=$2 AND proof_message=$3',[s.id,t.id,proof.id])).rowCount)return 'I already reviewed this screenshot. Upload a new screenshot if you want me to check it again.';
 if(t.ai_notice_hash!==hash(v.p)){
 await this.welcome(i.channel,s,t);
 return 'Proof saved. Please submit a fresh screenshot after reading the updated Cloudflare notice, or ask staff for manual review.';
 }
 if(queue.pending>=9)return 'Proof saved. Cloudflare review queue is full; retry later or ask staff.';
 // No daily review quota; the queue only bounds simultaneous work.
 event=(await q(`INSERT INTO autoreview_events(guild,ticket,applicant,policy_hash,outgoing,proof_message)
 SELECT $1,$2,$3,$4,$5,$6 WHERE
 EXISTS(SELECT 1 FROM servers WHERE id=$1 AND premium_until>now())
 AND EXISTS(SELECT 1 FROM partner_tickets WHERE id=$2 AND guild=$1 AND status='open')
 RETURNING *`,[s.id,t.id,t.applicant,hash(v.p),v.p.outgoing,proof.id])).rows[0];
 if(!event)return 'Proof saved. Premium or ticket eligibility changed; staff will review it.';
 const validate=async()=>{
 if(await maintenance())throw Error('Maintenance mode.');
 const fresh=await get(s.id),latest=fresh&&await current(fresh,t);
 if(!latest||hash(latest.p)!==event.policy_hash)throw Error('AI review settings changed.');
 const ticketRow=(await q("SELECT status,ai_notice_hash FROM partner_tickets WHERE id=$1 AND guild=$2",[t.id,s.id])).rows[0];
 if(ticketRow?.status!=='open'||ticketRow.ai_notice_hash!==event.policy_hash||!i.channel.permissionsFor(i.guild.roles.everyone)||i.channel.permissionsFor(i.guild.roles.everyone).has(P.ViewChannel))throw Error('Ticket eligibility changed.');
 };
 await i.channel.send({content:queue.pending?'Thanks for the proof! Your Cloudflare review is queued.':'Thanks for the proof! I’m checking your screenshot and the required ping with Cloudflare now.',allowedMentions:safe}).catch(console.error);
 stage='AI request';
 const reviewed=await queue.run(options=>reviewImage(image,v.p,t,undefined,undefined,undefined,options),{validate,notice:async (ms,kind)=>{await i.channel.send({content:kind==='length'?'Cloudflare returned an incomplete review. I’ll retry once with more output space.':'Cloudflare is temporarily busy. I’ll retry in about '+Math.ceil(ms/1000)+' seconds.',allowedMentions:safe}).catch(()=>{});}});
 await validate();
 stage='saving review result';
 const reason=reviewed.result.reason.slice(0,400);
 await q('UPDATE autoreview_events SET outcome=$2,reason=$3 WHERE id=$1',[event.id,reviewed.decision,reason]);
 event.outcome=reviewed.decision;
 const clear=reviewed.decision==='pass';
 const summary='**AI screenshot review: '+(clear?'Visual match':'Staff review required')+'**\nVisible ping: '+reviewed.result.observed_ping+' • Required: '+v.p.required+'\n'+reason+'\nScreenshot evidence is not authenticated.';
 const components=clear&&s.mode==='hybrid'?[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ticket:aiapprove:'+t.id+':'+event.id).setLabel('Approve & Publish').setStyle(ButtonStyle.Success))]:[];
 stage='ticket notification';await i.channel.send({content:summary,components,allowedMentions:safe});
 if(clear&&s.mode==='automatic'){
 try{const currentServer=await guard(s,t,event,'automatic');await publish(currentServer,event.outgoing,null,client.user.id,()=>guard(s,t,event,'automatic'));await q("UPDATE autoreview_events SET outcome='published' WHERE id=$1",[event.id]);return '✅ Thank you! Your screenshot matches our requirements, and I’ve posted your advertisement. Partnership complete!';}
 catch(e){await i.channel.send({content:'Automatic publication stopped; staff review required. '+String(e.message).slice(0,220),allowedMentions:safe}).catch(console.error);return 'Proof reviewed; staff must finish publication.';}
 }
 return clear?'Thanks! Your screenshot matches. A staff member will approve and publish your advertisement.':'I couldn’t confirm all requirements. Please upload a clearer screenshot showing the full advertisement and '+(v.p.required==='none'?'no ping':'@'+v.p.required)+', or wait for staff review.';
 }catch(e){if(event){const diagnostic=reviewDiagnostic(e,stage);console.warn('[AutoReview] review #'+event.id+' ticket '+t.id+': '+diagnostic);await q("UPDATE autoreview_events SET outcome='error',reason=$2 WHERE id=$1 AND outcome IN ('pending','pass','review')",[event.id,diagnostic]).catch(()=>console.warn('[AutoReview] unable to save error status for review #'+event.id));await i.channel.send({content:'AI review could not complete (review #'+event.id+'). '+diagnostic+' Staff must verify the submitted proof.',allowedMentions:safe}).catch(console.error);return 'Proof saved; AI review unavailable. Staff will review it.';}throw e;}
 finally{busy.delete(lock);}
 },
 async approve(i,s,t,eventId,publish){
 if(s.mode!=='hybrid')throw Error('AI approval button requires Hybrid mode; use the normal staff approval flow.');
 const event=(await q("SELECT * FROM autoreview_events WHERE id=$1 AND guild=$2 AND ticket=$3 AND outcome='pass'",[eventId,s.id,t.id])).rows[0];
 if(!event)throw Error('Review is no longer available.');
 const fresh=await guard(s,t,event,'hybrid');await publish(fresh,event.outgoing,null,i.user.id,()=>guard(s,t,event,'hybrid'));await q("UPDATE autoreview_events SET outcome='published' WHERE id=$1",[event.id]);return 'Partnership approved and published.';
 }
 };
}
