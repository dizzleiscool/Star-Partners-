import {requireScoutPremium,scoutPremium} from './scout-premium.js';
import {SlashCommandBuilder,PermissionFlagsBits as P,ChannelType as T,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags} from 'discord.js';
import {types,intervalMs,rank,inviteCode,inviteLinks,matches,providerNames,externalRows} from './scout-sources.js';
const names={information:'📋・scout-information',discoveries:'🔎・smp-discoveries',claimed:'📌・claimed-leads',contacted:'📨・contacted-smps',partnered:'🤝・successful-partners',statistics:'📊・scout-statistics',leaderboard:'🏆・scout-leaderboard',settings:'⚙️・scout-settings',logs:'📝・scout-logs'};
const restricted=k=>['settings','logs'].includes(k);
const safe={parse:[]};
const defaults=()=>({category:null,channels:{},roles:[],enabled:true,interval:60,lastScan:0,min:0,max:0,topic:'',type:'any',sources:{directory:true,modrinth:true,curseforge:false,feed:!!process.env.SCOUT_FEED_URL},blacklist:[]});
const roleOption=o=>o.setName('staff').setDescription('Optional additional staff role (e.g. Advertising Staff)');
const cmd=new SlashCommandBuilder().setName('scout').setDescription('Premium: private Minecraft SMP discovery and partnership leads').setDMPermission(false);
const sub=(name,d,fn=s=>s)=>cmd.addSubcommand(s=>fn(s.setName(name).setDescription(d)));
sub('setup','Create the private Scout category and channels',s=>s.addRoleOption(roleOption));
sub('repair','Restore Scout channels and privacy');
sub('search','Run discovery now (five minute cooldown)');
sub('settings','Change discovery interval or view settings',s=>s.addIntegerOption(o=>o.setName('interval').setDescription('Minutes between searches').setMinValue(5).setMaxValue(60)));
sub('filters','Configure SMP type, keyword and member limits',s=>s.addIntegerOption(o=>o.setName('minimum').setDescription('Minimum members').setMinValue(0)).addIntegerOption(o=>o.setName('maximum').setDescription('Maximum members; 0 = unlimited').setMinValue(0)).addStringOption(o=>o.setName('topic').setDescription('Keyword; any to clear').setMaxLength(100)).addStringOption(o=>o.setName('type').setDescription('SMP type').addChoices(...types.map(value=>({name:value,value})))));
sub('source','Manage built-in discovery sources',s=>s.addStringOption(o=>o.setName('action').setDescription('Source action').setRequired(true).addChoices(...['list','toggle','test'].map(value=>({name:value,value})))).addStringOption(o=>o.setName('name').setDescription('Provider').addChoices(...['directory','modrinth','curseforge','feed'].map(value=>({name:value,value})))));
for(const [n,d] of [['stats','View lead totals'],['leads','View recent discovery leads'],['leaderboard','View staff partnership leaderboard'],['pause','Pause automatic discovery'],['resume','Resume automatic discovery'],['toggle','Toggle automatic discovery']])sub(n,d);
sub('blacklist','Exclude a target server from discovery',s=>s.addStringOption(o=>o.setName('guild').setDescription('Discord server ID').setRequired(true)));
for(const [n,d] of [['reset','Clear lead records'],['uninstall','Remove only Scout-created channels']])sub(n,d,s=>s.addStringOption(o=>o.setName('confirm').setDescription('Type '+n.toUpperCase()).setRequired(true)));
export const scoutCommand=cmd;
export async function initScout(q){await q(`CREATE TABLE IF NOT EXISTS scout_config(guild text PRIMARY KEY,config jsonb NOT NULL); CREATE TABLE IF NOT EXISTS scout_leads(guild text NOT NULL,target text NOT NULL,name text NOT NULL,invite text NOT NULL,members integer,source text NOT NULL,status text NOT NULL DEFAULT 'new',claimed_by text,created timestamptz DEFAULT now(),PRIMARY KEY(guild,target));`);}
const buttons=id=>[new ActionRowBuilder().addComponents(...[['claimed','Claim'],['contacted','Contacted'],['partnered','Partnered'],['ignored','Ignore'],['declined','Declined']].map(([k,label])=>new ButtonBuilder().setCustomId('scout:'+k+':'+id).setLabel(label).setStyle(ButtonStyle.Secondary)))];
const line=l=>`**${l.name}** • ${l.members??'Unknown'} members • Bracket: ${rank(l.members)}\n${l.invite}\nSource: ${l.source} • ID: ${l.target} • Status: ${l.status}`;
const guildAdmin=i=>i.memberPermissions?.has(P.Administrator)||i.guild?.ownerId===i.user.id;
const hasRole=(i,id)=>!!id&&(i.member?.roles?.cache?.has(id)||Array.isArray(i.member?.roles)&&i.member.roles.includes(id));
const manager=(i,r)=>guildAdmin(i)||hasRole(i,r?.setup_manager);
const staff=(i,r,s)=>manager(i,r)||[r?.ticket_staff,...s.roles].some(id=>hasRole(i,id));
const roleIds=(g,r,s,key)=>[...new Set([r?.setup_manager,...(restricted(key)?[]:[r?.ticket_staff,...s.roles])])].filter(id=>id&&id!==g.id&&g.roles.cache.has(id)&&!g.roles.cache.get(id).managed);
const access=[P.ViewChannel,P.SendMessages,P.ReadMessageHistory];
function overwrites(g,r,s,key){return [{id:g.id,type:0,deny:[P.ViewChannel]},...roleIds(g,r,s,key).map(id=>({id,type:0,allow:access})),{id:g.client.user.id,type:1,allow:access}];}
function privateChannel(c,g,r,s,key){
 if(!c||c.guildId!==g.id||c.type!==T.GuildText||c.parentId!==s.category)return false;
 const list=c.permissionOverwrites.cache,allowed=new Set([...roleIds(g,r,s,key),g.client.user.id]);
 if(!list.get(g.id)?.deny.has(P.ViewChannel)||list.get(g.id)?.allow.has(P.ViewChannel))return false;
 return [...list.values()].every(o=>!o.allow.has(P.ViewChannel)||allowed.has(o.id));
}
export function installScout({client,q,get,maintenance,isDev}){
 const locks=new Set();
 const load=async id=>(await q('SELECT config FROM scout_config WHERE guild=$1',[id])).rows[0]?.config||defaults();
 const save=(id,s)=>q('INSERT INTO scout_config(guild,config) VALUES($1,$2::jsonb) ON CONFLICT(guild) DO UPDATE SET config=EXCLUDED.config',[id,JSON.stringify(s)]);
 async function post(g,r,s,key,content,components=[]){
 await requireScoutPremium(q,g.id);
 const c=await g.channels.fetch(s.channels[key],{force:true}).catch(()=>null);
 if(!privateChannel(c,g,r,s,key))throw Error('Scout channel missing or not private: '+key+'. Run /scout repair.');
 return c.send({content:String(content).slice(0,1900),components,allowedMentions:safe});
 }
 async function setup(g,r,s){
 await requireScoutPremium(q,g.id);
 const me=await g.members.fetchMe();await g.roles.fetch();
 if(!me.permissions.has([P.ManageChannels,P.ManageRoles,...access]))throw Error('Bot needs Manage Channels, Manage Roles, View Channel, Send Messages and Read Message History.');
 if(!roleIds(g,r,s,'information').length)throw Error('Configure a partnership staff role using /quick setup, or select a staff role in /scout setup.');
 let cat=s.category?await g.channels.fetch(s.category).catch(()=>null):null;
 if(cat&&cat.type!==T.GuildCategory)throw Error('Stored category is invalid');
 if(!cat){cat=await g.channels.create({name:'🔭 ┃ STAR SCOUT',type:T.GuildCategory,permissionOverwrites:overwrites(g,r,s,'information')});s.category=cat.id;await save(g.id,s);}
 else await cat.permissionOverwrites.set(overwrites(g,r,s,'information'));
 for(const [key,name] of Object.entries(names)){
 await requireScoutPremium(q,g.id);
 let c=s.channels[key]?await g.channels.fetch(s.channels[key]).catch(()=>null):null;
 if(c&&(c.type!==T.GuildText||c.parentId!==cat.id))throw Error('Scout channel moved or invalid: '+name);
 if(!c){c=await g.channels.create({name,type:T.GuildText,parent:cat.id,permissionOverwrites:overwrites(g,r,s,key)});s.channels[key]=c.id;await save(g.id,s);
 await post(g,r,s,key,key==='information'?'**Star Scout • Premium** — Staff review discovered Minecraft communities, claim leads and manually contact owners. Use /scout leads or /scout search. Discovery is not a partnership approval.':key==='settings'?'Use /scout settings, /scout filters and /scout source to configure Scout.':'**Star Scout • '+key+'**');}
 else await c.permissionOverwrites.set(overwrites(g,r,s,key));
 }
 }
 async function rows(name,g){
 if(name!=='directory')return externalRows(name);
 return (await q("SELECT name AS title,ad AS description,invite FROM servers WHERE id<>$1 AND mode<>'disabled' AND id NOT IN (SELECT id FROM global_blocks) AND id NOT IN (SELECT target FROM blocks WHERE owner=$1) ORDER BY random() LIMIT 100",[g.id])).rows;
 }
 async function totals(id){return (await q('SELECT status,count(*) AS n FROM scout_leads WHERE guild=$1 GROUP BY status ORDER BY status',[id])).rows.map(x=>x.status+': '+x.n).join('\n')||'No leads.';}
 async function board(id){return (await q("SELECT claimed_by,count(*) AS n FROM scout_leads WHERE guild=$1 AND status='partnered' AND claimed_by IS NOT NULL GROUP BY claimed_by ORDER BY n DESC LIMIT 15",[id])).rows.map(x=>'<@'+x.claimed_by+'>: '+x.n).join('\n')||'No successful partnerships.';}
 async function scan(g,r,s){
 await requireScoutPremium(q,g.id);
 await g.roles.fetch();const c=await g.channels.fetch(s.channels.discoveries,{force:true}).catch(()=>null);
 if(!privateChannel(c,g,r,s,'discoveries'))throw Error('Discovery channel is not private. Run /scout repair.');
 s.lastScan=Date.now();await save(g.id,s);let added=0,ok=0;const errors=[],seenCodes=new Set(),candidates=[];
 for(const name of providerNames().filter(n=>s.sources[n])){await requireScoutPremium(q,g.id);try{const data=await rows(name,g);ok++;for(const row of data)if(matches(row,s))candidates.push({...row,source:name});}catch(e){errors.push(name+': '+String(e.message).slice(0,180));}}
 let checks=0;
 for(const row of candidates){if(added>=20||checks>=60)break;
 for(const url of [...new Set([row.invite,...inviteLinks(row.description)])]){if(added>=20||checks>=60)break;
 const code=inviteCode(url);if(!code||seenCodes.has(code))continue;seenCodes.add(code);checks++;
 const inv=await client.fetchInvite(code,{withCounts:true}).catch(()=>null),id=inv?.guild?.id;
 if(!id||id===g.id||s.blacklist.includes(id))continue;
 const count=inv.memberCount??null;
 if((s.min||s.max)&&(!Number.isFinite(count)||count<s.min||s.max&&count>s.max))continue;
 const blocked=await q("SELECT 1 FROM global_blocks WHERE id=$2 UNION SELECT 1 FROM blocks WHERE (owner=$1 AND target=$2) OR (owner=$2 AND target=$1) UNION SELECT 1 FROM pairs WHERE ((a=$1 AND b=$2) OR (a=$2 AND b=$1)) AND status='active' UNION SELECT 1 FROM partner_tickets WHERE guild=$1 AND target=$2 AND status='approved'",[g.id,id]);
 if(blocked.rowCount)continue;
 await requireScoutPremium(q,g.id);
 const lead=(await q('INSERT INTO scout_leads(guild,target,name,invite,members,source) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING RETURNING *',[g.id,id,inv.guild.name,'https://discord.gg/'+code,count,row.source])).rows[0];
 if(!lead)continue;
 try{await post(g,r,s,'discoveries',line(lead),buttons(id));added++;}catch(e){await q("DELETE FROM scout_leads WHERE guild=$1 AND target=$2 AND status='new'",[g.id,id]);throw e;}
 }}
 if(errors.length)await post(g,r,s,'logs',errors.join('\n')).catch(console.error);
 if(added){await post(g,r,s,'statistics',await totals(g.id)).catch(console.error);await post(g,r,s,'leaderboard',await board(g.id)).catch(console.error);}
 return {added,ok,errors};
 }
 const resultText=v=>`Discovered ${v.added} new SMP candidates. ${v.ok} sources completed.${v.errors.length?'\nSource warnings: '+v.errors.join('; '):''}`;
 client.on('interactionCreate',async i=>{
 if(!(i.isChatInputCommand()&&i.commandName==='scout')&&!(i.isButton()&&i.customId.startsWith('scout:')))return;
 let locked=false;const reply=content=>i.editReply({content:String(content).slice(0,1900),allowedMentions:safe});
 try{
 await i.deferReply({flags:MessageFlags.Ephemeral});
 if(!i.guildId)throw Error('Server only');
 const g=i.guild,id=g.id;
 if(await maintenance()&&!isDev(i.user.id))throw Error('Maintenance mode');
 if(locks.has(id))throw Error('Scout is busy. Try again shortly.');locks.add(id);locked=true;
 await requireScoutPremium(q,id);
 const r=await get(id),s=await load(id),action=i.isButton()?'lead-action':i.options.getSubcommand(),o=i.options;
 if(action==='setup'||action==='repair'){
 if(!guildAdmin(i)&&!i.memberPermissions?.has(P.ManageGuild)&&!manager(i,r))throw Error('Manage Server or Partnership Manager required.');
 if(action==='setup'&&o.getRole('staff')){const role=o.getRole('staff');if(!guildAdmin(i)&&!i.memberPermissions?.has(P.ManageGuild))throw Error('Manage Server required to change staff access');if(role.id===id||role.managed)throw Error('Select a dedicated staff role');s.roles=[role.id];}
 await setup(g,r,s);await save(id,s);return reply('Scout channels ready. Use /scout settings interval:5 and /scout search. Regular members cannot see the channels.');
 }
 if(!staff(i,r,s))throw Error('Scout is staff-only.');
 if(!s.category)throw Error('Run /scout setup first.');
 if(!['stats','leaderboard','leads','search','lead-action'].includes(action)&&!manager(i,r))throw Error('Partnership Manager or Administrator required.');
 if(action==='lead-action'){
 const [,status,target]=i.customId.split(':');
 if(!['claimed','contacted','partnered','ignored','declined'].includes(status))throw Error('Invalid action');
 const key=['discoveries','claimed','contacted'].find(k=>i.channelId===s.channels[k]);if(!key)throw Error('Use a Scout lead channel.');await g.roles.fetch();if(!privateChannel(await g.channels.fetch(i.channelId,{force:true}),g,r,s,key))throw Error('Scout channel is not private. Run /scout repair.');
 const l=(await q('SELECT * FROM scout_leads WHERE guild=$1 AND target=$2',[id,target])).rows[0];
 if(!l||['partnered','ignored','declined'].includes(l.status))throw Error('Lead is missing or closed.');
 if(l.claimed_by&&l.claimed_by!==i.user.id&&!manager(i,r))throw Error('Already claimed by another staff member.');
 if(status==='claimed'&&l.status!=='new'||status==='contacted'&&l.status!=='claimed'||status==='partnered'&&l.status!=='contacted')throw Error('Claim, contact, then mark partnered.');
 const destination=names[status]?status:'logs';if(!privateChannel(await g.channels.fetch(s.channels[destination],{force:true}),g,r,s,destination))throw Error('Destination is not private. Run /scout repair.');
 await requireScoutPremium(q,id);
 const changed=(await q('UPDATE scout_leads SET status=$3,claimed_by=coalesce(claimed_by,$4) WHERE guild=$1 AND target=$2 AND status=$5 RETURNING *',[id,target,status,i.user.id,l.status])).rows[0];
 if(!changed)throw Error('Lead changed; retry.');
 await post(g,r,s,names[status]?status:'logs',line(changed)+'\nStaff: <@'+changed.claimed_by+'>',['claimed','contacted'].includes(status)?buttons(target):[]).catch(console.error);
 await post(g,r,s,'logs',target+' changed to '+status+' by <@'+i.user.id+'>').catch(console.error);
 await i.message.edit({components:[],allowedMentions:safe}).catch(console.error);
 return reply('Lead updated: '+status+' (tracking only; no advertisement was published).');
 }
 if(action==='stats')return reply(await totals(id));
 if(action==='leaderboard')return reply(await board(id));
 if(action==='leads')return reply((await q('SELECT * FROM scout_leads WHERE guild=$1 ORDER BY created DESC LIMIT 10',[id])).rows.map(line).join('\n\n')||'No leads.');
 if(action==='search'){if(Date.now()-s.lastScan<300000)throw Error('Wait five minutes between scans.');return reply(resultText(await scan(g,r,s)));}
 if(action==='source'){const a=o.getString('action'),name=o.getString('name');if(a==='list')return reply(providerNames().map(n=>n+': '+(s.sources[n]?'On':'Off')).join('\n'));if(!providerNames().includes(name))throw Error('Choose an available provider.');if(a==='test')return reply(name+' returned '+(await rows(name,g)).length+' candidate listings.');if(a==='toggle'){if(name==='curseforge'&&!s.sources[name]&&!process.env.CURSEFORGE_API_KEY)throw Error('Operator must configure CURSEFORGE_API_KEY first.');s.sources[name]=!s.sources[name];}}
 if(action==='settings'){s.interval=o.getInteger('interval')??s.interval;await save(id,s);return reply('Discovery: '+(s.enabled?'On':'Off')+' • Every '+intervalMs(s.interval)/60000+' minutes');}
 if(action==='filters'){const min=o.getInteger('minimum')??s.min,max=o.getInteger('maximum')??s.max;if(max&&min>max)throw Error('Maximum must be at least minimum.');s.min=min;s.max=max;const topic=o.getString('topic');if(topic!==null)s.topic=topic==='any'?'':topic;s.type=o.getString('type')??s.type;}
 if(action==='blacklist'){const target=o.getString('guild');if(!/^\d{17,20}$/.test(target))throw Error('Invalid server ID');if(!s.blacklist.includes(target))s.blacklist.push(target);}
 if(['pause','resume','toggle'].includes(action))s.enabled=action==='toggle'?!s.enabled:action==='resume';
 if(['reset','uninstall'].includes(action)){
 if(o.getString('confirm')!==action.toUpperCase())throw Error('Type '+action.toUpperCase()+' to confirm.');
 if(action==='reset')await q('DELETE FROM scout_leads WHERE guild=$1',[id]);
 else {s.enabled=false;await save(id,s);for(const [key,cid] of Object.entries(s.channels)){const c=await g.channels.fetch(cid).catch(()=>null);if(c&&c.type===T.GuildText&&c.parentId===s.category)await c.delete('Scout uninstall');delete s.channels[key];await save(id,s);}const cat=await g.channels.fetch(s.category).catch(()=>null);if(cat?.type===T.GuildCategory&&!cat.children.cache.size)await cat.delete('Scout uninstall');s.category=null;}
 }
 await save(id,s);return reply('Scout '+action+' completed.');
 }catch(e){console.error('Scout:',e);if(i.deferred)await reply('Scout: '+String(e.message).slice(0,350)).catch(console.error);}
 finally{if(locked)locks.delete(i.guildId);}
 });
 let ticking=false;
 async function tick(){if(ticking||await maintenance())return;ticking=true;try{
 const configs=(await q('SELECT sc.guild,sc.config FROM scout_config sc JOIN servers s ON s.id=sc.guild WHERE s.premium_until>now()')).rows;
 for(const {guild:id,config:initial} of configs){if(!initial.category||!initial.enabled||Date.now()-initial.lastScan<intervalMs(initial.interval)||locks.has(id))continue;const g=client.guilds.cache.get(id);if(!g)continue;locks.add(id);try{if(!await scoutPremium(q,id))continue;const s=await load(id);if(!s.category||!s.enabled||Date.now()-s.lastScan<intervalMs(s.interval))continue;const r=await get(id);await scan(g,r,s);}catch(e){console.error('Scout scheduled scan:',id,e.message);}finally{locks.delete(id);}}
 }finally{ticking=false;}}
 client.once('clientReady',()=>{setInterval(()=>tick().catch(console.error),60000).unref();});
 return async function scoutPanel(i,action,value){
 const id=i.guildId;if(!i.memberPermissions?.has(P.ManageGuild))throw Error('Manage Server required.');
 await requireScoutPremium(q,id);if(locks.has(id))throw Error('Scout is busy. Try again shortly.');locks.add(id);
 try{const r=await get(id),s=await load(id);
 if(action==='setup'){await setup(i.guild,r,s);await save(id,s);}
 if(action==='toggle'||action==='interval'){if(!s.category)throw Error('Run Scout setup first.');if(action==='toggle')s.enabled=!s.enabled;else {const min=Number(value);if(!Number.isInteger(min)||min<5||min>60)throw Error('Interval must be 5–60 minutes.');s.interval=min;}await save(id,s);}
 return {installed:!!s.category,enabled:s.enabled,interval:s.interval,sources:s.sources};
 }finally{locks.delete(id);}
 };

}
