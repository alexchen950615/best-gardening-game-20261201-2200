// Golden Hour Garden — rules and state, no drawing and no browser in it:
// plots, crops and growth stages, water, wilting, weeds, seasons and the
// day cycle, seeds and harvest inventory, coins, XP and levels, orders,
// particles and floating text. step() advances one fixed step and returns
// what happened as bit flags, so the caller can play sounds without the
// world knowing about screens.
import {
  CROPS, DAY_SECONDS, GRID, LEVEL_XP, SEASON_DAYS, SEASONS,
  START_COINS, START_SEEDS, WATER_DRAIN, WATER_MAX, WATER_PER_CAN,
  WEED_EVERY, WILT_SECONDS, XP_PER_HARVEST, XP_PER_ORDER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_LEVEL = 16;
export const EVENT_ORDER = 32;
export const EVENT_WEED = 64;
export const EVENT_DAY = 128;
export const EVENT_SEASON = 256;

export const TOOL_SEED = 'seed';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_SHOVEL = 'shovel';

export function plotRect(c, r) {
  return {
    x: GRID.x + c * (GRID.w + GRID.gapX),
    y: GRID.y + r * (GRID.h + GRID.gapY),
    w: GRID.w, h: GRID.h,
  };
}

export function createWorld(random, sfx) {
  const plots = [];
  for (let r = 0; r < GRID.rows; r += 1) {
    for (let c = 0; c < GRID.cols; c += 1) {
      plots.push({ c, r, crop: -1, progress: 0, water: 0, dry: 0, wilted: false, weed: false, sparkle: 0 });
    }
  }
  const state = {
    plots,
    tool: TOOL_SEED,
    selectedCrop: 1, // tomato by default
    seeds: CROPS.map(() => START_SEEDS),
    harvest: CROPS.map(() => 0),
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    xp: 0,
    level: 1,
    day: 1, // day within the season, 1..SEASON_DAYS
    season: 0, // 0 Spring, 1 Summer, 2 Autumn, 3 Winter
    dayT: 0, // seconds into the current day
    weather: 'sunny', // sunny | cloudy | rainy
    weatherT: 0,
    weedT: WEED_EVERY,
    orders: [],
    orderDone: 0,
    particles: [],
    floats: [],
    bees: [{ x: 200, y: 120, t: 0 }, { x: 900, y: 90, t: 2 }, { x: 600, y: 150, t: 4 }],
    gardenerX: 640,
    mouseX: 640, mouseY: 400, mouseIn: false,
    canTilt: 0,
    message: '',
    messageT: 0,
    seasonSummary: null,
    stats: { planted: 0, watered: 0, weeded: 0 },
  };

  function seasonOf(crop) { return SEASONS[state.season]; }
  function cropDef(i) { return CROPS[i]; }
  function stageOf(plot) {
    if (plot.crop < 0) return -1;
    const p = plot.progress;
    return p < 0.25 ? 0 : p < 0.55 ? 1 : p < 0.9 ? 2 : 3;
  }
  function isReady(plot) { return plot.crop >= 0 && plot.progress >= 1; }
  function growthRate(plot) {
    const def = CROPS[plot.crop];
    let rate = 1 / def.grow;
    if (def.season === state.season) rate *= 1.5;
    if (plot.weed) rate *= 0.5;
    return rate;
  }
  function sellPrice(i) {
    const def = CROPS[i];
    return def.season === state.season ? Math.ceil(def.sell * 1.5) : def.sell;
  }

  function makeOrder() {
    const unlocked = CROPS.map((d, i) => i).filter((i) => CROPS[i].level <= state.level);
    const crop = unlocked[Math.floor(random() * unlocked.length)];
    const need = 2 + Math.floor(random() * 3);
    return { crop, need, have: 0, reward: CROPS[crop].sell * need + 8 + state.level * 2 };
  }
  function refreshOrders() {
    while (state.orders.length < 3) state.orders.push(makeOrder());
  }

  function addFloat(x, y, text, color) {
    state.floats.push({ x, y, text, color: color || '#ffd94d', t: 0 });
    if (state.floats.length > 24) state.floats.shift();
  }
  function burst(x, y, color, n, spread) {
    for (let i = 0; i < n; i += 1) {
      state.particles.push({
        x, y, vx: (random() - 0.5) * (spread || 90), vy: -40 - random() * 70,
        t: 0, life: 0.5 + random() * 0.4, color, size: 2 + random() * 3,
      });
    }
    if (state.particles.length > 200) state.particles.splice(0, state.particles.length - 200);
  }
  function say(text, seconds) {
    state.message = text;
    state.messageT = seconds || 2.5;
  }
  function addXp(amount) {
    state.xp += amount;
    let leveled = false;
    while (state.level < LEVEL_XP.length && state.xp >= LEVEL_XP[state.level]) {
      state.level += 1;
      leveled = true;
    }
    return leveled;
  }

  function reset() {
    for (const p of plots) { p.crop = -1; p.progress = 0; p.water = 0; p.dry = 0; p.wilted = false; p.weed = false; p.sparkle = 0; }
    state.tool = TOOL_SEED;
    state.selectedCrop = 1;
    state.seeds = CROPS.map(() => START_SEEDS);
    state.harvest = CROPS.map(() => 0);
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.xp = 0;
    state.level = 1;
    state.day = 1;
    state.season = 0;
    state.dayT = 0;
    state.weather = 'sunny';
    state.weatherT = 0;
    state.weedT = WEED_EVERY;
    state.orders = [];
    state.orderDone = 0;
    state.particles = [];
    state.floats = [];
    state.message = '';
    state.messageT = 0;
    state.seasonSummary = null;
    state.stats = { planted: 0, watered: 0, weeded: 0 };
    refreshOrders();
  }

  function plotAt(x, y) {
    for (const p of plots) {
      const r = plotRect(p.c, p.r);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return p;
    }
    return null;
  }

  /** Plant / water / harvest / clear, depending on the active tool. */
  function actOn(plot) {
    const r = plotRect(plot.c, plot.r);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let events = 0;
    if (state.tool === TOOL_SEED) {
      if (plot.crop >= 0) { say('This bed is already planted — water it or wait for harvest.'); return 0; }
      const i = state.selectedCrop;
      if (CROPS[i].level > state.level) { say(`${CROPS[i].name} unlocks at level ${CROPS[i].level}. Keep harvesting!`); return 0; }
      if (state.seeds[i] <= 0) { say(`Out of ${CROPS[i].name} seeds — press B to buy 5 for ${CROPS[i].seed * 5} coins.`); return 0; }
      state.seeds[i] -= 1;
      plot.crop = i; plot.progress = 0; plot.water = 25; plot.dry = 0; plot.wilted = false;
      state.stats.planted += 1;
      burst(cx, cy, '#8fce62', 10, 60);
      if (sfx) sfx.plant();
      return EVENT_PLANT;
    }
    if (state.tool === TOOL_WATER) {
      if (plot.crop < 0) { say('Nothing planted here yet — pick a seed first.'); return 0; }
      if (plot.water >= WATER_MAX) { say('This bed is already soaked.'); return 0; }
      plot.water = Math.min(WATER_MAX, plot.water + WATER_PER_CAN);
      plot.dry = 0;
      if (plot.wilted) { plot.wilted = false; say('Revived! A drink brings it back.'); }
      state.stats.watered += 1;
      state.canTilt = 1;
      for (let i = 0; i < 8; i += 1) {
        state.particles.push({ x: cx - 20 + random() * 40, y: cy - 30, vx: (random() - 0.5) * 30, vy: 120 + random() * 60, t: 0, life: 0.5, color: '#4db2e8', size: 3 });
      }
      if (sfx) sfx.water();
      return EVENT_WATER;
    }
    if (state.tool === TOOL_HARVEST) {
      if (!isReady(plot)) {
        if (plot.crop < 0) say('Nothing to harvest here.');
        else say('Not ripe yet — keep it watered and it will be ready soon.');
        return 0;
      }
      const i = plot.crop;
      state.harvest[i] += 1;
      state.harvested += 1;
      plot.crop = -1; plot.progress = 0; plot.water = 0; plot.dry = 0; plot.wilted = false;
      burst(cx, cy - 10, CROPS[i].fruit, 14, 110);
      addFloat(cx, cy - 30, `+1 ${CROPS[i].name}`, '#fff8e7');
      for (const o of state.orders) if (o.crop === i && o.have < o.need) o.have += 1;
      if (addXp(XP_PER_HARVEST)) events |= EVENT_LEVEL;
      if (sfx) sfx.harvest();
      return EVENT_HARVEST | events;
    }
    // Shovel: clear weeds and wilted crops.
    if (plot.weed) {
      plot.weed = false;
      state.stats.weeded += 1;
      state.coins += 1; state.earned += 1;
      addFloat(cx, cy - 20, '+1', '#ffd94d');
      burst(cx, cy, '#3f7d33', 8, 70);
      if (sfx) sfx.weed();
      return EVENT_WEED;
    }
    if (plot.crop >= 0 && plot.wilted) {
      plot.crop = -1; plot.progress = 0; plot.water = 0; plot.dry = 0; plot.wilted = false;
      say('Cleared the wilted plant. The bed is ready again.');
      return EVENT_WEED;
    }
    say('Nothing to clear here.');
    return 0;
  }

  function buySeeds() {
    const i = state.selectedCrop;
    const cost = CROPS[i].seed * 5;
    if (CROPS[i].level > state.level) { say(`${CROPS[i].name} unlocks at level ${CROPS[i].level}.`); return false; }
    if (state.coins < cost) { say(`Need ${cost} coins for 5 ${CROPS[i].name} seeds — sell your harvest first (S).`); return false; }
    state.coins -= cost;
    state.seeds[i] += 5;
    say(`Bought 5 ${CROPS[i].name} seeds for ${cost} coins.`);
    if (sfx) sfx.coin();
    return true;
  }

  function sellAll() {
    let total = 0;
    let count = 0;
    for (let i = 0; i < CROPS.length; i += 1) {
      if (state.harvest[i] > 0) {
        total += state.harvest[i] * sellPrice(i);
        count += state.harvest[i];
        state.harvest[i] = 0;
      }
    }
    if (count === 0) { say('Basket is empty — harvest something ripe first.'); return 0; }
    state.coins += total;
    state.earned += total;
    addFloat(1050, 120, `+${total} coins`, '#ffd94d');
    if (sfx) sfx.coin();
    return EVENT_COIN;
  }

  function claimOrders() {
    let events = 0;
    for (let i = 0; i < state.orders.length; i += 1) {
      const o = state.orders[i];
      if (o.have >= o.need) {
        state.coins += o.reward;
        state.earned += o.reward;
        state.orderDone += 1;
        if (addXp(XP_PER_ORDER)) events |= EVENT_LEVEL;
        addFloat(1050, 150, `Order done! +${o.reward}`, '#ffd94d');
        state.orders[i] = makeOrder();
        events |= EVENT_ORDER;
        if (sfx) sfx.order();
      }
    }
    return events;
  }

  function rollWeather() {
    const roll = random();
    const next = roll < 0.55 ? 'sunny' : roll < 0.8 ? 'cloudy' : 'rainy';
    if (next === 'rainy' && state.weather !== 'rainy') {
      for (const p of plots) if (p.crop >= 0) p.water = Math.min(WATER_MAX, p.water + 40);
      say('Rain! Every bed gets a free drink.');
      if (sfx) sfx.rain();
    }
    state.weather = next;
  }

  function endDay() {
    state.dayT = 0;
    state.day += 1;
    rollWeather();
    let events = EVENT_DAY;
    if (state.day > SEASON_DAYS) {
      state.day = 1;
      state.season = (state.season + 1) % 4;
      state.seasonSummary = {
        season: SEASONS[state.season].name,
        earned: state.earned, harvested: state.harvested, orders: state.orderDone,
      };
      events |= EVENT_SEASON;
      if (sfx) sfx.level();
    }
    return events;
  }

  function spawnWeed() {
    const planted = plots.filter((p) => p.crop >= 0 && !p.weed);
    if (planted.length === 0) return;
    const p = planted[Math.floor(random() * planted.length)];
    p.weed = true;
    const r = plotRect(p.c, p.r);
    addFloat(r.x + r.w / 2, r.y + 14, 'Weeds!', '#cfe3b8');
  }

  function step(dt) {
    let events = 0;
    state.dayT += dt;
    if (state.dayT >= DAY_SECONDS) events |= endDay();
    state.weatherT += dt;

    // Growth: only while watered; dry beds stall and then wilt.
    for (const p of plots) {
      if (p.crop < 0) continue;
      if (p.sparkle > 0) p.sparkle -= dt;
      if (p.water > 0) {
        p.water = Math.max(0, p.water - WATER_DRAIN * dt);
        p.dry = 0;
        if (p.progress < 1) {
          p.progress = Math.min(1, p.progress + growthRate(p) * dt);
          if (p.progress >= 1 && p.sparkle <= 0) { p.sparkle = 1.2; burst(plotRect(p.c, p.r).x + GRID.w / 2, plotRect(p.c, p.r).y + 30, '#ffd94d', 8, 70); }
        }
      } else {
        p.dry += dt;
        if (p.dry > WILT_SECONDS && !p.wilted) {
          p.wilted = true;
          const r = plotRect(p.c, p.r);
          addFloat(r.x + GRID.w / 2, r.y + 16, 'Thirsty!', '#ffb3a0');
        }
      }
    }

    // Weeds creep in.
    state.weedT -= dt;
    if (state.weedT <= 0) { spawnWeed(); state.weedT = WEED_EVERY * (0.7 + random() * 0.6); }

    // Particles and floating text.
    for (const pt of state.particles) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 160 * dt; }
    state.particles = state.particles.filter((pt) => pt.t < pt.life);
    for (const f of state.floats) { f.t += dt; f.y -= 26 * dt; }
    state.floats = state.floats.filter((f) => f.t < 1.4);

    // Bees drift.
    for (const b of state.bees) {
      b.t += dt;
      b.x += Math.sin(b.t * 1.7) * 22 * dt;
      b.y += Math.cos(b.t * 2.3) * 12 * dt;
      if (b.x < 120) b.x = 120; if (b.x > 1160) b.x = 1160;
    }

    // Gardener follows the mouse along the path.
    const target = state.mouseIn ? state.mouseX : 640;
    state.gardenerX += (target - state.gardenerX) * Math.min(1, dt * 6);
    if (state.canTilt > 0) state.canTilt = Math.max(0, state.canTilt - dt * 2);

    if (state.messageT > 0) state.messageT -= dt;
    events |= claimOrders();
    return events;
  }

  reset();
  return {
    state, reset, step, plotAt, actOn, buySeeds, sellAll,
    stageOf, isReady, sellPrice, seasonOf, cropDef,
  };
}
