import { chromium } from 'playwright';
import { spawn } from 'child_process';
import path from 'path';

const PROFILE = process.env.PROFILE_DIR || path.join(process.cwd(), 'gprofile');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9223;

let queue = Promise.resolve();

async function launch() {
  const child = spawn(CHROME, [
    `--user-data-dir=${PROFILE}`,
    `--remote-debugging-port=${PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--window-position=-2600,-2600',
    '--window-size=1280,900',
    'about:blank'
  ], { stdio: 'ignore' });

  let browser = null;
  for (let i = 0; i < 60; i++) {
    try {
      browser = await chromium.connectOverCDP(`http://127.0.0.1:${PORT}`);
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  return { browser, child };
}

async function run(code) {
  const { browser, child } = await launch();
  try {
    if (!browser) return { status: 'error', text: 'chrome launch fail' };

    const ctx = browser.contexts()[0];
    const page = ctx.pages()[0] || (await ctx.newPage());

    await page.goto('https://play.google.com/store/redeem?hl=en&gl=IN', {
      waitUntil: 'domcontentloaded',
      timeout: 60000
    });
    await page.waitForTimeout(2500);

    if (page.url().includes('accounts.google.com')) {
      return { status: 'login_expired', text: 'google session expired' };
    }

    const input = page.locator('input#redeem-code-input, input[name="code"]').first();
    await input.waitFor({ timeout: 30000 });
    await input.fill(code);
    await page.keyboard.press('Enter');
    await page.waitForTimeout(9000);

    const body = (await page.locator('body').innerText()).toLowerCase();
    const shot = await page.screenshot({ fullPage: false });

    let status = 'unknown';
    if (/already (been )?redeemed|already in your/.test(body)) status = 'used';
    else if (/invalid|not valid|couldn'?t find|check the code|try again/.test(body)) status = 'invalid';
    else if (/redeemed|added to your|your balance|success|thanks/.test(body)) status = 'ok';

    const snippet = body.replace(/\s+/g, ' ').slice(0, 400);
    return { status, text: snippet, shot };
  } catch (e) {
    return { status: 'error', text: String(e.message || e).slice(0, 300) };
  } finally {
    if (browser) await browser.close().catch(() => {});
    child.kill();
    await new Promise((r) => setTimeout(r, 800));
  }
}

export function redeem(code) {
  const p = queue.then(() => run(code));
  queue = p.catch(() => {});
  return p;
}
