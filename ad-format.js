// One message per partnership so existing ownership/removal message IDs remain valid.
export const adFormats=['embed','message'];
export const adFormatLabel=value=>value==='message'?'Plain Message':'Embed';
export async function initAdFormat(q){
 await q("ALTER TABLE servers ADD COLUMN IF NOT EXISTS ad_format text NOT NULL DEFAULT 'embed'");
}
function neutralize(text){
 // Only the staff-selected prefix should notify. Preserve other Markdown.
 return String(text??'').replace(/@(everyone|here)\b/gi,'@\u200b$1').replace(/<@([!&]?\d+)>/g,'<@\u200b$1>');
}
export function partnershipPayload(recipient,advertiser,{ping=recipient.ping??'none',roleId=null,footer=true}={}){
 if(!['none','everyone','here','role'].includes(ping))throw Error('Invalid approved ping.');
 if(ping==='role'&&!/^\d{17,20}$/.test(String(roleId??'')))throw Error('Invalid approved role.');
 const prefix=ping==='role'?'<@&'+roleId+'>':ping==='none'?'':'@'+ping;
 const allowedMentions=ping==='role'?{parse:[],roles:[String(roleId)]}:{parse:ping==='none'?[]:['everyone']};
 if(recipient.ad_format==='message'){
 const ad=neutralize(advertiser.ad).trim(),invite=neutralize(advertiser.invite).trim();
 const body=[ad,...(invite&&!ad.includes(invite)?[invite]:[])].filter(Boolean).join('\n\n');
 const content=[prefix,body].filter(Boolean).join('\n\n');
 if(!content||content.length>2000)throw Error('Plain partnership message exceeds Discord’s 2,000-character limit. Shorten the advertisement or use Embed format.');
 return {content,allowedMentions,flags:4}; // SuppressEmbeds: disable link previews.
 }
 const embed={color:0xA855F7,title:advertiser.name,description:advertiser.ad,fields:[{name:'Join server',value:advertiser.invite}]};
 if(footer)embed.footer={text:'Star Partners • 5stars4suko'};
 return {content:prefix||undefined,embeds:[embed],allowedMentions};
}
