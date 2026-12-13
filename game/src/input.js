// input.js — keyboard + pointer, normalised into "held" (cast/reel) and
// one-shot presses (hook, panels, spot/bait switches). Space and mouse/touch
// are the same verb, so the whole game plays with one button if you like.
export class Input {
  constructor(canvas, W, H) {
    this.held = false;          // space / pointer currently down
    this.pressed = new Set();   // codes pressed since last frame
    this.clicks = [];           // {x,y} in canvas coordinates
    this.keys = new Set();
    const press = (code) => { this.pressed.add(code); };
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault();
      if (!e.repeat) { press(e.code); this.keys.add(e.code); }
      if (e.code === 'Space') this.held = true;
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'Space') this.held = false;
    });
    const toCanvas = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
    };
    canvas.addEventListener('pointerdown', (e) => {
      this.held = true; press('Pointer'); this.clicks.push(toCanvas(e));
    });
    addEventListener('pointerup', () => { this.held = false; });
    canvas.addEventListener('pointerleave', () => {});
  }
  // called once per frame after the game consumed presses/clicks
  endFrame() { this.pressed.clear(); this.clicks.length = 0; }
  wasPressed(...codes) { return codes.some((c) => this.pressed.has(c)); }
  axis() { // rod steering during a fight / spot switching when idle
    let a = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) a -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) a += 1;
    return a;
  }
}
