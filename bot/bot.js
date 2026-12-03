import 'dotenv/config';
import { Bot, InlineKeyboard, InputFile } from 'grammy';
import { redeem } from './redeem.js';

const API = process.env.API;
const BOT_KEY = process.env.BOT_KEY;
const ADMIN_ID = Number(process.env.ADMIN_ID || 0);
const PRICE = process.env.PRICE || 'Rs 92';
const MODE = process.env.MODE || 'approve';

import http from 'http';

const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/plain' });
  res.end('ok');
}).listen(PORT, '0.0.0.0', () => console.log('health on', PORT));

const bot = new Bot(process.env.BOT_TOKEN);

const H = { 'content-type': 'application/json', 'x-bot-key': BOT_KEY };
const post = async (p, body) => {
  const r = await fetch(API + p, { method: 'POST', headers: H, body: JSON.stringify(body) });
  return { ok: r.ok, data: await r.json().catch(() => ({})) };
};

const isAdmin = (ctx) => ctx.from && ctx.from.id === ADMIN_ID;

const KEY_MSG = (key) => `Your license key:

\`${key}\`

Copy it and paste in Eclipse Pro app. Key 1 day valid, ee device ki matrame.

Any problem: /contact`;

const pending = new Map();
const newId = () => Math.random().toString(36).slice(2, 8);

bot.command('start', (ctx) =>
  ctx.reply(
    `Eclipse Pro — CodeTantra Sea overlay assistant.

Price: ${PRICE} for 1 day access (1 device).

How to get a key:

1. Google Play redeem code konu
2. Aa code ni ikkada message ga pampu
3. Verify ayyaka key vastundi

Send your redeem code now.

Example format: ABCD-EFGH-IJKL-MNOP`,
    { parse_mode: 'Markdown' }
  )
);

bot.command('help', (ctx) =>
  ctx.reply(
    `1. Redeem code konu.
2. Code ni message ga pampu.
3. Verify ayyaka key vastundi.
4. Key app lo paste chey — 1 day, okka device.

Support: /contact`
  )
);

bot.command('contact', (ctx) => ctx.reply('Support: @eclipsepromax'));

bot.command('gen', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const n = parseInt(ctx.match) || 1;
  const r = await post('/api/bot/gen', { count: n, note: 'admin' });
  if (!r.ok) return ctx.reply('fail');
  ctx.reply(r.data.keys.join('\n'));
});

bot.command('stats', async (ctx) => {
  if (!isAdmin(ctx)) return;
  const r = await fetch(API + '/api/bot/stats', { headers: { 'x-bot-key': BOT_KEY } });
  const d = await r.json();
  ctx.reply(`total ${d.total} | unused ${d.unused} | active ${d.active} | expired ${d.expired} | revoked ${d.revoked}`);
});

bot.command('pending', async (ctx) => {
  if (!isAdmin(ctx)) return;
  if (!pending.size) return ctx.reply('No pending codes.');
  const lines = [...pending.entries()].map(([id, p]) => `${id} — ${p.code} — ${p.tgUser}`);
  ctx.reply(lines.join('\n'));
});

bot.on('message:text', async (ctx) => {
  const raw = ctx.message.text.trim();
  if (raw.startsWith('/')) return;

  const code = raw.replace(/[\s-]/g, '').toUpperCase();
  if (!/^[A-Z0-9]{12,20}$/.test(code)) {
    return ctx.reply('Code format correct ga ledu. Example: ABCD-EFGH-IJKL-MNOP');
  }

  const tgId = ctx.from.id;
  const tgUser = ctx.from.username ? '@' + ctx.from.username : ctx.from.first_name;

  const claim = await post('/api/bot/claim', { code, tgId, tgUser });
  if (!claim.ok) {
    const e = claim.data.error;
    if (e === 'used') return ctx.reply('Ee code already use ayindi.');
    if (e === 'pending') return ctx.reply('Ee code verify avutundi, koncham sepu aagu.');
    if (e === 'rate') return ctx.reply('Limit reach — 1 hour lo 5 codes matrame.');
    return ctx.reply('Claim fail. Malli try chey.');
  }

  const { claimId } = claim.data;
  await ctx.reply('Checking your code...');

  if (MODE === 'format') {
    const fin = await post('/api/bot/finish', { code, claimId, tgId, tgUser });
    if (!fin.ok) return ctx.reply('Key generate fail. /contact');
    return ctx.reply(KEY_MSG(fin.data.key), { parse_mode: 'Markdown' });
  }

  if (MODE === 'redeem') {
    const result = await redeem(code);
    if (result.status === 'ok') {
      const fin = await post('/api/bot/finish', { code, claimId, tgId, tgUser });
      if (!fin.ok) return ctx.reply('Key generate fail. /contact');
      return ctx.reply(KEY_MSG(fin.data.key), { parse_mode: 'Markdown' });
    }
    if (result.status === 'used') {
      await post('/api/bot/reject', { code, claimId, reason: 'used' });
      return ctx.reply('Ee code already redeemed. Kotha code pampu.');
    }
    if (result.status === 'invalid') {
      await post('/api/bot/reject', { code, claimId, reason: 'invalid' });
      return ctx.reply('Code invalid ga undi. Check chesi malli pampu.');
    }
    if (ADMIN_ID) {
      const msg = `Auto-check fail\nCode: ${code}\nUser: ${tgUser} (${tgId})\nStatus: ${result.status}\n${result.text || ''}`;
      if (result.shot) await bot.api.sendPhoto(ADMIN_ID, new InputFile(result.shot, 'shot.png'), { caption: msg.slice(0, 1000) });
      else await bot.api.sendMessage(ADMIN_ID, msg.slice(0, 1000));
    }
    await ctx.reply('Verify avutundi. Admin confirm chesi key istadu.');
    return;
  }

  // approve mode
  const id = newId();
  pending.set(id, { code, claimId, tgId, tgUser, at: Date.now() });
  setTimeout(() => pending.delete(id), 30 * 60 * 1000);

  if (ADMIN_ID) {
    const kb = new InlineKeyboard().text('Approve', 'ap:' + id).text('Reject', 'rj:' + id);
    await bot.api.sendMessage(
      ADMIN_ID,
      `New redeem code\n\nCode: ${code}\nUser: ${tgUser}\nID: ${tgId}\nRef: ${id}\n\nPlay Store lo redeem chesi, success aithe Approve nokku.`,
      { reply_markup: kb }
    );
  }
  await ctx.reply('Code received. Verify ayyaka key istam, koncham sepu aagu.');
});

bot.callbackQuery(/^ap:(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return ctx.answerCallbackQuery({ text: 'Admin only' });
  const id = ctx.match[1];
  const p = pending.get(id);
  if (!p) return ctx.answerCallbackQuery({ text: 'Expired' });

  const fin = await post('/api/bot/finish', { code: p.code, claimId: p.claimId, tgId: p.tgId, tgUser: p.tgUser });
  pending.delete(id);

  if (!fin.ok) {
    await ctx.editMessageText(`Approve fail: ${p.code}`);
    return ctx.answerCallbackQuery({ text: 'fail' });
  }
  await bot.api.sendMessage(p.tgId, KEY_MSG(fin.data.key), { parse_mode: 'Markdown' });
  await ctx.editMessageText(`Approved: ${p.code} -> ${fin.data.key}\nUser: ${p.tgUser}`);
  ctx.answerCallbackQuery({ text: 'Key sent' });
});

bot.callbackQuery(/^rj:(.+)$/, async (ctx) => {
  if (!isAdmin(ctx)) return ctx.answerCallbackQuery({ text: 'Admin only' });
  const id = ctx.match[1];
  const p = pending.get(id);
  if (!p) return ctx.answerCallbackQuery({ text: 'Expired' });

  await post('/api/bot/reject', { code: p.code, claimId: p.claimId, reason: 'admin' });
  pending.delete(id);

  await bot.api.sendMessage(p.tgId, 'Code verify kaaledu. Correct code pampu leda /contact.');
  await ctx.editMessageText(`Rejected: ${p.code}\nUser: ${p.tgUser}`);
  ctx.answerCallbackQuery({ text: 'Rejected' });
});

bot.catch((err) => console.error('bot error', err.message));

console.log('Bot started. Mode:', MODE);
bot.start();
