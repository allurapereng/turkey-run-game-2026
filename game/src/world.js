// The world's rules and state, with no drawing and no browser in it: the
// turkey, the farmer, falling knives, corn, haystacks and ovens, spawning,
// collisions, score, lives and the two stages. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react
// (sounds, particles, shake) without the world knowing about screens.
// Nothing here allocates after createWorld returns.

import {
  BELL,
  CORN,
  ESCAPE_M,
  FARMER,
  FIELD,
  HAY,
  KNIFE,
  LIVES,
  OVEN,
  PLAYER,
  STAGE_SPLIT_M,
} from './config.js';
import { createPlayer } from './player.js';
import { createFarmer, FARMER_CHASE, FARMER_PARDON } from './farmer.js';
import { createOvens } from './oven.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_OVER = 4;
export const EVENT_ESCAPED = 8;
export const EVENT_STAGE = 16;
export const EVENT_SPOT = 32;
export const EVENT_LUNGE = 64;
export const EVENT_DODGE = 128;
export const EVENT_JUMP = 256;
export const EVENT_TELEGRAPH = 512;
export const EVENT_COMBO = 1024;
export const EVENT_BELL = 2048;

const POOL_SIZE = 48;

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export function createWorld(random) {
  const player = createPlayer();
  const farmer = createFarmer();
  const ovens = createOvens();
  const items = [];
  for (let i = 0; i < POOL_SIZE; i += 1) {
    items.push({ active: false, kind: 0, x: 0, y: 0, width: 0, height: 0, speed: 0, spin: 0 });
  }
  // kind 0 = knife, kind 1 = corn.
  const haystacks = [];
  const state = {
    score: 0,
    /** Bonus points (corn, dodges) kept apart from distance points. */
    bonus: 0,
    /** Corn combo: chain pickups inside the window to multiply them. */
    combo: 0,
    comboTimer: 0,
    lives: LIVES,
    distanceM: 0,
    stage: 1,
    level: 1,
    elapsed: 0,
    knifeTimer: KNIFE.firstDelay,
    cornTimer: CORN.interval,
    ovenTimer: 1.6,
    hayTimer: 3.0,
    over: false,
    escaped: false,
    banner: 0,
    bannerText: '',
    shake: 0,
    flash: 0,
    /** The Pardon Bell finale: true once the turkey reaches 800 m. */
    bell: false,
    /** Ring progress 0..1: hold the button in the bell zone to fill it. */
    bellProgress: 0,
    /** True while the ring is actually filling this step (renderer cue). */
    bellRinging: false,
    /** Seconds spent in the bell phase. */
    bellTime: 0,
    /** Screen x of the bell (set when the phase starts). */
    bellX: 0,
  };

  function freeItem() {
    for (const item of items) if (!item.active) return item;
    return null;
  }

  function reset() {
    player.reset();
    farmer.reset();
    ovens.reset();
    for (const item of items) item.active = false;
    haystacks.length = 0;
    // Three haystacks to hide in, spread across the farmyard.
    for (let i = 0; i < HAY.count; i += 1) {
      haystacks.push({ x: 620 + i * 330, y: FIELD.groundY - HAY.height, width: HAY.width, height: HAY.height });
    }
    state.score = 0;
    state.bonus = 0;
    state.combo = 0;
    state.comboTimer = 0;
    state.lives = LIVES;
    state.distanceM = 0;
    state.stage = 1;
    state.level = 1;
    state.elapsed = 0;
    state.knifeTimer = KNIFE.firstDelay;
    state.cornTimer = CORN.interval;
    state.ovenTimer = 1.6;
    state.hayTimer = 3.0;
    state.over = false;
    state.escaped = false;
    state.banner = 0;
    state.bannerText = '';
    state.shake = 0;
    state.flash = 0;
    state.bell = false;
    state.bellProgress = 0;
    state.bellRinging = false;
    state.bellTime = 0;
    state.bellX = 0;
  }

  function scrollSpeed() {
    return PLAYER.scrollSpeed + PLAYER.scrollPerStage * (state.stage - 1) + 12 * (state.level - 1);
  }

  function spawnKnife() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = 0;
    item.width = KNIFE.width;
    item.height = KNIFE.height;
    item.x = player.body.x - 60 + random() * 760;
    item.x = Math.max(120, Math.min(FIELD.width - 60, item.x));
    item.y = -item.height;
    item.speed = KNIFE.fallSpeed + KNIFE.fallPerLevel * (state.level - 1) + random() * 90;
    item.spin = (random() - 0.5) * 1.6;
  }

  function spawnCorn() {
    const item = freeItem();
    if (item === null) return;
    item.active = true;
    item.kind = 1;
    item.width = CORN.size;
    item.height = CORN.size;
    // Corn floats in a little arc the turkey can jump for.
    item.x = FIELD.width + 40;
    item.y = FIELD.groundY - 150 - random() * 130;
    item.speed = 0;
    item.spin = 0;
  }

  function hitTurkey() {
    if (player.body.invulnerable > 0 || state.over) return;
    state.lives -= 1;
    // A hit breaks the corn combo chain.
    state.combo = 0;
    state.comboTimer = 0;
    // A hit at the bell breaks the ring too — but the bell stays put, so
    // the player retries the ring, never the whole run.
    if (state.bell) state.bellProgress = 0;
    player.body.invulnerable = PLAYER.invulnerable;
    state.shake = 0.45;
    state.flash = 0.35;
    // Knocked forward, away from the danger.
    player.body.x = Math.min(FIELD.width - 340, player.body.x + 70);
    if (state.lives <= 0) {
      state.lives = 0;
      state.over = true;
      state.escaped = false;
    }
  }

  /**
   * The finale starts: the scroll stops at 800 m, the turkey stands at the
   * bell, the knives and ovens clear out, and the farmer walks in from
   * behind. The run is not over — the turkey still has to ring the bell.
   */
  function enterBell() {
    const p = player.body;
    state.bell = true;
    state.bellProgress = 0;
    state.bellRinging = false;
    state.bellTime = 0;
    state.bellX = 760;
    // The turkey arrives at the bell, on the ground, facing the finale.
    p.x = 700;
    p.y = FIELD.groundY - p.height;
    p.vy = 0;
    p.onGround = true;
    p.hidden = false;
    p.dashTime = 0;
    // The finale is only about the farmer and the bell: clear the hazards.
    for (const item of items) item.active = false;
    state.knifeTimer = 999;
    state.cornTimer = 999;
    state.ovenTimer = 999;
    ovens.reset();
    // The farmer walks in from behind, winded — he does not sprint.
    farmer.reset();
    farmer.body.x = Math.max(10, p.x - BELL.farmerStartGap);
    farmer.body.state = FARMER_CHASE;
    farmer.body.stateTime = 0;
    farmer.body.cooldown = 0;
    farmer.body.suspicious = false;
    state.banner = 2.5;
    state.bannerText = 'RING THE BELL!';
  }

  /**
   * One fixed step. `input` carries this step's moves (move -1/0/1,
   * jump/dash/hide booleans, ring = the bell button held). Returns the
   * event flags for this step.
   */
  function step(input, dt) {
    if (state.over) return 0;
    let events = 0;
    state.elapsed += dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.flash > 0) state.flash -= dt;

    const p = player.body;
    // At the bell the scroll stops: the turkey stands, the farmer walks in.
    const scroll = state.bell ? 0 : scrollSpeed();
    state.distanceM += (scroll * dt) / 22;
    // Score is distance points plus the bonuses collected along the way.
    state.score = Math.floor(state.distanceM * 10) + state.bonus;
    state.level = Math.min(12, Math.floor(state.distanceM / 200) + 1);
    // The combo chain ticks down; when it runs out the chain breaks.
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 0;
    }

    // The turkey can hide only while overlapping a haystack.
    let canHide = false;
    for (const hay of haystacks) {
      if (overlaps(p, hay)) {
        canHide = true;
        break;
      }
    }
    const jumpEvent = player.step(input.move, input.jump, input.dash, input.hide, canHide, dt);
    if (jumpEvent === 'jump') events |= EVENT_JUMP;
    // A hidden turkey rides its haystack as the farmyard scrolls past, so
    // the hide lasts instead of ending the moment the hay moves on.
    if (p.hidden) p.x -= scroll * dt;

    // Stage change: the farmyard ends, the kitchen begins.
    if (state.stage === 1 && state.distanceM >= STAGE_SPLIT_M) {
      state.stage = 2;
      state.banner = 2.2;
      state.bannerText = 'INTO THE KITCHEN!';
      events |= EVENT_STAGE;
    }
    // 800 m is not the end any more: it is the bell. The run ends only
    // when the bell is rung (see below).
    if (!state.bell && state.distanceM >= ESCAPE_M) {
      enterBell();
      events |= EVENT_BELL;
    }

    // The ring: hold the button, on the ground, close to the bell. The
    // progress drains slowly when the button is released, so a fumbled
    // hold costs a little, never everything.
    if (state.bell && !state.over) {
      state.bellTime += dt;
      const inZone = Math.abs(p.x + p.width / 2 - state.bellX) < BELL.zoneRadius;
      state.bellRinging = inZone && !!input.ring && p.onGround;
      if (state.bellRinging) {
        state.bellProgress += dt / BELL.ringTime;
        if (state.bellProgress >= 1) {
          state.bellProgress = 1;
          // The pardon: he stops, takes off his hat, and lets the turkey go.
          farmer.body.state = FARMER_PARDON;
          state.over = true;
          state.escaped = true;
          events |= EVENT_ESCAPED | EVENT_OVER;
          return events;
        }
      } else {
        state.bellProgress = Math.max(0, state.bellProgress - (dt / BELL.ringTime) * BELL.drainRate);
      }
    }

    // The farmer is slower while the run is young: 65% at the start,
    // ramping to full speed over the opening seconds. At the bell he
    // walks in, he does not sprint.
    const speedMul = state.bell
      ? BELL.farmerSpeedMul
      : state.elapsed < FARMER.openingSeconds
        ? FARMER.openingSpeed + ((1 - FARMER.openingSpeed) * state.elapsed) / FARMER.openingSeconds
        : 1;
    const farmerEvent = farmer.step(p, state.stage === 1 ? haystacks : [], dt, speedMul);
    if (farmerEvent === 'spot') events |= EVENT_SPOT;
    if (farmerEvent === 'telegraph') events |= EVENT_TELEGRAPH;
    if (farmerEvent === 'lunge') events |= EVENT_LUNGE;
    // Safety net for the finale: if the turkey walked to the far edge and
    // the farmer fell back to patrol out of vision range, walk him back
    // into range instead of stranding him there.
    if (state.bell && farmer.body.state === 'patrol' && !p.hidden) {
      farmer.body.state = FARMER_CHASE;
      farmer.body.stateTime = 0;
      if (p.x - (farmer.body.x + farmer.body.width) > FARMER.visionRange) {
        farmer.body.x = p.x - FARMER.visionRange - farmer.body.width;
      }
    }

    // The farmer catches the turkey on body contact, unless the turkey is
    // jumping over him, hidden, or briefly invulnerable.
    const f = farmer.body;
    const turkeyLow = p.y + p.height > f.y + 34;
    if (turkeyLow && !p.hidden && p.invulnerable <= 0 && overlaps(p, f)) {
      hitTurkey();
      events |= EVENT_HIT;
      // The farmer is shoved far back to patrol after a catch, with a
      // grace period before he chases again (see farmer cooldown). At the
      // bell the finale resets instead: he walks back in from behind, and
      // the player retries the ring.
      farmer.reset();
      farmer.body.x = Math.max(10, p.x - 420);
      if (state.bell) {
        farmer.body.x = Math.max(10, p.x - BELL.farmerStartGap);
        farmer.body.state = FARMER_CHASE;
        farmer.body.stateTime = 0;
        farmer.body.cooldown = 0;
      }
    }

    // Spawning.
    state.knifeTimer -= dt;
    if (state.knifeTimer <= 0) {
      spawnKnife();
      const interval = Math.max(KNIFE.minInterval, KNIFE.interval * Math.pow(KNIFE.intervalScale, state.level - 1));
      state.knifeTimer = interval * (0.75 + random() * 0.5);
    }
    state.cornTimer -= dt;
    if (state.cornTimer <= 0) {
      spawnCorn();
      state.cornTimer = CORN.interval * (0.8 + random() * 0.5);
    }
    if (state.stage === 2) {
      state.ovenTimer -= dt;
      if (state.ovenTimer <= 0) {
        ovens.spawn(FIELD.width + 30);
        state.ovenTimer = (OVEN.gap / scroll) * (0.85 + random() * 0.4);
      }
    }

    // Falling knives and corn drift left with the scroll.
    for (const item of items) {
      if (!item.active) continue;
      if (item.kind === 0) {
        item.y += item.speed * dt;
        item.x -= scroll * 0.55 * dt;
        if (item.y > FIELD.groundY - 8) {
          // It hit the dirt: gone, and the turkey dodged it if it fell close.
          item.active = false;
          if (Math.abs(item.x - p.x) < 190 && p.invulnerable <= 0) {
            state.bonus += KNIFE.dodgePoints;
            events |= EVENT_DODGE;
          }
        }
      } else {
        item.x -= scroll * dt;
        if (item.x < -40) item.active = false;
      }
      // Corn pickup: chains into a combo — each pickup inside the window
      // raises the multiplier (x2, x3, … up to x5) and refreshes the timer.
      if (item.active && item.kind === 1 && !p.hidden && p.invulnerable <= 0 && overlaps(p, item)) {
        item.active = false;
        state.combo = Math.min(state.combo + 1, CORN.comboMax);
        state.comboTimer = CORN.comboWindow;
        state.bonus += CORN.points * state.combo;
        events |= EVENT_CORN;
        if (state.combo >= 2) events |= EVENT_COMBO;
      }
      // Knife hit.
      if (item.active && item.kind === 0 && !p.hidden && p.invulnerable <= 0 && overlaps(p, item)) {
        item.active = false;
        hitTurkey();
        events |= EVENT_HIT;
      }
    }

    // Ovens move with the scroll; touching one on the ground hurts.
    ovens.step(scroll, dt);
    for (const oven of ovens.list) {
      const turkeyLowEnough = p.y + p.height > oven.y + 26;
      if (turkeyLowEnough && !p.hidden && p.invulnerable <= 0 && overlaps(p, oven)) {
        hitTurkey();
        events |= EVENT_HIT;
      }
    }

    // Haystacks scroll away with the farmyard; none in the kitchen.
    for (const hay of haystacks) hay.x -= scroll * dt;
    for (let i = haystacks.length - 1; i >= 0; i -= 1) {
      if (haystacks[i].x + haystacks[i].width < -60) haystacks.splice(i, 1);
    }
    // Keep haystacks coming in the farmyard so hiding stays possible.
    if (state.stage === 1) {
      state.hayTimer -= dt;
      if (state.hayTimer <= 0 && haystacks.length < HAY.count) {
        haystacks.push({ x: FIELD.width + 60, y: FIELD.groundY - HAY.height, width: HAY.width, height: HAY.height });
        state.hayTimer = 4.5;
      }
    }

    if (state.over) events |= EVENT_OVER;
    return events;
  }

  return {
    state,
    player,
    farmer,
    ovens,
    items,
    haystacks,
    reset,
    step,
    scrollSpeed,
  };
}
