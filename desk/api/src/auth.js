// Cloudflare Access token check. Every request must carry a valid Access JWT
// (Cf-Access-Jwt-Assertion) for this application, signed by the team's keys.
// Allowed: the owner's email, or the runs' service token (by its client id).

let certCache = { at: 0, keys: null };

function b64urlToBytes(s) {
  s = s.replace(/-/g, '+').replace(/_/g, '/');
  while (s.length % 4) s += '=';
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodePart(s) {
  return JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
}

async function getKeys(env) {
  if (env.ACCESS_CERTS_JSON) return JSON.parse(env.ACCESS_CERTS_JSON).keys; // local tests only (.dev.vars)
  const now = Date.now();
  if (certCache.keys && now - certCache.at < 3600e3) return certCache.keys;
  const r = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('certs');
  const j = await r.json();
  certCache = { at: now, keys: j.keys || [] };
  return certCache.keys;
}

export async function identify(request, env) {
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, claims;
  try { header = decodePart(parts[0]); claims = decodePart(parts[1]); } catch (e) { return null; }
  if (header.alg !== 'RS256' || !header.kid) return null;
  const keys = await getKeys(env);
  const jwk = keys.find(k => k.kid === header.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlToBytes(parts[2]), new TextEncoder().encode(parts[0] + '.' + parts[1]));
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!aud.includes(env.ACCESS_AUD)) return null;
  if (claims.iss !== `https://${env.ACCESS_TEAM_DOMAIN}`) return null;
  if (typeof claims.exp !== 'number' || claims.exp < now - 30) return null;
  const email = String(claims.email || '').toLowerCase();
  if (email && email === String(env.ALLOWED_EMAIL).toLowerCase()) return { who: 'owner', email };
  if (!email && env.RUNS_CLIENT_ID && claims.common_name === env.RUNS_CLIENT_ID) return { who: 'runs' };
  return null;
}
