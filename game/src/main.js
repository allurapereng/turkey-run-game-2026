// Pardon Run: a turkey escapes becoming Thanksgiving dinner.
// One loop, fixed 1/60 s steps (several in a slow frame, none in a fast
// one); the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the falling pattern. ?shot=start|play-farm|play-kitchen|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BELL,
  EVENT_COMBO,
  EVENT_CORN,
  EVENT_DODGE,
  EVENT_ESCAPED,
  EVENT_HIT,
  EVENT_JUMP,
  EVENT_LUNGE,
  EVENT_OVER,
  EVENT_SPOT,
  EVENT_STAGE,
  EVENT_TELEGRAPH,
  createWorld,
} from './world.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();
const particles = [];

let screen = SCREEN_TITLE;
let best = readBest();
let time = 0;
let scrollX = 0;
let last = performance.now();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts one visit.
  }
}

function announce(text) {
  status.textContent = text;
}

function burst(x, y, color, count, speed, shape = 'dot') {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const v = speed * (0.4 + Math.random() * 0.6);
    particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 60,
      life: 0.5 + Math.random() * 0.4,
      maxLife: 0.9,
      color,
      size: 2 + Math.random() * 4,
      shape,
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 6,
    });
  }
}

function stepParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const pt = particles[i];
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 420 * dt;
    pt.angle = (pt.angle || 0) + (pt.spin || 0) * dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }
}

function confetti(x, y) {
  // The pardon ceremony: coloured paper, slow and floaty, from the bell.
  const colors = ['#F2C94C', '#E5534B', '#7AC74F', '#5B8DEF', '#FF8FAB'];
  for (let i = 0; i < 46; i += 1) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
    const v = 120 + Math.random() * 260;
    particles.push({
      x: x + (Math.random() - 0.5) * 30, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 1.2 + Math.random() * 1.1,
      maxLife: 2.3,
      color: colors[i % colors.length],
      size: 3 + Math.random() * 4,
      shape: 'rect',
      angle: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 10,
    });
  }
}

function handleEvents(events) {
  const p = world.player.body;
  if (events & EVENT_JUMP) {
    audio.jump();
    burst(p.x + 30, p.y + 56, '#C89B6A', 6, 90);
  }
  if (events & EVENT_CORN) {
    audio.corn();
    burst(p.x + 30, p.y + 20, '#F2C94C', 8, 120);
  }
  if (events & EVENT_COMBO) {
    audio.combo(world.state.combo);
    burst(p.x + 30, p.y + 20, '#FFB703', 10, 160);
    announce(`Corn combo x${world.state.combo}!`);
  }
  if (events & EVENT_DODGE) {
    // A near miss: a few feathers, no sound, keeps the pace.
    burst(p.x + 30, p.y + 10, '#E8A33C', 3, 70, 'feather');
  }
  if (events & EVENT_SPOT) {
    audio.spot();
    announce('The farmer spotted you — run!');
  }
  if (events & EVENT_TELEGRAPH) {
    // The lunge wind-up: alarm + warning, so nobody can miss it.
    audio.warn();
    announce('He is about to lunge — jump or dash away!');
  }
  if (events & EVENT_LUNGE) {
    audio.thud();
  }
  if (events & EVENT_HIT) {
    audio.thud();
    audio.gobble();
    burst(p.x + 30, p.y + 20, '#E8A33C', 16, 220, 'feather');
    burst(p.x + 30, p.y + 20, '#8A5230', 8, 160, 'feather');
    announce(`Ouch! ${world.state.lives} ${world.state.lives === 1 ? 'life' : 'lives'} left.`);
  }
  if (events & EVENT_STAGE) {
    audio.stage();
    audio.hiss();
    announce('Into the kitchen! Jump the ovens!');
  }
  if (events & EVENT_BELL) {
    audio.bell();
    announce('Ring the pardon bell — hold SPACE!');
  }
  if (events & EVENT_ESCAPED) {
    audio.fanfare();
    audio.toll();
    confetti(world.state.bellX, 200);
    confetti(world.player.body.x + 30, 260);
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Pardoned! You escaped with ${world.state.score} points.`);
  }
  if (events & EVENT_OVER && !world.state.escaped) {
    audio.sting();
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce('Caught! Dinner is served.');
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(canvas.clientWidth * dpr);
  canvas.height = Math.floor(canvas.clientHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function runShot(name) {
  screen = stageShot(name, world);
  if (name === 'play-farm') {
    // The cover scene gets its dust and feathers too: the chase reads
    // even before anything moves.
    const p = world.player.body;
    burst(p.x + 10, p.y + 50, '#C89B6A', 8, 90);
    burst(p.x + 30, p.y + 10, '#E8A33C', 4, 120, 'feather');
  }
  if (name === 'end') {
    // The pardon ceremony, frozen mid-celebration: confetti over the bell.
    confetti(world.state.bellX || 760, 200);
    confetti(world.player.body.x + 30, 280);
  }
  let painted = 0;
  function paint() {
    renderer.draw({ world, screen, best, time: 1.2, particles, scrollX: 240 });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;
  time += dt;

  if (input.mutePressed()) {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }

  if (screen === SCREEN_TITLE) {
    scrollX += dt * 30;
    if (input.startPressed()) {
      audio.unlock();
      audio.gobble();
      world.reset();
      screen = SCREEN_PLAY;
      announce('Run! Dodge the knives, jump the ovens, hide in the hay.');
    }
  } else if (screen === SCREEN_PLAY) {
    // Edge presses belong to the first sub-step only; held keys every step.
    const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const jump = input.jumpPressed();
    const dash = input.dashPressed();
    const hide = input.hiding;
    const ring = input.ring;
    if (dash) {
      // Dash streak: a burst of dust and feathers behind the turkey.
      const p = world.player.body;
      burst(p.x + 10, p.y + 40, '#C89B6A', 10, 140);
      burst(p.x + 20, p.y + 20, '#E8A33C', 5, 180);
    }
    let steps = Math.floor(dt / STEP);
    if (steps < 1) steps = 1;
    for (let i = 0; i < steps; i += 1) {
      const events = world.step(
        { move, jump: i === 0 ? jump : false, dash: i === 0 ? dash : false, hide, ring },
        STEP,
      );
      handleEvents(events);
      // At the bell the world stands still: the backdrop freezes with it.
      if (!world.state.bell) scrollX += world.scrollSpeed() * STEP;
      stepParticles(STEP);
      // Dust while the turkey runs on the ground.
      const p = world.player.body;
      if (p.onGround && !p.hidden && Math.random() < 0.25) {
        particles.push({
          x: p.x + 10, y: p.y + 56,
          vx: -40 - Math.random() * 40, vy: -20 - Math.random() * 30,
          life: 0.4, maxLife: 0.4, color: '#C89B6A', size: 2 + Math.random() * 3,
          shape: 'dot', angle: 0, spin: 0,
        });
      }
      if (world.state.over) {
        screen = SCREEN_OVER;
        break;
      }
    }
    if (input.pausePressed()) screen = SCREEN_PAUSED;
  } else if (screen === SCREEN_PAUSED) {
    if (input.pausePressed() || input.startPressed()) screen = SCREEN_PLAY;
  } else if (screen === SCREEN_OVER) {
    // Confetti keeps falling on the end screen: the ceremony stays alive.
    stepParticles(dt);
    if (input.restartPressed()) {
      audio.gobble();
      world.reset();
      screen = SCREEN_PLAY;
      announce('Run! Dodge the knives, jump the ovens, hide in the hay.');
    }
  }

  renderer.draw({ world, screen, best, time, particles, scrollX });
  input.endFrame();
  requestAnimationFrame(frame);
}

if (shot) {
  runShot(shot);
} else {
  requestAnimationFrame(frame);
}

// A small handle for the local playtest (and nothing else): it lets the
// test drive the world and read the screen. The game never reads it.
window.__pardonRun = {
  world,
  get screen() {
    return screen;
  },
  get best() {
    return best;
  },
};
