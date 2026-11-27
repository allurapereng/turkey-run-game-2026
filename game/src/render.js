// All drawing: every picture in the game is drawn from code, no image is
// ever loaded. 64-bit style (N64/PS1-era 2D): six-stop skies with no
// banding, volumetric clouds, five parallax layers, ground shadows, rim
// light, three-tone shading on every sprite, textured ground and walls,
// rotating particles — still one renderer, one canvas, 1280x720.
// Detail never beats readability: the farmer's warnings, the HUD and the
// hazards stay the loudest things on screen. Sprite visuals are drawn
// larger than their hitboxes (turkey 1.3x, farmer 1.25x, knife 1.2x);
// physics and collision boxes are untouched.

import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Visual scale of the drawn sprite over its physics hitbox. */
const TURKEY_SCALE = 1.3;
const FARMER_SCALE = 1.25;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function dot(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function flameHeight(oven, i, time) {
  return 30 + Math.sin(time * 9 + oven.flicker + i * 2.1) * 10 + (i === 1 ? 12 : 0);
}

/** Outlined text: a dark stroke under the fill, so it reads on any wall. */
function textOutlined(ctx, text, x, y) {
  ctx.strokeStyle = PALETTE.textShadow;
  ctx.lineWidth = 5;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  // Cached gradients: the sky, the sun glow and the kitchen wall never
  // change shape, so they are built once.
  const skyGrad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  skyGrad.addColorStop(0, PALETTE.skyTop);
  skyGrad.addColorStop(0.28, '#E8734A');
  skyGrad.addColorStop(0.45, PALETTE.skyMid);
  skyGrad.addColorStop(0.58, PALETTE.skyHorizon);
  skyGrad.addColorStop(0.64, PALETTE.skyBottom);
  skyGrad.addColorStop(0.641, PALETTE.grass);
  skyGrad.addColorStop(1, PALETTE.grassDark);
  const sunGlow = ctx.createRadialGradient(1060, 130, 10, 1060, 130, 190);
  sunGlow.addColorStop(0, 'rgba(255, 243, 196, 0.75)');
  sunGlow.addColorStop(0.45, 'rgba(255, 232, 163, 0.35)');
  sunGlow.addColorStop(1, 'rgba(255, 232, 163, 0)');
  const grassGrad = ctx.createLinearGradient(0, FIELD.groundY - 12, 0, FIELD.height);
  grassGrad.addColorStop(0, PALETTE.grassLight);
  grassGrad.addColorStop(0.35, PALETTE.grass);
  grassGrad.addColorStop(1, PALETTE.grassDark);
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 470);
  wallGrad.addColorStop(0, PALETTE.kitchenWallDark);
  wallGrad.addColorStop(0.35, PALETTE.kitchenWall);
  wallGrad.addColorStop(1, PALETTE.kitchenWall);

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  // ---- backdrops ----

  function drawFarmyard(time, scrollX) {
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun with a smooth radial glow: no hard ring.
    ctx.fillStyle = sunGlow;
    ctx.fillRect(860, -70, 400, 400);
    ctx.fillStyle = PALETTE.sun;
    dot(ctx, 1060, 130, 62, 62);
    ctx.fillStyle = '#FFFBE0';
    dot(ctx, 1044, 116, 22, 22);
    // Volumetric clouds: shadow base, mid body, bright cap, drifting.
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 520 - scrollX * 0.12) % 1400 + 1400) % 1400 - 60;
      const cy = 92 + i * 34;
      ctx.fillStyle = PALETTE.cloudShade;
      dot(ctx, cx + 4, cy + 10, 76, 18);
      dot(ctx, cx + 48, cy + 14, 56, 14);
      ctx.fillStyle = PALETTE.cloud;
      dot(ctx, cx, cy + 2, 76, 20);
      dot(ctx, cx + 44, cy + 8, 56, 16);
      ctx.fillStyle = PALETTE.cloudBright;
      dot(ctx, cx - 6, cy - 6, 52, 14);
      dot(ctx, cx + 38, cy - 2, 40, 12);
    }
    // Far hills (parallax 0.15): soft mauve silhouettes on the horizon.
    ctx.fillStyle = PALETTE.hill;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const hx = ((x - scrollX * 0.15) % 1600 + 1600) % 1600 - 160;
      const hy = 452 - Math.sin((hx / 1600) * Math.PI * 3) * 34 - Math.sin((hx / 700) * Math.PI * 2) * 14;
      ctx.lineTo(hx, hy);
    }
    ctx.lineTo(FIELD.width, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillDark;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const hx = ((x - scrollX * 0.15) % 1600 + 1600) % 1600 - 160;
      const hy = 464 - Math.sin((hx / 1600) * Math.PI * 3 + 1.4) * 22;
      ctx.lineTo(hx, hy);
    }
    ctx.lineTo(FIELD.width, 470);
    ctx.closePath();
    ctx.fill();
    // Tree line on the horizon (parallax 0.3): two-tone canopies.
    for (let i = 0; i < 9; i += 1) {
      const tx = ((i * 210 - scrollX * 0.3) % 1500 + 1500) % 1500 - 80;
      ctx.fillStyle = PALETTE.bush;
      dot(ctx, tx, 452, 46, 34);
      dot(ctx, tx + 30, 458, 34, 24);
      ctx.fillStyle = PALETTE.bushLight;
      dot(ctx, tx - 8, 442, 26, 18);
      dot(ctx, tx + 22, 448, 20, 13);
    }
    // Barn with a silo beside it, plank lines and a lit window.
    ctx.fillStyle = '#7A5A44';
    ctx.beginPath();
    ctx.moveTo(330, 602);
    ctx.lineTo(330, 470);
    ctx.quadraticCurveTo(360, 438, 390, 470);
    ctx.lineTo(390, 602);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#96703F';
    ctx.fillRect(330, 520, 60, 4);
    ctx.fillRect(330, 560, 60, 4);
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(120, 452, 190, 150);
    ctx.fillStyle = PALETTE.barnPlank;
    for (let x = 132; x < 300; x += 24) ctx.fillRect(x, 452, 3, 150);
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(120, 452, 190, 10);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(104, 452);
    ctx.lineTo(215, 392);
    ctx.lineTo(326, 452);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnDark;
    ctx.beginPath();
    ctx.moveTo(112, 452);
    ctx.lineTo(215, 400);
    ctx.lineTo(318, 452);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.barnDoor;
    ctx.fillRect(196, 520, 42, 82);
    ctx.strokeStyle = PALETTE.barnPlank;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(196, 520);
    ctx.lineTo(238, 602);
    ctx.moveTo(238, 520);
    ctx.lineTo(196, 602);
    ctx.stroke();
    ctx.fillStyle = PALETTE.barnWindow;
    ctx.fillRect(150, 478, 26, 26);
    ctx.fillRect(254, 478, 26, 26);
    ctx.fillStyle = PALETTE.barnDark;
    ctx.fillRect(161, 478, 4, 26);
    ctx.fillRect(265, 478, 4, 26);
    // Bushes with flowers (parallax 0.6) fill the middle field.
    for (let i = 0; i < 6; i += 1) {
      const bx = ((i * 260 + 80 - scrollX * 0.6) % 1500 + 1500) % 1500 - 100;
      const by = 520 + (i % 3) * 22;
      ctx.fillStyle = PALETTE.bush;
      dot(ctx, bx, by, 44, 26);
      dot(ctx, bx + 30, by + 6, 30, 18);
      ctx.fillStyle = PALETTE.bushLight;
      dot(ctx, bx - 8, by - 8, 24, 14);
      ctx.fillStyle = PALETTE.flower;
      dot(ctx, bx - 14, by - 12, 3, 3);
      dot(ctx, bx + 18, by - 16, 3, 3);
      ctx.fillStyle = PALETTE.gold;
      dot(ctx, bx + 4, by - 10, 3, 3);
    }
    // Fence posts march past (parallax 0.5), with caps and grain.
    for (let x = -((scrollX * 0.5) % 96); x < FIELD.width; x += 96) {
      ctx.fillStyle = PALETTE.fenceDark;
      ctx.fillRect(x, 566, 8, 44);
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(x + 1, 566, 6, 44);
      ctx.fillStyle = PALETTE.fenceLight;
      dot(ctx, x + 4, 566, 5, 3);
      ctx.fillRect(x + 8, 578, 88, 7);
      ctx.fillRect(x + 8, 594, 88, 7);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x + 8, 585, 88, 2);
      ctx.fillRect(x + 8, 601, 88, 2);
    }
    // Dirt path: speckles, pebbles, grass patches, light edge.
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.dirtLight;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
    ctx.fillStyle = PALETTE.dirtDark;
    for (let x = -((scrollX * 0.8) % 130); x < FIELD.width; x += 130) {
      dot(ctx, x + 40, FIELD.groundY + 42, 26, 7);
    }
    ctx.fillStyle = '#8A7A5A';
    for (let x = -((scrollX * 0.8) % 170); x < FIELD.width; x += 170) {
      dot(ctx, x + 90, FIELD.groundY + 30, 5, 3);
      dot(ctx, x + 30, FIELD.groundY + 62, 4, 3);
    }
    ctx.fillStyle = PALETTE.dirtSpeck;
    for (let x = -((scrollX * 0.8) % 90); x < FIELD.width; x += 90) {
      dot(ctx, x + 22, FIELD.groundY + 24, 3, 2);
      dot(ctx, x + 66, FIELD.groundY + 60, 3, 2);
    }
    // Grass strip with a graded body and scattered tufts.
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, FIELD.groundY - 12, FIELD.width, 12);
    ctx.fillStyle = PALETTE.grassLight;
    ctx.fillRect(0, FIELD.groundY - 12, FIELD.width, 4);
    ctx.strokeStyle = PALETTE.grassTuft;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i += 1) {
      const tx = ((i * 150 + 40 - scrollX * 0.8) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(tx, FIELD.groundY - 10);
      ctx.lineTo(tx - 4, FIELD.groundY - 22);
      ctx.moveTo(tx + 5, FIELD.groundY - 10);
      ctx.lineTo(tx + 7, FIELD.groundY - 20);
      ctx.stroke();
    }
    // Foreground grass fringe rushes past (parallax 1.3): the speed layer.
    ctx.strokeStyle = PALETTE.grassTuft;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i += 1) {
      const tx = ((i * 170 - scrollX * 1.3) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(tx, 716);
      ctx.lineTo(tx - 6, 700);
      ctx.moveTo(tx + 6, 716);
      ctx.lineTo(tx + 8, 698);
      ctx.moveTo(tx + 12, 716);
      ctx.lineTo(tx + 18, 702);
      ctx.stroke();
    }
  }

  function drawKitchen(time) {
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Tiles with bevels: a light top edge and a shadow bottom edge each.
    for (let y = 0; y < 7; y += 1) {
      for (let x = (y % 2) * -40; x < FIELD.width; x += 80) {
        ctx.fillStyle = (x / 80 + y) % 2 === 0 ? PALETTE.kitchenTile : PALETTE.kitchenTileShade;
        ctx.fillRect(x + 3, y * 56 + 3, 74, 50);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x + 3, y * 56 + 3, 74, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.12)';
        ctx.fillRect(x + 3, y * 56 + 50, 74, 3);
      }
    }
    // Wainscot: a dark wood band with grain, behind the HUD bar.
    ctx.fillStyle = PALETTE.kitchenWainscot;
    ctx.fillRect(0, 0, FIELD.width, 14);
    ctx.fillStyle = '#8A5A33';
    ctx.fillRect(0, 14, FIELD.width, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let x = 20; x < FIELD.width; x += 60) ctx.fillRect(x, 0, 2, 14);
    // Window with the farmyard sunset outside, plus a valance.
    ctx.fillStyle = '#2B2118';
    ctx.fillRect(96, 84, 210, 170);
    const win = ctx.createLinearGradient(0, 92, 0, 246);
    win.addColorStop(0, PALETTE.skyTop);
    win.addColorStop(0.6, PALETTE.skyMid);
    win.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = win;
    ctx.fillRect(104, 92, 194, 154);
    ctx.fillStyle = PALETTE.sun;
    dot(ctx, 250, 140, 26, 26);
    ctx.fillStyle = '#2B2118';
    ctx.fillRect(196, 92, 10, 154);
    ctx.fillRect(104, 164, 194, 10);
    ctx.fillStyle = '#B03A2E';
    ctx.fillRect(92, 76, 218, 16);
    ctx.fillStyle = '#D9A441';
    for (let x = 100; x < 300; x += 24) ctx.fillRect(x, 76, 8, 16);
    // Hanging pots and pans, low enough to clear the HUD bar.
    ctx.strokeStyle = '#3A2A1E';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      const px = 560 + i * 130;
      ctx.beginPath();
      ctx.moveTo(px, 78);
      ctx.lineTo(px, 124);
      ctx.stroke();
      ctx.fillStyle = i === 1 ? PALETTE.panMetal : '#7A4A26';
      dot(ctx, px, 144, 34, 24);
      ctx.fillStyle = i === 1 ? '#7C8B9C' : '#96703F';
      dot(ctx, px - 6, 138, 20, 10);
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      dot(ctx, px - 12, 134, 8, 4);
    }
    // Shelf with jars and standing plates on the right wall.
    ctx.fillStyle = PALETTE.shelf;
    ctx.fillRect(920, 300, 300, 12);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(920, 308, 300, 4);
    const jars = [
      { x: 950, c: PALETTE.jarJam, h: 52 },
      { x: 1010, c: PALETTE.jarGlass, h: 44 },
      { x: 1070, c: '#D9A91F', h: 56 },
      { x: 1130, c: PALETTE.jarJam, h: 46 },
    ];
    for (const j of jars) {
      ctx.fillStyle = j.c;
      rr(ctx, j.x, 300 - j.h, 40, j.h, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(j.x + 6, 300 - j.h + 6, 6, j.h - 12);
      ctx.fillStyle = PALETTE.table;
      ctx.fillRect(j.x - 2, 300 - j.h - 8, 44, 8);
    }
    ctx.fillStyle = '#F4F1DE';
    dot(ctx, 1196, 276, 14, 20);
    ctx.fillStyle = '#C0392B';
    dot(ctx, 1196, 276, 8, 12);
    // Wooden table along the back, with grain, a board, a rolling pin,
    // a pie, a bowl and a spoon.
    ctx.fillStyle = PALETTE.table;
    ctx.fillRect(0, 470, FIELD.width, 26);
    ctx.fillStyle = PALETTE.tableLight;
    ctx.fillRect(0, 470, FIELD.width, 5);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    for (let x = 40; x < FIELD.width; x += 140) ctx.fillRect(x, 470, 2, 26);
    ctx.fillRect(60, 496, 26, 144);
    ctx.fillRect(1194, 496, 26, 144);
    ctx.fillStyle = '#C89B6A';
    rr(ctx, 480, 446, 110, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#8A5A33';
    ctx.fillRect(700, 452, 90, 12);
    dot(ctx, 700, 458, 7, 7);
    dot(ctx, 790, 458, 7, 7);
    ctx.fillStyle = '#D9A91F';
    dot(ctx, 950, 456, 34, 12);
    ctx.fillStyle = '#B03A2E';
    dot(ctx, 950, 450, 22, 7);
    ctx.fillStyle = '#F4F1DE';
    dot(ctx, 1080, 456, 22, 10);
    ctx.fillStyle = '#B03A2E';
    dot(ctx, 1080, 452, 12, 5);
    // Floor: planks with light edges, knots, and a rug by the ovens.
    ctx.fillStyle = PALETTE.kitchenFloor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.kitchenFloorLight;
    for (let x = 0; x < FIELD.width; x += 160) {
      ctx.fillRect(x, FIELD.groundY, 160, 4);
    }
    ctx.fillStyle = PALETTE.kitchenFloorDark;
    for (let x = 0; x < FIELD.width; x += 160) {
      ctx.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    }
    ctx.fillStyle = '#5C3A21';
    dot(ctx, 300, 690, 8, 4);
    dot(ctx, 900, 676, 8, 4);
    ctx.fillStyle = '#B03A2E';
    dot(ctx, 640, 686, 90, 14);
    ctx.fillStyle = '#D9A441';
    dot(ctx, 640, 686, 70, 9);
  }

  // ---- the Pardon Bell ----

  function drawBell(world, time) {
    const s = world.state;
    if (!s.bell) return;
    const bx = s.bellX;
    const topY = 300;
    // Wooden arch with grain and bolts, wide enough for the turkey.
    ctx.fillStyle = PALETTE.bellWood;
    ctx.fillRect(bx - 90, topY, 14, FIELD.groundY - topY);
    ctx.fillRect(bx + 76, topY, 14, FIELD.groundY - topY);
    ctx.fillStyle = PALETTE.bellWoodLight;
    ctx.fillRect(bx - 90, topY, 4, FIELD.groundY - topY);
    ctx.fillRect(bx + 76, topY, 4, FIELD.groundY - topY);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(bx - 90, topY + 60, 14, 2);
    ctx.fillRect(bx + 76, topY + 60, 14, 2);
    ctx.fillStyle = PALETTE.bellWood;
    rr(ctx, bx - 104, topY - 16, 194, 18, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenKnob;
    dot(ctx, bx - 90, topY - 7, 2.5, 2.5);
    dot(ctx, bx + 83, topY - 7, 2.5, 2.5);
    // The bell swings hard while it rings, gently otherwise.
    const swing = s.bellRinging ? Math.sin(time * 10) * 0.28 : Math.sin(time * 1.6) * 0.04;
    ctx.save();
    ctx.translate(bx + 20, topY + 2);
    ctx.rotate(swing);
    ctx.strokeStyle = PALETTE.bellRope;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 26);
    ctx.stroke();
    // Bell body: three-tone gold with a bright rim light on the right.
    ctx.fillStyle = PALETTE.bellDark;
    ctx.beginPath();
    ctx.moveTo(-34, 74);
    ctx.quadraticCurveTo(-30, 30, 0, 26);
    ctx.quadraticCurveTo(30, 30, 34, 74);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.bellGold;
    ctx.beginPath();
    ctx.moveTo(-30, 72);
    ctx.quadraticCurveTo(-26, 32, 0, 28);
    ctx.quadraticCurveTo(26, 32, 30, 72);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-12, 34);
    ctx.quadraticCurveTo(-8, 50, -10, 68);
    ctx.lineTo(-16, 68);
    ctx.quadraticCurveTo(-14, 48, -18, 36);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 251, 224, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 36);
    ctx.quadraticCurveTo(28, 52, 24, 68);
    ctx.stroke();
    ctx.fillStyle = PALETTE.bellDark;
    dot(ctx, 0, 80, 6, 6);
    if (s.bellRinging) {
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
      ctx.lineWidth = 3;
      const r = 46 + ((time * 60) % 26);
      ctx.beginPath();
      ctx.arc(0, 56, r, -1.1, 1.1);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 56, r + 14, -1.1, 1.1);
      ctx.stroke();
    }
    ctx.restore();
    // The rope runs from the bell down to the turkey while it rings.
    if (s.bellRinging) {
      ctx.strokeStyle = PALETTE.bellRope;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx + 20, topY + 82);
      ctx.quadraticCurveTo(bx - 10, 480, world.player.body.x + 30, world.player.body.y + 30);
      ctx.stroke();
    }
  }

  function drawBellPrompt(world) {
    const s = world.state;
    if (!s.bell || s.over) return;
    const bx = s.bellX;
    ctx.fillStyle = PALETTE.panelSoft;
    rr(ctx, bx - 150, 420, 300, 56, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.bellRinging ? 'RINGING…' : 'HOLD SPACE TO RING', bx, 438);
    ctx.fillStyle = 'rgba(238, 241, 245, 0.25)';
    rr(ctx, bx - 130, 458, 260, 10, 5);
    ctx.fill();
    if (s.bellProgress > 0) {
      ctx.fillStyle = PALETTE.gold;
      rr(ctx, bx - 130, 458, 260 * s.bellProgress, 10, 5);
      ctx.fill();
    }
  }

  // ---- props ----

  function drawShadow(x, width, heightAboveGround) {
    // Ground shadow: shrinks and fades as the owner jumps.
    const k = Math.max(0.25, 1 - heightAboveGround / 320);
    ctx.fillStyle = `rgba(20, 16, 12, ${0.28 * k})`;
    dot(ctx, x, FIELD.groundY + 8, width * k, 7 * k);
  }

  function drawHaystack(hay, time) {
    // Layered gold cone with straw strokes, a lit edge and a top tuft.
    ctx.fillStyle = PALETTE.hayDark;
    ctx.beginPath();
    ctx.moveTo(hay.x, hay.y + hay.height);
    ctx.lineTo(hay.x + hay.width / 2, hay.y - 6);
    ctx.lineTo(hay.x + hay.width, hay.y + hay.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hay;
    ctx.beginPath();
    ctx.moveTo(hay.x + 8, hay.y + hay.height);
    ctx.lineTo(hay.x + hay.width / 2, hay.y + 4);
    ctx.lineTo(hay.x + hay.width - 8, hay.y + hay.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hayLight;
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.width / 2 - 14, hay.y + 26);
    ctx.lineTo(hay.x + hay.width / 2, hay.y + 6);
    ctx.lineTo(hay.x + hay.width / 2 + 14, hay.y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.hayStraw;
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const t = (time * 0.6 + i * 1.7) % 1;
      ctx.beginPath();
      ctx.moveTo(hay.x + 12 + i * 17, hay.y + 16 + t * 30);
      ctx.lineTo(hay.x + 17 + i * 17, hay.y + 24 + t * 30);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.hayLight;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hay.x + hay.width / 2 - 6, hay.y - 4);
    ctx.lineTo(hay.x + hay.width / 2 - 10, hay.y - 14);
    ctx.moveTo(hay.x + hay.width / 2 + 4, hay.y - 4);
    ctx.lineTo(hay.x + hay.width / 2 + 10, hay.y - 12);
    ctx.stroke();
  }

  function drawKnife(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(item.spin * 0.4 + 0.5);
    ctx.scale(1.2, 1.2);
    // Blade: spine, edge, and a bright shine line.
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(9, -2);
    ctx.lineTo(7, 12);
    ctx.lineTo(-7, 12);
    ctx.lineTo(-9, -2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeEdge;
    ctx.beginPath();
    ctx.moveTo(0, -26);
    ctx.lineTo(9, -2);
    ctx.lineTo(4, 10);
    ctx.lineTo(0, -18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.knifeShine;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -20);
    ctx.lineTo(3, 2);
    ctx.stroke();
    // Handle with two rivets.
    ctx.fillStyle = PALETTE.handle;
    rr(ctx, -6, 12, 12, 14, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.handleRivet;
    dot(ctx, 0, 16, 1.8, 1.8);
    dot(ctx, 0, 22, 1.8, 1.8);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    dot(ctx, cx - 4, cy - 12, 2, 5);
  }

  function drawCorn(item, time) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const bob = Math.sin(time * 4 + item.x * 0.01) * 3;
    // Sparkle so the pickup reads at a glance.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    const tw = 0.5 + 0.5 * Math.sin(time * 6 + item.x);
    dot(ctx, cx + 12, cy - 16 + bob, 2 * tw + 1, 2 * tw + 1);
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(0.5);
    ctx.scale(1.15, 1.15);
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(-14, 20);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.cornHuskLight;
    ctx.beginPath();
    ctx.moveTo(6, 10);
    ctx.lineTo(14, 18);
    ctx.lineTo(2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    rr(ctx, -8, -14, 16, 26, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.cornDark;
    for (let i = 0; i < 3; i += 1) ctx.fillRect(-5 + i * 5, -11, 2, 20);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-6, -12, 3, 20);
    ctx.restore();
  }

  function drawOven(oven, time) {
    const x = oven.x;
    const y = oven.y;
    drawShadow(x + oven.width / 2, 64, 0);
    // Body with a lit top edge, side vents and feet.
    ctx.fillStyle = PALETTE.ovenBodyLight;
    rr(ctx, x, y, oven.width, oven.height, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenBody;
    rr(ctx, x, y + 8, oven.width, oven.height - 8, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenBodyLight;
    ctx.fillRect(x + 6, y + 2, oven.width - 12, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(x + 4, y + 30, 3, oven.height - 40);
    ctx.fillStyle = '#23262E';
    ctx.fillRect(x + 8, y + oven.height - 6, 14, 6);
    ctx.fillRect(x + oven.width - 22, y + oven.height - 6, 14, 6);
    // Control knobs and a handle bar, plus a gold brand plate.
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = PALETTE.ovenKnob;
      dot(ctx, x + 26 + i * 32, y + 14, 5, 5);
      ctx.fillStyle = '#23262E';
      dot(ctx, x + 26 + i * 32, y + 14, 2, 2);
    }
    ctx.fillStyle = PALETTE.bellGold;
    ctx.fillRect(x + oven.width - 30, y + 8, 18, 6);
    ctx.strokeStyle = PALETTE.ovenHandle;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 14, y + 26);
    ctx.lineTo(x + oven.width - 14, y + 26);
    ctx.stroke();
    // Door with a fire window.
    ctx.fillStyle = PALETTE.ovenDoor;
    rr(ctx, x + 12, y + 30, oven.width - 24, oven.height - 42, 6);
    ctx.fill();
    const glow = ctx.createLinearGradient(0, y + 36, 0, y + oven.height - 12);
    glow.addColorStop(0, '#FFB703');
    glow.addColorStop(1, '#FF6B35');
    ctx.fillStyle = glow;
    rr(ctx, x + 20, y + 38, oven.width - 40, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#FFD166';
    dot(ctx, x + oven.width / 2, y + 51, 12, 5);
    // Flames, four colours, with a glow halo.
    ctx.fillStyle = PALETTE.fireGlow;
    dot(ctx, x + oven.width / 2, y - 8, oven.width / 2 + 14, 20);
    for (let i = 0; i < 3; i += 1) {
      const fx = x + 22 + i * 36;
      const h = flameHeight(oven, i, time);
      ctx.fillStyle = PALETTE.fire[i % 3];
      ctx.beginPath();
      ctx.moveTo(fx - 12, y);
      ctx.quadraticCurveTo(fx - 6, y - h, fx, y - h - 10);
      ctx.quadraticCurveTo(fx + 6, y - h, fx + 12, y);
      ctx.closePath();
      ctx.fill();
      if (i === 1) {
        ctx.fillStyle = '#FFF3C4';
        ctx.beginPath();
        ctx.moveTo(fx - 5, y);
        ctx.quadraticCurveTo(fx - 2, y - h * 0.6, fx, y - h * 0.6 - 6);
        ctx.quadraticCurveTo(fx + 2, y - h * 0.6, fx + 5, y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  // ---- characters ----

  function drawTurkey(p, time) {
    const bob = p.onGround && !p.hidden ? Math.sin(p.runPhase) * 3 : 0;
    const cx = p.x + p.width / 2;
    const feetY = p.y + p.height;
    ctx.save();
    if (p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Drawn 1.3x around the feet: bigger on screen, same hitbox.
    ctx.translate(cx, feetY);
    ctx.scale(TURKEY_SCALE, TURKEY_SCALE);
    ctx.translate(-cx, -feetY);
    if (p.hidden) {
      // Hidden in the hay: only the banded tail fan pokes out, wiggling.
      const wiggle = Math.sin(time * 6) * 5;
      for (let i = -1; i <= 1; i += 1) {
        ctx.save();
        ctx.translate(cx + i * 12, p.y + 6 + wiggle * i);
        ctx.rotate(i * 0.5 + wiggle * 0.02);
        ctx.fillStyle = PALETTE.tail[i + 1];
        dot(ctx, 0, -12, 7, 16);
        ctx.fillStyle = PALETTE.tailBand;
        dot(ctx, 0, -20, 5, 4);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // Fan tail: seven feathers, each with a dark band, a light tip and a
    // bright edge facing the sun.
    for (let i = 0; i < 7; i += 1) {
      const angle = -1.05 + i * 0.35 + Math.sin(p.runPhase * 0.5) * 0.03;
      ctx.save();
      ctx.translate(cx - 16, p.y + 26 + bob);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % 3];
      dot(ctx, 0, -26, 9, 26);
      ctx.fillStyle = PALETTE.tailBand;
      dot(ctx, 0, -40, 6, 5);
      ctx.fillStyle = PALETTE.tail[(i + 1) % 3];
      dot(ctx, 0, -48, 3, 4);
      ctx.strokeStyle = 'rgba(255, 243, 196, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 26, 0, -0.6, 0.6);
      ctx.stroke();
      ctx.restore();
    }
    // Legs with toes and shading.
    const legSwing = p.onGround ? Math.sin(p.runPhase) * 10 : 6;
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 8, p.y + 44);
    ctx.lineTo(cx - 8 + legSwing, feetY - 4);
    ctx.moveTo(cx + 8, p.y + 44);
    ctx.lineTo(cx + 8 - legSwing, feetY - 4);
    ctx.stroke();
    ctx.fillStyle = PALETTE.leg;
    dot(ctx, cx - 8 + legSwing, feetY - 2, 7, 3);
    dot(ctx, cx + 8 - legSwing, feetY - 2, 7, 3);
    // Body: three-tone — dark base, mid feathers, light belly — with a
    // warm rim light on the sun side.
    ctx.fillStyle = PALETTE.turkeyDark;
    dot(ctx, cx - 2, p.y + 32 + bob, 30, 24);
    ctx.fillStyle = PALETTE.turkey;
    dot(ctx, cx, p.y + 30 + bob, 30, 24);
    ctx.fillStyle = PALETTE.turkeyBelly;
    dot(ctx, cx + 4, p.y + 38 + bob, 20, 12);
    for (let r = 0; r < 3; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        ctx.fillStyle = (r + c) % 2 === 0 ? PALETTE.turkeyFeather : PALETTE.turkeyDark;
        dot(ctx, cx - 18 + c * 12, p.y + 18 + r * 9 + bob, 7, 5);
      }
    }
    ctx.fillStyle = PALETTE.turkeyHighlight;
    dot(ctx, cx - 14, p.y + 14 + bob, 10, 5);
    ctx.strokeStyle = 'rgba(255, 243, 196, 0.65)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, p.y + 30 + bob, 30, 24, 0, -0.9, 0.9);
    ctx.stroke();
    // Wing: three layered feathers, tilted while flying.
    ctx.save();
    ctx.translate(cx - 6, p.y + 28 + bob);
    ctx.rotate(p.onGround ? Math.sin(p.runPhase) * 0.25 : -0.7);
    ctx.fillStyle = PALETTE.turkeyDark;
    dot(ctx, 0, 0, 16, 9);
    ctx.fillStyle = PALETTE.turkeyFeather;
    dot(ctx, -2, -2, 12, 7);
    ctx.fillStyle = PALETTE.turkeyHighlight;
    dot(ctx, -4, -4, 7, 4);
    ctx.strokeStyle = PALETTE.turkeyDark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -2);
    ctx.lineTo(10, -2);
    ctx.moveTo(-12, 2);
    ctx.lineTo(10, 2);
    ctx.stroke();
    ctx.restore();
    // Head with comb, beak, wattle and a glinting eye.
    ctx.fillStyle = PALETTE.comb;
    dot(ctx, cx + 18, p.y - 2 + bob, 5, 6);
    dot(ctx, cx + 24, p.y - 4 + bob, 5, 6);
    dot(ctx, cx + 30, p.y - 1 + bob, 4, 5);
    ctx.fillStyle = '#E5534B';
    dot(ctx, cx + 24, p.y - 6 + bob, 2, 2);
    ctx.fillStyle = PALETTE.head;
    dot(ctx, cx + 22, p.y + 8 + bob, 13, 12);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    dot(ctx, cx + 18, p.y + 2 + bob, 5, 4);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(cx + 32, p.y + 6 + bob);
    ctx.lineTo(cx + 46, p.y + 10 + bob);
    ctx.lineTo(cx + 32, p.y + 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.beakDark;
    ctx.beginPath();
    ctx.moveTo(cx + 32, p.y + 12 + bob);
    ctx.lineTo(cx + 42, p.y + 12 + bob);
    ctx.lineTo(cx + 32, p.y + 15 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1B1B1B';
    dot(ctx, cx + 40, p.y + 8 + bob, 1.5, 1.5);
    ctx.fillStyle = PALETTE.wattle;
    dot(ctx, cx + 30, p.y + 18 + bob, 4, 8);
    ctx.fillStyle = '#1B1B1B';
    dot(ctx, cx + 26, p.y + 5 + bob, 2.5, 2.5);
    ctx.fillStyle = '#FFFFFF';
    dot(ctx, cx + 27, p.y + 4 + bob, 1, 1);
    ctx.restore();
  }

  function drawFarmer(f, turkey, time) {
    const cx = f.x + f.width / 2;
    const feetY = f.y + f.height;
    const running = f.state === 'chase' || f.state === 'lunge';
    const swing = running ? Math.sin(f.runPhase) * 12 : Math.sin(time * 2) * 2;
    const lean = f.state === 'lunge' ? 0.35 : running ? 0.18 : 0;
    const facing = f.direction < 0 ? -1 : 1;
    ctx.save();
    // Vision cone: a graded wedge, stronger near the farmer, with a
    // dashed red edge — the player always knows where he can see.
    if (f.state === 'patrol' || f.state === 'chase' || f.state === 'search' || f.state === 'suspicious') {
      const cone = ctx.createLinearGradient(cx, 0, cx + 260, 0);
      cone.addColorStop(0, 'rgba(242, 201, 76, 0.38)');
      cone.addColorStop(1, 'rgba(242, 201, 76, 0.06)');
      ctx.save();
      ctx.translate(cx + 10, f.y + 26);
      ctx.scale(facing, 1);
      ctx.translate(-(cx + 10), -(f.y + 26));
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(cx + 10, f.y + 26);
      ctx.lineTo(cx + 10 + 250, f.y - 6);
      ctx.lineTo(cx + 10 + 250, f.y + 96);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(229, 83, 75, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cx + 10, f.y + 26);
      ctx.lineTo(cx + 10 + 250, f.y - 6);
      ctx.moveTo(cx + 10, f.y + 26);
      ctx.lineTo(cx + 10 + 250, f.y + 96);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    // Lunge line: while he winds up, a dashed red line points from the
    // farmer straight at the turkey. Nobody can miss this.
    if (f.state === 'telegraph' && turkey) {
      ctx.strokeStyle = PALETTE.danger;
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(cx + 30, f.y + 70);
      ctx.lineTo(turkey.x + turkey.width / 2, turkey.y + turkey.height - 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.danger;
      const tx = turkey.x + turkey.width / 2;
      const ty = turkey.y + turkey.height - 6;
      ctx.beginPath();
      ctx.moveTo(tx, ty - 12);
      ctx.lineTo(tx - 8, ty + 2);
      ctx.lineTo(tx + 8, ty + 2);
      ctx.closePath();
      ctx.fill();
    }
    drawShadow(cx, 40, Math.max(0, FIELD.groundY - feetY));
    // Drawn 1.25x around the feet: bigger on screen, same hitbox.
    ctx.translate(cx, feetY);
    ctx.scale(FARMER_SCALE, FARMER_SCALE);
    ctx.translate(-cx, -feetY);
    ctx.translate(cx, f.y);
    ctx.rotate(lean);
    ctx.translate(-cx, -f.y);
    // Boots with soles and a toe shine, then denim legs.
    ctx.fillStyle = PALETTE.farmerBoots;
    dot(ctx, cx - 10 + swing, feetY - 4, 11, 5);
    dot(ctx, cx + 10 - swing, feetY - 4, 11, 5);
    ctx.fillStyle = '#3A2614';
    ctx.fillRect(cx - 20 + swing, feetY - 3, 20, 3);
    ctx.fillRect(cx + 0 - swing, feetY - 3, 20, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    dot(ctx, cx - 16 + swing, feetY - 7, 4, 2);
    ctx.strokeStyle = PALETTE.farmerDenim;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10, f.y + 56);
    ctx.lineTo(cx - 10 + swing, feetY - 6);
    ctx.moveTo(cx + 10, f.y + 56);
    ctx.lineTo(cx + 10 - swing, feetY - 6);
    ctx.stroke();
    // Overalls with straps, buttons, pocket stitching and a belt.
    ctx.fillStyle = PALETTE.farmerDenim;
    rr(ctx, cx - 22, f.y + 44, 44, 44, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerDenimDark;
    ctx.fillRect(cx - 16, f.y + 52, 5, 30);
    ctx.fillRect(cx + 11, f.y + 52, 5, 30);
    ctx.fillStyle = PALETTE.ovenKnob;
    dot(ctx, cx - 13, f.y + 56, 2.5, 2.5);
    dot(ctx, cx + 13, f.y + 56, 2.5, 2.5);
    ctx.strokeStyle = PALETTE.farmerDenimDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cx - 8, f.y + 66, 16, 12);
    ctx.fillStyle = '#5C3A21';
    ctx.fillRect(cx - 22, f.y + 84, 44, 6);
    ctx.fillStyle = PALETTE.bellGold;
    ctx.fillRect(cx - 4, f.y + 84, 8, 6);
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, cx - 22, f.y + 30, 44, 22, 8);
    ctx.fill();
    ctx.save();
    rr(ctx, cx - 22, f.y + 30, 44, 22, 8);
    ctx.clip();
    ctx.strokeStyle = PALETTE.farmerPlaid;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 12, f.y + 28);
    ctx.lineTo(cx - 12, f.y + 54);
    ctx.moveTo(cx + 2, f.y + 28);
    ctx.lineTo(cx + 2, f.y + 54);
    ctx.moveTo(cx + 16, f.y + 28);
    ctx.lineTo(cx + 16, f.y + 54);
    ctx.moveTo(cx - 24, f.y + 40);
    ctx.lineTo(cx + 24, f.y + 40);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = PALETTE.farmerPlaid;
    dot(ctx, cx, f.y + 40, 2, 2);
    // Arms: pumping, or reaching out while lunging.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (f.state === 'lunge' || f.state === 'telegraph') {
      ctx.moveTo(cx + 14, f.y + 38);
      ctx.lineTo(cx + 46, f.y + 30);
      ctx.moveTo(cx - 14, f.y + 38);
      ctx.lineTo(cx - 40, f.y + 44);
    } else {
      ctx.moveTo(cx - 16, f.y + 36);
      ctx.lineTo(cx - 16 - swing * 0.7, f.y + 58);
      ctx.moveTo(cx + 16, f.y + 36);
      ctx.lineTo(cx + 16 + swing * 0.7, f.y + 58);
    }
    ctx.stroke();
    // Head, beard, moustache, nose; eyebrows show his mood.
    ctx.fillStyle = PALETTE.farmerSkin;
    dot(ctx, cx + 4, f.y + 16, 14, 14);
    ctx.fillStyle = PALETTE.farmerSkinShade;
    dot(ctx, cx + 10, f.y + 24, 8, 5);
    ctx.fillStyle = PALETTE.farmerBeard;
    dot(ctx, cx + 8, f.y + 26, 12, 8);
    ctx.fillStyle = '#D9CBB8';
    dot(ctx, cx + 6, f.y + 28, 8, 4);
    ctx.fillStyle = '#5C3A21';
    dot(ctx, cx + 8, f.y + 20, 11, 3);
    ctx.fillStyle = PALETTE.farmerSkin;
    dot(ctx, cx + 18, f.y + 16, 4, 5);
    ctx.fillStyle = '#1B1B1B';
    dot(ctx, cx + 8, f.y + 12, 2.5, 2.5);
    // Eyebrows: angry when chasing, raised when suspicious.
    ctx.strokeStyle = '#5C3A21';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (f.state === 'chase' || f.state === 'telegraph' || f.state === 'lunge') {
      ctx.moveTo(cx + 2, f.y + 6);
      ctx.lineTo(cx + 12, f.y + 9);
    } else if (f.suspicious || f.state === 'suspicious' || f.state === 'search') {
      ctx.moveTo(cx + 2, f.y + 10);
      ctx.lineTo(cx + 12, f.y + 7);
    } else {
      ctx.moveTo(cx + 2, f.y + 8);
      ctx.lineTo(cx + 12, f.y + 8);
    }
    ctx.stroke();
    // Mouth: a shout while he winds up, an "o" while suspicious, a
    // smile once he has pardoned the turkey.
    if (f.state === 'telegraph') {
      ctx.fillStyle = PALETTE.dangerDark;
      dot(ctx, cx + 8, f.y + 28, 4, 5);
    } else if (f.suspicious || f.state === 'suspicious') {
      ctx.fillStyle = '#5C3A21';
      dot(ctx, cx + 8, f.y + 27, 2.5, 3);
    } else if (f.state === 'pardon') {
      ctx.strokeStyle = '#5C3A21';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx + 8, f.y + 24, 5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    // Straw hat with weave lines, tilted when he runs, with a band and a
    // dark rim so it reads on pale walls as well as on the sunset sky.
    // Once he pardons the turkey the hat comes off: it rests on the
    // ground beside him.
    if (f.state === 'pardon') {
      ctx.fillStyle = PALETTE.farmerHat;
      dot(ctx, cx + 34, feetY - 2, 20, 5);
      ctx.fillStyle = PALETTE.farmerHatBand;
      ctx.fillRect(cx + 22, feetY - 10, 24, 4);
      ctx.fillStyle = '#5C3A21';
      dot(ctx, cx + 4, f.y + 4, 8, 4);
    } else {
      ctx.save();
      ctx.translate(cx + 2, f.y + 4);
      ctx.rotate(running ? -0.16 : -0.05);
      ctx.fillStyle = PALETTE.farmerHat;
      dot(ctx, 0, 0, 26, 7);
      ctx.strokeStyle = PALETTE.farmerHatBand;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.farmerHat;
      ctx.fillRect(-14, -12, 28, 12);
      ctx.fillStyle = PALETTE.farmerHatBand;
      ctx.fillRect(-14, -4, 28, 4);
      ctx.strokeStyle = 'rgba(138, 109, 31, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-14, -8);
      ctx.lineTo(14, -8);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    // Telegraph "!" and search "?" float above his hat, outlined. The
    // sprite is drawn 1.25x, so they sit higher than the hitbox head.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (f.state === 'telegraph') {
      const pulse = 1 + Math.sin(time * 14) * 0.12;
      ctx.save();
      ctx.translate(cx + 4, f.y - 48 + Math.sin(time * 14) * 3);
      ctx.scale(pulse, pulse);
      ctx.font = `900 56px ${FONT}`;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.lineJoin = 'round';
      ctx.strokeText('!', 0, 0);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillText('!', 0, 0);
      ctx.restore();
    } else if (f.suspicious || f.state === 'suspicious' || f.state === 'search') {
      ctx.font = `900 40px ${FONT}`;
      ctx.strokeStyle = PALETTE.textShadow;
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeText('?', cx + 4, f.y - 40);
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('?', cx + 4, f.y - 40);
      if (f.state === 'search') {
        // A sweat drop while he hunts the haystacks.
        ctx.fillStyle = '#BFE3F2';
        dot(ctx, cx + 22, f.y + 2 + Math.sin(time * 5) * 3, 4, 6);
      }
    }
  }

  // ---- HUD and screens ----

  function drawParticles(particles) {
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      if (pt.shape === 'rect') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle || 0);
        ctx.fillRect(-pt.size / 2, -pt.size / 4, pt.size, pt.size / 2);
        ctx.restore();
      } else if (pt.shape === 'feather') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.angle || 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, pt.size, pt.size / 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        dot(ctx, pt.x, pt.y, pt.size, pt.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(world) {
    const s = world.state;
    const bar = ctx.createLinearGradient(0, 12, 0, 68);
    bar.addColorStop(0, '#2E3442');
    bar.addColorStop(1, PALETTE.panelSolid);
    ctx.fillStyle = bar;
    rr(ctx, 16, 12, 1248, 56, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(28, 64, 1224, 2);
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'left';
    textOutlined(ctx, `SCORE ${s.score.toLocaleString('en-US')}`, 36, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.textAlign = 'center';
    textOutlined(ctx, `DIST ${Math.floor(s.distanceM)} m`, 640, 42);
    const hearts = '♥'.repeat(s.lives) + '♡'.repeat(Math.max(0, 3 - s.lives));
    ctx.fillStyle = s.lives === 1 ? PALETTE.danger : PALETTE.wattle;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'right';
    textOutlined(ctx, hearts, 1244, 42);
    // Level and stage sit on dark pills, so they read on the pale kitchen
    // wall as well as on the sunset sky.
    ctx.fillStyle = PALETTE.panelSoft;
    rr(ctx, 16, 76, 110, 28, 8);
    ctx.fill();
    rr(ctx, 585, 76, 110, 28, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`LEVEL ${s.level}`, 28, 91);
    ctx.fillStyle = PALETTE.gold;
    ctx.textAlign = 'center';
    ctx.fillText(s.stage === 1 ? 'FARMYARD' : 'KITCHEN', 640, 91);
    // Corn combo pill, with a timer bar draining underneath.
    if (s.combo >= 2) {
      ctx.fillStyle = 'rgba(255, 183, 3, 0.92)';
      rr(ctx, 134, 76, 128, 28, 8);
      ctx.fill();
      ctx.fillStyle = '#252B38';
      ctx.font = `900 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`COMBO x${s.combo}`, 198, 91);
      ctx.fillStyle = 'rgba(37, 43, 56, 0.5)';
      ctx.fillRect(140, 100, 116, 3);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(140, 100, 116 * Math.max(0, s.comboTimer / 2.5), 3);
    }
  }

  function drawBanner(text, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.panelSoft;
    rr(ctx, 340, 250, 600, 90, 16);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 640, 296);
    ctx.restore();
  }

  function drawTitle(best, time) {
    drawFarmyard(time, time * 30);
    const demo = {
      x: 300, y: FIELD.groundY - 58, width: 62, height: 58,
      vy: 0, onGround: true, hidden: false, hiding: false,
      invulnerable: 0, runPhase: time * 11, facing: 1,
    };
    drawShadow(300 + 31, 40, 0);
    drawTurkey(demo, time);
    const farmerDemo = {
      x: 1020, y: FIELD.groundY - 96, width: 66, height: 96,
      state: 'patrol', stateTime: 0, direction: -1, runPhase: time * 5, suspicious: false,
    };
    drawFarmer(farmerDemo, demo, time);
    drawHaystack({ x: 880, y: FIELD.groundY - 64, width: 92, height: 64 }, time);
    drawCorn({ x: 620, y: 480, width: 26, height: 26 }, time);
    drawCorn({ x: 668, y: 452, width: 26, height: 26 }, time);
    ctx.fillStyle = 'rgba(20, 16, 12, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 104px ${FONT}`;
    textOutlined(ctx, 'PARDON RUN', 640, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    textOutlined(ctx, 'The Great Turkey Escape', 640, 258);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('Outrun the farmer · Dodge the knives · Jump the oven · Hide in the hay', 640, 312);
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `900 30px ${FONT}`;
      textOutlined(ctx, 'PRESS SPACE OR CLICK TO START', 640, 420);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('← → move · SPACE jump · SHIFT dash · ↓ hide in hay · P pause · M mute', 640, 470);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('At the bell: HOLD SPACE to ring it — the farmer walks in while you ring!', 640, 502);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best.toLocaleString('en-US')}`, 640, 544);
    }
    ctx.fillStyle = 'rgba(238, 241, 245, 0.75)';
    ctx.font = `600 18px ${FONT}`;
    ctx.fillText('A Thanksgiving escape in two stages: the farmyard, then the kitchen.', 640, 676);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 16, 12, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `900 64px ${FONT}`;
    textOutlined(ctx, 'PAUSED', 640, 320);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText('Press P to keep running', 640, 380);
  }

  function drawOver(world, best, time) {
    const s = world.state;
    // The ceremony stays visible behind the text: a light dim, never a
    // blackout, so the bell, the hat-off farmer and the confetti show.
    ctx.fillStyle = s.escaped ? 'rgba(20, 40, 16, 0.38)' : 'rgba(40, 12, 10, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (s.escaped) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `900 88px ${FONT}`;
      textOutlined(ctx, 'PARDONED!', 640, 200);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 34px ${FONT}`;
      textOutlined(ctx, 'You escaped the oven — Thanksgiving is saved!', 640, 268);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 88px ${FONT}`;
      textOutlined(ctx, 'CAUGHT!', 640, 220);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 34px ${FONT}`;
      textOutlined(ctx, 'Dinner is served… the farmer got his turkey.', 640, 292);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(`SCORE ${s.score.toLocaleString('en-US')}   ·   DIST ${Math.floor(s.distanceM)} m`, 640, 410);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, s.score).toLocaleString('en-US')}`, 640, 455);
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `900 28px ${FONT}`;
      textOutlined(ctx, 'PRESS R OR CLICK TO RUN AGAIN', 640, 530);
    }
  }

  // ---- entry point ----

  function draw(view) {
    const { world, screen, best, time, particles, scrollX } = view;
    fit();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    if (world.state.shake > 0) {
      const mag = world.state.shake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }
    if (screen === SCREEN_TITLE) {
      drawTitle(best, time);
      ctx.restore();
      return;
    }
    if (world.state.stage === 1) drawFarmyard(time, scrollX);
    else drawKitchen(time);
    drawBell(world, time);
    for (const hay of world.haystacks) drawHaystack(hay, time);
    for (const oven of world.ovens.list) drawOven(oven, time);
    for (const item of world.items) {
      if (!item.active) continue;
      if (item.kind === 0) drawKnife(item);
      else drawCorn(item, time);
    }
    drawFarmer(world.farmer.body, world.player.body, time);
    // Ground shadow under the turkey (none while it hides in the hay).
    if (!world.player.body.hidden) {
      drawShadow(
        world.player.body.x + world.player.body.width / 2,
        40,
        Math.max(0, FIELD.groundY - (world.player.body.y + world.player.body.height)),
      );
    }
    drawTurkey(world.player.body, time);
    drawBellPrompt(world);
    // Kitchen top shade: a dark gradient behind the HUD bar, so the
    // numbers read on the pale wall even before the pill is seen.
    if (world.state.stage === 2) {
      const shade = ctx.createLinearGradient(0, 0, 0, 116);
      shade.addColorStop(0, 'rgba(20, 16, 12, 0.5)');
      shade.addColorStop(1, 'rgba(20, 16, 12, 0)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, FIELD.width, 116);
    }
    drawHud(world);
    if (world.state.banner > 0) {
      drawBanner(world.state.bannerText, Math.min(1, world.state.banner));
    }
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(world, best, time);
    // Particles last: confetti falls over the end screen, dust and
    // feathers stay visible above the world and below the HUD.
    drawParticles(particles);
    if (world.state.flash > 0) {
      ctx.fillStyle = `rgba(229, 83, 75, ${world.state.flash * 0.5})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    // Telegraph danger frame: a pulsing red border while he winds up.
    if (world.farmer.body.state === 'telegraph') {
      const a = 0.28 + 0.16 * Math.sin(time * 14);
      ctx.strokeStyle = `rgba(229, 83, 75, ${a})`;
      ctx.lineWidth = 12;
      ctx.strokeRect(6, 6, FIELD.width - 12, FIELD.height - 12);
    }
    ctx.restore();
  }

  return { draw };
}
