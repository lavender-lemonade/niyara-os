// Fail closed. The local identity exists only in the explicit Node development adapter.
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const json=s=>JSON.parse(new TextDecoder().decode(decode(s)));
let cache;
export async function authenticate(req,env){
 const token=req.headers.get('Cf-Access-Jwt-Assertion'); const domain=env.ACCESS_TEAM_DOMAIN; const aud=env.ACCESS_AUD;
 if(!token||!domain||!aud||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(domain)) return null;
 try{const [h,p,s,...rest]=token.split('.');if(rest.length||!s)return null;const header=json(h),claims=json(p);const now=Date.now()/1000;
 if(header.alg!=='RS256'||claims.iss!==domain||!Array.isArray(claims.aud)||!claims.aud.includes(aud)||typeof claims.exp!=='number'||claims.exp<=now||(claims.nbf!==undefined&&(typeof claims.nbf!=='number'||claims.nbf>now))||typeof claims.email!=='string')return null;
 const email=claims.email.trim().toLowerCase();if(!email||!String(env.FOUNDER_EMAILS||'').split(',').map(x=>x.trim().toLowerCase()).includes(email))return null;
 if(!cache||cache.domain!==domain||cache.until<now||!cache.keys.some(k=>k.kid===header.kid)){const response=await fetch(`${domain}/cdn-cgi/access/certs`);if(!response.ok)return null;const body=await response.json();cache={domain,until:now+300,keys:body.keys};}
 const jwk=cache.keys.find(k=>k.kid===header.kid);if(!jwk)return null;const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 return await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(`${h}.${p}`))?email:null;
 }catch{return null;}
}
