// Screenshot Pardon Run: 4 real renders of the game's own code, JPEG,
// within the gate limits (long side <= 1280, short side >= 480, each
// <= 256 KiB). Reads shots.json in the repo. Run with the game served:
//   node serve.ts (in another shell) && REPO=<build dir> node tools/shots.mjs
import { chromium } from 'playwright';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const REPO = process.env.REPO;
const BASE = 'http://localhost:8080';
const shots = JSON.parse(readFileSync(join(REPO, 'shots.json'), 'utf8'));

const browser = await chromium.launch();
for (const shot of shots) {
  const page = await browser.newPage({ viewport: shot.viewport });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(BASE + '/' + shot.query, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
  await page.waitForTimeout(200);
  const out = join(REPO, 'screenshots', shot.name);
  await page.screenshot({ path: out, type: 'jpeg', quality: 82 });
  const size = statSync(out).size;
  console.log(`${shot.name}  ${shot.viewport.width}x${shot.viewport.height}  ${(size / 1024).toFixed(1)} KiB  ${size <= 262144 ? 'OK' : 'OVER 256 KiB'}  errors:${errors.length}${errors.length ? ' ' + errors.join(' | ') : ''}`);
  await page.close();
}
await browser.close();
