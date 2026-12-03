import { chromium } from 'playwright';
import { spawn } from 'child_process';
import path from 'path';

const PROFILE = process.env.PROFILE_DIR || path.join(process.cwd(), 'gprofile');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const child = spawn(CHROME, [
  `--user-data-dir=${PROFILE}`,
  '--remote-debugging-port=9222',
  '--no-first-run',
  '--no-default-browser-check',
  'about:blank'
], { stdio: 'ignore' });

let browser = null;
for (let i = 0; i < 40; i++) {
  try {
    browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    break;
  } catch {
    await new Promise((r) => setTimeout(r, 500));
  }
}

if (!browser) {
  console.error('Chrome connect fail. Malli try chey.');
  child.kill();
  process.exit(1);
}

const ctx = browser.contexts()[0];
const page = ctx.pages()[0] || (await ctx.newPage());
await page.goto('https://play.google.com/store/redeem?hl=en&gl=US').catch(() => {});

console.log('Chrome open ayyindi. Login chey. Login ayyaka ee terminal lo Enter nokku.');

const done = async () => {
  console.log('Session saved.');
  await browser.close().catch(() => {});
  child.kill();
  process.exit(0);
};
process.stdin.once('data', done);
process.on('SIGINT', done);
