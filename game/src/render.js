// All drawing: every picture in the game is drawn from code, no image is
// ever loaded. One renderer owns the canvas, the logical 1280x720 field,
// the two backdrops, the turkey, the farmer, the hazards, the HUD and the
// screens. The world hands it plain state; it never changes the world.

import { FIELD, FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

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

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const ox = (canvas.width - FIELD.width * scale) / 2;
    const oy = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, ox, oy);
  }

  // ---- backdrops ----

  function drawFarmyard(time, scrollX) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.62, PALETTE.skyBottom);
    sky.addColorStop(0.621, PALETTE.grass);
    sky.addColorStop(1, PALETTE.grassDark);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.sun;
    dot(ctx, 1060, 130, 62, 62);
    ctx.fillStyle = 'rgba(255, 232, 163, 0.35)';
    dot(ctx, 1060, 130, 84, 84);
    // Clouds drift slowly with the scroll.
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 3; i += 1) {
      const cx = ((i * 520 - scrollX * 0.12) % 1400 + 1400) % 1400 - 60;
      dot(ctx, cx, 92 + i * 34, 74, 20);
      dot(ctx, cx + 44, 100 + i * 34, 54, 16);
    }
    // Barn silhouette on the horizon.
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(120, 452, 190, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(104, 452);
    ctx.lineTo(215, 392);
    ctx.lineTo(326, 452);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3A2A1E';
    ctx.fillRect(196, 520, 42, 82);
    // Fence posts march past.
    ctx.fillStyle = PALETTE.fence;
    for (let x = -((scrollX * 0.5) % 96); x < FIELD.width; x += 96) {
      ctx.fillRect(x, 566, 8, 44);
      ctx.fillRect(x + 8, 578, 88, 7);
      ctx.fillRect(x + 8, 594, 88, 7);
    }
    // Dirt path, grass strip, pebbles.
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.dirtDark;
    for (let x = -((scrollX * 0.8) % 130); x < FIELD.width; x += 130) {
      dot(ctx, x + 40, FIELD.groundY + 42, 26, 7);
    }
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, FIELD.groundY - 12, FIELD.width, 12);
  }

  function drawKitchen(time) {
    ctx.fillStyle = PALETTE.kitchenWall;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.kitchenTile;
    for (let y = 0; y < 8; y += 1) {
      for (let x = (y % 2) * -40; x < FIELD.width; x += 80) {
        ctx.fillRect(x + 3, y * 56 + 3, 74, 50);
      }
    }
    // Window with the farmyard sunset outside.
    ctx.fillStyle = '#2B2118';
    ctx.fillRect(96, 84, 210, 170);
    const win = ctx.createLinearGradient(0, 92, 0, 246);
    win.addColorStop(0, PALETTE.skyTop);
    win.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = win;
    ctx.fillRect(104, 92, 194, 154);
    ctx.fillStyle = PALETTE.sun;
    dot(ctx, 250, 140, 26, 26);
    ctx.fillStyle = '#2B2118';
    ctx.fillRect(196, 92, 10, 154);
    ctx.fillRect(104, 164, 194, 10);
    // Hanging pots, low enough to clear the HUD bar.
    ctx.strokeStyle = '#3A2A1E';
    ctx.lineWidth = 4;
    for (let i = 0; i < 3; i += 1) {
      const px = 560 + i * 130;
      ctx.beginPath();
      ctx.moveTo(px, 78);
      ctx.lineTo(px, 124);
      ctx.stroke();
      ctx.fillStyle = i === 1 ? '#5C6B7A' : '#7A4A26';
      dot(ctx, px, 144, 34, 24);
    }
    // Wooden table silhouette along the back, then the floor.
    ctx.fillStyle = PALETTE.table;
    ctx.fillRect(0, 470, FIELD.width, 26);
    ctx.fillRect(60, 496, 26, 144);
    ctx.fillRect(1194, 496, 26, 144);
    ctx.fillStyle = PALETTE.kitchenFloor;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.kitchenFloorDark;
    for (let x = 0; x < FIELD.width; x += 160) {
      ctx.fillRect(x, FIELD.groundY, 3, FIELD.height - FIELD.groundY);
    }
  }

  // ---- props ----

  function drawHaystack(hay, time) {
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
    ctx.strokeStyle = PALETTE.hayDark;
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      const t = (time * 0.6 + i * 1.7) % 1;
      ctx.beginPath();
      ctx.moveTo(hay.x + 14 + i * 20, hay.y + 18 + t * 30);
      ctx.lineTo(hay.x + 18 + i * 20, hay.y + 26 + t * 30);
      ctx.stroke();
    }
  }

  function drawKnife(item) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(item.spin * 0.4 + 0.5);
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
    ctx.fillStyle = PALETTE.handle;
    rr(ctx, -6, 12, 12, 14, 4);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    dot(ctx, cx - 4, cy - 12, 2, 5);
  }

  function drawCorn(item, time) {
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const bob = Math.sin(time * 4 + item.x * 0.01) * 3;
    ctx.save();
    ctx.translate(cx, cy + bob);
    ctx.rotate(0.5);
    ctx.fillStyle = PALETTE.cornHusk;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(-14, 20);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.corn;
    rr(ctx, -8, -14, 16, 26, 8);
    ctx.fill();
    ctx.fillStyle = '#D9A91F';
    for (let i = 0; i < 3; i += 1) ctx.fillRect(-5 + i * 5, -11, 2, 20);
    ctx.restore();
  }

  function drawOven(oven, time) {
    const x = oven.x;
    const y = oven.y;
    ctx.fillStyle = PALETTE.ovenBody;
    rr(ctx, x, y, oven.width, oven.height, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.ovenDoor;
    rr(ctx, x + 12, y + 30, oven.width - 24, oven.height - 42, 6);
    ctx.fill();
    const glow = ctx.createLinearGradient(0, y + 36, 0, y + oven.height - 12);
    glow.addColorStop(0, '#FFB703');
    glow.addColorStop(1, '#FF6B35');
    ctx.fillStyle = glow;
    rr(ctx, x + 20, y + 38, oven.width - 40, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#C9CFD8';
    for (let i = 0; i < 3; i += 1) dot(ctx, x + 26 + i * 32, y + 14, 5, 5);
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
    }
    ctx.fillStyle = 'rgba(255, 107, 53, 0.12)';
    dot(ctx, x + oven.width / 2, y - 8, oven.width / 2 + 10, 18);
  }

  // ---- characters ----

  function drawTurkey(p, time) {
    const bob = p.onGround && !p.hidden ? Math.sin(p.runPhase) * 3 : 0;
    const cx = p.x + p.width / 2;
    const feetY = p.y + p.height;
    ctx.save();
    if (p.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    if (p.hidden) {
      // Hidden in the hay: only the tail fan pokes out, and it wiggles.
      const wiggle = Math.sin(time * 6) * 5;
      ctx.fillStyle = PALETTE.tail[1];
      for (let i = -1; i <= 1; i += 1) {
        ctx.save();
        ctx.translate(cx + i * 12, p.y + 6 + wiggle * i);
        ctx.rotate(i * 0.5 + wiggle * 0.02);
        dot(ctx, 0, -12, 7, 16);
        ctx.restore();
      }
      ctx.restore();
      return;
    }
    // Fan tail.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45 + Math.sin(p.runPhase * 0.5) * 0.03;
      ctx.save();
      ctx.translate(cx - 16, p.y + 26 + bob);
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % 3];
      dot(ctx, 0, -26, 9, 26);
      ctx.restore();
    }
    // Legs: two strokes that alternate while running.
    const legSwing = p.onGround ? Math.sin(p.runPhase) * 10 : 6;
    ctx.strokeStyle = '#E8A33C';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 8, p.y + 44);
    ctx.lineTo(cx - 8 + legSwing, feetY);
    ctx.moveTo(cx + 8, p.y + 44);
    ctx.lineTo(cx + 8 - legSwing, feetY);
    ctx.stroke();
    // Body and wing.
    ctx.fillStyle = PALETTE.turkey;
    dot(ctx, cx, p.y + 30 + bob, 30, 24);
    ctx.fillStyle = PALETTE.turkeyDark;
    dot(ctx, cx - 4, p.y + 38 + bob, 20, 12);
    ctx.save();
    ctx.translate(cx - 6, p.y + 28 + bob);
    ctx.rotate(p.onGround ? Math.sin(p.runPhase) * 0.25 : -0.7);
    ctx.fillStyle = PALETTE.turkeyDark;
    dot(ctx, 0, 0, 16, 9);
    ctx.restore();
    // Head, beak, wattle, eye.
    ctx.fillStyle = PALETTE.head;
    dot(ctx, cx + 22, p.y + 8 + bob, 13, 12);
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(cx + 32, p.y + 6 + bob);
    ctx.lineTo(cx + 46, p.y + 10 + bob);
    ctx.lineTo(cx + 32, p.y + 14 + bob);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    dot(ctx, cx + 30, p.y + 18 + bob, 4, 8);
    ctx.fillStyle = '#1B1B1B';
    dot(ctx, cx + 26, p.y + 5 + bob, 2.5, 2.5);
    ctx.restore();
  }

  function drawFarmer(f, time) {
    const cx = f.x + f.width / 2;
    const feetY = f.y + f.height;
    const running = f.state === 'chase' || f.state === 'lunge';
    const swing = running ? Math.sin(f.runPhase) * 12 : Math.sin(time * 2) * 2;
    const lean = f.state === 'lunge' ? 0.35 : running ? 0.18 : 0;
    ctx.save();
    // Vision cone: the wedge the farmer can see.
    if (f.state === 'patrol' || f.state === 'chase' || f.state === 'search') {
      ctx.fillStyle = 'rgba(242, 201, 76, 0.22)';
      ctx.beginPath();
      ctx.moveTo(cx + 10, f.y + 26);
      ctx.lineTo(cx + 10 + 250, f.y - 6);
      ctx.lineTo(cx + 10 + 250, f.y + 96);
      ctx.closePath();
      ctx.fill();
    }
    ctx.translate(cx, f.y);
    ctx.rotate(lean);
    ctx.translate(-cx, -f.y);
    // Legs: denim, pumping when he runs.
    ctx.strokeStyle = PALETTE.farmerDenim;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 10, f.y + 56);
    ctx.lineTo(cx - 10 + swing, feetY);
    ctx.moveTo(cx + 10, f.y + 56);
    ctx.lineTo(cx + 10 - swing, feetY);
    ctx.stroke();
    // Overalls + shirt.
    ctx.fillStyle = PALETTE.farmerDenim;
    rr(ctx, cx - 22, f.y + 44, 44, 44, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerShirt;
    rr(ctx, cx - 22, f.y + 30, 44, 22, 8);
    ctx.fill();
    // Arms: pumping, or reaching out while lunging.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 8;
    ctx.beginPath();
    if (f.state === 'lunge' || f.state === 'telegraph') {
      ctx.moveTo(cx + 14, f.y + 38);
      ctx.lineTo(cx + 46, f.y + 30);
    } else {
      ctx.moveTo(cx - 16, f.y + 36);
      ctx.lineTo(cx - 16 - swing * 0.7, f.y + 58);
      ctx.moveTo(cx + 16, f.y + 36);
      ctx.lineTo(cx + 16 + swing * 0.7, f.y + 58);
    }
    ctx.stroke();
    // Head, beard, nose.
    ctx.fillStyle = PALETTE.farmerSkin;
    dot(ctx, cx + 4, f.y + 16, 14, 14);
    ctx.fillStyle = '#E8E0D0';
    dot(ctx, cx + 8, f.y + 26, 12, 8);
    ctx.fillStyle = PALETTE.farmerSkin;
    dot(ctx, cx + 18, f.y + 16, 4, 5);
    ctx.fillStyle = '#1B1B1B';
    dot(ctx, cx + 8, f.y + 12, 2.5, 2.5);
    // Straw hat, tilted when he runs, with a dark rim so it reads on
    // pale walls as well as on the sunset sky.
    ctx.save();
    ctx.translate(cx + 2, f.y + 4);
    ctx.rotate(running ? -0.16 : -0.05);
    ctx.fillStyle = PALETTE.farmerHat;
    dot(ctx, 0, 0, 26, 7);
    ctx.strokeStyle = '#8A6D1F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.fillRect(-14, -12, 28, 12);
    ctx.restore();
    ctx.restore();
    // Telegraph "!" and search "?" float above his hat.
    ctx.textAlign = 'center';
    if (f.state === 'telegraph') {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 44px ${FONT}`;
      ctx.fillText('!', cx + 4, f.y - 16 + Math.sin(time * 14) * 3);
    } else if (f.suspicious || f.state === 'search') {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `900 36px ${FONT}`;
      ctx.fillText('?', cx + 4, f.y - 14);
    }
  }

  // ---- HUD and screens ----

  function drawParticles(particles) {
    for (const pt of particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      dot(ctx, pt.x, pt.y, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(world) {
    const s = world.state;
    ctx.fillStyle = PALETTE.panelSoft;
    rr(ctx, 16, 12, 1248, 56, 12);
    ctx.fill();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE ${s.score.toLocaleString('en-US')}`, 36, 42);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`DIST ${Math.floor(s.distanceM)} m`, 640, 42);
    const hearts = '♥'.repeat(s.lives) + '♡'.repeat(Math.max(0, 3 - s.lives));
    ctx.fillStyle = s.lives === 1 ? PALETTE.danger : PALETTE.wattle;
    ctx.font = `900 26px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(hearts, 1244, 42);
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
    drawTurkey(demo, time);
    const farmerDemo = {
      x: 1020, y: FIELD.groundY - 96, width: 66, height: 96,
      state: 'patrol', stateTime: 0, direction: -1, runPhase: time * 5, suspicious: false,
    };
    drawFarmer(farmerDemo, time);
    drawHaystack({ x: 880, y: FIELD.groundY - 64, width: 92, height: 64 }, time);
    ctx.fillStyle = 'rgba(20, 16, 12, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `900 104px ${FONT}`;
    ctx.fillText('PARDON RUN', 640, 190);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 34px ${FONT}`;
    ctx.fillText('The Great Turkey Escape', 640, 258);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText('Outrun the farmer · Dodge the knives · Jump the oven · Hide in the hay', 640, 312);
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `900 30px ${FONT}`;
      ctx.fillText('PRESS SPACE OR CLICK TO START', 640, 420);
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillText('← → move · SPACE jump · SHIFT dash · ↓ hide in hay · P pause · M mute', 640, 470);
    if (best > 0) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(`BEST SCORE ${best.toLocaleString('en-US')}`, 640, 512);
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
    ctx.fillText('PAUSED', 640, 320);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 24px ${FONT}`;
    ctx.fillText('Press P to keep running', 640, 380);
  }

  function drawOver(world, best, time) {
    const s = world.state;
    ctx.fillStyle = s.escaped ? 'rgba(20, 40, 16, 0.55)' : 'rgba(40, 12, 10, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (s.escaped) {
      ctx.fillStyle = PALETTE.gold;
      ctx.font = `900 88px ${FONT}`;
      ctx.fillText('PARDONED!', 640, 220);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('You escaped the oven — Thanksgiving is saved!', 640, 292);
      const demo = {
        x: 590, y: FIELD.groundY - 58, width: 62, height: 58,
        vy: 0, onGround: true, hidden: false, hiding: false,
        invulnerable: 0, runPhase: time * 11, facing: 1,
      };
      drawTurkey(demo, time);
    } else {
      ctx.fillStyle = PALETTE.danger;
      ctx.font = `900 88px ${FONT}`;
      ctx.fillText('CAUGHT!', 640, 220);
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 34px ${FONT}`;
      ctx.fillText('Dinner is served… the farmer got his turkey.', 640, 292);
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 30px ${FONT}`;
    ctx.fillText(`SCORE ${s.score.toLocaleString('en-US')}   ·   DIST ${Math.floor(s.distanceM)} m`, 640, 400);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `700 24px ${FONT}`;
    ctx.fillText(`BEST ${Math.max(best, s.score).toLocaleString('en-US')}`, 640, 448);
    if (Math.floor(time * 2) % 2 === 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `900 28px ${FONT}`;
      ctx.fillText('PRESS R OR CLICK TO RUN AGAIN', 640, 520);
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
    for (const hay of world.haystacks) drawHaystack(hay, time);
    for (const oven of world.ovens.list) drawOven(oven, time);
    for (const item of world.items) {
      if (!item.active) continue;
      if (item.kind === 0) drawKnife(item);
      else drawCorn(item, time);
    }
    drawFarmer(world.farmer.body, time);
    drawTurkey(world.player.body, time);
    drawParticles(particles);
    drawHud(world);
    if (world.state.banner > 0) {
      drawBanner(world.state.bannerText, Math.min(1, world.state.banner));
    }
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(world, best, time);
    if (world.state.flash > 0) {
      ctx.fillStyle = `rgba(229, 83, 75, ${world.state.flash * 0.5})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.restore();
  }

  return { draw };
}
