const { app, BrowserWindow, globalShortcut, session, clipboard, screen, ipcMain, Tray, Menu, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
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

/* ---------- overlay ---------- */

function harden() {
  if (!win) return;
  win.setAlwaysOnTop(true, 'screen-saver', 1);
  if (isMac) {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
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

function forceShow() {
  if (!win) return;
  if (isMac) app.focus({ steal: true });
  harden();
  win.show();
  win.moveTop();
  win.setAlwaysOnTop(true, 'screen-saver', 1);
  logState('forceShow');
}

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide();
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

  createWindow();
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
});

app.on('activate', () => forceShow());
app.on('window-all-closed', () => app.quit());
app.on('will-quit', () => globalShortcut.unregisterAll());
