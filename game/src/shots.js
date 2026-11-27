// Deterministic screenshot staging: each named shot builds one exact scene
// from the world's own state (never a pasted image), so the screenshots are
// real renders of the game's code and repeatable from a seed.

import { FIELD, LIVES } from './config.js';
import { FARMER_CHASE, FARMER_PARDON, FARMER_TELEGRAPH } from './farmer.js';

function placeKnife(world, x, y, speed = 330) {
  const item = world.items.find((i) => !i.active);
  if (!item) return;
  item.active = true;
  item.kind = 0;
  item.width = 34;
  item.height = 52;
  item.x = x;
  item.y = y;
  item.speed = speed;
  item.spin = 0.2;
}

function placeCorn(world, x, y) {
  const item = world.items.find((i) => !i.active);
  if (!item) return;
  item.active = true;
  item.kind = 1;
  item.width = 26;
  item.height = 26;
  item.x = x;
  item.y = y;
  item.speed = 0;
  item.spin = 0;
}

/**
 * Stage one named scene. `screen` is set by the caller afterwards.
 * Returns the screen the shot belongs to.
 */
export function stageShot(name, world) {
  const s = world.state;
  const p = world.player.body;
  const f = world.farmer.body;
  world.reset();

  if (name === 'start') {
    // Title screen: the title renderer draws its own scene.
    s.score = 0;
    return 'title';
  }

  if (name === 'play-farm') {
    s.distanceM = 312;
    s.score = 1240;
    s.bonus = 0;
    s.lives = 3;
    s.level = 2;
    s.stage = 1;
    // The turkey mid-dash, feathers flying, over a falling knife.
    p.x = 470;
    p.y = FIELD.groundY - 58 - 96;
    p.vy = -220;
    p.onGround = false;
    p.runPhase = 1.2;
    p.dashTime = 0.2;
    // The farmer right behind, winding up a lunge: big "!", lunge line,
    // red frame — the chase sells itself in one second.
    f.x = 300;
    f.state = FARMER_TELEGRAPH;
    f.stateTime = 0.4;
    f.runPhase = 2.4;
    placeKnife(world, 520, 300);
    placeKnife(world, 880, 120);
    placeKnife(world, 1080, 260);
    placeCorn(world, 640, 430);
    placeCorn(world, 700, 400);
    placeCorn(world, 760, 430);
    placeCorn(world, 820, 460);
    placeCorn(world, 880, 430);
    return 'play';
  }

  if (name === 'play-kitchen') {
    s.distanceM = 640;
    s.score = 2890;
    s.bonus = 0;
    s.lives = 2;
    s.level = 4;
    s.stage = 2;
    s.banner = 0;
    // No hay in the kitchen: the farmyard haystacks scrolled away at 400 m.
    world.haystacks.length = 0;
    // The turkey jumping clean over the first blazing oven (oven at 700).
    p.x = 730;
    p.y = FIELD.groundY - 58 - 170;
    p.vy = -180;
    p.onGround = false;
    p.runPhase = 2.1;
    // The farmer chasing behind, oven ahead.
    f.x = 330;
    f.state = FARMER_CHASE;
    f.stateTime = 0.4;
    f.runPhase = 3.1;
    world.ovens.spawn(700);
    world.ovens.list[0].x = 700;
    world.ovens.spawn(1120);
    world.ovens.list[1].x = 1120;
    placeKnife(world, 950, 180);
    placeKnife(world, 420, 90);
    placeCorn(world, 820, 380);
    return 'play';
  }

  if (name === 'end') {
    // The pardon ceremony, frozen mid-celebration: the turkey under the
    // golden bell, the farmer hat-off beside it, confetti in the air.
    s.distanceM = 800;
    s.score = 4120;
    s.bonus = 0;
    s.lives = 3;
    s.level = 5;
    s.stage = 2;
    s.over = true;
    s.escaped = true;
    s.bell = true;
    s.bellProgress = 1;
    s.bellRinging = true;
    s.bellX = 760;
    // No hay in the kitchen here either.
    world.haystacks.length = 0;
    p.x = 700;
    p.y = FIELD.groundY - 58;
    p.vy = 0;
    p.onGround = true;
    p.runPhase = 2.0;
    f.x = 300;
    f.state = FARMER_PARDON;
    f.stateTime = 1.2;
    return 'over';
  }

  if (name === 'caught') {
    // Not shipped as a screenshot; used by the playtest to check the
    // caught end screen.
    s.distanceM = 233;
    s.score = 980;
    s.bonus = 0;
    s.lives = 0;
    s.level = 2;
    s.stage = 1;
    s.over = true;
    s.escaped = false;
    f.x = p.x - 70;
    return 'over';
  }

  return 'title';
}

export const SHOT_NAMES = ['start', 'play-farm', 'play-kitchen', 'end'];
export { LIVES };
