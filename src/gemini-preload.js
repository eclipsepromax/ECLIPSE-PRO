// Google ki "real Chrome" ani nammabadali — page world lo spoof
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const VERSION = '131.0.6778.86';
const brands = [
  { brand: 'Chromium', version: '131' },
  { brand: 'Google Chrome', version: '131' },
  { brand: 'Not_A Brand', version: '24' }
];
const fullVersionList = [
  { brand: 'Chromium', version: VERSION },
  { brand: 'Google Chrome', version: VERSION },
  { brand: 'Not_A Brand', version: '24.0.0.0' }
];

const define = (obj, prop, value) => {
  try { Object.defineProperty(obj, prop, { get: () => value, configurable: true }); } catch (e) {}
};

define(navigator, 'userAgent', UA);
define(navigator, 'appVersion', UA.replace('Mozilla/', ''));
define(navigator, 'vendor', 'Google Inc.');
define(navigator, 'webdriver', false);

const uaData = {
  brands,
  mobile: false,
  platform: 'macOS',
  toJSON() { return { brands, mobile: false, platform: 'macOS' }; },
  async getHighEntropyValues(hints) {
    return {
      brands, fullVersionList, mobile: false, platform: 'macOS',
      platformVersion: '15.1.0', architecture: 'arm', bitness: '64', model: '',
      uaFullVersion: VERSION, wow64: false
    };
  }
};
define(navigator, 'userAgentData', uaData);

if (!window.chrome) window.chrome = {};
window.chrome.runtime = window.chrome.runtime || {};
window.chrome.app = window.chrome.app || {
  isInstalled: false,
  InstallState: { DISABLED: 'disabled', INSTALLED: 'installed', NOT_INSTALLED: 'not_installed' },
  RunningState: { CANNOT_RUN: 'cannot_run', READY_TO_RUN: 'ready_to_run', RUNNING: 'running' }
};
window.chrome.csi = window.chrome.csi || function () { return {}; };
window.chrome.loadTimes = window.chrome.loadTimes || function () { return {}; };
