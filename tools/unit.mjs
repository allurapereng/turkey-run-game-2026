// Node logic tests for Pardon Run's pure rules (no browser needed):
// player physics, farmer AI states, world collisions, stage transitions.
// Run: node tools/unit.mjs
import { createWorld, EVENT_HIT, EVENT_STAGE, EVENT_ESCAPED, EVENT_OVER } from '../game/src/world.js';
import { createPlayer } from '../game/src/player.js';
import { createFarmer, FARMER_PATROL, FARMER_CHASE, FARMER_SEARCH } from '../game/src/farmer.js';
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

// --- farmer ---
{
  const f = createFarmer();
  const turkey = { x: 400, y: 640 - 58, width: 62, height: 58, hidden: false };
  f.reset();
  f.body.cooldown = 0; // Skip the start-of-run grace for this unit test.
  check('farmer starts patrolling', f.body.state === FARMER_PATROL);
  f.step(turkey, [], STEP);
  check('farmer chases a visible turkey in range', f.body.state === FARMER_CHASE);
  turkey.hidden = true;
  runSteps2(f, turkey);
  function runSteps2(farmer, t) {
    for (let i = 0; i < 10; i += 1) farmer.step(t, [{ x: 600, width: 92 }], STEP);
  }
  check('farmer searches when the turkey hides', f.body.state === FARMER_SEARCH, f.body.state);
  turkey.hidden = false;
  turkey.x = 500;
  for (let i = 0; i < 40; i += 1) f.step(turkey, [], STEP);
  check('farmer chases again when the turkey reappears', f.body.state === FARMER_CHASE, f.body.state);
  // Lunge telegraph at close range.
  turkey.x = f.body.x + 100;
  for (let i = 0; i < 30; i += 1) f.step(turkey, [], STEP);
  check('farmer telegraphs or lunges up close', f.body.state === 'telegraph' || f.body.state === 'lunge' || f.body.state === 'recover', f.body.state);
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
  // Escape at 800 m.
  w.reset();
  w.state.distanceM = 799;
  const ev2 = runSteps(w, 60, idle);
  check('800 m escapes the run', w.state.over && w.state.escaped && (ev2 & EVENT_ESCAPED) !== 0 && (ev2 & EVENT_OVER) !== 0);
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

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
