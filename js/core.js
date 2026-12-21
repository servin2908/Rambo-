/* Shared canvas helpers, input, audio, and pooled effects. */
const GAME_W = 960;
const GAME_H = 540;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const rectHit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

class Input {
  constructor(canvas) {
    this.held = Object.create(null);
    this.tapped = Object.create(null);
    this.canvas = canvas;
    this.pointer = null;
    this.keyActions = {
      left: ["ArrowLeft", "KeyA"], right: ["ArrowRight", "KeyD"],
      up: ["ArrowUp", "KeyW"], down: ["ArrowDown", "KeyS"],
      shoot: ["Space", "KeyZ", "KeyJ"], jump: ["KeyX", "KeyK"],
      grenade: ["KeyC", "KeyL"], knife: ["KeyV"],
      pause: ["Escape", "KeyP"], start: ["Enter", "Space", "KeyZ", "KeyJ"]
    };
    this.codeToAction = Object.create(null);
    for (const [action, codes] of Object.entries(this.keyActions)) {
      for (const code of codes) {
        if (!this.codeToAction[code]) this.codeToAction[code] = [];
        this.codeToAction[code].push(action);
      }
    }
    window.addEventListener("keydown", event => {
      if (this.codeToAction[event.code]) event.preventDefault();
      this.setCode(event.code, true);
    });
    window.addEventListener("keyup", event => this.setCode(event.code, false));
    window.addEventListener("blur", () => { this.held = Object.create(null); });
    document.querySelectorAll("[data-control]").forEach(button => {
      const action = button.dataset.control;
      const down = event => { event.preventDefault(); button.classList.add("pressed"); this.set(action, true); };
      const up = event => { event.preventDefault(); button.classList.remove("pressed"); this.set(action, false); };
      button.addEventListener("pointerdown", down);
      button.addEventListener("pointerup", up);
      button.addEventListener("pointercancel", up);
      button.addEventListener("pointerleave", up);
    });
    canvas.addEventListener("pointerdown", event => {
      this.pointer = this.canvasPoint(event);
      canvas.setPointerCapture?.(event.pointerId);
    });
    canvas.addEventListener("pointerup", event => { this.pointer = this.canvasPoint(event); });
  }
  canvasPoint(event) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (event.clientX - r.left) * GAME_W / r.width, y: (event.clientY - r.top) * GAME_H / r.height };
  }
  setCode(code, value) {
    const actions = this.codeToAction[code] || [];
    for (const action of actions) this.set(action, value);
    if (/^Digit[1-6]$/.test(code)) this.set(`weapon${code.slice(-1)}`, value);
    if (code === "KeyP" && value) this.tapped.pause = true;
    if (code === "Escape" && value) this.tapped.pause = true;
  }
  set(action, value) {
    if (value && !this.held[action]) this.tapped[action] = true;
    this.held[action] = value;
  }
  down(action) { return !!this.held[action]; }
  pressed(action) { const result = !!this.tapped[action]; delete this.tapped[action]; return result; }
  flush() { this.tapped = Object.create(null); }
}

class AudioSystem {
  constructor() { this.context = null; this.master = null; this.musicTimer = 0; this.musicStep = 0; this.enabled = true; }
  init() {
    if (this.context) { if (this.context.state === "suspended") this.context.resume(); return; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) { this.enabled = false; return; }
    this.context = new Ctx();
    this.master = this.context.createGain();
    this.master.gain.value = 0.16;
    this.master.connect(this.context.destination);
  }
  tone(freq, duration, type = "square", volume = 0.25, slide = 0) {
    if (!this.enabled || !this.context) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, now);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain); gain.connect(this.master); osc.start(now); osc.stop(now + duration);
  }
  play(name) {
    this.init();
    const sounds = {
      shot: [190, .07, "square", .12, -60], hit: [120, .12, "sawtooth", .18, -50],
      jump: [250, .1, "square", .1, 120], explosion: [80, .35, "sawtooth", .25, -50],
      pickup: [500, .12, "square", .12, 300], grenade: [100, .18, "triangle", .18, -40],
      boss: [65, .6, "sawtooth", .2, -25], knife: [700, .06, "triangle", .1, -320],
      hurt: [180, .2, "sawtooth", .18, -100], stage: [330, .35, "square", .12, 220],
      clear: [440, .5, "triangle", .15, 350]
    };
    const s = sounds[name];
    if (s) this.tone(...s);
  }
  update(dt, active) {
    if (!active || !this.enabled) return;
    this.init();
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      const notes = [110, 146.83, 164.81, 130.81, 98, 146.83, 174.61, 130.81];
      this.tone(notes[this.musicStep++ % notes.length], .15, "triangle", .045);
      this.musicTimer = .31;
    }
  }
}

class Particle {
  constructor() { this.active = false; }
  spawn(x, y, color, size, vx, vy, life, glow = false) {
    Object.assign(this, { x, y, color, size, vx, vy, life, maxLife: life, glow, active: true });
  }
  update(dt) {
    if (!this.active) return;
    this.life -= dt;
    if (this.life <= 0) { this.active = false; return; }
    this.x += this.vx * dt; this.y += this.vy * dt;
    this.vy += 220 * dt; this.vx *= Math.pow(.92, dt * 60);
  }
  draw(ctx, cameraX) {
    if (!this.active) return;
    const alpha = clamp(this.life / this.maxLife, 0, 1);
    ctx.globalAlpha = alpha;
    if (this.glow) { ctx.shadowBlur = 14; ctx.shadowColor = this.color; }
    ctx.fillStyle = this.color;
    const s = Math.max(1, this.size * alpha);
    ctx.fillRect(Math.round(this.x - cameraX), Math.round(this.y), s, s);
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
}

class Bullet {
  constructor() { this.active = false; }
  fire(x, y, vx, vy, damage, options = {}) {
    Object.assign(this, { x, y, vx, vy, damage, life: options.life || 1.4, radius: options.radius || 3,
      color: options.color || "#ffe58b", fromPlayer: !!options.fromPlayer, explosive: !!options.explosive,
      flame: !!options.flame, grenade: !!options.grenade, piercing: !!options.piercing, active: true });
  }
  update(dt) {
    if (!this.active) return;
    this.life -= dt; this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.life <= 0 || this.y < -60 || this.y > GAME_H + 80) this.active = false;
  }
  draw(ctx, cameraX) {
    if (!this.active) return;
    ctx.fillStyle = this.color;
    if (this.explosive || this.flame || this.grenade) { ctx.shadowBlur = 12; ctx.shadowColor = this.color; }
    ctx.fillRect(Math.round(this.x - cameraX - this.radius), Math.round(this.y - this.radius), this.radius * 2, this.radius * 2);
    ctx.shadowBlur = 0;
  }
}
