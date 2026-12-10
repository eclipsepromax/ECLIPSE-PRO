const fs = require('fs');
const R = (a, b) => {
  const s = fs.readFileSync('src/index.js', 'utf8');
  if (!s.includes(a)) throw new Error('anchor missing: ' + a.slice(0, 50));
  fs.writeFileSync('src/index.js', s.replace(a, b));
};
const s0 = fs.readFileSync('src/index.js', 'utf8');
if (!s0.includes("from './admin.js'")) {
  fs.writeFileSync('src/index.js', "import { ADMIN_HTML as ADMIN_UI } from './admin.js';\n" + s0);
}
R("if (p === '/admin') return html(ADMIN_HTML);", "if (p === '/admin') return html(ADMIN_UI);");
R("lic.expiresAt = now + 24 * 60 * 60 * 1000;", "lic.expiresAt = now + (lic.durationMs || 86400000);");

R(`const { count = 1, note = '' } = await req.json().catch(() => ({}));
const n = Math.min(Math.max(parseInt(count) || 1, 1), 50);
const made = [];
for (let i = 0; i < n; i++) {
const key = newKey();
const rec = { key, note, createdAt: Date.now(), activatedAt: null, expiresAt: null, deviceId: null, deviceLabel: null, revoked: false };
await env.LICENSES.put(licId(key), JSON.stringify(rec));
made.push(key);
}
return json({ keys: made });`,
`const { count = 1, note = '', durationMs } = await req.json().catch(() => ({}));
const n = Math.min(Math.max(parseInt(count) || 1, 1), 50);
const dm = Math.min(Math.max(parseInt(durationMs) || 86400000, 3600000), 31536000000);
const made = [];
for (let i = 0; i < n; i++) {
const key = newKey();
const rec = { key, note, durationMs: dm, createdAt: Date.now(), activatedAt: null, expiresAt: null, deviceId: null, deviceLabel: null, revoked: false };
await env.LICENSES.put(licId(key), JSON.stringify(rec));
made.push(key);
}
return json({ keys: made });`);

const extra = `
if (p === '/api/admin/stats' && req.method === 'GET') {
const list = await env.LICENSES.list({ prefix: 'lic:' });
let unused = 0, active = 0, expired = 0, revoked = 0;
for (const k of list.keys) {
const l = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (l.revoked) revoked++;
else if (l.expiresAt && Date.now() > l.expiresAt) expired++;
else if (l.deviceId) active++;
else unused++;
}
return json({ total: list.keys.length, unused, active, expired, revoked });
}

if (p === '/api/admin/restore' && req.method === 'POST') {
const { key } = await req.json().catch(() => ({}));
const raw = await env.LICENSES.get(licId(key));
if (!raw) return json({ error: 'not found' }, 404);
const lic = JSON.parse(raw);
lic.revoked = false;
await env.LICENSES.put(licId(key), JSON.stringify(lic));
return json({ ok: true });
}

if (p === '/api/admin/bulk' && req.method === 'POST') {
const { action, keys } = await req.json().catch(() => ({}));
const list = Array.isArray(keys) ? keys : [];
let n = 0;
for (const k of list) {
const id = licId(k);
const raw = await env.LICENSES.get(id);
if (!raw) continue;
if (action === 'delete') { await env.LICENSES.delete(id); n++; continue; }
const lic = JSON.parse(raw);
if (action === 'revoke') lic.revoked = true;
if (action === 'restore') lic.revoked = false;
if (action === 'reset') { lic.deviceId = null; lic.deviceLabel = null; lic.activatedAt = null; lic.expiresAt = null; }
await env.LICENSES.put(id, JSON.stringify(lic));
n++;
}
return json({ ok: true, count: n });
}

if (p === '/api/admin/export' && req.method === 'GET') {
const list = await env.LICENSES.list({ prefix: 'lic:' });
const lines = ['key,status,device,expires,note,created'];
for (const k of list.keys) {
const l = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
const st = l.revoked ? 'revoked' : (l.expiresAt && Date.now() > l.expiresAt ? 'expired' : (l.deviceId ? 'active' : 'unused'));
lines.push([l.key, st, (l.deviceLabel || '').replace(/,/g, ' '), l.expiresAt ? new Date(l.expiresAt).toISOString() : '', (l.note || '').replace(/,/g, ' '), new Date(l.createdAt).toISOString()].join(','));
}
return new Response(lines.join('\\n'), { headers: { 'content-type': 'text/csv;charset=utf-8', 'content-disposition': 'attachment; filename="eclipse-keys.csv"', ...CORS } });
}
`;
R("if (p === '/api/admin/key' && req.method === 'DELETE') {", extra + "\nif (p === '/api/admin/key' && req.method === 'DELETE') {");

// bot gen also gets duration
const bs = fs.readFileSync('src/index.js', 'utf8');
fs.writeFileSync('src/index.js', bs.replace(
  "note: extra.note || 'telegram', source: 'telegram',",
  "note: extra.note || 'telegram', source: 'telegram', durationMs: extra.durationMs || 86400000,"
));
console.log('worker patched');
