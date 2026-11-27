// Local playtest for Pardon Run: serve game/, open it in headless Chromium,
// collect console errors, and drive every screen (title -> play -> pause ->
// caught -> restart -> escaped) plus hide, stage change and best score.
// Run with the game served: node serve.ts (another shell) && node tools/test.mjs
import { chromium } from 'playwright';

const BASE = 'http://localhost:8080';
const results = [];
const errors = [];

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => errors.push('reqfail: ' + r.url()));
page.on('request', (r) => {
  if (!r.url().startsWith(BASE)) errors.push('external request: ' + r.url());
});

await page.goto(BASE + '/', { waitUntil: 'networkidle' });
await page.waitForTimeout(500);
check('title screen shows', (await page.evaluate(() => window.__pardonRun.screen)) === 'title');
check('canvas paints (non-blank pixels)', await page.evaluate(() => {
  const c = document.getElementById('game');
  const x = c.getContext('2d');
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let varied = 0;
  for (let i = 0; i < d.length; i += 4000) if (d[i] !== d[0] || d[i + 1] !== d[1]) varied += 1;
  return varied > 20;
}));

// Start the game.
await page.keyboard.press('Space');
await page.waitForTimeout(400);
check('space starts play', (await page.evaluate(() => window.__pardonRun.screen)) === 'play');

// Let it run like a player would: move right, jump twice.
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1500);
await page.keyboard.press('Space');
await page.waitForTimeout(1200);
await page.keyboard.press('Space');
await page.waitForTimeout(1300);
await page.keyboard.up('ArrowRight');
const afterRun = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { dist: w.state.distanceM, score: w.state.score, lives: w.state.lives, items: w.items.filter((i) => i.active).length };
});
check('distance grows while running', afterRun.dist > 5, `${afterRun.dist.toFixed(1)} m`);
check('score grows while running', afterRun.score > 0, `score ${afterRun.score}`);
check('hazards spawn', afterRun.items > 0, `${afterRun.items} active items`);
check('turkey survived the opening (still alive)', afterRun.lives >= 2, `${afterRun.lives} lives`);

// Jump: the turkey leaves the ground.
const yBefore = await page.evaluate(() => window.__pardonRun.world.player.body.y);
await page.keyboard.press('Space');
await page.waitForTimeout(120);
const yAfter = await page.evaluate(() => window.__pardonRun.world.player.body.y);
check('space jumps (turkey leaves ground)', yAfter < yBefore, `y ${yBefore} -> ${yAfter}`);

// Pause and resume.
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
check('P pauses', (await page.evaluate(() => window.__pardonRun.screen)) === 'paused');
await page.keyboard.press('KeyP');
await page.waitForTimeout(200);
check('P resumes', (await page.evaluate(() => window.__pardonRun.screen)) === 'play');

// Hide: isolate the mechanic (no hits while testing), put the turkey on a
// haystack, hold Down, farmer must search.
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  w.player.body.invulnerable = 999;
  w.state.lives = 3;
});
const hide = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  // The rightmost haystack: the turkey can ride it left for seconds before
  // the field's left edge (x clamp) slides it out from under the turkey.
  const hay = w.haystacks[w.haystacks.length - 1];
  if (!hay) return { ok: false, why: 'no haystack' };
  w.player.body.x = hay.x + 10;
  w.player.body.y = 640 - 58;
  w.player.body.onGround = true;
  return { ok: true, hayX: hay.x };
});
if (hide.ok) {
  // Hold Down first, so the turkey is already hidden when the farmer is
  // put in chase: otherwise he telegraphs a lunge before she hides and
  // the test races the farmer's recover-then-patrol path.
  await page.keyboard.down('ArrowDown');
  await page.waitForTimeout(400);
  const hidden = await page.evaluate(() => window.__pardonRun.world.player.body.hidden);
  check('holding Down on a haystack hides the turkey', hidden === true);
  // Put the farmer in an active chase just behind the hidden turkey, so
  // the hide is something he notices: he must switch to searching for it.
  await page.evaluate(() => {
    const w = window.__pardonRun.world;
    w.farmer.body.x = w.player.body.x - 200;
    w.farmer.body.state = 'chase';
    w.farmer.body.stateTime = 0;
    w.farmer.body.cooldown = 0;
  });
  await page.waitForTimeout(1200);
  const farmerState = await page.evaluate(() => window.__pardonRun.world.farmer.body.state);
  check('farmer searches for the hidden turkey', farmerState === 'search', farmerState);
  await page.keyboard.up('ArrowDown');
  await page.waitForTimeout(300);
  const unhidden = await page.evaluate(() => window.__pardonRun.world.player.body.hidden);
  check('releasing Down unhides', unhidden === false);
} else {
  check('holding Down on a haystack hides the turkey', false, hide.why);
}

// v2 combo: two corn pickups inside the window chain to x2.
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  w.farmer.body.cooldown = 999; // The farmer sits this one out.
  w.farmer.body.x = 60; // Far from the turkey: no contact hit resets the combo.
  w.farmer.body.state = 'patrol';
  w.player.body.invulnerable = 0;
  w.state.knifeTimer = 999; // No new knives during the combo check.
  w.items.forEach((i) => { if (i.kind === 0) i.active = false; }); // Clear falling knives.
  const c = w.items.find((i) => !i.active);
  c.active = true; c.kind = 1; c.width = 26; c.height = 26;
  c.x = w.player.body.x + 5; c.y = w.player.body.y; c.speed = 0; c.spin = 0;
});
await page.waitForTimeout(300);
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  const c = w.items.find((i) => !i.active);
  c.active = true; c.kind = 1; c.width = 26; c.height = 26;
  c.x = w.player.body.x + 5; c.y = w.player.body.y; c.speed = 0; c.spin = 0;
});
await page.waitForTimeout(300);
const combo = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { combo: w.state.combo, bonus: w.state.bonus };
});
check('corn combo chains to x2 in the browser', combo.combo === 2 && combo.bonus >= 30, `combo x${combo.combo}, bonus ${combo.bonus}`);

// v2 suspicion: the farmer shows "?" before he chases.
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  w.farmer.body.state = 'patrol';
  w.farmer.body.stateTime = 0;
  w.farmer.body.cooldown = 0;
  w.farmer.body.x = w.player.body.x - 300;
  w.player.body.invulnerable = 999;
});
let sawSuspicious = false;
for (let i = 0; i < 20; i += 1) {
  await page.waitForTimeout(100);
  const st = await page.evaluate(() => window.__pardonRun.world.farmer.body.state);
  if (st === 'suspicious') { sawSuspicious = true; break; }
}
check('farmer shows "?" (suspicious) before chasing', sawSuspicious);

// v2 telegraph: the farmer winds up a lunge with a visible "!" at close range.
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  w.farmer.body.state = 'chase';
  w.farmer.body.stateTime = 0;
  w.farmer.body.cooldown = 0;
  w.farmer.body.x = w.player.body.x - 150;
});
let sawTelegraph = false;
for (let i = 0; i < 30; i += 1) {
  await page.waitForTimeout(100);
  const st = await page.evaluate(() => window.__pardonRun.world.farmer.body.state);
  if (st === 'telegraph') { sawTelegraph = true; break; }
}
check('farmer telegraphs the lunge in the browser', sawTelegraph);

// Stage change: jump the distance to the kitchen.
await page.evaluate(() => { window.__pardonRun.world.state.distanceM = 399; });
await page.waitForTimeout(700);
const stage = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { stage: w.state.stage, banner: w.state.bannerText };
});
check('stage 2 (kitchen) begins at 400 m', stage.stage === 2, `stage ${stage.stage}, banner "${stage.banner}"`);

// Caught: one life left, drop a knife on the turkey.
await page.evaluate(() => {
  const w = window.__pardonRun.world;
  w.state.lives = 1;
  w.player.body.invulnerable = 0;
  const item = w.items.find((i) => !i.active);
  item.active = true;
  item.kind = 0;
  item.width = 34;
  item.height = 52;
  item.x = w.player.body.x + 5;
  item.y = w.player.body.y - 10;
  item.speed = 50;
  item.spin = 0;
});
await page.waitForTimeout(500);
const caught = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { screen: window.__pardonRun.screen, over: w.state.over, escaped: w.state.escaped, lives: w.state.lives };
});
check('knife hit at 1 life ends the run (CAUGHT)', caught.screen === 'over' && caught.over && !caught.escaped && caught.lives === 0, JSON.stringify(caught));

// Best score saved.
const bestSaved = await page.evaluate(() => Number(localStorage.getItem('pardon-run.best') || '0'));
check('best score saved to localStorage', bestSaved > 0, `best ${bestSaved}`);

// Restart with R.
await page.keyboard.press('KeyR');
await page.waitForTimeout(400);
const restarted = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { screen: window.__pardonRun.screen, lives: w.state.lives, dist: w.state.distanceM };
});
check('R restarts a fresh run', restarted.screen === 'play' && restarted.lives === 3 && restarted.dist < 10, JSON.stringify(restarted));

// The Pardon Bell: jumping the distance to 800 m starts the finale.
await page.evaluate(() => { window.__pardonRun.world.state.distanceM = 799; });
await page.waitForTimeout(700);
const bell = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { bell: w.state.bell, banner: w.state.bannerText, over: w.state.over, turkeyX: w.player.body.x };
});
check('reaching 800 m starts the bell finale', bell.bell === true && bell.banner === 'RING THE BELL!' && !bell.over, JSON.stringify(bell));
// Hold SPACE: it rings the bell too (after the opening hop).
await page.keyboard.down('Space');
await page.waitForTimeout(2000);
const ringing = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { progress: w.state.bellProgress, ringing: w.state.bellRinging };
});
await page.keyboard.up('Space');
check('holding SPACE rings the bell', ringing.progress > 0.15, `progress ${ringing.progress.toFixed(2)}, ringing ${ringing.ringing}`);
// Hold B to finish the ring: pardoned!
await page.keyboard.down('KeyB');
await page.waitForTimeout(3500);
await page.keyboard.up('KeyB');
const escaped = await page.evaluate(() => {
  const w = window.__pardonRun.world;
  return { screen: window.__pardonRun.screen, over: w.state.over, escaped: w.state.escaped, farmer: w.farmer.body.state };
});
check('ringing the bell for 3 s pardons the turkey (ESCAPED)', escaped.screen === 'over' && escaped.over && escaped.escaped && escaped.farmer === 'pardon', JSON.stringify(escaped));

// Mouse click also starts / restarts.
await page.mouse.click(640, 360);
await page.waitForTimeout(400);
check('mouse click restarts', (await page.evaluate(() => window.__pardonRun.screen)) === 'play');

const passed = results.filter((r) => r.ok).length;
console.log(`\n${passed}/${results.length} checks passed, ${errors.length} page/console/network errors`);
if (errors.length) console.log('errors:\n' + errors.join('\n'));
await browser.close();
process.exit(passed === results.length && errors.length === 0 ? 0 : 1);
