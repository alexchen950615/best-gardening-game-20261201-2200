// Screenshot scenes behind ?shot=start|play|end. Each one sets the world to a
// fixed, hand-staged state (no randomness at shot time), so the same seed
// always gives the same frame and the picture is what real play looks like.
import { CROPS, GRID, WATER_MAX } from './config.js';
import { TOOL_HARVEST, TOOL_SEED, TOOL_WATER } from './world.js';
import { SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

function setPlot(world, c, r, crop, progress, water, weed) {
  const p = world.state.plots[r * GRID.cols + c];
  p.crop = crop; p.progress = progress; p.water = water; p.dry = 0;
  p.wilted = false; p.weed = !!weed; p.sparkle = progress >= 1 ? 1 : 0;
}

export function stageShot(name, world) {
  const s = world.state;
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Title over a young spring garden: sprouts and young plants everywhere.
    s.season = 0; s.day = 2; s.dayT = 20; s.weather = 'sunny';
    setPlot(world, 0, 0, 0, 0.1, 80);
    setPlot(world, 1, 0, 1, 0.35, 70);
    setPlot(world, 2, 0, 2, 0.6, 60);
    setPlot(world, 3, 0, 1, 0.9, 50);
    setPlot(world, 0, 1, 0, 0.45, 75);
    setPlot(world, 1, 1, 3, 0.2, 65);
    setPlot(world, 2, 1, 1, 0.7, 55);
    setPlot(world, 0, 2, 2, 0.3, 70);
    setPlot(world, 1, 2, 0, 0.8, 60);
    s.tool = TOOL_SEED; s.selectedCrop = 1;
    s.coins = 30; s.gardenerX = 640;
    s.orders[0] = { crop: 0, need: 2, have: 0, reward: 20 };
    s.orders[1] = { crop: 1, need: 3, have: 1, reward: 35 };
    s.orders[2] = { crop: 2, need: 2, have: 0, reward: 28 };
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Mid-game summer: crops at every stage, the watering can in hand,
    // water droplets in the air, a full seed bar and a busy order board.
    s.season = 1; s.day = 4; s.dayT = 26; s.weather = 'sunny';
    s.coins = 86; s.xp = 74; s.level = 2; s.harvested = 9; s.earned = 74;
    s.seeds = [3, 5, 2, 4, 1, 0];
    s.harvest = [2, 1, 0, 3, 0, 0];
    setPlot(world, 0, 0, 0, 1, 40);            // carrot ready
    setPlot(world, 1, 0, 1, 0.62, 80);          // tomato growing
    setPlot(world, 2, 0, 2, 0.3, 65);           // sunflower sprout
    setPlot(world, 3, 0, 1, 1, 30);             // tomato ready
    setPlot(world, 0, 1, 3, 0.85, 55);          // strawberry nearly ripe
    setPlot(world, 1, 1, 4, 0.45, 90, true);    // corn + weed
    setPlot(world, 2, 1, 0, 0.15, 70);          // carrot sprout
    setPlot(world, 3, 1, 2, 1, 20);             // sunflower ready
    setPlot(world, 0, 2, 1, 0.5, 75);
    setPlot(world, 2, 2, 3, 0.7, 60);
    setPlot(world, 3, 2, 0, 0.95, 45);
    s.tool = TOOL_WATER; s.selectedCrop = 1;
    s.mouseIn = true; s.mouseX = 560; s.mouseY = 300; s.gardenerX = 560;
    s.canTilt = 1;
    for (let i = 0; i < 10; i += 1) {
      s.particles.push({ x: 600 + i * 6, y: 240 + i * 8, vx: 0, vy: 140, t: 0.2, life: 0.6, color: '#4db2e8', size: 3 });
    }
    s.orders[0] = { crop: 1, need: 3, have: 2, reward: 35 };
    s.orders[1] = { crop: 0, need: 2, have: 2, reward: 20 };
    s.orders[2] = { crop: 2, need: 2, have: 0, reward: 28 };
    return { screen: SCREEN_PLAY, best: 86 };
  }
  // end: autumn harvest bounty — season summary over a garden full of ripe crops.
  s.season = 2; s.day = 1; s.dayT = 5; s.weather = 'sunny';
  s.coins = 214; s.xp = 168; s.level = 3; s.harvested = 27; s.earned = 214; s.orderDone = 4;
  s.seeds = [2, 3, 1, 2, 2, 3];
  s.harvest = [4, 3, 2, 2, 1, 1];
  setPlot(world, 0, 0, 5, 1, 30);
  setPlot(world, 1, 0, 1, 1, 25);
  setPlot(world, 2, 0, 5, 0.9, 40);
  setPlot(world, 3, 0, 4, 1, 35);
  setPlot(world, 0, 1, 1, 1, 20);
  setPlot(world, 1, 1, 3, 1, 30);
  setPlot(world, 2, 1, 2, 1, 25);
  setPlot(world, 3, 1, 0, 1, 30);
  setPlot(world, 0, 2, 5, 1, 35);
  setPlot(world, 1, 2, 4, 0.95, 45);
  setPlot(world, 2, 2, 1, 1, 20);
  setPlot(world, 3, 2, 3, 1, 25);
  s.tool = TOOL_HARVEST; s.selectedCrop = 5;
  s.gardenerX = 700;
  s.orders[0] = { crop: 5, need: 2, have: 2, reward: 52 };
  s.orders[1] = { crop: 1, need: 3, have: 1, reward: 35 };
  s.orders[2] = { crop: 4, need: 2, have: 0, reward: 38 };
  s.seasonSummary = { season: 'Autumn', earned: 214, harvested: 27, orders: 4 };
  return { screen: SCREEN_SUMMARY, best: 214 };
}
