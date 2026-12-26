// Premium is a server entitlement, not a Discord role. Use PostgreSQL's clock.
export const PREMIUM_REQUIRED='Star Scout is a Star Partners Premium feature. Activate Premium using /redeem, or check your subscription with /premium.';
export async function scoutPremium(q,guild){
 const result=await q('SELECT EXISTS (SELECT 1 FROM servers WHERE id=$1 AND premium_until>now()) AS active',[guild]);
 return result.rows[0]?.active===true;
}
export async function requireScoutPremium(q,guild){if(!await scoutPremium(q,guild))throw Error(PREMIUM_REQUIRED);}
