// Keyboard and pointer input. Held keys are not needed here — the garden is
// driven by the mouse — but one-shot presses (start, pause, tool keys,
// buy, sell, mute) are queued as bit flags and taken once by the loop, so a
// press between two frames is never lost and never counted twice.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_BUY = 8;
export const ACTION_SELL = 16;
export const ACTION_TOOL = 32; // payload in toolKey

import { TOOL_HARVEST, TOOL_SEED, TOOL_SHOVEL, TOOL_WATER } from './world.js';

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(canvas, world) {
  let actions = 0;
  let toolKey = null;
  let seedKey = -1;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) { if (!event.repeat) actions |= ACTION_CONFIRM; }
    else if (PAUSE.has(event.code)) { if (!event.repeat) actions |= ACTION_PAUSE; }
    else if (event.code === 'KeyM') { if (!event.repeat) actions |= ACTION_MUTE; }
    else if (event.code === 'KeyB') { if (!event.repeat) actions |= ACTION_BUY; }
    else if (event.code === 'KeyS') { if (!event.repeat) actions |= ACTION_SELL; }
    else if (event.code === 'KeyQ') { toolKey = TOOL_WATER; actions |= ACTION_TOOL; }
    else if (event.code === 'KeyE') { toolKey = TOOL_HARVEST; actions |= ACTION_TOOL; }
    else if (event.code === 'KeyV') { toolKey = TOOL_SHOVEL; actions |= ACTION_TOOL; }
    else if (event.code === 'Digit1' || event.code === 'Digit2' || event.code === 'Digit3' ||
      event.code === 'Digit4' || event.code === 'Digit5' || event.code === 'Digit6') {
      seedKey = Number(event.code.slice(5)) - 1;
      toolKey = TOOL_SEED; actions |= ACTION_TOOL;
    } else return;
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const s = world.state;
    s.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    s.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    s.mouseIn = true;
  });
  canvas.addEventListener('pointerleave', () => { world.state.mouseIn = false; });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      const tk = toolKey; toolKey = null;
      const sk = seedKey; seedKey = -1;
      return { taken, toolKey: tk, seedKey: sk };
    },
  };
}
