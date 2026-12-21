/* Game loop, UI, world simulation, progression, and render composition. */
class UI {
  constructor(game) { this.game = game; this.toastText = ""; this.toastTime = 0; this.menuPulse = 0; }
  toast(text) { this.toastText = text; this.toastTime = 1.7; }
  update(dt) { this.menuPulse += dt; this.toastTime = Math.max(0, this.toastTime - dt); }
  text(ctx, text, x, y, size = 16, color = "#f4e3b2", align = "left") {
    ctx.font = `bold ${size}px "Courier New", monospace`; ctx.textAlign = align;
    ctx.lineWidth = Math.max(2, size / 5); ctx.strokeStyle = "#18201b"; ctx.strokeText(text, x, y);
    ctx.fillStyle = color; ctx.fillText(text, x, y);
  }
  drawHud(ctx) {
    const g = this.game, p = g.player, level = g.level;
    ctx.fillStyle = "rgba(12,18,16,.82)"; ctx.fillRect(0, 0, GAME_W, 55);
    ctx.fillStyle = "#dccea3"; ctx.fillRect(18, 19, 151, 14);
    ctx.fillStyle = "#312e26"; ctx.fillRect(20, 21, 147, 10);
    ctx.fillStyle = p.health > 30 ? "#57bd68" : "#df5c46";
    ctx.fillRect(20, 21, 147 * clamp(p.health / 100, 0, 1), 10);
    this.text(ctx, "HEALTH", 20, 15, 10, "#e5d7af");
    this.text(ctx, "HP " + Math.ceil(p.health), 174, 31, 12);
    this.text(ctx, "LIVES", 225, 15, 10, "#e5d7af");
    for (let i = 0; i < p.lives; i++) {
      ctx.fillStyle = "#d9b474"; ctx.fillRect(225 + i * 18, 22, 8, 12);
      ctx.fillStyle = "#526044"; ctx.fillRect(223 + i * 18, 20, 12, 4);
    }
    this.text(ctx, `GRENADES ${p.grenades}`, 289, 31, 12, "#dce9b2");
    this.text(ctx, `SCORE ${String(g.score).padStart(7, "0")}`, 455, 30, 13, "#f5e5bb");
    if (g.combo > 1 && g.comboTimer > 0) this.text(ctx, `x${g.combo} COMBO`, 455, 46, 10, "#f3b35d");
    this.text(ctx, level.data.name, 728, 19, 12, level.data.accent, "center");
    this.text(ctx, `${p.weapon + 1} ${WEAPONS[p.weapon].name}`, 738, 36, 11);
    const ammo = p.ammo[p.weapon] === Infinity ? "∞" : p.ammo[p.weapon];
    this.text(ctx, `AMMO ${ammo}`, 938, 36, 11, "#f6d69a", "right");
    ctx.fillStyle = "#292d29"; ctx.fillRect(20, 47, 300, 3);
    ctx.fillStyle = "#d2ab5d"; ctx.fillRect(20, 47, 300 * clamp(p.x / level.length, 0, 1), 3);
    if (g.boss && !g.boss.dead) {
      ctx.fillStyle = "rgba(8,12,12,.82)"; ctx.fillRect(300, 62, 360, 28);
      this.text(ctx, g.boss.data.boss, 480, 73, 11, "#ffe4af", "center");
      ctx.fillStyle = "#302a27"; ctx.fillRect(315, 78, 330, 7);
      ctx.fillStyle = "#cf483c"; ctx.fillRect(315, 78, 330 * clamp(g.boss.health / g.boss.maxHealth, 0, 1), 7);
    }
    if (this.toastTime > 0) {
      const alpha = clamp(this.toastTime * 2, 0, 1);
      ctx.globalAlpha = alpha; ctx.fillStyle = "#17201cdd"; ctx.fillRect(320, 108, 320, 38);
      this.text(ctx, this.toastText, 480, 134, 20, "#ffdf89", "center"); ctx.globalAlpha = 1;
    }
  }
  drawTitle(ctx) {
    const pulse = .65 + Math.sin(this.menuPulse * 4) * .2;
    ctx.fillStyle = "rgba(8,14,13,.64)"; ctx.fillRect(0, 0, GAME_W, GAME_H);
    ctx.fillStyle = "#d6b66e"; ctx.fillRect(225, 102, 510, 5);
    this.text(ctx, "JUNGLE STRIKE", 480, 170, 47, "#f4d184", "center");
    this.text(ctx, "LAST COMMANDO", 480, 211, 22, "#e5ddc1", "center");
    this.text(ctx, "A FIVE-STAGE RUN-AND-GUN CAMPAIGN", 480, 247, 13, "#a9c39c", "center");
    this.text(ctx, "DIFFICULTY", 480, 292, 12, "#d6c9a7", "center");
    const options = ["Easy", "Normal", "Hard"];
    options.forEach((name, i) => {
      const x = 340 + i * 140;
      ctx.fillStyle = this.game.difficulty === name ? "#a5643e" : "#28362f";
      ctx.fillRect(x - 50, 304, 100, 31);
      ctx.strokeStyle = this.game.difficulty === name ? "#f2cb75" : "#65735e"; ctx.strokeRect(x - 50, 304, 100, 31);
      this.text(ctx, name.toUpperCase(), x, 325, 12, "#f2e3c2", "center");
    });
    ctx.globalAlpha = pulse;
    this.text(ctx, "PRESS ENTER / TAP TO START", 480, 385, 19, "#ffe8a6", "center");
    ctx.globalAlpha = 1;
    this.text(ctx, "ARROWS / WASD MOVE + AIM   •   Z / SPACE FIRE   •   X JUMP   •   C GRENADE", 480, 437, 11, "#d0d5be", "center");
    this.text(ctx, "V KNIFE   •   1–6 WEAPONS   •   P PAUSE", 480, 457, 11, "#d0d5be", "center");
    this.text(ctx, `HIGH SCORE  ${String(this.game.highScore).padStart(7, "0")}`, 480, 496, 12, "#f5d276", "center");
    ctx.fillStyle = "#d6b66e"; ctx.fillRect(225, 516, 510, 3);
  }
  drawOverlay(ctx, title, subtitle, hint) {
    ctx.fillStyle = "rgba(8,12,12,.72)"; ctx.fillRect(0, 0, GAME_W, GAME_H);
    this.text(ctx, title, 480, 226, 42, "#f2cf7d", "center");
    this.text(ctx, subtitle, 480, 270, 17, "#f1e7c7", "center");
    this.text(ctx, hint, 480, 330, 15, "#bad5ad", "center");
  }
  draw(ctx) {
    const g = this.game;
    if (g.state === "title") this.drawTitle(ctx);
    else if (g.state === "intro") this.drawOverlay(ctx, `STAGE ${g.level.index + 1}`, g.level.data.name, "GET READY, COMMANDO");
    else if (g.state === "paused") this.drawOverlay(ctx, "PAUSED", "MISSION ON HOLD", "PRESS P / ESCAPE TO RESUME");
    else if (g.state === "gameover") this.drawOverlay(ctx, "MISSION FAILED", `FINAL SCORE  ${g.score}`, "PRESS ENTER / TAP TO RETRY");
    else if (g.state === "victory") this.drawOverlay(ctx, "MISSION COMPLETE", `FINAL SCORE  ${g.score}`, "THE WORLD IS SAFE — PRESS ENTER TO PLAY AGAIN");
    if (g.state !== "title") this.drawHud(ctx);
  }
}

class Game {
  constructor(canvas) {
    this.canvas = canvas; this.ctx = canvas.getContext("2d", { alpha: false });
    this.input = new Input(canvas); this.audio = new AudioSystem(); this.ui = new UI(this);
    this.difficulty = "Normal"; this.stageIndex = 0; this.level = new Level(0, this.difficulty);
    this.player = new Player(100, this); this.cameraX = 0; this.state = "title";
    this.enemies = []; this.pickups = []; this.bullets = []; this.particles = [];
    this.score = 0; this.highScore = this.loadHighScore(); this.combo = 0; this.comboTimer = 0;
    this.time = 0; this.shake = 0; this.flash = 0; this.introTimer = 0; this.boss = null;
    this.bossClearTimer = 0; this.checkpointX = 100; this.spawnRate = 1;
    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.lastTime = performance.now();
    requestAnimationFrame(now => this.frame(now));
  }
  loadHighScore() {
    try { return Math.max(0, Number(localStorage.getItem("jungleStrikeHighScore")) || 0); }
    catch (error) { console.warn("High score storage is unavailable.", error); return 0; }
  }
  saveHighScore() {
    if (this.score <= this.highScore) return;
    this.highScore = this.score;
    try { localStorage.setItem("jungleStrikeHighScore", String(this.highScore)); }
    catch (error) { console.warn("Could not save the high score.", error); }
  }
  resize() {
    const ratio = GAME_W / GAME_H;
    let w = window.innerWidth, h = window.innerHeight;
    if (w / h > ratio) w = h * ratio; else h = w / ratio;
    this.canvas.style.width = `${Math.floor(w)}px`; this.canvas.style.height = `${Math.floor(h)}px`;
  }
  frame(now) {
    const dt = clamp((now - this.lastTime) / 1000, 0, .04);
    this.lastTime = now; this.time += dt;
    this.update(dt); this.draw();
    requestAnimationFrame(t => this.frame(t));
  }
  start() {
    this.audio.init(); this.state = "intro"; this.stageIndex = 0;
    this.score = 0; this.combo = 0; this.comboTimer = 0; this.checkpointX = 100;
    this.player = new Player(100, this);
    this.bullets.length = 0; this.enemies.length = 0; this.pickups.length = 0;
    this.createStage(0); this.introTimer = 2.1; this.ui.toast("");
    this.audio.play("stage");
  }
  createStage(index) {
    this.stageIndex = index; this.level = new Level(index, this.difficulty);
    this.boss = null; this.enemies.length = 0; this.pickups.length = 0;
    this.player.x = 100; this.player.y = 417; this.player.vy = 0; this.player.health = Math.max(this.player.health, 75);
    this.player.grenades = Math.max(this.player.grenades, 3);
    this.player.invincible = 1.4; this.checkpointX = 100; this.cameraX = 0;
    this.bullets.forEach(b => b.active = false);
  }
  update(dt) {
    this.ui.update(dt);
    const pointer = this.input.pointer;
    if (pointer) {
      this.input.pointer = null;
      if (this.state === "title" && pointer.y >= 299 && pointer.y <= 340) {
        const index = clamp(Math.floor((pointer.x - 290) / 140), 0, 2);
        this.difficulty = ["Easy", "Normal", "Hard"][index];
      } else if (this.state === "title" || this.state === "gameover" || this.state === "victory") this.start();
      else if (this.state === "paused") this.state = "playing";
    }
    if (this.state === "title") {
      if (this.input.pressed("start")) this.start();
      this.input.flush(); return;
    }
    if ((this.state === "gameover" || this.state === "victory") && this.input.pressed("start")) this.start();
    if (this.input.pressed("pause")) {
      if (this.state === "playing") this.state = "paused";
      else if (this.state === "paused") this.state = "playing";
    }
    if (this.state === "paused" || this.state === "gameover" || this.state === "victory") {
      this.input.flush(); return;
    }
    if (this.state === "intro") {
      this.introTimer -= dt;
      if (this.introTimer <= 0) this.state = "playing";
      this.updateParticles(dt);
      this.input.flush(); return;
    }
    if (this.state !== "playing") { this.input.flush(); return; }
    if (this.bossClearTimer > 0) {
      this.bossClearTimer -= dt * .35;
      for (let i = 0; i < 5; i++) this.explode(this.boss.x + rand(-50, 50), this.boss.y + rand(0, 80), 0, 0);
      if (this.bossClearTimer <= 0) this.finishStage();
      this.updateParticles(dt * .35);
      this.input.flush(); return;
    }
    this.audio.update(dt, true);
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) this.combo = 0;
    for (let n = 1; n <= 6; n++) if (this.input.pressed(`weapon${n}`)) {
      if (n === 1 || this.player.ammo[n - 1] > 0) this.player.weapon = n - 1;
      else this.ui.toast("NO AMMO");
    }
    this.player.update(dt, this.input, this.level, this);
    if (this.player.x > this.level.checkpoint && !this.level.checkpointReached) {
      this.level.checkpointReached = true; this.checkpointX = this.level.checkpoint;
      this.player.health = Math.min(100, this.player.health + 25); this.player.grenades = Math.min(9, this.player.grenades + 2);
      this.ui.toast("CHECKPOINT"); this.audio.play("stage");
    }
    this.spawnWaves();
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateCrates();
    this.updateParticles(dt);
    this.cameraX = clamp(this.player.x - 340, 0, this.level.length - GAME_W);
    this.shake = Math.max(0, this.shake - dt * 30);
    this.flash = Math.max(0, this.flash - dt * 2);
    this.input.flush();
  }
  spawnWaves() {
    if (this.boss) return;
    const lookAhead = this.player.x + 820;
    for (const wave of this.level.waves) {
      if (wave.spawned || wave.x > lookAhead) continue;
      wave.spawned = true;
      if (this.difficulty === "Easy" && wave.index % 3 === 2) continue;
      const distance = Math.abs(wave.x - this.player.x);
      if (distance > 1100) continue;
      const difficultyCount = this.difficulty === "Hard" ? 2 : 1;
      for (let i = 0; i < difficultyCount; i++) {
        const offset = i ? rand(70, 130) : 0;
        const enemy = new Enemy(wave.type, wave.x + offset, this);
        if (wave.type === "turret") enemy.x = wave.x;
        this.enemies.push(enemy);
      }
    }
    const trigger = this.level.length - 690;
    if (this.player.x >= trigger && !this.level.bossStarted) {
      this.level.bossStarted = true;
      this.enemies = this.enemies.filter(e => e.x < this.player.x - 50);
      this.boss = new Boss(this.stageIndex, this.player.x + 470, this);
      this.ui.toast("BOSS"); this.audio.play("boss");
    }
  }
  updateEnemies(dt) {
    for (const enemy of this.enemies) enemy.update(dt, this, this.player);
    this.enemies = this.enemies.filter(e => !e.dead || e.deathTimer > 0);
  }
  updateBoss(dt) {
    if (!this.boss || this.boss.dead) return;
    this.boss.update(dt, this, this.player);
  }
  updateBullets(dt) {
    for (const bullet of this.bullets) {
      if (!bullet.active) continue;
      if (bullet.grenade) {
        bullet.vy += 420 * dt;
        if (bullet.life <= dt) {
          bullet.active = false;
          if (bullet.fromPlayer) this.explode(bullet.x, bullet.y, bullet.damage, 100);
          else this.explode(bullet.x, bullet.y, 0, 30, true);
          continue;
        }
      }
      const oldX = bullet.x, oldY = bullet.y;
      bullet.update(dt);
      if (!bullet.active) {
        if (bullet.explosive && bullet.fromPlayer) this.explode(oldX, oldY, bullet.damage * .75, 92);
        continue;
      }
      if (bullet.fromPlayer) {
        const target = this.boss && !this.boss.dead && rectHit(
          { x: bullet.x - bullet.radius, y: bullet.y - bullet.radius, w: bullet.radius * 2, h: bullet.radius * 2 },
          { x: this.boss.x, y: this.boss.y, w: this.boss.w, h: this.boss.h });
        if (target) {
          this.boss.hurt(bullet.damage);
          if (!bullet.piercing) bullet.active = false;
          if (bullet.explosive) this.explode(bullet.x, bullet.y, bullet.damage * .75, 92);
          if (this.boss.dead && this.bossClearTimer <= 0) this.killBoss();
          continue;
        }
        let hitEnemy = false;
        for (const enemy of this.enemies) {
          if (enemy.dead || !rectHit({ x: bullet.x - bullet.radius, y: bullet.y - bullet.radius, w: bullet.radius * 2, h: bullet.radius * 2 },
            { x: enemy.x, y: enemy.y, w: enemy.w, h: enemy.h })) continue;
          enemy.hurt(bullet.damage); hitEnemy = true;
          if (enemy.dead) this.killEnemy(enemy);
          if (bullet.explosive) {
            bullet.active = false;
            this.explode(bullet.x, bullet.y, bullet.damage * .75, 92);
          }
          if (!bullet.piercing) { bullet.active = false; break; }
        }
        if (bullet.active && !hitEnemy) {
          for (const crate of this.level.crates) {
            if (!crate.active || !rectHit({ x: bullet.x - 4, y: bullet.y - 4, w: 8, h: 8 }, crate)) continue;
            crate.hp--; if (crate.hp <= 0) this.destroyCrate(crate);
            if (bullet.explosive) {
              bullet.active = false;
              this.explode(bullet.x, bullet.y, bullet.damage * .75, 92);
            }
            if (!bullet.piercing) bullet.active = false;
            break;
          }
        }
        if (bullet.active && bullet.explosive && (Math.abs(bullet.x - oldX) > 30 || Math.abs(bullet.y - oldY) > 30)) {
          this.spawnParticle(bullet.x, bullet.y, bullet.color, 2, 0, 0, .06, true);
        }
      } else if (rectHit({ x: bullet.x - bullet.radius, y: bullet.y - bullet.radius, w: bullet.radius * 2, h: bullet.radius * 2 },
        { x: this.player.x + 3, y: this.player.y + 2, w: this.player.w - 6, h: this.player.h - 2 })) {
        bullet.active = false; this.damagePlayer(bullet.damage);
      }
    }
  }
  updatePickups(dt) {
    for (const pickup of this.pickups) {
      if (!pickup.active) continue;
      pickup.life -= dt; pickup.y += Math.sin(this.time * 4 + pickup.x) * 7 * dt;
      if (pickup.life <= 0) { pickup.active = false; continue; }
      if (!rectHit({ x: this.player.x, y: this.player.y, w: this.player.w, h: this.player.h }, { x: pickup.x, y: pickup.y, w: 26, h: 22 })) continue;
      pickup.active = false; this.collectPickup(pickup);
    }
    this.pickups = this.pickups.filter(p => p.active);
  }
  updateCrates() {
    for (const crate of this.level.crates) if (crate.active && crate.barrel && Math.abs(crate.x - this.player.x) < 23 && this.player.invincible <= 0) this.damagePlayer(12);
  }
  updateParticles(dt) {
    for (const p of this.particles) p.update(dt);
    if (this.particles.length > 420) this.particles = this.particles.filter(p => p.active);
  }
  spawnBullet(x, y, vx, vy, damage, options = {}) {
    let bullet = this.bullets.find(b => !b.active);
    if (!bullet) { bullet = new Bullet(); this.bullets.push(bullet); }
    bullet.fire(x, y, vx, vy, damage, options);
    return bullet;
  }
  spawnEnemyShot(x, y, targetX, targetY, damage, speed, color) {
    const dx = targetX - x, dy = targetY - y, mag = Math.hypot(dx, dy) || 1;
    return this.spawnBullet(x, y, dx / mag * speed, dy / mag * speed, this.difficulty === "Easy" ? damage * .72 : this.difficulty === "Hard" ? damage * 1.3 : damage,
      { color, radius: 4, life: 3 });
  }
  spawnParticle(x, y, color, size, vx = rand(-80, 80), vy = rand(-130, 20), life = rand(.2, .5), glow = false) {
    let particle = this.particles.find(p => !p.active);
    if (!particle) { particle = new Particle(); this.particles.push(particle); }
    particle.spawn(x, y, color, size, vx, vy, life, glow);
  }
  particlesAt(x, y, color, count, glow = 0) {
    for (let i = 0; i < count; i++) this.spawnParticle(x, y, color, rand(1, 3), rand(-30, 80), rand(-35, 35), rand(.08, .22), !!glow);
  }
  explode(x, y, damage = 0, radius = 72, hostile = false) {
    this.shake = Math.max(this.shake, 10);
    const colors = ["#ffdc7f", "#ff8848", "#cf472e", "#575147"];
    for (let i = 0; i < 22; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(35, 240);
      this.spawnParticle(x, y, colors[i % colors.length], rand(3, 8), Math.cos(angle) * speed, Math.sin(angle) * speed, rand(.28, .85), i < 14);
    }
    if (hostile) {
      if (Math.hypot(this.player.x - x, this.player.y - y) < radius) this.damagePlayer(damage || 20);
      return;
    }
    for (const enemy of this.enemies) {
      const distance = Math.hypot(enemy.x + enemy.w / 2 - x, enemy.y + enemy.h / 2 - y);
      if (!enemy.dead && distance < radius) {
        enemy.hurt(Math.max(15, damage * (1 - distance / (radius * 1.4))));
        if (enemy.dead) this.killEnemy(enemy);
      }
    }
    if (this.boss && !this.boss.dead && Math.hypot(this.boss.x - x, this.boss.y - y) < radius + 50) {
      this.boss.hurt(damage * .65);
      if (this.boss.dead) this.killBoss();
    }
  }
  melee(player) {
    const edge = player.x + player.facing * 52;
    for (const enemy of this.enemies) {
      if (!enemy.dead && Math.abs(enemy.x - edge) < 47 && Math.abs(enemy.y - player.y) < 65) {
        enemy.hurt(55); if (enemy.dead) this.killEnemy(enemy);
      }
    }
    if (this.boss && !this.boss.dead && Math.abs(this.boss.x - edge) < 58) {
      this.boss.hurt(34); if (this.boss.dead) this.killBoss();
    }
  }
  damagePlayer(damage, instant = false) {
    if (this.player.invincible > 0 && !instant) return;
    if (this.player.shield > 0 && !instant) {
      this.player.shield--; this.player.invincible = .45; this.ui.toast(`SHIELD ${this.player.shield}`);
      this.audio.play("hit"); return;
    }
    this.player.health -= instant ? 999 : damage;
    this.player.invincible = 1.05; this.flash = .6; this.audio.play("hurt");
    this.spawnParticle(this.player.x + 14, this.player.y + 25, "#ff765e", 4, rand(-80, 80), -70, .32);
    if (this.player.health <= 0) {
      this.player.lives--;
      if (this.player.lives <= 0) {
        this.player.health = 0; this.state = "gameover"; this.saveHighScore(); return;
      }
      this.player.health = 72; this.player.x = this.checkpointX; this.player.y = 360;
      this.player.vy = -260; this.player.invincible = 2.4; this.player.grenades = Math.max(2, this.player.grenades);
      this.bullets.forEach(b => { if (!b.fromPlayer) b.active = false; });
      this.ui.toast("RESPAWN");
    }
  }
  killEnemy(enemy) {
    enemy.dead = true; this.combo++; this.comboTimer = 3.2;
    this.score += (enemy.type === "vehicle" || enemy.type === "helicopter" || enemy.type === "boat" ? 400 : 100) * Math.min(this.combo, 8);
    this.explode(enemy.x + enemy.w / 2, enemy.y + enemy.h / 2, 0, 0);
    this.audio.play("explosion");
    if (Math.random() < .28) this.dropPickup(enemy.x, enemy.y + 14);
  }
  killBoss() {
    if (this.bossClearTimer > 0) return;
    this.score += 5000; this.combo = Math.max(1, this.combo + 3); this.comboTimer = 4;
    this.audio.play("clear"); this.ui.toast("BOSS DOWN");
    this.bossClearTimer = .75; this.shake = 18;
  }
  destroyCrate(crate) {
    crate.active = false; this.score += 150;
    if (crate.barrel) this.explode(crate.x + 15, crate.y + 18, 62, 110);
    this.dropPickup(crate.x, crate.y);
    this.audio.play("explosion");
  }
  dropPickup(x, y) {
    const choices = ["medkit", "grenade", "weapon", "shield", "life"];
    const type = choices[Math.floor(Math.random() * choices.length)];
    const weapon = 1 + Math.floor(Math.random() * 5);
    this.pickups.push({ x, y, type, weapon, active: true, life: 13 });
  }
  collectPickup(pickup) {
    const p = this.player;
    if (pickup.type === "medkit") { p.health = Math.min(100, p.health + 40); this.ui.toast("MEDKIT"); }
    if (pickup.type === "grenade") { p.grenades = Math.min(9, p.grenades + 4); this.ui.toast("GRENADE PACK"); }
    if (pickup.type === "weapon") {
      const index = pickup.weapon;
      p.weapon = index; p.ammo[index] = Math.min(WEAPONS[index].ammo, p.ammo[index] + Math.ceil(WEAPONS[index].ammo * .5));
      this.ui.toast(`${WEAPONS[index].name} + AMMO`);
    }
    if (pickup.type === "shield") { p.shield = 3; this.ui.toast("SHIELD ACTIVE"); }
    if (pickup.type === "life") { p.lives = Math.min(9, p.lives + 1); this.ui.toast("1-UP"); }
    this.score += 250; this.audio.play("pickup");
  }
  finishStage() {
    this.boss = null;
    if (this.stageIndex === 4) {
      this.state = "victory"; this.saveHighScore(); this.audio.play("clear"); return;
    }
    this.createStage(this.stageIndex + 1); this.state = "intro"; this.introTimer = 2.1; this.audio.play("stage");
  }
  drawCrates(ctx) {
    for (const crate of this.level.crates) {
      if (!crate.active) continue;
      const x = crate.x - this.cameraX;
      if (x < -40 || x > GAME_W + 40) continue;
      ctx.fillStyle = crate.barrel ? "#765332" : "#8a7047"; ctx.fillRect(x, crate.y, crate.w, crate.h);
      ctx.strokeStyle = "#d0a757"; ctx.lineWidth = 2; ctx.strokeRect(x + 2, crate.y + 2, crate.w - 4, crate.h - 4);
      ctx.fillStyle = crate.barrel ? "#c39a4e" : "#564a36";
      if (crate.barrel) { ctx.fillRect(x + 11, crate.y + 4, 8, 25); ctx.fillRect(x + 3, crate.y + 10, 24, 4); }
      else { ctx.fillRect(x + 7, crate.y + 7, 16, 5); ctx.fillRect(x + 7, crate.y + 21, 16, 5); }
    }
  }
  drawPickups(ctx) {
    for (const p of this.pickups) {
      const x = Math.round(p.x - this.cameraX), y = Math.round(p.y);
      const colors = { medkit: "#e5e2c6", grenade: "#8cc86a", weapon: "#eac26c", shield: "#75dce8", life: "#e88e65" };
      ctx.shadowBlur = 12; ctx.shadowColor = colors[p.type]; ctx.fillStyle = colors[p.type];
      ctx.fillRect(x, y, 24, 20); ctx.shadowBlur = 0;
      ctx.fillStyle = "#28302a";
      const label = { medkit: "+", grenade: "G", weapon: "W", shield: "S", life: "1" }[p.type];
      ctx.font = "bold 15px monospace"; ctx.textAlign = "center"; ctx.fillText(label, x + 12, y + 15);
    }
  }
  draw() {
    const ctx = this.ctx;
    ctx.save();
    const shakeX = this.shake > 0 ? rand(-this.shake, this.shake) : 0;
    const shakeY = this.shake > 0 ? rand(-this.shake * .45, this.shake * .45) : 0;
    ctx.translate(shakeX, shakeY);
    this.level.drawBackground(ctx, this.cameraX, this.time);
    this.level.drawWeather(ctx, this.time);
    this.drawCrates(ctx);
    this.enemies.forEach(e => e.draw(ctx, this.cameraX, this.time));
    if (this.boss) this.boss.draw(ctx, this.cameraX, this.time);
    this.drawPickups(ctx);
    this.bullets.forEach(b => b.draw(ctx, this.cameraX));
    this.player.draw(ctx, this.cameraX, this.time);
    this.particles.forEach(p => p.draw(ctx, this.cameraX));
    this.drawLighting(ctx);
    ctx.restore();
    if (this.flash > 0) {
      ctx.fillStyle = `rgba(255,235,215,${this.flash * .2})`; ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
    this.ui.draw(ctx);
  }
  drawLighting(ctx) {
    if (this.stageIndex === 3 && this.state !== "title") {
      const x = this.player.x - this.cameraX + this.player.w / 2, y = this.player.y + 24;
      const gradient = ctx.createRadialGradient(x, y, 62, x, y, 315);
      gradient.addColorStop(0, "rgba(0,0,0,0)"); gradient.addColorStop(1, "rgba(3,7,13,.88)");
      ctx.fillStyle = gradient; ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
    if (this.stageIndex === 0 || this.stageIndex === 1) {
      for (const p of this.particles) {
        if (!p.active || !p.glow) continue;
        const x = p.x - this.cameraX;
        const gradient = ctx.createRadialGradient(x, p.y, 2, x, p.y, 32);
        gradient.addColorStop(0, "rgba(255,164,72,.25)"); gradient.addColorStop(1, "rgba(255,100,30,0)");
        ctx.fillStyle = gradient; ctx.fillRect(x - 32, p.y - 32, 64, 64);
      }
    }
  }
}

const canvas = document.getElementById("game");
const game = new Game(canvas);
