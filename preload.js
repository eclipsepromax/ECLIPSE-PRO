const { contextBridge, ipcRenderer } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

contextBridge.exposeInMainWorld('eclipse', {
  onCommand: (cb) => ipcRenderer.on('command', (_e, name, payload) => cb(name, payload)),
  onState: (cb) => ipcRenderer.on('state', (_e, s) => cb(s)),
  action: (name, payload) => ipcRenderer.send('action', name, payload),
  licenseState: () => ipcRenderer.invoke('license:state'),
  activate: (key) => ipcRenderer.invoke('license:activate', key),
  clearLicense: () => ipcRenderer.invoke('license:clear'),
  typeText: (opts) => ipcRenderer.invoke('typer:run', opts),
  captureDone: (rect) => ipcRenderer.send('capture:done', rect),
  captureAction: (rect, action) => ipcRenderer.send('capture:action', rect, action),
  captureCancel: () => ipcRenderer.send('capture:cancel'),
  copyText: (t) => ipcRenderer.invoke('copy:text', t),
  geminiPreload: pathToFileURL(path.join(__dirname, 'src', 'gemini-preload.js')).href,
  ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
});
