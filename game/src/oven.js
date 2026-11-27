// The ovens: the kitchen stage's wall of fire. An oven sits on the ground;
// the turkey must jump over it, never run through it. Pure state, no
// drawing, no browser.

import { FIELD, OVEN } from './config.js';

export function createOvens() {
  const list = [];

  function reset() {
    list.length = 0;
  }

  /** Spawn one oven just off the right edge, at the kitchen floor. */
  function spawn(x) {
    list.push({
      x,
      y: FIELD.groundY - OVEN.height,
      width: OVEN.width,
      height: OVEN.height,
      /** Flame flicker phase; the renderer reads it. */
      flicker: Math.random() * Math.PI * 2,
    });
  }

  /** Move every oven left with the scroll; drop the ones off-screen. */
  function step(scroll, dt) {
    for (const oven of list) {
      oven.x -= scroll * dt;
      oven.flicker += dt * 9;
    }
    for (let i = list.length - 1; i >= 0; i -= 1) {
      if (list[i].x + list[i].width < -40) list.splice(i, 1);
    }
  }

  return { list, reset, spawn, step };
}
