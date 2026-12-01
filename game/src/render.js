// Everything the eye sees: the vale, its creatures, the night's darkness with
// its pools of firelight, the weather, and a HUD drawn in the world's own art.
import {
  VIEW_W, VIEW_H, WORLD_W, WORLD_H, HP_MAX, HUNGER_MAX, DAYS_TO_WIN,
  DAY_LENGTH, DAY_PART, DUSK_PART, RECIPES, FIRE_LIGHT, TORCH_LIGHT,
  WALL_HP, SPEAR_RANGE,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

const nightCanvas = document.createElement('canvas');
nightCanvas.width = VIEW_W;
nightCanvas.height = VIEW_H;
const nightCtx = nightCanvas.getContext('2d');

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, label, icon) {
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.fillStyle = fill;
  const inner = Math.max(0, Math.min(1, frac)) * (w - 6);
  if (inner > 0) {
    roundRect(ctx, x + 3, y + 3, inner, h - 6, 6);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 9);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${icon} ${label}`, x + 10, y + h / 2 + 0.5);
}

export function drawIcon(ctx, kind, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'wood') {
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-s * 0.45, -s * 0.18, s * 0.9, s * 0.36);
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.arc(s * 0.45, 0, s * 0.18, 0, 6.29);
    ctx.fill();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#9aa0a8';
    ctx.beginPath();
    ctx.moveTo(-s * 0.4, s * 0.3);
    ctx.lineTo(-s * 0.45, -s * 0.1);
    ctx.lineTo(0, -s * 0.45);
    ctx.lineTo(s * 0.45, -s * 0.1);
    ctx.lineTo(s * 0.35, s * 0.32);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'berry') {
    ctx.fillStyle = '#c0392b';
    for (const [ox, oy] of [[-0.2, -0.1], [0.22, 0.05], [0, 0.28]]) {
      ctx.beginPath();
      ctx.arc(ox * s, oy * s, s * 0.22, 0, 6.29);
      ctx.fill();
    }
    ctx.fillStyle = '#3f7d3a';
    ctx.fillRect(-s * 0.05, -s * 0.5, s * 0.1, s * 0.3);
  } else if (kind === 'fiber') {
    ctx.strokeStyle = '#7fc24a';
    ctx.lineWidth = s * 0.09;
    for (const a of [-0.5, -0.15, 0.2, 0.5]) {
      ctx.beginPath();
      ctx.moveTo(0, s * 0.4);
      ctx.quadraticCurveTo(a * s * 0.5, 0, a * s, -s * 0.45);
      ctx.stroke();
    }
  } else if (kind === 'meat') {
    ctx.fillStyle = '#b85450';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.3, 0.4, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(s * 0.3, -s * 0.08, s * 0.28, s * 0.16);
  } else if (kind === 'axe') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.4);
    ctx.lineTo(s * 0.3, -s * 0.35);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.arc(s * 0.34, -s * 0.38, s * 0.26, 0, 6.29);
    ctx.fill();
  } else if (kind === 'spear') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = s * 0.12;
    ctx.beginPath();
    ctx.moveTo(-s * 0.42, s * 0.42);
    ctx.lineTo(s * 0.42, -s * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#c8ccd2';
    ctx.beginPath();
    ctx.moveTo(s * 0.42, -s * 0.42);
    ctx.lineTo(s * 0.18, -s * 0.3);
    ctx.lineTo(s * 0.3, -s * 0.18);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'torch') {
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath();
    ctx.moveTo(0, s * 0.4);
    ctx.lineTo(0, -s * 0.1);
    ctx.stroke();
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.28, s * 0.2, s * 0.3, 0, 0, 6.29);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(0, -s * 0.22, s * 0.1, s * 0.16, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

function drawTree(ctx, node, time) {
  const sway = Math.sin(time * 0.8 + node.sway) * 2;
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(node.x - 4, node.y - 6, 8, 16);
  ctx.fillStyle = '#2c5d33';
  ctx.beginPath();
  ctx.moveTo(node.x + sway - 26, node.y + 2);
  ctx.lineTo(node.x + sway, node.y - 52);
  ctx.lineTo(node.x + sway + 26, node.y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#357a3e';
  ctx.beginPath();
  ctx.moveTo(node.x + sway - 19, node.y - 18);
  ctx.lineTo(node.x + sway, node.y - 62);
  ctx.lineTo(node.x + sway + 19, node.y - 18);
  ctx.closePath();
  ctx.fill();
  if (!node.alive) {
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(node.x - 7, node.y - 4, 14, 8);
    ctx.fillStyle = '#d9a05b';
    ctx.beginPath();
    ctx.arc(node.x, node.y - 4, 6, 0, 6.29);
    ctx.fill();
  }
}

function drawRock(ctx, node) {
  ctx.fillStyle = '#8d9299';
  ctx.beginPath();
  ctx.moveTo(node.x - 20, node.y + 10);
  ctx.lineTo(node.x - 16, node.y - 12);
  ctx.lineTo(node.x + 2, node.y - 20);
  ctx.lineTo(node.x + 20, node.y - 6);
  ctx.lineTo(node.x + 16, node.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#aab0b8';
  ctx.beginPath();
  ctx.moveTo(node.x - 12, node.y - 8);
  ctx.lineTo(node.x + 2, node.y - 18);
  ctx.lineTo(node.x + 10, node.y - 6);
  ctx.lineTo(node.x - 4, node.y + 2);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, node) {
  ctx.fillStyle = '#3f7d3a';
  ctx.beginPath();
  ctx.arc(node.x - 10, node.y + 2, 12, 0, 6.29);
  ctx.arc(node.x + 10, node.y + 2, 12, 0, 6.29);
  ctx.arc(node.x, node.y - 8, 14, 0, 6.29);
  ctx.fill();
  if (node.amount > 0) {
    ctx.fillStyle = '#d63d2f';
    for (const [ox, oy] of [[-12, -6], [4, -12], [12, 0], [-2, 4]]) {
      ctx.beginPath();
      ctx.arc(node.x + ox, node.y + oy, 3.5, 0, 6.29);
      ctx.fill();
    }
  }
}

function drawGrassTuft(ctx, node) {
  ctx.strokeStyle = '#69a84f';
  ctx.lineWidth = 2;
  for (const a of [-8, -3, 3, 8]) {
    ctx.beginPath();
    ctx.moveTo(node.x + a, node.y + 6);
    ctx.quadraticCurveTo(node.x + a, node.y - 6, node.x + a * 1.6, node.y - 14);
    ctx.stroke();
  }
}

function drawFire(ctx, fire, time) {
  ctx.fillStyle = '#8d9299';
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * 6.283;
    ctx.beginPath();
    ctx.arc(fire.x + Math.cos(a) * 24, fire.y + Math.sin(a) * 12, 6, 0, 6.29);
    ctx.fill();
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(fire.x - 14, fire.y + 2);
  ctx.lineTo(fire.x + 14, fire.y - 4);
  ctx.moveTo(fire.x - 14, fire.y - 4);
  ctx.lineTo(fire.x + 14, fire.y + 2);
  ctx.stroke();
  const f = 1 + Math.sin(time * 11 + fire.x) * 0.15;
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.moveTo(fire.x - 13 * f, fire.y);
  ctx.quadraticCurveTo(fire.x - 8 * f, fire.y - 34 * f, fire.x, fire.y - 42 * f);
  ctx.quadraticCurveTo(fire.x + 8 * f, fire.y - 34 * f, fire.x + 13 * f, fire.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(fire.x - 7 * f, fire.y);
  ctx.quadraticCurveTo(fire.x - 4 * f, fire.y - 18 * f, fire.x, fire.y - 24 * f);
  ctx.quadraticCurveTo(fire.x + 4 * f, fire.y - 18 * f, fire.x + 7 * f, fire.y);
  ctx.closePath();
  ctx.fill();
}

function drawWall(ctx, wall) {
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, wall.x - 26, wall.y - 16, 52, 32, 6);
  ctx.fill();
  ctx.strokeStyle = '#5d3a17';
  ctx.lineWidth = 2;
  for (const oy of [-6, 4]) {
    ctx.beginPath();
    ctx.moveTo(wall.x - 26, wall.y + oy);
    ctx.lineTo(wall.x + 26, wall.y + oy);
    ctx.stroke();
  }
  const frac = Math.max(0, wall.hp / WALL_HP);
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(wall.x - 20, wall.y - 26, 40, 5);
  ctx.fillStyle = frac > 0.5 ? '#9be15d' : '#ff6b5e';
  ctx.fillRect(wall.x - 20, wall.y - 26, 40 * frac, 5);
}

function drawWolf(ctx, wolf, time) {
  if (wolf.state === 'dead') return;
  const bob = Math.sin(time * 8 + wolf.phase) * 1.5;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.fillStyle = wolf.flash > 0 ? '#e8e8e8' : '#5d6470';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 12, 0, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(20, -6, 10, 0, 6.29);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, -14);
  ctx.lineTo(18, -24);
  ctx.lineTo(23, -14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(24, -14);
  ctx.lineTo(28, -23);
  ctx.lineTo(31, -12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4f59';
  ctx.beginPath();
  ctx.ellipse(-22, 2, 10, 5, 0.6, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(23, -8, 2.6, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#2b2f36';
  ctx.beginPath();
  ctx.arc(30, -4, 2.5, 0, 6.29);
  ctx.fill();
  if (wolf.state === 'chase') {
    ctx.strokeStyle = 'rgba(255, 59, 48, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(23, -8, 6 + Math.sin(time * 10) * 1.5, 0, 6.29);
    ctx.stroke();
  }
  ctx.restore();
  if (wolf.hp < 75) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(wolf.x - 18, wolf.y - 34, 36, 5);
    ctx.fillStyle = '#ff6b5e';
    ctx.fillRect(wolf.x - 18, wolf.y - 34, 36 * (wolf.hp / 75), 5);
  }
}

function drawPlayer(ctx, player, time) {
  const bob = player.moving ? Math.abs(Math.sin(player.bob)) * 3 : 0;
  ctx.save();
  ctx.translate(player.x, player.y - bob);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 14 + bob, 14, 5, 0, 0, 6.29);
  ctx.fill();
  // Tool in hand.
  const tool = player.tool === 'spear' && player.hasSpear ? 'spear' : player.tool === 'torch' && player.torchTime > 0 ? 'torch' : 'axe';
  ctx.save();
  ctx.rotate(player.facing * 0.5 + (player.swing > 0 ? -0.9 : 0));
  drawIcon(ctx, tool, player.facing * 16, -4, 26);
  ctx.restore();
  ctx.fillStyle = player.hurtFlash > 0 ? '#ff8a7a' : '#e8590c';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.arc(0, -18, 9, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(player.facing * 3.5, -16, 1.8, 0, 6.29);
  ctx.fill();
  ctx.restore();
  if (player.attackArc > 0) {
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(player.x, player.y, SPEAR_RANGE, -1.1, 1.1);
    ctx.stroke();
  }
}

function drawNight(ctx, state, cam) {
  const t = state.dayTime;
  let alpha = 0;
  if (t >= DUSK_PART) alpha = 0.55;
  else if (t >= DAY_PART) alpha = 0.45 * ((t - DAY_PART) / (DUSK_PART - DAY_PART));
  if (alpha <= 0) return;
  nightCtx.clearRect(0, 0, VIEW_W, VIEW_H);
  nightCtx.globalCompositeOperation = 'source-over';
  nightCtx.fillStyle = `rgba(6, 10, 38, ${alpha})`;
  nightCtx.fillRect(0, 0, VIEW_W, VIEW_H);
  nightCtx.globalCompositeOperation = 'destination-out';
  function hole(x, y, r) {
    const sx = x - cam.x;
    const sy = y - cam.y;
    const g = nightCtx.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.7, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    nightCtx.fillStyle = g;
    nightCtx.beginPath();
    nightCtx.arc(sx, sy, r, 0, 6.29);
    nightCtx.fill();
  }
  for (const fire of state.fires) hole(fire.x, fire.y, FIRE_LIGHT);
  const player = state.player;
  if (player.torchTime > 0) hole(player.x, player.y, TORCH_LIGHT);
  else hole(player.x, player.y, 80);
  ctx.drawImage(nightCanvas, 0, 0);
}

function drawWeather(ctx, state) {
  const drops = state.weather.drops;
  if (!drops) return;
  ctx.strokeStyle = state.weather.snow ? 'rgba(255,255,255,0.85)' : 'rgba(180,200,255,0.55)';
  ctx.lineWidth = state.weather.snow ? 2 : 1;
  ctx.beginPath();
  for (const d of drops) {
    if (state.weather.snow) {
      ctx.moveTo(d.x, d.y);
      ctx.arc(d.x, d.y, 1.8, 0, 6.29);
    } else {
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - 3, d.y + 12);
    }
  }
  ctx.stroke();
}

function drawFloaters(ctx, state) {
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function phaseName(state) {
  if (state.phase === 'day') return 'Siang';
  if (state.phase === 'dusk') return 'Senja';
  return 'Malam';
}

function drawHud(ctx, state) {
  const player = state.player;
  // Health + hunger, top left.
  bar(ctx, 16, 16, 250, 22, player.hp / HP_MAX, player.hp > 30 ? '#e5484d' : '#ff2222', `${Math.ceil(player.hp)} HP`, '♥');
  bar(ctx, 16, 44, 250, 22, player.hunger / HUNGER_MAX, '#f5a623', `${Math.ceil(player.hunger)}`, '🍖');
  // Day dial, top centre: sun arc + day count.
  const cx = VIEW_W / 2;
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, cx - 110, 14, 220, 54, 12);
  ctx.fill();
  const frac = state.dayTime / DAY_LENGTH;
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx - 78, 41, 16, Math.PI, 0);
  ctx.stroke();
  const ang = Math.PI + frac * Math.PI;
  const sx = cx - 78 + Math.cos(ang) * 16;
  const sy = 41 + Math.sin(ang) * 16;
  ctx.fillStyle = state.phase === 'night' ? '#e8e4c9' : '#ffd166';
  ctx.beginPath();
  ctx.arc(sx, sy, 7, 0, 6.29);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Hari ${state.day}/${DAYS_TO_WIN} — ${phaseName(state)}`, cx - 52, 36);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = state.cold ? '#7ec8ff' : '#cfe8c9';
  ctx.fillText(state.cold ? '❄ Dingin! Cari api!' : state.phase === 'night' ? '🌙 Serigala berburu…' : '☀ Kumpulkan sebelum malam', cx - 52, 56);
  // Inventory bar, bottom centre.
  const slots = [
    { kind: 'axe', label: 'Kapak', count: null, active: player.tool === 'axe' },
    { kind: 'spear', label: 'Tombak', count: player.hasSpear ? 1 : 0, active: player.tool === 'spear' },
    { kind: 'torch', label: 'Obor', count: player.torchTime > 0 ? Math.ceil(player.torchTime) : (state.inv.torch || 0), active: player.tool === 'torch' },
    { kind: 'wood', label: 'Kayu', count: state.inv.wood, active: false },
    { kind: 'stone', label: 'Batu', count: state.inv.stone, active: false },
    { kind: 'berry', label: 'Buah', count: state.inv.berry, active: false },
    { kind: 'fiber', label: 'Serat', count: state.inv.fiber, active: false },
    { kind: 'meat', label: 'Daging', count: state.inv.meat, active: false },
  ];
  const slotW = 62;
  const barW = slots.length * slotW + 16;
  const bx = (VIEW_W - barW) / 2;
  const by = VIEW_H - 64;
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, bx, by, barW, 52, 12);
  ctx.fill();
  slots.forEach((slot, i) => {
    const x = bx + 8 + i * slotW;
    if (slot.active) {
      ctx.fillStyle = 'rgba(255, 209, 102, 0.35)';
      roundRect(ctx, x, by + 5, slotW - 6, 42, 8);
      ctx.fill();
    }
    ctx.globalAlpha = slot.count === 0 ? 0.35 : 1;
    drawIcon(ctx, slot.kind, x + 22, by + 20, 26);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    if (slot.count !== null) ctx.fillText(String(slot.count), x + 44, by + 26);
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#cfe8c9';
    ctx.fillText(slot.label, x + (slotW - 6) / 2, by + 44);
  });
  // Objective, bottom left.
  ctx.fillStyle = 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, 16, VIEW_H - 64, 300, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🎯 ' + state.objective, 28, VIEW_H - 44);
  ctx.fillStyle = '#cfe8c9';
  ctx.font = '12px sans-serif';
  ctx.fillText('WASD gerak · Klik: kumpul/serang · E: makan · C: crafting', 28, VIEW_H - 24);
  // Craft toggle, bottom right.
  ctx.fillStyle = state.craftOpen ? '#e8b04b' : 'rgba(12, 18, 12, 0.72)';
  roundRect(ctx, VIEW_W - 196, VIEW_H - 64, 180, 52, 12);
  ctx.fill();
  ctx.fillStyle = state.craftOpen ? '#222' : '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔨 Crafting [C]', VIEW_W - 106, VIEW_H - 37);
  // Message banner, top centre under the dial.
  if (state.message && state.messageT > 0) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.fillStyle = 'rgba(12, 18, 12, 0.8)';
    const w = ctx.measureText(state.message).width + 36;
    roundRect(ctx, (VIEW_W - w) / 2, 78, w, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(state.message, VIEW_W / 2, 98);
    ctx.globalAlpha = 1;
  }
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.placeMode) {
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`Klik untuk meletakkan ${state.placeMode === 'fire' ? 'Api Unggun' : 'Dinding Kayu'} — klik kanan batal`, VIEW_W / 2, VIEW_H - 84);
  }
}

/** Crafting panel rects, shared by the renderer and the click handler. */
export function craftPanelRects(state) {
  const rows = [];
  const px = VIEW_W - 316;
  const py = 96;
  RECIPES.forEach((recipe, i) => {
    rows.push({ recipe, rect: { x: px, y: py + 8 + i * 66, w: 296, h: 58 } });
  });
  return { panel: { x: px - 8, y: py - 8, w: 312, h: RECIPES.length * 66 + 16 }, rows, toggle: { x: VIEW_W - 196, y: VIEW_H - 64, w: 180, h: 52 } };
}

function drawCraftPanel(ctx, state) {
  const { panel, rows } = craftPanelRects(state);
  ctx.fillStyle = 'rgba(12, 18, 12, 0.88)';
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🔨 Crafting', panel.x + 14, panel.y + 20);
  rows.forEach(({ recipe, rect }) => {
    const afford = recipe.cost && Object.keys(recipe.cost).every((k) => (state.inv[k] || 0) >= recipe.cost[k]);
    const capped = recipe.max > 0 && ((recipe.id === 'fire' && state.fires.length >= recipe.max) || (recipe.id === 'wall' && state.walls.length >= recipe.max) || (recipe.id === 'spear' && state.player.hasSpear));
    ctx.fillStyle = afford && !capped ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = afford && !capped ? '#fff' : '#9aa0a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(recipe.name, rect.x + 12, rect.y + 20);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = '#cfe8c9';
    ctx.fillText(recipe.desc, rect.x + 12, rect.y + 38);
    const cost = Object.keys(recipe.cost).map((k) => `${recipe.cost[k]} ${k === 'wood' ? 'kayu' : k === 'stone' ? 'batu' : 'serat'}`).join(' + ');
    ctx.fillStyle = afford ? '#ffd166' : '#ff8a7a';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(capped ? 'MAX' : cost, rect.x + rect.w - 12, rect.y + 20);
    ctx.textAlign = 'left';
  });
}

function drawTitle(ctx, state, best) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 72px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERHOLD', VIEW_W / 2, 190);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Lima Malam di Lembah', VIEW_W / 2, 232);
  ctx.fillStyle = '#fff';
  ctx.font = '18px sans-serif';
  ctx.fillText('Kumpulkan kayu, batu dan buah di siang hari. Bangun api dan dinding', VIEW_W / 2, 300);
  ctx.fillText('sebelum malam — serigala berburu dalam gelap, dan dingin membunuh.', VIEW_W / 2, 326);
  ctx.fillStyle = '#cfe8c9';
  ctx.font = '16px sans-serif';
  ctx.fillText('WASD / Panah: bergerak · Shift: lari · Klik: kumpul & serang · E: makan', VIEW_W / 2, 386);
  ctx.fillText('1/2/3: alat · C: crafting · B: bangun · P: jeda · M: suara', VIEW_W / 2, 412);
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶ Klik atau tekan Enter untuk mulai', VIEW_W / 2, 480);
  if (best > 0) {
    ctx.fillStyle = '#fff';
    ctx.font = '16px sans-serif';
    ctx.fillText(`Skor terbaik: ${best}`, VIEW_W / 2, 520);
  }
  ctx.fillStyle = '#9fb8a0';
  ctx.font = '13px sans-serif';
  ctx.fillText('Bertahan 5 hari untuk menang. Semak beri tumbuh lagi tiap pagi.', VIEW_W / 2, 560);
}

function drawEnd(ctx, state, best, won) {
  ctx.fillStyle = 'rgba(6, 12, 8, 0.65)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = won ? '#ffd166' : '#ff6b5e';
  ctx.font = 'bold 56px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(won ? 'KAMU BERTAHAN!' : 'LEMBAH MENANG…', VIEW_W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(won ? 'Lima malam dilewati — api tetap menyala sampai fajar.' : `Kamu gugur di hari ${state.day}. Lembah kembali sunyi.`, VIEW_W / 2, 236);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '18px sans-serif';
  ctx.fillText(`Skor: ${state.score}   ·   Hari: ${state.day}/${DAYS_TO_WIN}   ·   Serigala dikalahkan: ${state.kills}`, VIEW_W / 2, 300);
  ctx.fillText(`Kayu: ${state.gathered.wood}   Batu: ${state.gathered.stone}   Buah: ${state.gathered.berry}`, VIEW_W / 2, 332);
  if (state.score > best) {
    ctx.fillStyle = '#ffd166';
    ctx.fillText('★ Skor terbaik baru! ★', VIEW_W / 2, 372);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('Klik atau tekan Enter untuk bermain lagi', VIEW_W / 2, 440);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  return {
    draw(state, screen, best) {
      const player = state.player;
      const cam = {
        x: Math.max(0, Math.min(WORLD_W - VIEW_W, player.x - VIEW_W / 2)),
        y: Math.max(0, Math.min(WORLD_H - VIEW_H, player.y - VIEW_H / 2)),
      };
      state.cam = cam;
      // Sky-tinted ground.
      const ground = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      if (state.phase === 'night') {
        ground.addColorStop(0, '#1d2b1d');
        ground.addColorStop(1, '#243626');
      } else if (state.phase === 'dusk') {
        ground.addColorStop(0, '#4a5d2e');
        ground.addColorStop(1, '#5d6b33');
      } else {
        ground.addColorStop(0, '#5d8a3c');
        ground.addColorStop(1, '#6b9a44');
      }
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      // Ground texture.
      for (const s of state.world.speckles) {
        if (s.x < cam.x - 20 || s.x > cam.x + VIEW_W + 20 || s.y < cam.y - 20 || s.y > cam.y + VIEW_H + 20) continue;
        ctx.fillStyle = s.shade > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.06)';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.29);
        ctx.fill();
      }
      for (const f of state.world.flowers) {
        if (f.x < cam.x - 20 || f.x > cam.x + VIEW_W + 20 || f.y < cam.y - 20 || f.y > cam.y + VIEW_H + 20) continue;
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 3, 0, 6.29);
        ctx.fill();
      }
      // Lake.
      ctx.fillStyle = state.phase === 'night' ? '#1d3a5c' : '#3f7fb8';
      ctx.beginPath();
      ctx.ellipse(state.world.lake.x, state.world.lake.y, state.world.lake.rx, state.world.lake.ry, 0, 0, 6.29);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.ellipse(state.world.lake.x - 60, state.world.lake.y - 40, 90, 26, -0.3, 0, 6.29);
      ctx.fill();
      // Nodes, sorted by y so nearer things overlap farther ones.
      const drawables = [];
      for (const node of state.world.nodes) if (node.alive) drawables.push({ y: node.y, draw: () => {
        if (node.kind === 'tree') drawTree(ctx, node, state.time);
        else if (node.kind === 'rock') drawRock(ctx, node);
        else if (node.kind === 'bush') drawBush(ctx, node);
        else drawGrassTuft(ctx, node);
      } });
      for (const wall of state.walls) drawables.push({ y: wall.y, draw: () => drawWall(ctx, wall) });
      for (const fire of state.fires) drawables.push({ y: fire.y, draw: () => drawFire(ctx, fire, state.time) });
      for (const wolf of state.wolves) drawables.push({ y: wolf.y, draw: () => drawWolf(ctx, wolf, state.time) });
      drawables.push({ y: player.y, draw: () => drawPlayer(ctx, player, state.time) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.draw();
      // Gather progress ring over the target node.
      if (player.gatherTarget && player.gatherTarget.alive) {
        const n = player.gatherTarget;
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(n.x, n.y - 30, 14, -Math.PI / 2, -Math.PI / 2 + (player.gatherProgress / 1.35) * 6.283);
        ctx.stroke();
      }
      // Place-mode ghost.
      if (state.placeMode && state.mouseWorld) {
        ctx.globalAlpha = 0.6;
        if (state.placeMode === 'fire') drawFire(ctx, { x: state.mouseWorld.x, y: state.mouseWorld.y }, state.time);
        else drawWall(ctx, { x: state.mouseWorld.x, y: state.mouseWorld.y, hp: WALL_HP });
        ctx.globalAlpha = 1;
      }
      drawParticles(ctx, state);
      drawFloaters(ctx, state);
      ctx.restore();
      drawNight(ctx, state, cam);
      // Weather is screen-space.
      const weatherDrops = [];
      if (state.weather.rain || state.weather.snow) {
        for (let i = 0; i < 70; i += 1) {
          const seed = i * 137.5 + state.time * (state.weather.snow ? 40 : 420);
          weatherDrops.push({ x: (i * 173 + state.time * 30) % (VIEW_W + 40) - 20, y: seed % (VIEW_H + 20) - 10 });
        }
      }
      drawWeather(ctx, { weather: state.weather, drops: weatherDrops });
      if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state);
      if (screen === SCREEN_TITLE) drawTitle(ctx, state, best);
      if (screen === SCREEN_OVER) drawEnd(ctx, state, best, false);
      if (screen === SCREEN_WIN) drawEnd(ctx, state, best, true);
      if (screen === SCREEN_PAUSED) {
        ctx.fillStyle = 'rgba(6, 12, 8, 0.5)';
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 40px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2 - 10);
        ctx.font = '18px sans-serif';
        ctx.fillText('Tekan P atau klik untuk lanjut', VIEW_W / 2, VIEW_H / 2 + 26);
      }
    },
  };
}
