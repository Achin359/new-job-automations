import { generateKeyPairSync, createSign } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = publicKey.export({ format: 'jwk' }); jwk.kid = 'k1'; jwk.alg = 'RS256'; jwk.use = 'sig';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
function tok(claims) { const h = b64({ alg: 'RS256', kid: 'k1', typ: 'JWT' }), p = b64(claims); const s = createSign('RSA-SHA256'); s.update(h + '.' + p); return h + '.' + p + '.' + s.sign(privateKey).toString('base64url'); }
const now = Math.floor(Date.now() / 1000), base = { aud: ['test-aud'], iss: 'https://test.cloudflareaccess.com', exp: now + 86400, iat: now };
writeFileSync(new URL('../api/.dev.vars', import.meta.url), "ACCESS_CERTS_JSON='" + JSON.stringify({ keys: [jwk] }) + "'" + '\nRUNS_CLIENT_ID=runs-test.access\nACCESS_AUD=test-aud\nACCESS_TEAM_DOMAIN=test.cloudflareaccess.com\nALLOWED_EMAIL=you@example.com\n');
writeFileSync(new URL('./tokens.json', import.meta.url), JSON.stringify({
  owner: tok({ ...base, email: 'you@example.com' }),
  runs: tok({ ...base, common_name: 'runs-test.access' }),
  stranger: tok({ ...base, email: 'someone@else.com' }),
  wrongaud: tok({ ...base, aud: ['nope'], email: 'you@example.com' }),
  expired: tok({ ...base, exp: now - 3600, email: 'you@example.com' })
}));
console.log('ok');
