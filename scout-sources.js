// Public listing providers. Only deployment operators can configure external feed URLs.
export const types=['any','lifesteal','creator','vanilla','modded','custom','hardcore','nations','factions'];
export const intervalMs=n=>Math.max(5,Math.min(60,Number(n)||60))*60000;
export const rank=n=>!Number.isFinite(n)?'Unknown':n<10?'Below 10':n<=250?'10–250':n<=750?'251–750':n<=2000?'751–2,000':'2,001+';
export function inviteCode(value){
 try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
 return (u.hostname==='discord.gg'?u.pathname.match(/^\/([\w-]+)\/?$/):['discord.com','www.discord.com'].includes(u.hostname)?u.pathname.match(/^\/invite\/([\w-]+)\/?$/):null)?.[1]||null;}catch{return null;}
}
export function inviteLinks(text){return [...new Set((String(text).match(/https:\/\/(?:discord\.gg\/|(?:www\.)?discord\.com\/invite\/)[\w-]+/gi)||[]))].filter(inviteCode);}
export function matches(row,config){
 const text=[row.title,row.description,row.category].join(' ').toLowerCase();
 return /\b(minecraft|smp|lifesteal|survival multiplayer)\b/i.test(text)&&(!config.topic||text.includes(config.topic.toLowerCase()))&&(!config.type||config.type==='any'||text.includes(config.type));
}
const headers={'User-Agent':'5stars4suko/StarPartners/1.10.0'};
async function json(url,extra={}){
 const r=await fetch(url,{headers:{...headers,...extra},redirect:'error',signal:AbortSignal.timeout(10000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 const chunks=[];let bytes=0;for await(const part of r.body){bytes+=part.length;if(bytes>4000000)throw Error('Response too large');chunks.push(part);}
 return JSON.parse(Buffer.concat(chunks).toString());
}
export function providerNames(){return ['directory','modrinth','curseforge',...(process.env.SCOUT_FEED_URL?['feed']:[])];}
const cache=new Map();
export async function externalRows(name){
 const old=cache.get(name);if(old&&Date.now()-old.at<300000)return old.promise;
 const promise=load(name);cache.set(name,{at:Date.now(),promise});return promise;
}
async function load(name){
 if(name==='feed'){const u=new URL(process.env.SCOUT_FEED_URL);if(u.protocol!=='https:'||u.username||u.password)throw Error('Invalid operator feed URL');const rows=await json(u);if(!Array.isArray(rows))throw Error('Expected a JSON array');return rows.filter(r=>r&&typeof r==='object').slice(0,100);}
 if(name==='modrinth'){
 const projects=new Map();
 for(const query of ['smp','lifesteal','survival multiplayer']){
 const u=new URL('https://api.modrinth.com/v2/search');u.searchParams.set('query',query);u.searchParams.set('limit','12');u.searchParams.set('index','updated');
 const result=await json(u);
 for(const p of result.hits||[])if(p.project_id&&!projects.has(p.project_id))projects.set(p.project_id,{...p,query});
 }
 const result=[];const entries=[...projects.values()].slice(0,24);
 for(let i=0;i<entries.length;i+=4){const batch=await Promise.allSettled(entries.slice(i,i+4).map(async hit=>{
 const p=await json('https://api.modrinth.com/v2/project/'+encodeURIComponent(hit.project_id));
 return inviteLinks([p.discord_url,p.description,p.body].join(' ')).slice(0,3).map(invite=>({title:p.title,description:[p.description,...(p.categories||[])].join(' '),category:'Minecraft '+hit.query,invite}));
 }));for(const b of batch)if(b.status==='fulfilled')result.push(...b.value);}
 return result;
 }
 if(name==='curseforge'){
 if(!process.env.CURSEFORGE_API_KEY)throw Error('CURSEFORGE_API_KEY is not configured');
 const data=await json('https://api.curseforge.com/v1/mods/search?gameId=432&searchFilter=smp&pageSize=30',{'x-api-key':process.env.CURSEFORGE_API_KEY});
 return (data.data||[]).flatMap(p=>inviteLinks(p.summary).map(invite=>({title:p.name,description:p.summary,category:'Minecraft SMP',invite})));
 }
 throw Error('Unknown external source');
}
