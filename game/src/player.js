// The turkey: runs, jumps, dashes and hides. Pure state and physics, no
// drawing and no browser in it, so the rules can be tested on their own.

import { FIELD, PLAYER } from './config.js';

export function createPlayer() {
  const body = {
    x: 320,
    y: FIELD.groundY - PLAYER.height,
    width: PLAYER.width,
    height: PLAYER.height,
    vy: 0,
    onGround: true,
    hidden: false,
    hiding: false,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    /** Seconds the turkey has been hidden without a break. */
    hiddenTime: 0,
    /** Run-cycle phase for the leg animation; the renderer reads it. */
    runPhase: 0,
    facing: 1,
  };

  function reset() {
    body.x = 320;
    body.y = FIELD.groundY - PLAYER.height;
    body.vy = 0;
    body.onGround = true;
    body.hidden = false;
    body.hiding = false;
    body.dashTime = 0;
    body.dashCooldown = 0;
    body.invulnerable = 0;
    body.hiddenTime = 0;
    body.runPhase = 0;
    body.facing = 1;
  }

  /**
   * One fixed step. `move` is -1/0/1 from the input, `wantJump`, `wantDash`
   * and `wantHide` are this step's presses. `canHide` is true when the
   * turkey overlaps a haystack. Returns 'jump' when a jump starts, else ''.
   */
  function step(move, wantJump, wantDash, wantHide, canHide, dt) {
    let event = '';
    if (body.invulnerable > 0) body.invulnerable -= dt;
    if (body.dashCooldown > 0) body.dashCooldown -= dt;

    // Hiding needs a haystack underfoot and the key held; anything else
    // (jumping, dashing, walking away) breaks the hide at once.
    const hidingNow = wantHide && canHide && body.onGround && body.dashTime <= 0;
    body.hiding = hidingNow;
    if (hidingNow) {
      body.hidden = true;
      body.hiddenTime += dt;
    } else {
      body.hidden = false;
      body.hiddenTime = 0;
    }

    const speed = PLAYER.walkSpeed * (body.dashTime > 0 ? 2.2 : 1);
    if (!body.hidden) {
      body.x += move * speed * dt;
      if (move !== 0) body.facing = move;
    }
    body.x = Math.max(90, Math.min(FIELD.width - 320, body.x));

    if (wantDash && body.dashCooldown <= 0 && !body.hidden && body.onGround) {
      body.dashTime = PLAYER.dashTime;
      body.dashCooldown = PLAYER.dashCooldown;
    }
    if (body.dashTime > 0) body.dashTime -= dt;

    if (wantJump && body.onGround && !body.hidden) {
      body.vy = PLAYER.jumpVelocity;
      body.onGround = false;
      event = 'jump';
    }
    if (!body.onGround) {
      body.vy += PLAYER.gravity * dt;
      body.y += body.vy * dt;
      if (body.y >= FIELD.groundY - PLAYER.height) {
        body.y = FIELD.groundY - PLAYER.height;
        body.vy = 0;
        body.onGround = true;
      }
    }

    if (body.onGround && !body.hidden) body.runPhase += dt * 11;
    return event;
  }

  return { body, reset, step };
}
