// Keyboard, mouse and touch all feed one pilot-intent object, so the flight
// model never cares which hand is on the stick.

export class PilotInput {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, active: false, down: false };
    this.pressed = new Set();
    addEventListener("keydown", (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    canvas.addEventListener("pointermove", (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
      this.mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1;
      this.mouse.active = true;
    });
    canvas.addEventListener("pointerdown", () => { this.mouse.down = true; this.pressed.add("Space"); });
    addEventListener("pointerup", () => { this.mouse.down = false; });
    document.querySelectorAll("#touch-controls button").forEach((btn) => {
      const code = btn.dataset.key;
      btn.addEventListener("pointerdown", (e) => { e.preventDefault(); this.keys.add(code); this.pressed.add(code); });
      btn.addEventListener("pointerup", () => this.keys.delete(code));
      btn.addEventListener("pointerleave", () => this.keys.delete(code));
    });
  }
  down(...codes) { return codes.some((c) => this.keys.has(c)); }
  wasPressed(code) { return this.pressed.has(code); }
  endFrame() { this.pressed.clear(); }

  intent(plane) {
    let bank = (this.down("ArrowRight", "KeyD") ? 1 : 0) - (this.down("ArrowLeft", "KeyA") ? 1 : 0);
    let pitch = (this.down("ArrowUp", "KeyW") ? 1 : 0) - (this.down("ArrowDown", "KeyS") ? 1 : 0);
    if (bank === 0 && pitch === 0 && this.mouse.active) {
      bank = clampDead(this.mouse.x * 1.15);
      pitch = clampDead(-this.mouse.y * 1.05);
    }
    return {
      bank, pitch,
      throttleDelta: (this.down("ShiftLeft", "ShiftRight", "KeyE") ? 1 : 0)
        - (this.down("ControlLeft", "ControlRight", "KeyQ") ? 1 : 0),
      boost: this.down("Space") && !this.dropArmed,
      plane,
    };
  }
}

function clampDead(v) {
  if (Math.abs(v) < 0.08) return 0;
  return Math.max(-1, Math.min(1, v));
}
