// The farmer: a three-state chaser with a telegraph. He patrols the left
// edge, chases when the turkey is close and visible, winds up and lunges
// when near, searches a haystack when the turkey vanishes, then patrols
// again. He also naps for a grace period after every (re)start, so the
// turkey always gets a head start. Pure state, no drawing, no browser:
// the rules can be tested on their own.

import { FARMER, FIELD } from './config.js';

export const FARMER_PATROL = 'patrol';
export const FARMER_CHASE = 'chase';
export const FARMER_TELEGRAPH = 'telegraph';
export const FARMER_LUNGE = 'lunge';
export const FARMER_RECOVER = 'recover';
export const FARMER_SEARCH = 'search';

export function createFarmer() {
  const body = {
    x: 60,
    y: FIELD.groundY - FARMER.height,
    width: FARMER.width,
    height: FARMER.height,
    state: FARMER_PATROL,
    stateTime: 0,
    direction: 1,
    /** Grace period after a (re)start: the farmer naps, the turkey runs. */
    cooldown: 2.0,
    /** The haystack the farmer walks to while searching, or null. */
    searchTarget: null,
    /** Run-cycle phase for the leg animation; the renderer reads it. */
    runPhase: 0,
    /** True while the farmer is visibly suspicious ("?"). */
    suspicious: false,
  };

  function reset() {
    body.x = 60;
    body.state = FARMER_PATROL;
    body.stateTime = 0;
    body.direction = 1;
    body.cooldown = 2.0;
    body.searchTarget = null;
    body.runPhase = 0;
    body.suspicious = false;
  }

  function go(next) {
    body.state = next;
    body.stateTime = 0;
  }

  function nearestHaystack(haystacks) {
    let best = null;
    let bestDist = Infinity;
    const mid = body.x + body.width / 2;
    for (const hay of haystacks) {
      const d = Math.abs(hay.x + hay.width / 2 - mid);
      if (d < bestDist) {
        bestDist = d;
        best = hay;
      }
    }
    return best;
  }

  function patrol(dt, canChase) {
    body.x += body.direction * FARMER.patrolSpeed * dt;
    body.runPhase += dt * 6;
    if (body.x <= 30) {
      body.x = 30;
      body.direction = 1;
    } else if (body.x >= 190) {
      body.x = 190;
      body.direction = -1;
    }
    return canChase ? 'spot' : '';
  }

  /**
   * One fixed step.
   * `turkey` is the player body; `haystacks` is the list of haystacks
   * (screen x + width); `dt` is the fixed step. Returns an event name:
   * 'spot' when the chase starts, 'lunge' when a lunge starts, '' otherwise.
   */
  function step(turkey, haystacks, dt) {
    let event = '';
    body.stateTime += dt;
    if (body.cooldown > 0) body.cooldown -= dt;
    const gap = turkey.x - (body.x + body.width);
    const turkeyVisible = !turkey.hidden;
    const inRange = turkeyVisible && gap >= -40 && gap <= FARMER.visionRange;
    const mayChase = inRange && body.cooldown <= 0;

    if (body.state === FARMER_PATROL) {
      event = patrol(dt, mayChase);
      if (event === 'spot') go(FARMER_CHASE);
    } else if (body.state === FARMER_CHASE) {
      body.direction = 1;
      body.x += FARMER.chaseSpeed * dt;
      body.runPhase += dt * 13;
      if (!turkeyVisible) {
        body.searchTarget = nearestHaystack(haystacks);
        body.suspicious = true;
        go(FARMER_SEARCH);
      } else if (gap <= FARMER.lungeRange) {
        go(FARMER_TELEGRAPH);
      } else if (gap > FARMER.visionRange + 160) {
        go(FARMER_PATROL);
      }
    } else if (body.state === FARMER_TELEGRAPH) {
      // Wind-up: the "!" and the shake warn the player a lunge is coming.
      if (body.stateTime >= FARMER.telegraphTime) {
        go(FARMER_LUNGE);
        event = 'lunge';
      }
    } else if (body.state === FARMER_LUNGE) {
      body.x += FARMER.lungeSpeed * dt;
      body.runPhase += dt * 18;
      if (body.stateTime >= FARMER.lungeTime) go(FARMER_RECOVER);
    } else if (body.state === FARMER_RECOVER) {
      if (body.stateTime >= FARMER.recoverTime) {
        go(mayChase ? FARMER_CHASE : FARMER_PATROL);
      }
    } else if (body.state === FARMER_SEARCH) {
      const target = body.searchTarget;
      if (target) {
        const targetX = target.x + target.width / 2 - body.width / 2;
        const dx = targetX - body.x;
        if (Math.abs(dx) > 6) {
          body.direction = dx > 0 ? 1 : -1;
          body.x += body.direction * FARMER.patrolSpeed * 1.4 * dt;
          body.runPhase += dt * 7;
        } else if (body.stateTime >= FARMER.giveUpTime) {
          // Looked, found nothing: back to patrol.
          body.searchTarget = null;
          body.suspicious = false;
          go(FARMER_PATROL);
        }
      } else {
        go(FARMER_PATROL);
      }
      // The turkey reappears while he searches: chase at once.
      if (mayChase && body.stateTime > 0.3) {
        body.searchTarget = null;
        body.suspicious = false;
        go(FARMER_CHASE);
        event = 'spot';
      }
    }

    body.x = Math.max(10, Math.min(FIELD.width - body.width - 10, body.x));
    return event;
  }

  return { body, reset, step };
}
