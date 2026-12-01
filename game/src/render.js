// Drawing only: the world's state and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred. Everything
// is canvas vector art — no image files — so the game loads with no network.
import { CROPS, FIELD, FONT, GRID, PALETTE, SEASON_DAYS, SEASONS } from './config.js';
import { plotRect, TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';

const TOOLBAR = { y: 604, h: 100 };
const RIGHT = { x: 856, y: 70, w: 408 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  let t = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(window.innerWidth * ratio);
    canvas.height = Math.round(window.innerHeight * ratio);
    view.scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    view.x = (canvas.width - FIELD.width * view.scale) / 2;
    view.y = (canvas.height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    ctx.font = `${weight || 400} ${size}px ${FONT}`;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }
  function circle(x, y, r, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function ellipse(x, y, rx, ry, color, rot) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fill();
  }
  function leaf(x, y, len, angle, color) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.fillStyle = color; ctx.beginPath();
    ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---------- sky, hills, fence ----------
  function drawSky(state) {
    const s = SEASONS[state.season];
    const g = ctx.createLinearGradient(0, 0, 0, 300);
    g.addColorStop(0, s.sky); g.addColorStop(1, s.sky2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, FIELD.width, 340);
    // Sun / moon-ish glow
    const sx = 1120, sy = 74;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 90);
    glow.addColorStop(0, 'rgba(255, 236, 140, 0.95)');
    glow.addColorStop(1, 'rgba(255, 236, 140, 0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 90, sy - 90, 180, 180);
    circle(sx, sy, 34, '#ffdf5e');
    circle(sx, sy, 26, '#ffe98a');
    // Clouds drift slowly.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 3; i += 1) {
      const cx = ((t * 6 + i * 430) % 1500) - 120;
      const cy = 52 + i * 34;
      ellipse(cx, cy, 52, 18, 'rgba(255,255,255,0.9)');
      ellipse(cx + 34, cy + 6, 38, 14, 'rgba(255,255,255,0.9)');
      ellipse(cx - 36, cy + 7, 32, 12, 'rgba(255,255,255,0.9)');
    }
    // Rolling hills and the back fence.
    ctx.fillStyle = s.ground;
    ctx.beginPath(); ctx.moveTo(0, 170);
    ctx.quadraticCurveTo(320, 110, 640, 158);
    ctx.quadraticCurveTo(960, 200, 1280, 140);
    ctx.lineTo(1280, 340); ctx.lineTo(0, 340); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6a44';
    for (let x = 20; x < 1280; x += 64) ctx.fillRect(x, 128, 8, 44);
    ctx.fillRect(0, 138, 1280, 7); ctx.fillRect(0, 158, 1280, 6);
    // Path the gardener walks.
    ctx.fillStyle = '#d9b380'; ctx.fillRect(0, 540, 1280, 64);
    ctx.fillStyle = '#c9a26e';
    for (let x = 30; x < 1280; x += 90) ellipse(x, 572, 26, 9, '#c9a26e');
  }

  function drawRain(state) {
    if (state.weather !== 'rainy') return;
    ctx.strokeStyle = 'rgba(120, 170, 220, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 173 + t * 260) % 1300 - 10;
      const y = (i * 97 + t * 420) % 560;
      ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 18);
    }
    ctx.stroke();
  }

  // ---------- crops ----------
  function drawCrop(plot, stage, cx, baseY) {
    const def = CROPS[plot.crop];
    const wilt = plot.wilted;
    const leafC = wilt ? '#8a7a4a' : def.leaf;
    const fruitC = wilt ? '#a08a6a' : def.fruit;
    if (stage === 0) {
      leaf(cx - 6, baseY - 6, 14, -0.7, leafC);
      leaf(cx + 6, baseY - 6, 14, 0.7, leafC);
      circle(cx, baseY - 2, 3, '#5a3a22');
      return;
    }
    if (plot.crop === 5) { // pumpkin: ground vine + big fruit
      leaf(cx - 26, baseY - 8, 26, -0.5, leafC);
      leaf(cx + 24, baseY - 10, 26, 0.5, leafC);
      leaf(cx, baseY - 16, 24, -1.4, leafC);
      if (stage >= 2) {
        ellipse(cx, baseY - 12, stage === 3 ? 26 : 17, stage === 3 ? 20 : 13, fruitC);
        ctx.strokeStyle = '#c85a10'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 8, baseY - 28); ctx.quadraticCurveTo(cx - 4, baseY - 18, cx, baseY - 26); ctx.stroke();
      }
      return;
    }
    if (plot.crop === 2) { // sunflower: tall stem + head
      const h = stage === 1 ? 22 : stage === 2 ? 40 : 58;
      ctx.strokeStyle = leafC; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, baseY); ctx.quadraticCurveTo(cx + 6, baseY - h / 2, cx + (wilt ? 14 : 2), baseY - h); ctx.stroke();
      leaf(cx - 10, baseY - h * 0.5, 20, -0.8, leafC);
      leaf(cx + 12, baseY - h * 0.65, 20, 0.8, leafC);
      if (stage >= 2) {
        const hx = cx + (wilt ? 14 : 2), hy = baseY - h;
        for (let i = 0; i < 10; i += 1) {
          const a = (i / 10) * Math.PI * 2;
          ellipse(hx + Math.cos(a) * 13, hy + Math.sin(a) * 13, 8, 4, stage === 3 ? '#f7c948' : '#d8b13c', a);
        }
        circle(hx, hy, stage === 3 ? 10 : 8, '#6b4a1f');
      }
      return;
    }
    if (plot.crop === 4) { // corn: tall stalks
      const h = stage === 1 ? 26 : stage === 2 ? 46 : 64;
      ctx.strokeStyle = leafC; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx - 8, baseY); ctx.lineTo(cx - 12, baseY - h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 8, baseY); ctx.lineTo(cx + 12, baseY - h); ctx.stroke();
      leaf(cx - 14, baseY - h * 0.55, 22, -0.9, leafC);
      leaf(cx + 16, baseY - h * 0.5, 22, 0.9, leafC);
      if (stage >= 2) {
        ellipse(cx - 12, baseY - h * 0.55, 7, stage === 3 ? 14 : 10, fruitC, 0.2);
        ellipse(cx + 12, baseY - h * 0.6, 7, stage === 3 ? 14 : 10, fruitC, -0.2);
      }
      return;
    }
    // Bushy crops: carrot, tomato, strawberry.
    const size = stage === 1 ? 16 : stage === 2 ? 26 : 34;
    leaf(cx - size * 0.55, baseY - size * 0.4, size, -0.7, leafC);
    leaf(cx + size * 0.55, baseY - size * 0.4, size, 0.7, leafC);
    leaf(cx, baseY - size * 0.7, size, -1.5, leafC);
    leaf(cx - size * 0.2, baseY - size * 0.5, size * 0.8, -2.2, leafC);
    leaf(cx + size * 0.2, baseY - size * 0.5, size * 0.8, 2.2, leafC);
    if (stage === 2) { circle(cx - 8, baseY - size * 0.55, 4, '#fff'); circle(cx + 9, baseY - size * 0.4, 4, '#fff'); }
    if (stage === 3) {
      if (plot.crop === 0) { // carrot tops poking out
        ellipse(cx - 10, baseY - 4, 7, 6, fruitC);
        ellipse(cx + 10, baseY - 4, 7, 6, fruitC);
        ellipse(cx, baseY - 2, 8, 6, fruitC);
      } else if (plot.crop === 3) { // strawberries
        circle(cx - 12, baseY - 10, 6, fruitC); circle(cx + 11, baseY - 8, 6, fruitC); circle(cx, baseY - 16, 6, fruitC);
        circle(cx - 12, baseY - 10, 2, '#ffd94d'); circle(cx + 11, baseY - 8, 2, '#ffd94d');
      } else { // tomatoes
        circle(cx - 13, baseY - 12, 8, fruitC); circle(cx + 12, baseY - 10, 8, fruitC); circle(cx, baseY - 20, 8, fruitC);
        circle(cx - 15, baseY - 15, 2.5, '#ff8a7a'); circle(cx + 10, baseY - 13, 2.5, '#ff8a7a');
      }
    }
  }

  function drawPlot(plot, state, stageOf) {
    const r = plotRect(plot.c, plot.r);
    const wet = plot.water > 25;
    // Wooden bed frame + soil.
    ctx.fillStyle = PALETTE.bedEdge; rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); ctx.fill();
    ctx.fillStyle = PALETTE.bed; rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 10); ctx.fill();
    ctx.fillStyle = wet ? PALETTE.soilWet : PALETTE.soil;
    rr(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    // Furrows.
    ctx.strokeStyle = wet ? PALETTE.soilWetDark : PALETTE.soilDark;
    ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      const y = r.y + (r.h / 4) * i;
      ctx.beginPath(); ctx.moveTo(r.x + 8, y); ctx.lineTo(r.x + r.w - 8, y); ctx.stroke();
    }
    const cx = r.x + r.w / 2;
    const baseY = r.y + r.h - 16;
    if (plot.crop >= 0) {
      drawCrop(plot, stageOf(plot), cx, baseY);
      if (plot.wilted) text('THIRSTY!', cx, r.y + 20, 13, '#ffb3a0', 'center', 700);
      if (plot.progress >= 1) {
        const bob = Math.sin(t * 4) * 3;
        ctx.strokeStyle = 'rgba(255, 217, 77, 0.9)'; ctx.lineWidth = 3;
        rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 8); ctx.stroke();
        text('READY', cx, r.y + 20 + bob, 13, '#ffd94d', 'center', 700);
      }
      // Water meter.
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; rr(ctx, r.x + 10, r.y + r.h - 10, r.w - 20, 5, 2.5); ctx.fill();
      ctx.fillStyle = PALETTE.water; rr(ctx, r.x + 10, r.y + r.h - 10, (r.w - 20) * (plot.water / 100), 5, 2.5); ctx.fill();
    } else {
      text('+ plant', cx, baseY - 8, 14, 'rgba(255,248,231,0.55)', 'center');
    }
    if (plot.weed) {
      ctx.strokeStyle = PALETTE.weed; ctx.lineWidth = 3;
      for (const [wx, wy] of [[r.x + 14, r.y + 18], [r.x + r.w - 16, r.y + 22], [r.x + 20, r.y + r.h - 22]]) {
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - 6, wy - 12); ctx.moveTo(wx, wy); ctx.lineTo(wx, wy - 14); ctx.moveTo(wx, wy); ctx.lineTo(wx + 6, wy - 12); ctx.stroke();
      }
      text('WEED', cx, r.y + 20, 12, '#b8e39a', 'center', 700);
    }
    if (plot.sparkle > 0) {
      ctx.fillStyle = `rgba(255, 217, 77, ${Math.min(1, plot.sparkle)})`;
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 + t * 2;
        circle(cx + Math.cos(a) * 26, baseY - 26 + Math.sin(a) * 16, 2.5, `rgba(255, 217, 77, ${Math.min(1, plot.sparkle)})`);
      }
    }
  }

  // ---------- gardener ----------
  function drawGardener(state) {
    const x = state.gardenerX;
    const y = 596;
    const bob = Math.sin(t * 6) * 1.5;
    // Shadow, legs, body, head, hat.
    ellipse(x, y + 2, 26, 6, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = '#5b4636'; ctx.fillRect(x - 12, y - 26 + bob, 9, 26); ctx.fillRect(x + 3, y - 26 + bob, 9, 26);
    ctx.fillStyle = '#4a7c59'; rr(ctx, x - 20, y - 52 + bob, 40, 30, 8); ctx.fill();
    ctx.fillStyle = '#8a6242'; ctx.fillRect(x - 20, y - 52 + bob, 40, 8);
    circle(x, y - 62 + bob, 14, '#f2c89b');
    ctx.fillStyle = '#e8b34b'; ellipse(x, y - 70 + bob, 22, 7, '#e8b34b');
    ctx.fillStyle = '#e8b34b'; ctx.beginPath(); ctx.arc(x, y - 70 + bob, 13, Math.PI, 0); ctx.fill();
    circle(x - 5, y - 63 + bob, 2, '#2b2b2b'); circle(x + 5, y - 63 + bob, 2, '#2b2b2b');
    ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x, y - 57 + bob, 5, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    // Watering can in hand when the water tool is on (or while tilting).
    if (state.tool === TOOL_WATER || state.canTilt > 0) {
      const tilt = state.canTilt > 0 ? -0.5 : -0.15;
      ctx.save(); ctx.translate(x + 22, y - 42 + bob); ctx.rotate(tilt);
      ctx.fillStyle = '#7fb3d5'; rr(ctx, -6, -8, 26, 18, 5); ctx.fill();
      ctx.fillStyle = '#5b8fb0'; ctx.fillRect(18, -4, 16, 5);
      ctx.fillStyle = '#9ec9e2'; circle(34, -1, 5, '#9ec9e2');
      ctx.restore();
      if (state.canTilt > 0) {
        ctx.fillStyle = 'rgba(77, 178, 232, 0.8)';
        for (let i = 0; i < 4; i += 1) circle(x + 44 + i * 5, y - 30 + ((t * 90 + i * 17) % 40), 2.5, 'rgba(77, 178, 232, 0.8)');
      }
    } else if (state.tool === TOOL_HARVEST) {
      // Basket in hand.
      ctx.fillStyle = '#a9805a'; rr(ctx, x + 16, y - 34 + bob, 26, 16, 4); ctx.fill();
      circle(x + 24, y - 36 + bob, 5, '#e23b2e'); circle(x + 32, y - 34 + bob, 5, '#f7c948');
    }
  }

  function drawBees(state) {
    for (const b of state.bees) {
      const wob = Math.sin(b.t * 9) * 3;
      ellipse(b.x, b.y + wob, 6, 4, '#f7c948');
      ctx.strokeStyle = '#2b2b2b'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(b.x - 2, b.y + wob - 3); ctx.lineTo(b.x - 2, b.y + wob + 3); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(b.x - 2, b.y + wob - 6, 5, 3, -0.5, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // ---------- HUD ----------
  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.hud; rr(ctx, 12, 10, 1256, 48, 10); ctx.fill();
    // Coins + level + XP.
    circle(40, 34, 12, '#ffd94d'); text('¢', 40, 39, 16, '#8a6a10', 'center', 700);
    text(`${state.coins}`, 60, 40, 24, PALETTE.text, 'left', 700);
    text(`Lv ${state.level}`, 150, 39, 20, '#ffd94d', 'left', 700);
    const nextXp = state.level < 6 ? [0, 60, 150, 300, 520, 800][state.level] : 800;
    const prevXp = state.level === 1 ? 0 : [0, 60, 150, 300, 520, 800][state.level - 1];
    const frac = Math.min(1, (state.xp - prevXp) / Math.max(1, nextXp - prevXp));
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, 215, 26, 120, 12, 6); ctx.fill();
    ctx.fillStyle = '#8fce62'; rr(ctx, 215, 26, 120 * frac, 12, 6); ctx.fill();
    text(`XP ${state.xp}/${nextXp}`, 345, 39, 14, PALETTE.muted, 'left');
    // Season calendar — the heart of the HUD.
    const s = SEASONS[state.season];
    text(`${s.name} · Day ${state.day}/${SEASON_DAYS}`, 640, 30, 20, s.color === '#7fb3d5' ? '#cfe6f5' : PALETTE.text, 'center', 700);
    for (let d = 0; d < SEASON_DAYS; d += 1) {
      const x = 520 + d * 24;
      circle(x, 44, 6, d < state.day ? s.color : 'rgba(255,255,255,0.3)');
      if (d === state.day - 1) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, 44, 9, 0, Math.PI * 2); ctx.stroke(); }
    }
    // Day progress + weather.
    const dayFrac = state.dayT / 45;
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; rr(ctx, 1060, 26, 110, 10, 5); ctx.fill();
    ctx.fillStyle = '#ffd94d'; rr(ctx, 1060, 26, 110 * dayFrac, 10, 5); ctx.fill();
    text(state.weather === 'rainy' ? '🌧 Rain' : state.weather === 'cloudy' ? '☁ Cloudy' : '☀ Sunny', 1180, 39, 15, PALETTE.text, 'left');
    // Toast message.
    if (state.messageT > 0) {
      ctx.fillStyle = 'rgba(20,32,20,0.85)';
      const w = ctx.measureText(state.message).width + 36;
      rr(ctx, 640 - w / 2, 66, w, 30, 15); ctx.fill();
      text(state.message, 640, 87, 15, PALETTE.text, 'center');
    }
  }

  // ---------- right panel: orders + basket ----------
  function drawRightPanel(state, sellButton) {
    ctx.fillStyle = PALETTE.hud; rr(ctx, RIGHT.x, RIGHT.y, RIGHT.w, 452, 12); ctx.fill();
    text('📋 Market Orders', RIGHT.x + 16, RIGHT.y + 30, 19, PALETTE.gold, 'left', 700);
    state.orders.forEach((o, i) => {
      const y = RIGHT.y + 52 + i * 62;
      const done = o.have >= o.need;
      ctx.fillStyle = done ? 'rgba(143, 206, 98, 0.25)' : 'rgba(255,255,255,0.07)';
      rr(ctx, RIGHT.x + 12, y, RIGHT.w - 24, 52, 8); ctx.fill();
      const def = CROPS[o.crop];
      circle(RIGHT.x + 38, y + 26, 12, def.fruit);
      text(`${def.name}  ${o.have}/${o.need}`, RIGHT.x + 58, y + 24, 16, PALETTE.text, 'left', 700);
      text(done ? '✓ Done — auto-paid' : `Reward ${o.reward}¢`, RIGHT.x + 58, y + 44, 13, done ? '#8fce62' : PALETTE.muted, 'left');
      if (state.season === def.season) text('★ in season', RIGHT.x + RIGHT.w - 22, y + 24, 12, '#ffd94d', 'right');
    });
    text('🧺 Harvest Basket', RIGHT.x + 16, RIGHT.y + 248, 19, PALETTE.gold, 'left', 700);
    let total = 0;
    CROPS.forEach((def, i) => {
      const y = RIGHT.y + 272 + i * 22;
      const n = state.harvest[i];
      const price = def.season === state.season ? Math.ceil(def.sell * 1.5) : def.sell;
      total += n * price;
      circle(RIGHT.x + 28, y - 4, 8, def.fruit);
      text(`${def.name}`, RIGHT.x + 44, y, 15, PALETTE.text, 'left');
      text(n > 0 ? `× ${n}  ·  ${price}¢ each` : '× 0', RIGHT.x + RIGHT.w - 22, y, 14, n > 0 ? PALETTE.text : PALETTE.muted, 'right');
    });
    // Sell button.
    ctx.fillStyle = total > 0 ? '#e8b34b' : 'rgba(255,255,255,0.15)';
    rr(ctx, sellButton.x, sellButton.y, sellButton.w, sellButton.h, 10); ctx.fill();
    text(total > 0 ? `SELL ALL — ${total}¢  (S)` : 'SELL ALL  (S)', sellButton.x + sellButton.w / 2, sellButton.y + 25, 17, total > 0 ? '#3a2a10' : PALETTE.muted, 'center', 700);
    text(`Harvested ${state.harvested} · Orders done ${state.orderDone}`, RIGHT.x + 16, RIGHT.y + 442, 13, PALETTE.muted, 'left');
  }

  // ---------- bottom toolbar ----------
  function drawToolbar(state, toolButtons, seedCards) {
    ctx.fillStyle = PALETTE.hud; rr(ctx, 12, TOOLBAR.y, 1256, TOOLBAR.h, 12); ctx.fill();
    const tools = [
      { id: TOOL_SEED, label: 'Seeds', key: '1–6', icon: '🌱' },
      { id: TOOL_WATER, label: 'Water', key: 'Q', icon: '💧' },
      { id: TOOL_HARVEST, label: 'Harvest', key: 'E', icon: '🧺' },
      { id: TOOL_SHOVEL, label: 'Shovel', key: 'V', icon: '⛏' },
    ];
    tools.forEach((tool, i) => {
      const b = toolButtons[i];
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? '#e8b34b' : 'rgba(255,255,255,0.12)';
      rr(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
      text(tool.icon, b.x + b.w / 2, b.y + 26, 22, '#fff', 'center');
      text(tool.label, b.x + b.w / 2, b.y + 48, 14, active ? '#3a2a10' : PALETTE.text, 'center', 700);
      text(tool.key, b.x + b.w / 2, b.y + 64, 11, active ? '#6b4a10' : PALETTE.muted, 'center');
    });
    // Seed cards.
    CROPS.forEach((def, i) => {
      const card = seedCards[i];
      const locked = def.level > state.level;
      const selected = state.tool === TOOL_SEED && state.selectedCrop === i;
      ctx.fillStyle = selected ? '#e8b34b' : locked ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.12)';
      rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.fill();
      if (def.season === state.season && !locked) {
        ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2;
        rr(ctx, card.x, card.y, card.w, card.h, 10); ctx.stroke();
      }
      circle(card.x + 26, card.y + 22, 12, locked ? '#777' : def.fruit);
      text(def.name, card.x + 44, card.y + 20, 14, locked ? '#999' : PALETTE.text, 'left', 700);
      text(locked ? `Lv ${def.level} 🔒` : `× ${state.seeds[i]} · ${def.seed}¢`, card.x + 44, card.y + 38, 12, locked ? '#999' : PALETTE.muted, 'left');
      text(`[${i + 1}]`, card.x + 12, card.y + 58, 11, PALETTE.muted, 'left');
      text(`sell ${def.season === state.season ? Math.ceil(def.sell * 1.5) : def.sell}¢`, card.x + card.w - 12, card.y + 58, 11, PALETTE.muted, 'right');
    });
    text('Click a bed to plant · water · harvest.  B buys 5 seeds · P pauses · M mutes', 640, TOOLBAR.y + 90, 13, PALETTE.muted, 'center');
  }

  // ---------- panels ----------
  function drawPanel(title, lines, prompt, accent) {
    const w = 680;
    const h = 150 + lines.length * 30;
    const x = (FIELD.width - w) / 2;
    const y = (FIELD.height - h) / 2 - 20;
    ctx.fillStyle = PALETTE.panel; rr(ctx, x, y, w, h, 16); ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 2; rr(ctx, x, y, w, h, 16); ctx.stroke();
    text(title, FIELD.width / 2, y + 56, 40, accent || PALETTE.gold, 'center', 700);
    lines.forEach((line, i) => text(line, FIELD.width / 2, y + 100 + i * 30, 18, PALETTE.muted, 'center'));
    text(prompt, FIELD.width / 2, y + h - 24, 18, PALETTE.gold, 'center', 700);
  }

  function draw(state, screen, best, ui) {
    t += 1 / 60;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#1d2b1d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSky(state);
    for (const p of state.plots) drawPlot(p, state, ui.stageOf);
    drawBees(state);
    drawRain(state);
    drawGardener(state);
    // Particles and floating text.
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
      circle(pt.x, pt.y, pt.size, pt.color);
    }
    ctx.globalAlpha = 1;
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
      text(f.text, f.x, f.y, 16, f.color, 'center', 700);
    }
    ctx.globalAlpha = 1;
    drawHud(state, best);
    drawRightPanel(state, ui.sellButton);
    drawToolbar(state, ui.toolButtons, ui.seedCards);
    // Hover highlight on the bed under the mouse.
    if (screen === SCREEN_PLAY && state.mouseIn) {
      const p = ui.plotAt(state.mouseX, state.mouseY);
      if (p) {
        const r = plotRect(p.c, p.r);
        ctx.strokeStyle = 'rgba(255, 248, 231, 0.85)'; ctx.lineWidth = 3;
        rr(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10); ctx.stroke();
      }
    }
    if (screen === SCREEN_TITLE) {
      drawPanel('🌻 Golden Hour Garden', [
        'Plant seeds, water them, and harvest at the perfect moment.',
        'Fill market orders, level up, and unlock corn and pumpkins.',
        'Seasons change every 10 days — in-season crops grow',
        'faster and sell for 50% more. Mind the weeds!',
      ], 'Click or press Space to start gardening', '#ffd94d');
    } else if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The garden waits for you.', 'Your crops will not grow thirsty while paused.'], 'Press P or click to resume');
    } else if (screen === SCREEN_SUMMARY && state.seasonSummary) {
      const s = state.seasonSummary;
      drawPanel(`${s.season} has arrived!`, [
        `Total earned so far: ${s.earned} coins · Harvested: ${s.harvested} crops`,
        `Market orders completed: ${s.orders}`,
        'New season, new favourites — check the gold-framed crops on the seed bar.',
      ], 'Click or press Space to keep gardening');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
