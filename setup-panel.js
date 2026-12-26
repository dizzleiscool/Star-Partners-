import {randomBytes} from 'node:crypto';
import {ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,RoleSelectMenuBuilder,StringSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,ChannelType as T,PermissionFlagsBits as P,MessageFlags} from 'discord.js';
const safe={parse:[]},row=(...x)=>new ActionRowBuilder().addComponents(...x);
const modes=['manual','automatic','hybrid','disabled'],pings=['none','here','everyone'];
const channelFields={channel:'Advertisement channel',panel:'Request panel',category:'Ticket category',requests:'Private requests',logs:'Private logs',ticketlogs:'Private ticket logs',info:'Information channel',staff:'Partnership staff role'};
const stored={channel:'channel',panel:'setup_panel',category:'ticket_category',requests:'request_channel',logs:'log_channel',ticketlogs:'ticket_logs',info:'setup_info',staff:'ticket_staff'};
const btn=(id,label,style=ButtonStyle.Secondary)=>new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
const select=(id,placeholder,values)=>new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(placeholder).addOptions(values.map(x=>typeof x==='string'?{label:x,value:x}:x));
const sessions=new Map();
const sessionKey=i=>i.guildId+':'+i.user.id;
const cid=(s,a)=>'setupui:'+s.nonce+':'+a;
function render(s,page='home'){
 const config=s.draft, id=a=>cid(s,a);
 const labels=Object.entries(channelFields).map(([k,v])=>v+': '+(config.resources[k]?(k==='staff'?'<@&':'<#')+config.resources[k]+'>':'Reuse or create automatically'));
 const content='**Star Partners • '+(s.quick?'Quick Setup':'Setup')+'**\nAdvertisement: '+(config.ad?'Set':'Not set')+' • Invite: '+(config.invite?'Set':'Not set')+'\nMode: '+config.mode+' • Ping: '+config.ping+' • Minimum: '+config.minimum;
 if(page==='resources')return {content:content+'\n\n'+labels.join('\n')+'\nChoose a resource to use an existing channel or role.',components:[row(select(id('resource'),'Select resource',Object.entries(channelFields).map(([value,label])=>({value,label})))),row(btn(id('home'),'Back'),btn(id('apply'),'Confirm & Apply',ButtonStyle.Success),btn(id('cancel'),'Cancel',ButtonStyle.Danger))],allowedMentions:safe};
 return {content:content+'\n\nEdit details, choose your preferred mode and ping, and optionally select existing channels. Nothing is created until Confirm & Apply.',components:[row(btn(id('details'),'Advertisement & Invite',ButtonStyle.Primary),btn(id('resources'),'Channels & Roles')),row(select(id('mode'),'Partnership mode: '+config.mode,modes)),row(select(id('ping'),'Default ping: '+config.ping,pings)),row(btn(id('apply'),'Confirm & Apply',ButtonStyle.Success),btn(id('cancel'),'Cancel',ButtonStyle.Danger))],allowedMentions:safe};
}
export function installSetupPanel({client,get,maintenance,isDev,runSetup}){
 client.on('interactionCreate',async i=>{
 const slash=i.isChatInputCommand()&&['setup','quick'].includes(i.commandName);
 const component=(i.isButton()||i.isAnySelectMenu()||i.isModalSubmit())&&i.customId?.startsWith('setupui:');
 if(!slash&&!component)return;
 try{
 if(!i.guildId||!i.memberPermissions?.has(P.ManageGuild))throw Error('Manage Server required.');
 if(slash||i.customId==='setupui:open'){
 await i.deferReply({flags:MessageFlags.Ephemeral});if(await maintenance()&&!isDev(i.user.id))throw Error('Maintenance mode.');
 const old=await get(i.guildId);const s={nonce:randomBytes(6).toString('hex'),until:Date.now()+1800000,quick:i.commandName==='quick',draft:{ad:old?.ad||'',invite:old?.invite||'',mode:old?.mode||'manual',minimum:old?.min_members??10,ping:old?.ping||'none',resources:Object.fromEntries(Object.entries(stored).filter(([,key])=>old?.[key]).map(([key,col])=>[key,old[col]]))}};
 for(const [key,v] of sessions)if(v.until<Date.now())sessions.delete(key);sessions.set(sessionKey(i),s);return i.editReply(render(s));
 }
 const [,nonce,action,field]=i.customId.split(':'),s=sessions.get(sessionKey(i));if(!s||s.nonce!==nonce||s.until<Date.now())throw Error('Setup session expired. Run /setup again.');if(s.applying)throw Error('Setup is already running.');
 if(await maintenance()&&!isDev(i.user.id))throw Error('Maintenance mode.');
 const d=s.draft;
 if(action==='details'){
 const m=new ModalBuilder().setCustomId(cid(s,'details-save')).setTitle('Partnership details');
 for(const [key,label,value,max,style] of [['ad','Your advertisement',d.ad,1500,TextInputStyle.Paragraph],['invite','Permanent Discord invite',d.invite,200,TextInputStyle.Short],['minimum','Minimum member count',String(d.minimum),8,TextInputStyle.Short]]){
 const input=new TextInputBuilder().setCustomId(key).setLabel(label).setStyle(style).setRequired(true).setMaxLength(max);if(value)input.setValue(value);m.addComponents(row(input));
 }return i.showModal(m);
 }
 if(action==='details-save'){
 const ad=i.fields.getTextInputValue('ad').trim(),invite=i.fields.getTextInputValue('invite').trim(),min=i.fields.getTextInputValue('minimum').trim();
 if(!ad||!/^https:\/\/(discord\.gg|discord\.com\/invite)\/[\w-]+$/.test(invite)||!/^\d+$/.test(min)||Number(min)>10000000)throw Error('Enter a valid ad, Discord invite and minimum member count.');
 Object.assign(d,{ad,invite,minimum:Number(min)});if(i.isFromMessage())return i.update(render(s));return i.reply({...render(s),flags:MessageFlags.Ephemeral});
 }
 if(action==='home'||action==='resources')return i.update(render(s,action));
 if(action==='cancel'){sessions.delete(sessionKey(i));return i.update({content:'Setup cancelled. No changes applied.',components:[],allowedMentions:safe});}
 if(action==='mode'||action==='ping'){const allowed=action==='mode'?modes:pings;if(!allowed.includes(i.values[0]))throw Error('Invalid selection');d[action]=i.values[0];return i.update(render(s));}
 if(action==='resource'){
 const k=i.values[0];if(!Object.hasOwn(channelFields,k))throw Error('Invalid resource');
 const picker=k==='staff'?new RoleSelectMenuBuilder().setCustomId(cid(s,'pick:'+k)).setPlaceholder('Choose dedicated staff role'):new ChannelSelectMenuBuilder().setCustomId(cid(s,'pick:'+k)).setPlaceholder('Choose '+channelFields[k]).addChannelTypes(k==='category'?T.GuildCategory:T.GuildText);
 return i.update({content:'Select existing '+channelFields[k]+', or leave it to automatic setup.',components:[row(picker),row(btn(cid(s,'clear:'+k),'Reuse or create automatically'),btn(cid(s,'resources'),'Back'))],allowedMentions:safe});
 }
 if(action==='pick'||action==='clear'){if(!Object.hasOwn(channelFields,field))throw Error('Invalid resource');if(action==='clear')delete d.resources[field];else d.resources[field]=i.values[0];return i.update(render(s,'resources'));}
 if(action==='apply'){
 if(!d.ad||!d.invite)throw Error('Enter the advertisement and invite first.');
 s.applying=true;await i.deferUpdate();try{
 const channels=await i.guild.channels.fetch(),roles=await i.guild.roles.fetch();
 const resolved={};for(const [k,v] of Object.entries(d.resources)){const obj=k==='staff'?roles.get(v):channels.get(v);if(!obj)throw Error(channelFields[k]+' no longer exists; clear or select it again.');if(k==='staff'&&(obj.id===i.guildId||obj.managed))throw Error('Choose a dedicated staff role.');if(k!=='staff'&&obj.type!==(k==='category'?T.GuildCategory:T.GuildText))throw Error('Wrong channel type.');resolved[k]=obj;}
 const options={getString:k=>({advertisement:d.ad,invite:d.invite,mode:d.mode,ping:d.ping}[k]??null),getInteger:k=>k==='minimum'?d.minimum:null,getChannel:k=>resolved[k]??null,getRole:k=>resolved[k]??null};
 await runSetup(i,'quick',options);sessions.delete(sessionKey(i));
 }finally{s.applying=false;}return;
 }
 throw Error('Unknown setup action.');
 }catch(e){const payload={content:'Setup: '+String(e.message).slice(0,400),allowedMentions:safe};if(i.deferred||i.replied)await i.editReply(payload).catch(console.error);else await i.reply({...payload,flags:MessageFlags.Ephemeral}).catch(console.error);}
 });
}
