const { app, BrowserWindow, globalShortcut, session, clipboard, screen, ipcMain, Tray, Menu, nativeImage, desktopCapturer, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { execFile } = require('child_process');
const { machineIdSync } = require('node-machine-id');

const isMac = process.platform === 'darwin';
const GEMINI_PARTITION = 'persist:eclipse-gemini';
const API = 'https://eclipse-pro-license.sebai-promax.workers.dev';
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const CH_UA = '"Chromium";v="131", "Google Chrome";v="131", "Not_A Brand";v="24"';
const CH_FULL = '"Chromium";v="131.0.6778.86", "Google Chrome";v="131.0.6778.86", "Not_A Brand";v="24.0.0.0"';

let win = null;
let loginWin = null;
let tray = null;
let clickThrough = false;
let sebMode = false;
let sebTimer = null;
let sebTick = 0;
let opacity = 0.97;
let licensed = false;
let licenseInfo = null;
let verifyTimer = null;

app.userAgentFallback = UA;
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-blink-features', 'AutomationControlled');
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => forceShow());

/* ---------- license ---------- */

function licensePath() { return path.join(app.getPath('userData'), 'license.json'); }
function deviceId() { return crypto.createHash('sha256').update(machineIdSync()).digest('hex').slice(0, 32); }
function readLicense() { try { return JSON.parse(fs.readFileSync(licensePath(), 'utf8')); } catch { return null; } }
function writeLicense(o) { try { fs.mkdirSync(path.dirname(licensePath()), { recursive: true }); fs.writeFileSync(licensePath(), JSON.stringify(o)); } catch {} }
function clearLicense() { try { fs.unlinkSync(licensePath()); } catch {} }

function lock() {
  licensed = false;
  if (verifyTimer) { clearInterval(verifyTimer); verifyTimer = null; }
  send('license-locked');
}

async function activate(key) {
  try {
    const r = await fetch(API + '/api/activate', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: key.trim(), deviceId: deviceId(), deviceLabel: `${process.platform}/${os.hostname()}` })
    });
    const d = await r.json();
    if (!r.ok) return { ok: false, error: d.error || 'Activation failed' };
    licensed = true;
    licenseInfo = { key: key.trim(), expiresAt: d.expiresAt };
    writeLicense({ key: key.trim(), expiresAt: d.expiresAt, deviceId: deviceId() });
    send('license-ok', licenseInfo);
    startVerifyLoop();
    return { ok: true, expiresAt: d.expiresAt };
  } catch {
    return { ok: false, error: 'Network error — internet check chey' };
  }
}

async function verify() {
  const saved = readLicense();
  if (!saved) return false;
  try {
    const r = await fetch(API + '/api/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ key: saved.key, deviceId: deviceId() })
    });
    const d = await r.json();
    if (d.ok) { licensed = true; licenseInfo = { key: saved.key, expiresAt: d.expiresAt }; return true; }
    clearLicense();
    return false;
  } catch {
    if (saved.expiresAt && Date.now() < saved.expiresAt) { licensed = true; licenseInfo = { key: saved.key, expiresAt: saved.expiresAt }; return true; }
    return false;
  }
}

function startVerifyLoop() {
  if (verifyTimer) clearInterval(verifyTimer);
  verifyTimer = setInterval(async () => { if (!(await verify())) lock(); }, 10 * 60 * 1000);
}


/* ---------- auto typer ---------- */

const TYPE_TMP = path.join(os.tmpdir(), 'eclipse-type');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const escOsa = (t) => t.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
const escKeys = (t) => t.replace(/[+^%~(){}\[\]]/g, (m) => '{' + m + '}');

const KMAP = { a: 0, s: 1, d: 2, f: 3, h: 4, g: 5, z: 6, x: 7, c: 8, v: 9, b: 11, q: 12, w: 13, e: 14, r: 15, y: 16, t: 17, '1': 18, '2': 19, '3': 20, '4': 21, '6': 22, '5': 23, '=': 24, '9': 25, '7': 26, '-': 27, '8': 28, '0': 29, ']': 30, o: 31, u: 32, '[': 33, i: 34, p: 35, l: 37, j: 38, "'": 39, k: 40, ';': 41, '\\': 42, ',': 43, '/': 44, n: 45, m: 46, '.': 47, '`': 50, ' ': 49 };
const SHIFTED = { '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', _: '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/', '~': '`' };

function clickCursorMac() {
  const f = path.join(os.tmpdir(), 'eclipse-click.js');
  fs.writeFileSync(f, `ObjC.import('Cocoa');
const e = $.CGEventCreate(null);
const loc = $.CGEventGetLocation(e);
function post(t){ $.CGEventPost($.kCGHIDEventTap, $.CGEventCreateMouseEvent(null, t, loc, $.kCGMouseButtonLeft)); }
post($.kCGEventLeftMouseDown);
delay(0.06);
post($.kCGEventLeftMouseUp);`, 'utf8');
  return new Promise((res) => execFile('osascript', ['-l', 'JavaScript', f], () => res()));
}

function clickCursorWin() {
  const ps = `Add-Type -AssemblyName System.Windows.Forms
Add-Type @"
using System;using System.Runtime.InteropServices;
public class Mk { [DllImport("user32.dll")] public static extern void mouse_event(uint f,uint x,uint y,uint d,int e); }
"@
[Mk]::mouse_event(0x0002,0,0,0,0); Start-Sleep -Milliseconds 60; [Mk]::mouse_event(0x0004,0,0,0,0)`;
  return new Promise((res) => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], () => res()));
}

function clickCursor() {
  return isMac ? clickCursorMac() : clickCursorWin();
}

function buildChunks(text, mode, compat, smartIndent) {
  const lines = text.replace(/\r\n/g, '\n').replace(/\t/g, '    ').split('\n');
  const out = [];
  lines.forEach((line, i) => {
    let l = line;
    if (smartIndent && i > 0) l = l.replace(/^ +/, '');
    if (i > 0) out.push({ k: 'enter' });
    if (!l) return;
    const size = compat ? 60 : mode === 'human' ? 3 + Math.floor(Math.random() * 4) : 40;
    for (let j = 0; j < l.length; j += size) out.push({ k: 'text', t: l.slice(j, j + size) });
  });
  return out;
}

function osa(script) {
  return new Promise((res, rej) => {
    execFile('osascript', ['-e', script], (err, _o, errOut) => {
      if (err) rej(new Error(String(errOut || err.message || 'osascript fail').trim().slice(0, 160)));
      else res();
    });
  });
}

function frontmost() {
  return new Promise((res) => {
    execFile('osascript', ['-e', 'tell application "System Events" to get name of first process whose frontmost is true'], (e, o) => res(String(o || '').trim()));
  });
}

function scriptFor(chunk, delay) {
  const lines = [];
  for (const ch of chunk) {
    if (ch === '\n') lines.push('key code 36');
    else {
      let code = null;
      let shift = false;
      if (/[A-Z]/.test(ch)) { code = KMAP[ch.toLowerCase()]; shift = true; }
      else if (SHIFTED[ch]) { code = KMAP[SHIFTED[ch]]; shift = true; }
      else if (KMAP[ch] !== undefined) code = KMAP[ch];
      if (code === null || code === undefined) lines.push(`keystroke "${escOsa(ch)}"`);
      else if (shift) lines.push('key down shift', `key code ${code}`, 'key up shift');
      else lines.push(`key code ${code}`);
    }
    lines.push(`delay ${delay}`);
  }
  return `tell application "System Events"\n${lines.join('\n')}\nend tell`;
}

async function typeMacCompat(chunks, mode) {
  for (const c of chunks) {
    if (c.k === 'enter') await osa('tell application "System Events" to key code 36');
    else {
      const d = mode === 'human' ? (0.018 + Math.random() * 0.03).toFixed(3) : '0.004';
      await osa(scriptFor(c.t, d));
    }
    await sleep(mode === 'human' ? 40 + Math.random() * 50 : 8);
  }
}

async function typeMac(chunks, mode) {
  const base = mode === 'human' ? 45 : 12;
  for (const c of chunks) {
    if (c.k === 'enter') await osa('tell application "System Events" to key code 36');
    else await osa(`tell application "System Events" to keystroke "${escOsa(c.t)}"`);
    await sleep(base + (mode === 'human' ? Math.floor(Math.random() * 40) : 0));
  }
}

function typeWin(chunks, mode) {
  const file = TYPE_TMP + '.json';
  const data = chunks.map((c) => ({
    k: c.k,
    t: c.k === 'text' ? escKeys(c.t) : '',
    d: (mode === 'human' ? 45 : 12) + (mode === 'human' ? Math.floor(Math.random() * 40) : 0)
  }));
  fs.writeFileSync(file, JSON.stringify(data), 'utf8');
  const ps = `
Add-Type -AssemblyName System.Windows.Forms
$c = Get-Content -Raw -Encoding UTF8 '${file}' | ConvertFrom-Json
foreach ($x in $c) {
  if ($x.k -eq 'enter') { [System.Windows.Forms.SendKeys]::SendWait('{ENTER}') }
  elseif ($x.k -eq 'text') { [System.Windows.Forms.SendKeys]::SendWait($x.t) }
  Start-Sleep -Milliseconds $x.d
}`;
  return new Promise((res) => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], () => res()));
}

async function doType(opts) {
  const text = String(opts.text || '').replace(/^\s*```[a-zA-Z0-9]*\s*\n/, '').replace(/\n?```\s*$/, '').trim();
  if (!text) return '';
  const parts = opts.multi ? text.split(/\n\s*---+\s*\n/).filter((x) => x.trim()) : [text];
  let usedApp = '';
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) {
      await sleep(6000);
      if (win) { win.showInactive(); win.moveTop(); }
    }
    const app = await frontmost();
    if (app && app !== 'Electron' && app !== 'Eclipse Pro') {
      usedApp = app;
      await osa(`tell application "${app}" to activate`).catch(() => {});
      await sleep(400);
    }
    if (opts.click !== false) {
      await clickCursor();
      await sleep(350);
    }
    const chunks = buildChunks(parts[i], opts.mode, opts.compat !== false, opts.smartIndent !== false);
    if (isMac) {
      if (opts.compat !== false) await typeMacCompat(chunks, opts.mode);
      else await typeMac(chunks, opts.mode);
    } else await typeWin(chunks, opts.mode);
  }
  return usedApp;
}

/* ---------- overlay ---------- */

const SEB_LEVEL = 3;

function harden() {
if (!win) return;
if (isMac) app.show();
win.setAlwaysOnTop(true, 'screen-saver', SEB_LEVEL);
if (isMac) {
win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true, skipTransformProcessType: true });
win.setHiddenInMissionControl(true);
}
}

function logState(tag) {
  if (!win) return console.log(`[${tag}] window null`);
  console.log(`[${tag}] visible=${win.isVisible()} onTop=${win.isAlwaysOnTop()} bounds=${JSON.stringify(win.getBounds())}`);
}

function createWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  const w = 540;
  const h = Math.min(Math.round(workArea.height * 0.94), 1120);

  const opts = {
    width: w, height: h,
    x: workArea.x + workArea.width - w - 16,
    y: workArea.y + Math.round((workArea.height - h) / 2),
    frame: false,
    backgroundColor: '#0b0d12',
    alwaysOnTop: true,
    resizable: true,
    maximizable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webviewTag: true,
      spellcheck: false,
      backgroundThrottling: false
    }
  };
  if (isMac) opts.type = 'panel';

  win = new BrowserWindow(opts);
  harden();
  win.setOpacity(opacity);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  win.once('ready-to-show', () => { harden(); win.show(); win.moveTop(); console.log('[boot] shown'); });
  win.on('closed', () => { win = null; });
}

function send(cmd, payload) {
  if (win && !win.isDestroyed()) win.webContents.send('command', cmd, payload);
}

function setClickThrough(on) {
  if (!win) return;
  clickThrough = on;
  win.setIgnoreMouseEvents(on, { forward: true });
  win.webContents.send('state', { clickThrough });
}

let lastShowAt = 0;

function forceShow() {
if (!win) return;
if (isMac) app.show();
if (sebRunning && !sebMode) sebShield(true);
harden();
win.showInactive();
win.moveTop();
win.setAlwaysOnTop(true, 'screen-saver', SEB_LEVEL);
lastShowAt = Date.now();
let n = 0;
const beat = setInterval(() => {
if (!win || win.isDestroyed()) { clearInterval(beat); return; }
win.setAlwaysOnTop(true, 'screen-saver', SEB_LEVEL);
win.moveTop();
if (++n >= 8) clearInterval(beat);
}, 400);
logState('forceShow');
}

function toggleVisible() {
if (!win) return;
if (win.isVisible() && Date.now() - lastShowAt > 1200) win.hide();
else forceShow();
}

function showAndFocus() {
  if (!win) return;
  forceShow();
  win.focus();
  send('tab', 'gemini');
  setTimeout(() => send('focus-input'), 180);
}

function nudgeOpacity(delta) {
  if (!win) return;
  opacity = Math.min(1, Math.max(0.35, +(opacity + delta).toFixed(2)));
  win.setOpacity(opacity);
  send('state', { opacity });
}

function openLoginWindow() {
  if (loginWin) { loginWin.focus(); return; }
  loginWin = new BrowserWindow({
    width: 520, height: 740, title: 'Google Login', autoHideMenuBar: true,
    webPreferences: { partition: GEMINI_PARTITION, contextIsolation: true }
  });
  loginWin.loadURL('https://accounts.google.com/ServiceLogin?continue=https%3A%2F%2Fgemini.google.com%2Fapp');
  loginWin.webContents.setWindowOpenHandler(() => ({ action: 'allow' }));
  loginWin.on('closed', () => { loginWin = null; send('reload-gemini'); });
}

let capWin = null;
let capEsc = false;

function closeCapture() {
  if (capEsc) { try { globalShortcut.unregister('Escape'); } catch {} capEsc = false; }
  if (capWin) { const w = capWin; capWin = null; w.destroy(); }
}

function openCapture() {
  if (capWin) { capWin.moveTop(); capWin.focus(); return; }
  const disp = screen.getPrimaryDisplay();
  const b = disp.bounds;

  const opts = {
    x: b.x, y: b.y, width: b.width, height: b.height,
    frame: false, transparent: true, resizable: false, movable: false,
    skipTaskbar: true, fullscreenable: true, hasShadow: false,
    enableLargerThanScreen: true, show: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: false,
      backgroundThrottling: false
    }
  };if (isMac) opts.type = 'panel';

  capWin = new BrowserWindow(opts);
  capWin.setAlwaysOnTop(true, 'screen-saver', 3);
  capWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  capWin.setIgnoreMouseEvents(false);
  if (isMac) capWin.setHiddenInMissionControl(true);

  capWin.loadFile(path.join(__dirname, 'src', 'capture.html'));

  capWin.webContents.on('before-input-event', (_e, input) => {
    if (input.type === 'keyDown' && (input.key === 'Escape' || input.key === 'Esc')) closeCapture();
  });

  capWin.once('ready-to-show', () => {
    if (isMac) app.focus({ steal: true });
    capWin.show();
    capWin.setBounds(b);
    capWin.moveTop();
    capWin.focus();
    capWin.setAlwaysOnTop(true, 'screen-saver', 3);
    setTimeout(() => {
      if (!capWin) return;
      capWin.setBounds(b);
      capWin.moveTop();capWin.focus();
      capWin.setAlwaysOnTop(true, 'screen-saver', 3);
    }, 150);
    if (!capEsc) capEsc = globalShortcut.register('Escape', () => closeCapture());
  });

  capWin.on('closed', () => {
    capWin = null;
    if (capEsc) { try { globalShortcut.unregister('Escape'); } catch {} capEsc = false; }
  });
}

async function psSend(keys) {
  return new Promise((res) => execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `Add-Type -AssemblyName System.Windows.Forms; [System.Windows.Forms.SendKeys]::SendWait('${keys}')`], () => res()));
}

async function grabImage(rect) {
  const disp = screen.getPrimaryDisplay();
  const b = disp.bounds;

  if (isMac) {
    const tmp = path.join(os.tmpdir(), 'eclipse-cap-' + Date.now() + '.png');
    try {
      await new Promise((res, rej) => {
        execFile('screencapture', ['-x', '-t', 'png', tmp], (e, _o, errOut) => {
          if (e) rej(new Error(String(errOut || e.message || 'screencapture fail').trim().slice(0, 200)));
          else res();
        });
      });
    } catch (e) {
      capLog('screencapture ERR ' + e.message);
    }
    let bytes = 0;
    try { bytes = fs.statSync(tmp).size; } catch {}
    capLog('sc bytes ' + bytes);
    const full = bytes > 0 ? nativeImage.createFromPath(tmp) : nativeImage.createEmpty();
    try { fs.unlinkSync(tmp); } catch {}
    if (!full.isEmpty()) {
      const sz = full.getSize();
      capLog('full ' + sz.width + 'x' + sz.height);
      const k = sz.width / b.width;
      return full.crop({
        x: Math.round(rect.x * k), y: Math.round(rect.y * k),
        width: Math.round(rect.w * k), height: Math.round(rect.h * k)
      });
    }
  }

  const scale = disp.scaleFactor || 1;
  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width: Math.round(b.width * scale), height: Math.round(b.height * scale) }
  });
  capLog('sources ' + sources.length);
  const src = sources.find((x) => x.id.startsWith('screen:')) || sources[0];
  if (!src) return null;
  return src.thumbnail.crop({
    x: Math.round(rect.x * scale), y: Math.round(rect.y * scale),
    width: Math.round(rect.w * scale), height: Math.round(rect.h * scale)
  });
}

function stamp() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

async function saveToDownloads(img) {
  const dir = app.getPath('downloads');
  const file = path.join(dir, `eclipse-question-${stamp()}.png`);
  fs.writeFileSync(file, img.toPNG());
  return file;
}

async function sendToGemini(img) {
  clipboard.writeImage(img);
  forceShow();
  send('tab', 'gemini');
  await sleep(400);
  send('focus-input');
  await sleep(600);
  if (isMac) await osa('tell application "System Events" to keystroke "v" using command down').catch(() => {});
  else await psSend('^v');
  send('captured');
}

function capLog(m) {
  try { fs.appendFileSync(path.join(app.getPath('downloads'), 'eclipse-capture.log'), new Date().toISOString() + ' ' + m + '\n'); } catch {}
}

async function runCaptureAction(rect, action) {
  closeCapture();
  if (!rect || rect.w <= 0) return;
  await sleep(300);
  capLog('start ' + action + ' ' + JSON.stringify(rect));
  try {
    const img = await grabImage(rect);
    let w = 0, h = 0;
    try { const sz = img.getSize(); w = sz.width; h = sz.height; } catch {}
    capLog('img ' + w + 'x' + h);
    if (!w || !h) throw new Error('capture empty (Screen Recording permission ivvali)');
    if (action === 'save') {
      const file = await saveToDownloads(img);
      capLog('saved ' + file);
      if (win) { win.showInactive(); win.moveTop(); }
      send('capture-saved', file);
      shell.showItemInFolder(file);
    } else {
      await sendToGemini(img);
      capLog('sent to gemini');
    }
  } catch (e) {
    const msg = String((e && e.message) || e);
    capLog('ERR ' + msg);
    if (win) { win.showInactive(); win.moveTop(); }
    send('capture-saved', 'ERR: ' + msg);
  }
}

ipcMain.on('capture:cancel', () => closeCapture());
ipcMain.on('capture:action', (_e, rect, action) => runCaptureAction(rect, action));
ipcMain.on('capture:done', (_e, rect) => runCaptureAction(rect, 'gemini'));

ipcMain.handle('copy:text', (_e, t) => { clipboard.writeText(String(t || '')); return true; });

function winHandle() {
try {
const b = win.getNativeWindowHandle();
return (b.length >= 8 ? b.readBigUInt64LE(0) : BigInt(b.readUInt32LE(0))).toString();
} catch {
return '0';
}
}

function psTopmost() {
const h = winHandle();
if (!h || h === '0') return;
const ps = `
Add-Type -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr i, int x, int y, int cx, int cy, uint f);' -Name W -Namespace Seb
[Seb.W]::SetWindowPos([IntPtr]${h}, [IntPtr](-1), 0, 0, 0, 0, 0x0213) | Out-Null
`;
execFile('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', ps], () => {});
}

function sebShield(on) {
if (!win) return;
sebMode = !!on;
if (sebTimer) { clearInterval(sebTimer); sebTimer = null; }

if (sebMode) {
if (isMac) app.show();
win.setAlwaysOnTop(true, 'screen-saver', SEB_LEVEL);
win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
win.moveTop();
if (opacity < 0.96) { opacity = 0.97; win.setOpacity(opacity); }
sebTimer = setInterval(() => {
if (!win || !sebMode) return;
win.setAlwaysOnTop(true, 'screen-saver', SEB_LEVEL);
win.moveTop();
sebTick++;
if (!isMac && sebTick % 3 === 0) psTopmost();
}, 900);
} else {
win.setAlwaysOnTop(true, 'screen-saver');
}

win.webContents.send('state', { seb: sebMode });
console.log('[seb]', sebMode ? 'shield ON' : 'shield OFF');
}

let sebRunning = false;
let sebWatch = null;

function watchSeb() {
if (sebWatch) return;
sebWatch = setInterval(() => {
execFile('pgrep', ['-f', 'Safe Exam Browser'], (e, out) => {
const on = !e && !!String(out || '').trim();
if (on === sebRunning) return;
sebRunning = on;
console.log('[seb] browser', on ? 'detected' : 'closed');
if (on) {
if (!sebMode) sebShield(true);
forceShow();
} else if (sebMode) {
sebShield(false);
}
});
}, 2500);
}

function createTray() {
  const iconPath = path.join(__dirname, 'build', 'icon.png');
  const img = nativeImage.createFromPath(iconPath);
  tray = new Tray(isMac ? nativeImage.createEmpty() : (img.isEmpty() ? nativeImage.createEmpty() : img.resize({ width: 16, height: 16 })));
  if (isMac) tray.setTitle('\u263E');
  tray.setToolTip('Eclipse Pro');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Force Show', click: forceShow },
    { label: 'Show / Hide', click: toggleVisible },
    { label: 'Ask Gemini', click: showAndFocus },
    { label: 'Click-Through', type: 'checkbox', checked: clickThrough, click: (i) => setClickThrough(i.checked) },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() }
  ]));
  tray.on('click', toggleVisible);
}

function registerKeys() {
  const map = [
    ['Control+Shift+E', toggleVisible],
    ['Control+Shift+G', showAndFocus],
    ['Control+Shift+X', () => setClickThrough(!clickThrough)],
    ['Control+Shift+H', () => { forceShow(); send('tab', 'home'); }],
    ['Control+Shift+Up', () => nudgeOpacity(0.05)],
    ['Control+Shift+Down', () => nudgeOpacity(-0.05)],
    ['Control+Shift+V', () => {
      const text = clipboard.readText();
      if (text) { showAndFocus(); setTimeout(() => send('paste', text), 240); }
    }],
    ['Control+Shift+Q', () => app.quit()],
 ['Control+Shift+B', () => sebShield(!sebMode)],
 ['Alt+Shift+B', () => sebShield(!sebMode)],
  ['Control+Shift+T', () => { send('typer-hotkey'); }],
  ['Control+Shift+S', openCapture],
  ['Alt+Shift+S', openCapture],
    ['Alt+Shift+E', toggleVisible],
    ['Alt+Shift+G', showAndFocus],
    ['Command+Shift+E', toggleVisible],
    ['Command+Shift+G', showAndFocus]
  ];
  map.forEach(([k, fn]) => { if (!globalShortcut.register(k, fn)) console.warn('SHORTCUT BUSY:', k); });
}

/* ---------- boot ---------- */

app.whenReady().then(() => {
  const gemSession = session.fromPartition(GEMINI_PARTITION);
  gemSession.setUserAgent(UA);
  gemSession.setPermissionRequestHandler((_wc, _p, cb) => cb(true));
  gemSession.webRequest.onBeforeSendHeaders({ urls: ['*://*/*'] }, (details, cb) => {
    const h = { ...details.requestHeaders };
    h['User-Agent'] = UA;
    h['sec-ch-ua'] = CH_UA;
    h['sec-ch-ua-mobile'] = '?0';
    h['sec-ch-ua-platform'] = '"macOS"';
    if (h['sec-ch-ua-full-version-list']) h['sec-ch-ua-full-version-list'] = CH_FULL;
    cb({ requestHeaders: h });
  });

  ipcMain.handle('license:state', async () => ({ licensed, deviceId: deviceId(), expiresAt: licenseInfo?.expiresAt || null }));
  ipcMain.handle('license:activate', (_e, key) => activate(key));
  ipcMain.handle('license:clear', () => { clearLicense(); lock(); return true; });
let typing = false;
ipcMain.handle('typer:run', async (_e, opts) => {
  if (typing) return { ok: false, error: 'Already typing' };
  typing = true;
  let usedApp = '';
  try {
    if (win) win.hide();
    if (isMac) app.hide();
    await sleep(900);
    usedApp = await doType(opts || {});
  } catch (e) {
    return { ok: false, error: String(e.message || e) };
  } finally {
    typing = false;
    if (isMac) app.show();
    if (win) { win.showInactive(); win.moveTop(); }
  }
  return { ok: true, app: usedApp };
});

  createWindow();
watchSeb();
  createTray();
  registerKeys();

  verify().then((ok) => {
    if (ok) { startVerifyLoop(); setTimeout(() => send('license-ok', licenseInfo), 900); }
    else setTimeout(() => send('license-locked'), 900);
  });

  if (isMac && app.dock) app.dock.show();
});

app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(() => ({
      action: 'allow',
      overrideBrowserWindowOptions: {
        width: 520, height: 720, autoHideMenuBar: true,
        webPreferences: { partition: GEMINI_PARTITION, contextIsolation: true }
      }
    }));
  }
});

ipcMain.on('action', (_e, name, payload) => {
  if (name === 'quit') app.quit();
  if (name === 'minimize') win && win.minimize();
  if (name === 'clickthrough') setClickThrough(!!payload);
  if (name === 'opacity') nudgeOpacity(payload > 0 ? 0.05 : -0.05);
  if (name === 'login-window') openLoginWindow();
 if (name === 'seb') sebShield(!!payload);
  if (name === 'capture') openCapture();
});

app.on('activate', () => forceShow());
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
