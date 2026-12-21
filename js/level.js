/* Stage data and deterministic world geometry. */
const STAGES = [
  { name: "JUNGLE", sky: "#5c93a2", far: "#467652", near: "#244b34", ground: "#705333", accent: "#b5d77c", boss: "IRON RHINO", length: 4200 },
  { name: "RIVER & BRIDGE", sky: "#6da3b4", far: "#546d54", near: "#355141", ground: "#8a6943", accent: "#71d0d5", boss: "GUNBOAT", length: 4400 },
  { name: "ENEMY BASE", sky: "#5e6870", far: "#55545a", near: "#353b3c", ground: "#625443", accent: "#e5aa51", boss: "WAR MACHINE", length: 4300 },
  { name: "CAVE", sky: "#202936", far: "#313b49", near: "#202b32", ground: "#51473d", accent: "#61d9c3", boss: "CAVE BEAST", length: 4100 },
  { name: "FINAL FORTRESS", sky: "#6b3f42", far: "#473b46", near: "#292b34", ground: "#665244", accent: "#fa9c50", boss: "GENERAL VULCAN", length: 4500 }
];

class Level {
  constructor(index, difficulty) {
    this.index = index; this.data = STAGES[index]; this.difficulty = difficulty;
    this.length = this.data.length;
    this.water = index === 1 ? [[1180, 1510], [2840, 3130]] : [];
    this.platforms = this.makePlatforms();
    this.hazards = this.makeHazards();
    this.crates = this.makeCrates();
    this.waves = this.makeWaves();
    this.boss = null;
    this.checkpoint = Math.floor(this.length * .48);
    this.checkpointReached = false;
    this.bossStarted = false;
  }
  makePlatforms() {
    const platforms = [];
    for (let x = 340, i = 0; x < this.length - 450; x += 460, i++) {
      platforms.push({ x, y: 380 - (i % 3) * 28, w: 110 + (i % 2) * 35, h: 16 });
    }
    if (this.index === 1) {
      platforms.push({ x: 1180, y: 395, w: 350, h: 20, boat: true });
      platforms.push({ x: 2840, y: 395, w: 310, h: 20, boat: true });
    }
    return platforms;
  }
  makeHazards() {
    const hazards = [];
    for (let x = 760, i = 0; x < this.length - 550; x += 720, i++) {
      if (this.index === 1 && (x > 1100 && x < 1550 || x > 2700 && x < 3200)) continue;
      hazards.push({ x, y: 448, w: 72 + (i % 2) * 24, h: 24, type: (i % 3 === 0 && this.index === 3) ? "spikes" : "fire" });
    }
    return hazards;
  }
  makeCrates() {
    const crates = [];
    for (let x = 520; x < this.length - 600; x += 690) crates.push({ x, y: 438, w: 30, h: 34, hp: 2, barrel: Math.floor(x / 690) % 2 === 0, active: true });
    return crates;
  }
  makeWaves() {
    const catalog = ["rifle", "rifle", "thrower", "knife", "dog", "sniper", "turret", "rifle", "vehicle"];
    const waves = [];
    let step = this.index === 0 ? 320 : 300;
    for (let x = 650, i = 0; x < this.length - 460; x += step, i++) {
      let type = catalog[(i + this.index * 2) % catalog.length];
      if (this.index === 1 && x > 1200 && x < 1550) type = "boat";
      if (this.index === 2 && i % 4 === 3) type = "vehicle";
      if (this.index === 4 && i % 5 === 4) type = "helicopter";
      waves.push({ x, type, index: waves.length, spawned: false });
    }
    return waves;
  }
  groundY(x) {
    return this.water.some(([a, b]) => x > a && x < b) ? null : 472;
  }
  platformAt(x, previousBottom, nextBottom) {
    return this.platforms.find(p => x + 24 > p.x && x + 4 < p.x + p.w && previousBottom <= p.y + 8 && nextBottom >= p.y);
  }
  hazardAt(x, y, w, h) {
    return this.hazards.find(hazard => rectHit({ x, y, w, h }, { x: hazard.x, y: hazard.y, w: hazard.w, h: hazard.h }));
  }
  drawBackground(ctx, cameraX, time) {
    const d = this.data;
    const sky = ctx.createLinearGradient(0, 0, 0, GAME_H);
    sky.addColorStop(0, d.sky); sky.addColorStop(1, d.far);
    ctx.fillStyle = sky; ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.fillStyle = "#f4d184";
    ctx.globalAlpha = .5;
    ctx.fillRect(760, 70 + Math.sin(time * .4) * 5, 42, 42);
    ctx.globalAlpha = 1;
    this.drawRidge(ctx, cameraX * .16, d.far, 345, 90, 0);
    this.drawRidge(ctx, cameraX * .32, d.near, 400, 68, 1);
    const shift = (cameraX * .58) % 160;
    for (let x = -160 - shift; x < GAME_W + 180; x += 160) {
      this.drawTree(ctx, x, 418, 1 + ((Math.floor((x + cameraX * .58) / 160) % 3) * .14));
    }
    if (this.index === 2 || this.index === 4) this.drawStructures(ctx, cameraX);
    if (this.index === 1) this.drawRiver(ctx, cameraX, time);
    if (this.index === 3) this.drawCave(ctx, cameraX);
    this.drawGround(ctx, cameraX);
  }
  drawRidge(ctx, offset, color, y, height, phase) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, GAME_H);
    for (let x = -80; x <= GAME_W + 80; x += 80) {
      const world = x + offset;
      const top = y + Math.sin(world * .009 + phase) * height * .32 + Math.sin(world * .021) * height * .16;
      ctx.lineTo(x, top);
    }
    ctx.lineTo(GAME_W, GAME_H); ctx.closePath(); ctx.fill();
  }
  drawTree(ctx, x, ground, scale) {
    const h = 70 * scale;
    ctx.fillStyle = "#423b29"; ctx.fillRect(x - 4, ground - h * .65, 9, h * .65);
    ctx.fillStyle = this.index === 3 ? "#34443d" : "#1e4a31";
    ctx.fillRect(x - 22, ground - h, 44, 24); ctx.fillRect(x - 16, ground - h - 15, 32, 19);
    ctx.fillStyle = "#4d713e"; ctx.fillRect(x - 13, ground - h + 4, 9, 7);
  }
  drawStructures(ctx, cameraX) {
    for (let wx = 220; wx < this.length; wx += 510) {
      const x = wx - cameraX * .67;
      if (x < -180 || x > GAME_W + 80) continue;
      ctx.fillStyle = "#34383a"; ctx.fillRect(x, 310, 170, 108);
      ctx.fillStyle = "#575550"; ctx.fillRect(x + 10, 300, 150, 16);
      ctx.fillStyle = "#262a2c"; ctx.fillRect(x + 30, 337, 40, 35); ctx.fillRect(x + 91, 337, 43, 35);
      ctx.fillStyle = this.data.accent; ctx.fillRect(x + 80, 318, 12, 4);
    }
  }
  drawRiver(ctx, cameraX, time) {
    ctx.fillStyle = "#257f94"; ctx.fillRect(0, 420, GAME_W, 120);
    ctx.fillStyle = "#67d2cf";
    for (let i = 0; i < 16; i++) {
      const x = (i * 83 - cameraX * .4 + time * 28) % (GAME_W + 90);
      ctx.fillRect((x + GAME_W + 90) % (GAME_W + 90), 435 + (i % 4) * 19, 26 + i % 3 * 9, 2);
    }
    for (let wx = 200; wx < this.length; wx += 510) {
      const x = wx - cameraX * .22;
      ctx.fillStyle = "#6b6251"; ctx.fillRect(x, 325, 210, 16);
      ctx.fillStyle = "#514a41"; ctx.fillRect(x + 16, 340, 13, 105); ctx.fillRect(x + 177, 340, 13, 105);
    }
  }
  drawCave(ctx, cameraX) {
    ctx.fillStyle = "#111921";
    for (let wx = 0; wx < this.length; wx += 420) {
      const x = wx - cameraX * .8;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 125, 0); ctx.lineTo(x + 94, 97); ctx.lineTo(x + 45, 136); ctx.closePath(); ctx.fill();
    }
  }
  drawGround(ctx, cameraX) {
    const base = this.data.ground;
    ctx.fillStyle = base; ctx.fillRect(0, 472, GAME_W, 68);
    ctx.fillStyle = "#392f29"; ctx.fillRect(0, 472, GAME_W, 7);
    for (let i = 0; i < 42; i++) {
      const x = ((i * 47 - cameraX * .8) % (GAME_W + 47) + GAME_W + 47) % (GAME_W + 47);
      ctx.fillStyle = i % 2 ? "#463b30" : "#89704a"; ctx.fillRect(x, 490 + (i % 5) * 9, 17, 3);
    }
    for (const p of this.platforms) {
      const x = p.x - cameraX;
      if (x + p.w < 0 || x > GAME_W) continue;
      ctx.fillStyle = p.boat ? "#79593b" : "#594735"; ctx.fillRect(x, p.y, p.w, p.h);
      ctx.fillStyle = p.boat ? "#c39a5a" : "#9c7744"; ctx.fillRect(x, p.y, p.w, 5);
      if (p.boat) { ctx.fillStyle = "#b88750"; ctx.fillRect(x + 38, p.y - 17, p.w - 76, 17); }
    }
    for (const h of this.hazards) {
      const x = h.x - cameraX;
      if (x + h.w < 0 || x > GAME_W) continue;
      if (h.type === "spikes") {
        ctx.fillStyle = "#d1d1b3";
        for (let sx = 0; sx < h.w; sx += 15) {
          ctx.beginPath(); ctx.moveTo(x + sx, 472); ctx.lineTo(x + sx + 8, 449); ctx.lineTo(x + sx + 15, 472); ctx.fill();
        }
      } else {
        ctx.fillStyle = "#912f21"; ctx.fillRect(x, 466, h.w, 8);
        ctx.fillStyle = "#f17732";
        for (let sx = 0; sx < h.w; sx += 18) ctx.fillRect(x + sx + 4, 452 + Math.sin(Date.now() / 120 + sx) * 4, 8, 17);
      }
    }
  }
  drawWeather(ctx, time) {
    if (this.index !== 1) return;
    ctx.strokeStyle = "#b9e8ed"; ctx.globalAlpha = .36; ctx.lineWidth = 1;
    for (let i = 0; i < 54; i++) {
      const x = (i * 71 + time * 170) % (GAME_W + 80);
      const y = (i * 43 + time * 260) % GAME_H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 15); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
