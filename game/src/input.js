// Keyboard + mouse. Translates raw events into world actions via callbacks
// supplied by main.js; knows nothing about game rules.

const KEY_ACTIONS = {
  Enter: 'start', KeyS: 'shop', KeyV: 'sell', KeyH: 'help', KeyJ: 'journal',
  KeyP: 'pause', KeyQ: 'bait', KeyR: 'restart',
  Digit1: 'spot:0', Digit2: 'spot:1', Digit3: 'spot:2',
};

export function attachInput(canvas, view, handlers) {
  let holding = false;
  const toView = (ev) => {
    const r = canvas.getBoundingClientRect();
    const scale = Math.min(r.width / view.w, r.height / view.h);
    const ox = (r.width - view.w * scale) / 2;
    const oy = (r.height - view.h * scale) / 2;
    return { x: (ev.clientX - r.left - ox) / scale, y: (ev.clientY - r.top - oy) / scale };
  };

  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (!ev.repeat) { holding = true; handlers.press(); }
      return;
    }
    if (ev.code === 'KeyM') { handlers.mute(); return; }
    if (ev.code === 'Escape') { handlers.action('close'); return; }
    const act = KEY_ACTIONS[ev.code];
    if (act && !ev.repeat) handlers.action(act);
  });
  window.addEventListener('keyup', (ev) => {
    if (ev.code === 'Space') { holding = false; handlers.release(); }
  });
  canvas.addEventListener('pointerdown', (ev) => {
    const p = toView(ev);
    if (handlers.click(p.x, p.y)) return;      // a button ate the click
    holding = true; handlers.press(p);
  });
  window.addEventListener('pointerup', () => {
    if (holding) { holding = false; handlers.release(); }
  });
  canvas.addEventListener('pointermove', (ev) => {
    const p = toView(ev);
    handlers.aim(p.x, p.y);
  });
  return { isHolding: () => holding };
}
