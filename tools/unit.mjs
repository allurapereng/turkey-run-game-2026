// Node logic tests for Pardon Run's pure rules (no browser needed):
// player physics, farmer AI states, world collisions, stage transitions.
// Run: node tools/unit.mjs
import { createWorld, EVENT_HIT, EVENT_STAGE, EVENT_ESCAPED, EVENT_OVER, EVENT_TELEGRAPH, EVENT_COMBO, EVENT_BELL } from '../game/src/world.js';
import { createPlayer } from '../game/src/player.js';
import { createFarmer, FARMER_PATROL, FARMER_CHASE, FARMER_SEARCH } from '../game/src/farmer.js';
import { FARMER } from '../game/src/config.js';
import { createRandom } from '../game/src/random.js';

let pass = 0;
let fail = 0;
function check(name, ok, detail = '') {
  if (ok) pass += 1;
  else fail += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}
const STEP = 1 / 60;
function runSteps(world, n, input) {
  let events = 0;
  for (let i = 0; i < n; i += 1) events |= world.step(input, STEP);
  return events;
}
const idle = { move: 0, jump: false, dash: false, hide: false };

// --- player ---
{
  const p = createPlayer();
  p.reset();
  const y0 = p.body.y;
  p.step(0, true, false, false, false, STEP);
  check('jump leaves the ground', p.body.y < y0 && !p.body.onGround);
  for (let i = 0; i < 120; i += 1) p.step(0, false, false, false, false, STEP);
  check('jump lands back on the ground', p.body.onGround && p.body.y === y0);
  const x0 = p.body.x;
  p.step(1, false, false, false, false, STEP);
  check('walk right moves the turkey', p.body.x > x0);
  p.step(-1, false, false, false, false, STEP);
  check('walk left moves the turkey back', p.body.x < x0 + 10);
  p.step(0, false, true, false, false, STEP);
  check('dash starts (dashTime > 0)', p.body.dashTime > 0);
  p.reset(); // Fresh state: the dash above must not leak into the hide checks.
  p.step(0, false, false, true, true, STEP);
  check('hide works on a haystack', p.body.hidden === true);
  p.step(0, false, false, true, false, STEP);
  check('hide fails without a haystack', p.body.hidden === false);
  p.step(0, false, false, false, true, STEP);
  check('hide needs the key held', p.body.hidden === false);
}

// --- farmer (v2: suspicious state before the chase) ---
{
  const f = createFarmer();
  const turkey = { x: 400, y: 640 - 58, width: 62, height: 58, hidden: false };
  f.reset();
  f.body.cooldown = 0; // Skip the start-of-run grace for this unit test.
  check('farmer starts patrolling', f.body.state === FARMER_PATROL);
  check('farmer grace period is 3.5 s', FARMER.gracePeriod === 3.5, `gracePeriod ${FARMER.gracePeriod} s`);
  const ev0 = f.step(turkey, [], STEP);
  check('farmer gets suspicious on first sight ("?")', f.body.state === 'suspicious' && ev0 === 'spot', f.body.state);
  for (let i = 0; i < 70; i += 1) f.step(turkey, [], STEP);
  // The turkey is close (gap < lunge range), so he may already be winding
  // up a lunge: either way the suspicion window ended in active pursuit.
  check('farmer pursues after the suspicion window', f.body.state === FARMER_CHASE || f.body.state === 'telegraph', f.body.state);
  // A clean chase for the hide test: put him in chase, turkey far ahead.
  f.body.state = FARMER_CHASE;
  f.body.stateTime = 0;
  turkey.x = f.body.x + 300;
  turkey.hidden = false;
  for (let i = 0; i < 5; i += 1) f.step(turkey, [], STEP);
  check('farmer is chasing before the hide test', f.body.state === FARMER_CHASE, f.body.state);
  turkey.hidden = true;
  runSteps2(f, turkey);
  function runSteps2(farmer, t) {
    for (let i = 0; i < 10; i += 1) farmer.step(t, [{ x: 600, width: 92 }], STEP);
  }
  check('farmer searches when the turkey hides', f.body.state === FARMER_SEARCH, f.body.state);
  turkey.hidden = false;
  turkey.x = 500;
  let rechased = false;
  for (let i = 0; i < 60; i += 1) {
    f.step(turkey, [], STEP);
    if (f.body.state === FARMER_CHASE) { rechased = true; break; }
  }
  check('farmer chases again when the turkey reappears', rechased, f.body.state);
  // Lunge telegraph at close range: the farmer must announce it.
  turkey.x = f.body.x + 100;
  let sawTelegraph = false;
  for (let i = 0; i < 200; i += 1) {
    if (f.step(turkey, [], STEP) === 'telegraph') sawTelegraph = true;
  }
  check('farmer telegraphs a lunge up close (event)', sawTelegraph);
  // Opening ramp: the farmer runs slower while the run is young.
  const f2 = createFarmer();
  f2.reset();
  f2.body.cooldown = 0;
  f2.body.state = FARMER_CHASE;
  const t2 = { x: f2.body.x + 300, y: 640 - 58, width: 62, height: 58, hidden: false };
  const xSlow = f2.body.x;
  f2.step(t2, [], STEP, 0.65);
  const dxSlow = f2.body.x - xSlow;
  f2.body.state = FARMER_CHASE;
  const xFast = f2.body.x;
  f2.step(t2, [], STEP, 1);
  const dxFast = f2.body.x - xFast;
  check('opening ramp slows the farmer (0.65x < 1x)', dxSlow < dxFast, `${dxSlow.toFixed(2)} < ${dxFast.toFixed(2)} px/step`);
}

// --- world ---
{
  const w = createWorld(createRandom(7));
  w.reset();
  check('world resets with 3 lives', w.state.lives === 3);
  check('world resets with 3 haystacks', w.haystacks.length === 3);
  // Invulnerable for the measurement runs: a standing-still turkey would
  // otherwise be caught by the farmer/knives before the distance is read.
  w.player.body.invulnerable = 999;
  runSteps(w, 600, idle);
  check('distance grows over 10 s', w.state.distanceM > 100, `${w.state.distanceM.toFixed(1)} m`);
  check('score grows with distance', w.state.score > 0, `score ${w.state.score}`);
  check('knives spawn over time', w.items.some((i) => i.active));
  check('still stage 1 before 400 m', w.state.stage === 1);
  w.reset();
  w.player.body.invulnerable = 999;
  w.state.distanceM = 399;
  const ev = runSteps(w, 30, idle);
  check('stage 2 starts at 400 m', w.state.stage === 2 && (ev & EVENT_STAGE) !== 0, `stage ${w.state.stage}`);
  runSteps(w, 300, idle);
  check('ovens spawn in the kitchen', w.ovens.list.length > 0, `${w.ovens.list.length} ovens`);
  // Knife hit costs a life.
  w.reset();
  w.player.body.invulnerable = 0;
  const knife = w.items.find((i) => !i.active);
  knife.active = true;
  knife.kind = 0;
  knife.width = 34;
  knife.height = 52;
  knife.x = w.player.body.x + 5;
  knife.y = w.player.body.y;
  knife.speed = 0;
  knife.spin = 0;
  const livesBefore = w.state.lives;
  runSteps(w, 3, idle);
  check('knife hit costs one life', w.state.lives === livesBefore - 1, `${livesBefore} -> ${w.state.lives}`);
  check('hit grants invulnerability', w.player.body.invulnerable > 0);
  // Corn pickup adds bonus.
  w.reset();
  const corn = w.items.find((i) => !i.active);
  corn.active = true;
  corn.kind = 1;
  corn.width = 26;
  corn.height = 26;
  corn.x = w.player.body.x + 5;
  corn.y = w.player.body.y;
  corn.speed = 0;
  corn.spin = 0;
  const scoreBefore = w.state.score;
  runSteps(w, 3, idle);
  check('corn pickup adds 10 points', w.state.score >= scoreBefore + 10, `${scoreBefore} -> ${w.state.score}`);
  // 800 m no longer ends the run by itself: it starts the bell finale.
  w.reset();
  w.state.distanceM = 799;
  const evBell = runSteps(w, 10, idle); // 0.2 m/step: the bell enters at step 5.
  check('800 m starts the bell finale (not over yet)', w.state.bell === true && w.state.over === false && w.state.bannerText === 'RING THE BELL!', `bell ${w.state.bell}, over ${w.state.over}`);
  check('bell finale puts the turkey at the bell', w.player.body.x === 700 && w.state.bellX === 760, `turkey x ${w.player.body.x}, bellX ${w.state.bellX}`);
  check('bell finale clears the knives', w.items.every((i) => !i.active), `${w.items.filter((i) => i.active).length} active`);
  check('bell finale walks the farmer in from behind', w.farmer.body.x > 210 && w.farmer.body.x < 280 && w.farmer.body.state === FARMER_CHASE, `farmer x ${w.farmer.body.x.toFixed(1)}, ${w.farmer.body.state}`);
  // Holding the ring fills it: 3 s of holding pardons the turkey.
  const ringInput = { move: 0, jump: false, dash: false, hide: false, ring: true };
  const ev2 = runSteps(w, 200, ringInput);
  check('holding the ring for 3 s pardons the turkey', w.state.over === true && w.state.escaped === true && (ev2 & EVENT_ESCAPED) !== 0 && (ev2 & EVENT_OVER) !== 0, `over ${w.state.over}, escaped ${w.state.escaped}`);
  check('the farmer takes off his hat for the pardon', w.farmer.body.state === 'pardon', w.farmer.body.state);
  // Three hits end the run caught.
  w.reset();
  for (let h = 0; h < 3; h += 1) {
    w.player.body.invulnerable = 0;
    const k = w.items.find((i) => !i.active) || w.items[0];
    k.active = true;
    k.kind = 0;
    k.width = 34;
    k.height = 52;
    k.x = w.player.body.x + 5;
    k.y = w.player.body.y;
    k.speed = 0;
    k.spin = 0;
    runSteps(w, 3, idle);
  }
  check('three hits end the run caught', w.state.over && !w.state.escaped && w.state.lives === 0);
  // Hidden turkey takes no knife hit.
  w.reset();
  w.player.body.invulnerable = 0;
  w.player.body.x = w.haystacks[0].x + 10;
  const k2 = w.items.find((i) => !i.active);
  k2.active = true;
  k2.kind = 0;
  k2.width = 34;
  k2.height = 52;
  k2.x = w.player.body.x + 5;
  k2.y = w.player.body.y;
  k2.speed = 0;
  k2.spin = 0;
  const livesBeforeHide = w.state.lives;
  for (let i = 0; i < 3; i += 1) w.step({ move: 0, jump: false, dash: false, hide: true }, STEP);
  check('hidden turkey takes no hit', w.state.lives === livesBeforeHide, `lives ${w.state.lives}`);
}

// --- v2: fairness, combo, telegraph ---
{
  // An idle turkey (no input at all) must survive far longer than v1's ~9 s.
  const w = createWorld(createRandom(7));
  w.reset();
  let steps = 0;
  while (!w.state.over && steps < 30 * 60) {
    w.step(idle, STEP);
    steps += 1;
  }
  const survivedS = steps / 60;
  check('idle turkey survives at least 14 s (v1: ~9 s)', survivedS >= 14, `${survivedS.toFixed(1)} s idle`);

  // Corn combo: first pickup x1, second inside the window x2, expiry resets.
  const w2 = createWorld(createRandom(11));
  w2.reset();
  w2.farmer.body.cooldown = 999; // Freeze the farmer: this test is about corn.
  function placeCornAt(world) {
    const c = world.items.find((i) => !i.active);
    c.active = true;
    c.kind = 1;
    c.width = 26;
    c.height = 26;
    c.x = world.player.body.x + 5;
    c.y = world.player.body.y;
    c.speed = 0;
    c.spin = 0;
  }
  placeCornAt(w2);
  runSteps(w2, 3, idle);
  check('first corn: combo x1, bonus +10', w2.state.combo === 1 && w2.state.bonus === 10, `combo ${w2.state.combo}, bonus ${w2.state.bonus}`);
  placeCornAt(w2);
  const evCombo = runSteps(w2, 3, idle);
  check('second corn inside window: combo x2, bonus +20 (total 30)', w2.state.combo === 2 && w2.state.bonus === 30 && (evCombo & EVENT_COMBO) !== 0, `combo ${w2.state.combo}, bonus ${w2.state.bonus}`);
  w2.player.body.invulnerable = 999; // Knives cannot hit during the wait.
  runSteps(w2, 180, idle); // 3 s > combo window 2.5 s.
  check('combo expires after the window', w2.state.combo === 0, `combo ${w2.state.combo}`);
  // A hit breaks the chain.
  w2.player.body.invulnerable = 0;
  placeCornAt(w2);
  runSteps(w2, 3, idle);
  check('combo restarts after expiry', w2.state.combo === 1 && w2.state.bonus === 40, `combo ${w2.state.combo}, bonus ${w2.state.bonus}`);
  const k = w2.items.find((i) => !i.active);
  k.active = true;
  k.kind = 0;
  k.width = 34;
  k.height = 52;
  k.x = w2.player.body.x + 5;
  k.y = w2.player.body.y;
  k.speed = 0;
  k.spin = 0;
  runSteps(w2, 3, idle);
  check('a hit breaks the combo', w2.state.combo === 0 && w2.state.lives === 2, `combo ${w2.state.combo}, lives ${w2.state.lives}`);

  // Telegraph event reaches the world: the renderer can warn the player.
  const w3 = createWorld(createRandom(3));
  w3.reset();
  w3.farmer.body.cooldown = 0;
  w3.player.body.x = w3.farmer.body.x + 200;
  let sawTelegraphEvent = false;
  for (let i = 0; i < 600 && !sawTelegraphEvent; i += 1) {
    const ev = w3.step(idle, STEP);
    if ((ev & EVENT_TELEGRAPH) !== 0) sawTelegraphEvent = true;
  }
  check('world emits EVENT_TELEGRAPH before a lunge', sawTelegraphEvent);
}

// --- v2: the Pardon Bell finale + search give-up ---
{
  const ringInput = { move: 0, jump: false, dash: false, hide: false, ring: true };
  const w = createWorld(createRandom(5));
  w.reset();
  w.state.distanceM = 799;
  const evBell = runSteps(w, 10, idle); // 0.2 m/step: the bell enters at step 5.
  check('bell entry emits EVENT_BELL', (evBell & EVENT_BELL) !== 0);
  // The ring fills while held, drains slowly when released.
  runSteps(w, 60, ringInput); // 1 s of holding.
  const progressHeld = w.state.bellProgress;
  check('ring fills while held (~1/3 after 1 s)', progressHeld > 0.3 && progressHeld < 0.37, progressHeld.toFixed(3));
  runSteps(w, 60, idle); // 1 s released.
  check('ring drains slowly when released', w.state.bellProgress < progressHeld && w.state.bellProgress > 0.1, w.state.bellProgress.toFixed(3));
  // The farmer keeps walking in during the finale (he does not sprint).
  const farmerXBefore = w.farmer.body.x;
  runSteps(w, 60, idle);
  check('farmer walks in during the finale', w.farmer.body.x > farmerXBefore, `${farmerXBefore.toFixed(1)} -> ${w.farmer.body.x.toFixed(1)}`);
  // No knife spawns during the finale.
  const knivesBefore = w.items.filter((i) => i.active && i.kind === 0).length;
  runSteps(w, 300, idle);
  const knivesAfter = w.items.filter((i) => i.active && i.kind === 0).length;
  check('no knives spawn during the finale', knivesBefore === 0 && knivesAfter === 0, `${knivesBefore} -> ${knivesAfter}`);
  // A hit at the bell resets the ring — but the bell phase survives.
  const w2 = createWorld(createRandom(9));
  w2.reset();
  w2.state.distanceM = 799;
  runSteps(w2, 10, idle); // The bell enters at step 5.
  runSteps(w2, 90, ringInput); // 1.5 s of holding: progress ~0.5.
  check('ring halfway after 1.5 s', w2.state.bellProgress > 0.45 && w2.state.bellProgress < 0.55, w2.state.bellProgress.toFixed(3));
  w2.farmer.body.x = w2.player.body.x - 10; // The farmer catches up.
  w2.farmer.body.state = FARMER_CHASE;
  w2.farmer.body.cooldown = 0;
  w2.player.body.invulnerable = 0;
  runSteps(w2, 3, idle);
  check('a hit at the bell resets the ring, not the run', w2.state.bellProgress === 0 && w2.state.bell === true && w2.state.over === false && w2.state.lives === 2, `progress ${w2.state.bellProgress}, bell ${w2.state.bell}, over ${w2.state.over}, lives ${w2.state.lives}`);
  check('after a hit at the bell the farmer walks back in', w2.farmer.body.state === FARMER_CHASE && w2.farmer.body.x < w2.player.body.x, `farmer ${w2.farmer.body.state} at ${w2.farmer.body.x.toFixed(1)}`);
  // The finale is winnable even after a hit: hold again and it pardons.
  runSteps(w2, 200, ringInput);
  check('the bell pardons after a retry', w2.state.over === true && w2.state.escaped === true, `over ${w2.state.over}, escaped ${w2.state.escaped}`);

  // Search give-up by the clock: the farmer goes back to patrol after
  // 2 s even when the haystack he walks to keeps scrolling away.
  const f = createFarmer();
  f.reset();
  f.body.cooldown = 0;
  const t = { x: 400, y: 640 - 58, width: 62, height: 58, hidden: false };
  f.step(t, [], STEP); // Spot -> suspicious.
  for (let i = 0; i < 70; i += 1) f.step(t, [], STEP); // Pursuit (chase or telegraph).
  // A clean chase for the hide test: turkey far ahead, out of lunge range.
  f.body.state = FARMER_CHASE;
  f.body.stateTime = 0;
  t.x = f.body.x + 300;
  t.hidden = false;
  for (let i = 0; i < 5; i += 1) f.step(t, [], STEP);
  t.hidden = true;
  // A haystack far ahead, scrolling away: he can never reach it.
  const farHay = [{ x: 1200, width: 92 }];
  for (let i = 0; i < 10; i += 1) f.step(t, farHay, STEP);
  check('farmer searches for the hidden turkey', f.body.state === FARMER_SEARCH, f.body.state);
  for (let i = 0; i < 130; i += 1) f.step(t, farHay, STEP); // 2.2 s more.
  check('farmer gives up searching by the clock (2 s)', f.body.state === FARMER_PATROL, f.body.state);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
