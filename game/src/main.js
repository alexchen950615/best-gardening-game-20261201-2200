// Golden Hour Garden — boot and the one loop: input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, paused, season summary.
// ?seed=N fixes the random stream. ?shot=start|play|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, CROPS, GRID, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER } from './world.js';
import { ACTION_BUY, ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_SELL, ACTION_TOOL, createInput } from './input.js';
import { createRenderer, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';
import { createSfx } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const sfx = createSfx();
const world = createWorld(createRandom(seed), sfx);
const renderer = createRenderer(canvas);

// Clickable UI: tool buttons, seed cards and the sell button, in logical coords.
const toolButtons = [
  { x: 24, y: 612, w: 86, h: 70, tool: TOOL_SEED },
  { x: 118, y: 612, w: 86, h: 70, tool: TOOL_WATER },
  { x: 212, y: 612, w: 86, h: 70, tool: TOOL_HARVEST },
  { x: 306, y: 612, w: 86, h: 70, tool: TOOL_SHOVEL },
];
const seedCards = CROPS.map((_, i) => ({ x: 420 + i * 132, y: 612, w: 124, h: 70 }));
const sellButton = { x: 880, y: 462, w: 360, h: 36 };
const ui = {
  toolButtons, seedCards, sellButton,
  stageOf: (p) => world.stageOf(p),
  plotAt: (x, y) => world.plotAt(x, y),
};

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* private windows */ }
}

function toLogical(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 720,
  };
}
function inRect(p, r) { return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h; }

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, world);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) { status.textContent = message; }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ready.');
  }

  function handleClick(event) {
    const p = toLogical(event);
    const s = world.state;
    // Toolbar clicks first.
    for (const b of toolButtons) {
      if (inRect(p, b)) { s.tool = b.tool; return; }
    }
    for (let i = 0; i < seedCards.length; i += 1) {
      if (inRect(p, seedCards[i])) {
        s.selectedCrop = i; s.tool = TOOL_SEED;
        if (CROPS[i].level > s.level) sfx.plant();
        return;
      }
    }
    if (inRect(p, sellButton)) { world.sellAll(); return; }
    // Garden beds.
    const plot = world.plotAt(p.x, p.y);
    if (plot) {
      if (screen === SCREEN_PLAY) world.actOn(plot);
      return;
    }
    // Clicking anywhere else confirms on title / summary screens.
    if (screen === SCREEN_TITLE) startGame();
    else if (screen === SCREEN_SUMMARY) { s.seasonSummary = null; screen = SCREEN_PLAY; }
  }
  canvas.addEventListener('pointerdown', handleClick);

  function handleActions() {
    const { taken, toolKey, seedKey } = input.takeActions();
    const s = world.state;
    if (toolKey) {
      s.tool = toolKey;
      if (seedKey >= 0) s.selectedCrop = seedKey;
    }
    if (taken & ACTION_MUTE) {
      const muted = sfx.toggleMute();
      s.message = muted ? 'Sound off (M to turn back on).' : 'Sound on.';
      s.messageT = 2;
    }
    if (taken & ACTION_BUY && screen === SCREEN_PLAY) world.buySeeds();
    if (taken & ACTION_SELL && screen === SCREEN_PLAY) world.sellAll();
    if (taken & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_SUMMARY) { s.seasonSummary = null; screen = SCREEN_PLAY; }
    }
    if (taken & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
      else if (screen === SCREEN_PAUSED) { screen = SCREEN_PLAY; announce('Playing.'); }
    }
  }

  function step() {
    const events = world.step(STEP);
    if (events & 256) { // EVENT_SEASON
      screen = SCREEN_SUMMARY;
      announce(`A new season has begun: ${world.state.seasonSummary.season}.`);
    }
    if (world.state.earned > best) { best = world.state.earned; saveBest(best); }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) { step(); accumulator -= STEP; }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best, ui);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) { screen = SCREEN_PAUSED; announce('Paused.'); }
  });

  announce('Golden Hour Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
