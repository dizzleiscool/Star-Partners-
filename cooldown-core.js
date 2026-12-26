const max=365*86400;
export function durationSeconds(value,unit){if(typeof value==='string'&&!/^\d+$/.test(value.trim()))throw Error('Enter a whole nonnegative duration.');const n=Number(value),scale={minutes:60,hours:3600,days:86400}[unit];if(value===null||value===undefined||!Number.isInteger(n)||n<0||!['minutes','hours','days'].includes(unit)||n*scale>max)throw Error('Cooldown must be between 0 and 365 days.');return n*scale;}
export function durationText(sec){sec=Number(sec)||0;if(!sec)return 'Disabled (no cooldown)';return sec%86400===0?sec/86400+' day(s)':sec%3600===0?sec/3600+' hour(s)':sec/60+' minute(s)';}
export async function setCooldown(q,guild,value,unit){const secs=durationSeconds(value,unit);if(!(await q('UPDATE servers SET repartner_seconds=$2 WHERE id=$1 RETURNING id',[guild,secs])).rowCount)throw Error('Run /setup first.');return secs;}
export async function cooldownRemaining(q,guild,target,both=false){
 const r=await q(`SELECT COALESCE(max(greatest(0,ceil(extract(epoch FROM (h.last_success + s.repartner_seconds * interval '1 second' - now()))))),0) AS remaining FROM partnership_history h JOIN servers s ON s.id=h.guild WHERE s.repartner_seconds>0 AND ((h.guild=$1 AND h.target=$2) OR ($3 AND h.guild=$2 AND h.target=$1))`,[guild,target,both]);return Number(r.rows[0]?.remaining)||0;
}
export async function requireCooldown(q,guild,target,both=false){const n=await cooldownRemaining(q,guild,target,both);if(n>0)throw Error('Re-partnership cooldown: try again <t:'+Math.ceil((Date.now()+n*1000)/1000)+':R>.');}
