import { MODES, modeOf, byId } from './plans.js';
import { issueKey } from './license.js';

const INSTALL_URL = 'https://github.com/eclipsepromax/ECLIPSE-PRO/releases/latest/download/Eclipse-Pro-Setup.exe';
const SUPPORT = 'https://t.me/eclipsepromax';
const api = (env, m) => `https://api.telegram.org/bot${env.TG_TOKEN}/${m}`;

async function tg(env, method, payload) {
try {
const r = await fetch(api(env, method), {
method: 'POST',
headers: { 'content-type': 'application/json' },
body: JSON.stringify(payload)
});
return await r.json().catch(() => ({}));
} catch {
return {};
}
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const send = (env, chat, text, extra = {}) =>
tg(env, 'sendMessage', { chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true, ...extra });
const editMsg = (env, chat, id, text) =>
tg(env, 'editMessageText', { chat_id: chat, message_id: id, text, parse_mode: 'HTML', disable_web_page_preview: true });
const cqAnswer = (env, cq, text) => tg(env, 'answerCallbackQuery', { callback_query_id: cq.id, text });

const isAdmin = (env, from) => from && Number(from.id) === Number(env.ADMIN_ID || 0);
const num = (n) => new Intl.NumberFormat('en-IN').format(n);

const EMO = { ct: '🧑‍💻', seb: '🛡️' };
const PLAN_EMO = { '1h': '⚡', '6h': '🚀', '24h': '💎', '3d': '🔥', '7d': '🥇', '30d': '👑' };
const POPULAR = { ct: '24h', seb: '24h' };
const RULE = '━━━━━━━━━━━━━━━━━━━━';
const FINE = '┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈┈';

const modeEmo = (m) => EMO[modeOf(m).id] || '🎯';
const ts = () => Math.floor(Date.now() / 1000);

function modeKb() {
const rows = MODES.map((m) => [{ text: `${EMO[m.id]} ${m.title} · ${modeOf(m.id).tag}`, callback_data: 'm:' + m.id }]);
rows.push([{ text: '📖 How it works', callback_data: 'how' }, { text: '❓ FAQ', callback_data: 'faq' }]);
rows.push([{ text: '📥 Download the app', url: INSTALL_URL }]);
return { inline_keyboard: rows };
}

function planKb(mode) {
const id = modeOf(mode).id;
const rows = modeOf(mode).plans.map((p) => {
const star = POPULAR[id] === p.id ? '  ⭐' : '';
return [{ text: `${PLAN_EMO[p.id] || '•'} ${p.label} — Rs ${p.price}${star}`, callback_data: `p:${id}:${p.id}` }];
});
rows.push([{ text: '‹ Back to exam type', callback_data: 'back' }]);
return { inline_keyboard: rows };
}

/* ---------- counters ---------- */

async function bump(env, key, by = 1) {
try {
const n = Number((await env.LICENSES.get(key)) || 0) + by;
await env.LICENSES.put(key, String(n));
return n;
} catch {
return 0;
}
}

async function siteStats(env) {
const total = Number((await env.LICENSES.get('st:keys')) || 0);
const users = Number((await env.LICENSES.get('st:users')) || 0);
const today = Number((await env.LICENSES.get('st:day:' + new Date().toISOString().slice(0, 10))) || 0);
return { total, users, today };
}

/* ---------- redeem agent ---------- */

async function agentRedeem(env, code) {
if (!env.REDEEM_AGENT_URL) return { ok: false, status: 'agent_off' };
try {
const r = await fetch(env.REDEEM_AGENT_URL.replace(/\/$/, '') + '/redeem', {
method: 'POST',
headers: { 'content-type': 'application/json', 'x-agent-key': env.REDEEM_AGENT_TOKEN || '' },
body: JSON.stringify({ code }),
signal: AbortSignal.timeout(45000)
});
const d = await r.json().catch(() => ({}));
return { ok: true, status: d.status || 'unknown', text: d.text || '' };
} catch {
return { ok: false, status: 'agent_down' };
}
}

/* ---------- countdown ---------- */

function barOf(left, total) {
const seg = 16;
const done = Math.max(0, Math.min(seg, Math.round(((total - left) / total) * seg)));
return '▰'.repeat(done) + '▱'.repeat(seg - done);
}

async function pendingLoop(env, chatId, messageId, orderId) {
const total = 10 * 60 * 1000;
const start = Date.now();
for (let i = 0; i < 26; i++) {
await sleep(24000);
const raw = await env.LICENSES.get('ord:' + orderId);
if (!raw) return;
const o = JSON.parse(raw);
if (o.state !== 'pending' && o.state !== 'await_code') return;
const left = Math.max(0, total - (Date.now() - start));
const mm = Math.floor(left / 60000);
const ss = Math.floor((left % 60000) / 1000);
const stage = left > 420000 ? '🔍 Reading your code' : left > 180000 ? '🧠 Human verifying' : '⚙️ Generating key';
await editMsg(
env,
chatId,
messageId,
`⏳ <b>VERIFYING YOUR CODE</b>
<i>Hang tight — this is the only waiting step.</i>

<code>${mm}:${String(ss).padStart(2, '0')}</code> remaining
<code>${barOf(left, total)}</code>

${stage}
${modeEmo(o.mode)} ${modeOf(o.mode).title} · ${byId(o.plan, o.mode)?.label || o.plan}
🧾 Order <code>#${orderId}</code>

${FINE}
🧠 <i>A human checks every code — that is why fakes never pass.</i>`
).catch(() => {});
}
}

/* ---------- install / rules ---------- */

const STEPS = `1️⃣ <b>Install the app</b>
Download → run → SmartScreen → <b>More info → Run anyway</b>

2️⃣ <b>Activate your key</b>
Open Eclipse Pro → paste key → <b>Activate</b>

3️⃣ <b>Go invisible</b>
Open CodeTantra → <b>Ctrl+Shift+E</b>

4️⃣ <b>Ask & type</b>
<b>Ctrl+Shift+G</b> → Gemini
<b>Ctrl+Shift+T</b> → auto-type
<b>Ctrl+Shift+X</b> → clicks pass through`;

const RULES = `🔒 One key = one device
🚫 Never share your key
🕒 Valid until you activate
♻️ Activation is final`;

/* ---------- approve / reject ---------- */

export async function adminApprove(env, orderId) {
const raw = await env.LICENSES.get('ord:' + String(orderId || '').trim());
if (!raw) return { ok: false, error: 'no_order' };
const o = JSON.parse(raw);
if (o.state === 'done') return { ok: true, dup: true };
const plan = byId(o.plan, o.mode);
if (!plan) return { ok: false, error: 'bad_plan' };

const key = await issueKey(env, {
durationMs: plan.ms,
note: `manual:${modeOf(o.mode).id}:` + (o.code || ''),
tgId: o.tgId,
tgUser: o.tgUser,
source: 'manual'
});

o.state = 'done';
o.via = 'manual';
o.approvedAt = Date.now();
await env.LICENSES.put('ord:' + o.id, JSON.stringify(o), { expirationTtl: 172800 });
if (o.code) await env.LICENSES.put('code:' + o.code, JSON.stringify({ state: 'used', tgId: o.tgId, key }), { expirationTtl: 31536000 });
await env.LICENSES.delete('u:' + o.tgId);

await bump(env, 'st:keys');
await bump(env, 'st:users');
await bump(env, 'st:day:' + new Date().toISOString().slice(0, 10));

await send(
env,
o.tgId,
`✅ <b>PAYMENT VERIFIED</b>
🎉 <b>You are in. Welcome to the family.</b>

🔑 <b>YOUR LICENSE KEY</b>
<blockquote><code>${key}</code></blockquote>

${modeEmo(o.mode)} ${modeOf(o.mode).title} · <b>${plan.label}</b>
🧾 Order <code>#${o.id}</code>
⏱️ Created <b>${new Date().toLocaleString('en-IN')}</b>

${RULE}
🚀 <b>SET UP IN 60 SECONDS</b>
${STEPS}

${RULE}
📌 <b>RULES</b>
${RULES}

${RULE}
🙏 <b>Thank you for trusting Eclipse Pro.</b>
<i>Built by students, for students — every order keeps it alive.</i>

⭐ If it saves you today, tell one friend and drop a thanks in /contact.

💬 Stuck anywhere? /contact — we reply fast.
🍀 Good luck. Go clear it.`,
{
reply_markup: {
inline_keyboard: [
[{ text: '📥 Download Eclipse Pro', url: INSTALL_URL }],
[{ text: '📖 Full guide', callback_data: 'how' }, { text: '❓ FAQ', callback_data: 'faq' }],
[{ text: '🎟️ Buy another key', callback_data: 'back' }],
[{ text: '💬 Support', url: SUPPORT }]
]
}
}
);
return { ok: true, key };
}

export async function adminReject(env, orderId) {
const raw = await env.LICENSES.get('ord:' + String(orderId || '').trim());
if (!raw) return { ok: false, error: 'no_order' };
const o = JSON.parse(raw);
o.state = 'rejected';
o.rejectedAt = Date.now();
await env.LICENSES.put('ord:' + o.id, JSON.stringify(o), { expirationTtl: 172800 });
if (o.code) await env.LICENSES.delete('code:' + o.code);
await env.LICENSES.delete('u:' + o.tgId);

await send(
env,
o.tgId,
`❌ <b>CODE NOT VERIFIED</b>

Your redeem code could not be verified, so no key was generated.

🧾 Order <code>#${o.id}</code>

${RULE}
🔍 <b>Most common reasons</b>
• Code already redeemed
• Typo / missing characters
• Wrong store region
• Code from a different account

${RULE}
🔁 <b>Send a fresh code</b> → /plans
💬 <b>Still failing?</b> → /contact

<i>Nothing is charged twice — just send a valid code.</i>`
);
return { ok: true };
}

/* ---------- screens ---------- */

async function start(env, chat) {
const s = await siteStats(env);
const live = s.total > 0 ? `📊 <b>${num(s.total)}</b> keys issued · <b>${num(s.users)}</b> students served` : '📊 <b>Be the first of the day.</b>';
await send(
env,
chat,
`🖤⚡ <b>E C L I P S E   P R O</b> ⚡🖤
<i>The silent overlay built for CodeTantra.</i>

<blockquote>No tab switching. No blocked paste. No panic.
Your questions answered on top of your exam — invisibly.</blockquote>

${RULE}
✅ <b>Overlay that never loses focus</b>
✅ <b>Gemini one hotkey away</b>
✅ <b>Auto-types into the editor</b>
✅ <b>Windows 10 / 11</b>
${RULE}

${live}
🕒 <i>Updated live</i>

${FINE}
🎟️ Pay with a <b>Google Play redeem code</b> — nothing else.
🕒 Key valid until <b>you</b> activate it.
💎 1 device · 🔒 private · ⚡ fast delivery

👇 <b>Select your exam type</b>`,
{ reply_markup: modeKb() }
);
}

async function help(env, chat) {
await send(
env,
chat,
`📖 <b>HOW IT WORKS</b>

1️⃣ /plans → choose exam type
2️⃣ Choose a plan
3️⃣ Buy a Google Play code for that amount
4️⃣ Send the code here as a message
5️⃣ We verify it (~10 min)
6️⃣ Key arrives here

${RULE}
🚀 <b>AFTER YOU GET THE KEY</b>
${STEPS}

${RULE}
📌 <b>RULES</b>
${RULES}

${RULE}
💬 /contact · 📥 /install · ❓ /faq`
);
}

async function faq(env, chat) {
await send(
env,
chat,
`❓ <b>FAQ</b>

<b>Where do I get a code?</b>
Play Store → Payment methods → Redeem. Or any shop selling Play codes.

<b>How much do I buy?</b>
Your plan amount. Rs 99 plan → Rs 100 code is fine; extra stays in balance.

<b>Does the clock run before use?</b>
No. It starts only on activation.

<b>Another laptop?</b>
One device per key. /contact for a reset.

<b>Why manual verification?</b>
So reused codes and fakes never pass.

<b>Fullscreen?</b>
Works on Windows. Keep CodeTantra windowed if overlay hides.

${RULE}
💬 More → /contact`
);
}

async function install(env, chat) {
await send(
env,
chat,
`📥 <b>INSTALL ECLIPSE PRO</b>

<blockquote>Windows 10 / 11 · 64-bit · ~90 MB</blockquote>

${RULE}
⚠️ <b>Windows will warn you</b> — the app is unsigned.
That is expected, not a virus.

1️⃣ Right-click the downloaded file → <b>Properties</b>
2️⃣ Tick <b>Unblock</b> → <b>Apply</b>
3️⃣ Run the file → <b>More info</b> → <b>Run anyway</b>
4️⃣ Open Eclipse Pro from the Start Menu

${RULE}
🔑 Then paste your key in the app → <b>Activate</b>.

💬 Issues? /contact`,
{
reply_markup: {
inline_keyboard: [[{ text: '📥 Download Eclipse Pro (Windows)', url: WIN_URL }]]
}
}
);
}

async function present(env, chat, order, plan) {
order.state = 'await_code';
await env.LICENSES.put('ord:' + order.id, JSON.stringify(order), { expirationTtl: 7200 });
await env.LICENSES.put('u:' + order.tgId, order.id, { expirationTtl: 7200 });
await send(
env,
chat,
`🧾 <b>ORDER CREATED</b>
<code>#${order.id}</code> · ⏱️ ${new Date().toLocaleTimeString('en-IN')}

${modeEmo(order.mode)} ${modeOf(order.mode).title}
${PLAN_EMO[plan.id] || '•'} <b>${plan.label}</b> · Rs ${plan.price}${plan.save ? ` · <i>save ${plan.save}%</i>` : ''}

${RULE}

📥 <b>Send your Google Play redeem code</b> as a message.

<i>Buy a Play code for Rs ${plan.price} (Rs ${plan.price + 1} is fine too), then paste it here.</i>

🧠 Human verified — usually under 10 min.
🕒 Activate any time later.

/cancel to abort`,
{ reply_markup: { inline_keyboard: [[{ text: '🚫 Cancel order', callback_data: 'cancel' }]] } }
);
}

async function onMode(env, cq, modeId) {
const mode = modeOf(modeId);
await cqAnswer(env, cq, `${EMO[mode.id]} ${mode.title}`);
await send(
env,
cq.message.chat.id,
`${EMO[mode.id]} <b>${mode.title.toUpperCase()}</b>
<i>${mode.tag} · 1 device</i>

${RULE}

${mode.plans
.map(
(p) =>
`${PLAN_EMO[p.id] || '•'} <b>Rs ${p.price}</b> — ${p.label}\n   <i>${p.tag}${p.save ? ` · save ${p.save}%` : ''}</i>${POPULAR[mode.id] === p.id ? '  ⭐' : ''}`
)
.join('\n\n')}

${RULE}
🕒 Clock starts on activation, not on purchase.
👇 <b>Pick your plan</b>`,
{ reply_markup: planKb(mode.id) }
);
}

async function onPlan(env, cq, modeId, planId) {
const mode = modeOf(modeId);
const plan = byId(planId, mode.id);
if (!plan) return cqAnswer(env, cq, 'Plan invalid');
const id = crypto.randomUUID().slice(0, 8);
const order = {
id,
mode: mode.id,
plan: plan.id,
price: plan.price,
tgId: cq.from.id,
tgUser: cq.from.username ? '@' + cq.from.username : cq.from.first_name,
state: 'new',
at: Date.now()
};
await env.LICENSES.put('ord:' + id, JSON.stringify(order), { expirationTtl: 7200 });
await cqAnswer(env, cq, 'Order created 🧾');
await present(env, cq.message.chat.id, order, plan);
}

async function myKey(env, chat, tgId) {
const list = await env.LICENSES.list({ prefix: 'lic:' });
const found = [];
for (const k of list.keys) {
const v = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (Number(v.tgId) === Number(tgId) && v.key) found.push(v);
}
if (!found.length) return send(env, chat, '🔑 No keys yet.\n\n👉 /plans to get one.');
found.sort((a, b) => b.createdAt - a.createdAt);
const lines = found.slice(0, 5).map((v) => {
const st = v.revoked ? '❌ revoked' : v.expiresAt && Date.now() > v.expiresAt ? '⌛ expired' : v.deviceId ? '✅ active' : '💤 unused';
const exp = v.expiresAt ? ` · ${new Date(v.expiresAt).toLocaleString('en-IN')}` : '';
return `🔑 <code>${v.key}</code>\n   ${st}${exp}`;
});
send(env, chat, `🧾 <b>YOUR KEYS</b>\n\n${lines.join('\n\n')}\n\n📥 /install · 💬 /contact`);
}

async function stats(env, chat) {
const list = await env.LICENSES.list({ prefix: 'lic:' });
let unused = 0, active = 0, expired = 0, revoked = 0;
for (const k of list.keys) {
const v = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (v.revoked) revoked++;
else if (v.expiresAt && Date.now() > v.expiresAt) expired++;
else if (v.deviceId) active++;
else unused++;
}
send(env, chat, `📊 total ${list.keys.length} · 💤 ${unused} · ✅ ${active} · ⌛ ${expired} · ❌ ${revoked}`);
}

async function gen(env, chat, arg) {
const parts = String(arg || '').split(/\s+/).filter(Boolean);
const n = Math.min(Math.max(parseInt(parts[0]) || 1, 1), 20);
const mode = modeOf(parts[2]);
const plan = byId(parts[1], mode.id) || byId('24h', mode.id);
const keys = [];
for (let i = 0; i < n; i++) keys.push(await issueKey(env, { durationMs: plan.ms, note: `admin:${mode.id}`, source: 'admin' }));
send(env, chat, `${n} × ${PLAN_EMO[plan.id] || '•'} ${plan.label} (${modeEmo(mode.id)} ${mode.title}):\n\n` + keys.map((k) => `<code>${k}</code>`).join('\n'));
}

async function orders(env, chat) {
const list = await env.LICENSES.list({ prefix: 'ord:' });
const rows = [];
for (const k of list.keys) {
const o = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (o.state === 'pending' || o.state === 'await_code') rows.push(`🧾 ${o.id} · ${modeEmo(o.mode)} ${o.plan} · <code>${o.code || '-'}</code> · ${o.tgUser || o.tgId}`);
}
send(env, chat, rows.length ? `⏳ <b>OPEN QUEUE</b>\n\n${rows.slice(0, 30).join('\n')}` : '✅ Queue empty.');
}

async function findKey(env, chat, arg) {
const q = String(arg || '').trim().toUpperCase().replace(/\s+/g, '');
if (!q) return send(env, chat, '🔍 Usage: /find ECL-XXXXX');
const raw = await env.LICENSES.get('lic:' + q);
if (!raw) return send(env, chat, `❌ Key not found: <code>${q}</code>`);
const k = JSON.parse(raw);
const st = k.revoked ? '❌ revoked' : k.expiresAt && Date.now() > k.expiresAt ? '⌛ expired' : k.deviceId ? '✅ active' : '💤 unused';
send(
env,
chat,
`🔎 <code>${k.key}</code>\n${st}\n👤 ${k.tgUser || '—'} (${k.tgId || '—'})\n📝 ${k.note || '—'}\n🕒 ${k.expiresAt ? new Date(k.expiresAt).toLocaleString('en-IN') : '—'}\n💻 ${k.deviceLabel || '—'}`,
{ reply_markup: { inline_keyboard: [[{ text: '❌ Revoke', callback_data: 'kv:' + k.key }, { text: '♻️ Reset device', callback_data: 'kr:' + k.key }]] } }
);
}

/* ---------- webhook ---------- */

export async function payWebhook(req, env) {
return new Response('ok');
}

export async function tgWebhook(req, env, ctx) {
if (!env.TG_TOKEN) return new Response('no token', { status: 500 });
if (env.TG_SECRET && req.headers.get('x-telegram-bot-api-secret-token') !== env.TG_SECRET) {
return new Response('bad secret', { status: 401 });
}

let u = {};
try {
u = await req.json();
} catch {
return new Response('ok');
}

try {
const cq = u.callback_query;
if (cq) {
const data = String(cq.data || '');

if (data.startsWith('cdap:')) {
if (!isAdmin(env, cq.from)) return cqAnswer(env, cq, 'Admin only');
const r1 = await adminApprove(env, data.slice(5));
await cqAnswer(env, cq, r1.ok ? '✅ Key sent' : (r1.error || 'fail'));
} else if (data.startsWith('cdrj:')) {
if (!isAdmin(env, cq.from)) return cqAnswer(env, cq, 'Admin only');
const r2 = await adminReject(env, data.slice(5));
await cqAnswer(env, cq, r2.ok ? '❌ Rejected' : 'fail');
} else if (data.startsWith('p:')) {
const parts = data.split(':');
await onPlan(env, cq, parts[1], parts[2]);
} else if (data.startsWith('m:')) {
await onMode(env, cq, data.slice(2));
} else if (data.startsWith('kv:')) {
if (!isAdmin(env, cq.from)) return cqAnswer(env, cq, 'Admin only');
const key = data.slice(3);
const raw = await env.LICENSES.get('lic:' + key);
if (raw) {
const k = JSON.parse(raw);
k.revoked = true;
await env.LICENSES.put('lic:' + key, JSON.stringify(k));
}
await cqAnswer(env, cq, 'Revoked ❌');
} else if (data.startsWith('kr:')) {
if (!isAdmin(env, cq.from)) return cqAnswer(env, cq, 'Admin only');
const key = data.slice(3);
const raw = await env.LICENSES.get('lic:' + key);
if (raw) {
const k = JSON.parse(raw);
k.deviceId = null;
k.deviceLabel = null;
k.activatedAt = null;
k.expiresAt = null;
await env.LICENSES.put('lic:' + key, JSON.stringify(k));
}
await cqAnswer(env, cq, 'Device reset ♻️');
} else if (data === 'back') {
await cqAnswer(env, cq, '');
await start(env, cq.message.chat.id);
} else if (data === 'cancel') {
await env.LICENSES.delete('u:' + cq.from.id);
await cqAnswer(env, cq, 'Cancelled 🚫');
await send(env, cq.message.chat.id, '🚫 Order cancelled.\n\n👉 /plans to start again.');
} else if (data === 'how') {
await cqAnswer(env, cq, '');
await help(env, cq.message.chat.id);
} else if (data === 'faq') {
await cqAnswer(env, cq, '');
await faq(env, cq.message.chat.id);
}
return new Response('ok');
}

const m = u.message;
if (!m || !m.chat) return new Response('ok');
const text = (m.text || '').trim();

if (text.startsWith('/')) {
const parts = text.split(/\s+/);
const cmd = parts[0];
const arg = parts.slice(1).join(' ');
if (cmd === '/start' || cmd === '/plans') await start(env, m.chat.id);
else if (cmd === '/help') await help(env, m.chat.id);
else if (cmd === '/faq') await faq(env, m.chat.id);
else if (cmd === '/install') await install(env, m.chat.id);
else if (cmd === '/contact') await send(env, m.chat.id, `💬 <b>Support</b> → @eclipsepromax\n📥 <b>Download</b> → ${INSTALL_URL}`);
else if (cmd === '/cancel') {
await env.LICENSES.delete('u:' + m.from.id);
await send(env, m.chat.id, '🚫 Order cancelled.\n\n👉 /plans to start again.');
} else if (cmd === '/mykey') await myKey(env, m.chat.id, m.from.id);
else if (cmd === '/stats' && isAdmin(env, m.from)) await stats(env, m.chat.id);
else if (cmd === '/gen' && isAdmin(env, m.from)) await gen(env, m.chat.id, arg);
else if (cmd === '/orders' && isAdmin(env, m.from)) await orders(env, m.chat.id);
else if (cmd === '/find' && isAdmin(env, m.from)) await findKey(env, m.chat.id, arg);
else if (cmd === '/broadcast' && isAdmin(env, m.from)) await broadcast(env, m.chat.id, arg);
return new Response('ok');
}

if (m.photo || m.document) {
await send(env, m.chat.id, '📥 Send the redeem code as <b>text</b>, not a photo.\n\n<i>Example: ABCD-EFGH-IJKL-MNOP</i>');
return new Response('ok');
}

if (!text) return new Response('ok');

const code = text.replace(/[\s-]/g, '').toUpperCase();
const oid = await env.LICENSES.get('u:' + m.from.id);
const rawOrd = oid ? await env.LICENSES.get('ord:' + oid) : null;
const ord = rawOrd ? JSON.parse(rawOrd) : null;

if (!ord || (ord.state !== 'await_code' && ord.state !== 'pending')) {
await send(env, m.chat.id, '👋 No active order.\n\n👉 /plans to choose a plan.');
return new Response('ok');
}

if (!/^[A-Z0-9]{12,20}$/.test(code)) {
await send(env, m.chat.id, '⚠️ That does not look like a code.\n\n<i>Example: ABCD-EFGH-IJKL-MNOP</i>');
return new Response('ok');
}

const plan = byId(ord.plan, ord.mode);
if (!plan) {
await send(env, m.chat.id, '⚠️ Plan invalid.\n\n👉 /plans');
return new Response('ok');
}

const dupRaw = await env.LICENSES.get('code:' + code);
if (dupRaw) {
const dup = JSON.parse(dupRaw);
if (dup.state === 'used') {
await send(env, m.chat.id, '♻️ This code was already used.\n\n👉 Send a fresh one.');
return new Response('ok');
}
if (dup.tgId && Number(dup.tgId) !== Number(m.from.id)) {
await send(env, m.chat.id, '⏳ This code is already being checked for another user.');
return new Response('ok');
}
}

await env.LICENSES.put('code:' + code, JSON.stringify({ state: 'pending', tgId: m.from.id, orderId: ord.id, at: Date.now() }), { expirationTtl: 900 });
ord.code = code;
ord.state = 'pending';
await env.LICENSES.put('ord:' + ord.id, JSON.stringify(ord), { expirationTtl: 172800 });
await env.LICENSES.put('u:' + m.from.id, ord.id, { expirationTtl: 172800 });

const pm = await send(
env,
m.chat.id,
`📨 <b>CODE RECEIVED</b>

${modeEmo(ord.mode)} ${modeOf(ord.mode).title}
${PLAN_EMO[plan.id] || '•'} ${plan.label} · Rs ${plan.price}
🧾 Order <code>#${ord.id}</code>

${RULE}

⏳ Verifying now — key arrives in ~10 min.

<i>Keep this chat open. Do not resend.</i>`
);
const pmId = pm && pm.result ? pm.result.message_id : null;
if (pmId && ctx && ctx.waitUntil) ctx.waitUntil(pendingLoop(env, m.chat.id, pmId, ord.id));
else if (pmId) pendingLoop(env, m.chat.id, pmId, ord.id);

if (env.ADMIN_ID) {
const kb = {
inline_keyboard: [[
{ text: '✅ Approve', callback_data: 'cdap:' + ord.id },
{ text: '❌ Reject', callback_data: 'cdrj:' + ord.id }
]]
};
await send(
env,
env.ADMIN_ID,
`🆕 <b>NEW REDEEM CODE</b>

${modeEmo(ord.mode)} ${modeOf(ord.mode).title}
${PLAN_EMO[plan.id] || '•'} ${plan.label} · Rs ${plan.price}
🎟️ <code>${code}</code>
👤 ${ord.tgUser} (${ord.tgId})
🧾 <code>#${ord.id}</code>

🌐 Queue → /admin/redeems`,
{ reply_markup: kb }
);
}

const res = await agentRedeem(env, code);
if (res.ok && res.status === 'ok') {
await adminApprove(env, ord.id);
return new Response('ok');
}
if (res.ok && res.status === 'used') {
await env.LICENSES.delete('code:' + code);
ord.state = 'await_code';
await env.LICENSES.put('ord:' + ord.id, JSON.stringify(ord), { expirationTtl: 172800 });
await send(env, m.chat.id, '♻️ This code was already redeemed.\n\n👉 Send a fresh code.');
return new Response('ok');
}
if (res.ok && res.status === 'invalid') {
await env.LICENSES.delete('code:' + code);
ord.state = 'await_code';
await env.LICENSES.put('ord:' + ord.id, JSON.stringify(ord), { expirationTtl: 172800 });
await send(env, m.chat.id, '⚠️ Code looks invalid.\n\n🔍 Check it and send again.');
return new Response('ok');
}
return new Response('ok');
} catch {
return new Response('ok');
}
}

/* ---------- broadcast ---------- */

async function broadcast(env, chat, arg) {
const text = String(arg || '').trim();
if (!text) return send(env, chat, '📣 Usage: /broadcast &lt;message&gt;');
const list = await env.LICENSES.list({ prefix: 'lic:' });
const ids = new Set();
for (const k of list.keys) {
const v = JSON.parse((await env.LICENSES.get(k.name)) || '{}');
if (v.tgId) ids.add(v.tgId);
}
let ok = 0;
for (const id of ids) {
await send(env, id, `📣 <b>Eclipse Pro</b>\n\n${text}`);
ok++;
await sleep(60);
}
send(env, chat, `✅ Broadcast sent to ${ok} users.`);
}
