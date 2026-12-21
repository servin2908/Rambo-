/* Player, enemies, and boss behaviors; sprites are assembled from pixel blocks. */
const WEAPONS = [
  { name: "PISTOL", rate: .28, damage: 18, speed: 560, color: "#ffe38d", ammo: Infinity },
  { name: "MACHINE GUN", rate: .095, damage: 11, speed: 700, color: "#fff2af", ammo: 260 },
  { name: "SPREAD GUN", rate: .42, damage: 13, speed: 540, color: "#8df2e8", ammo: 100 },
  { name: "SHOTGUN", rate: .56, damage: 10, speed: 480, color: "#ffbf77", ammo: 72 },
  { name: "FLAMETHROWER", rate: .065, damage: 5, speed: 300, color: "#ff743b", ammo: 180 },
  { name: "ROCKET LAUNCHER", rate: .72, damage: 68, speed: 390, color: "#ff8655", ammo: 24 }
];

class Player {
  constructor(x, game) {
    this.x = x; this.y = 417; this.w = 28; this.h = 54; this.vx = 0; this.vy = 0;
    this.facing = 1; this.grounded = false; this.health = 100; this.lives = 3;
    this.invincible = 0; this.shield = 0; this.grenades = 5; this.weapon = 0;
    this.ammo = WEAPONS.map(w => w.ammo); this.fireTimer = 0; this.grenadeTimer = 0;
    this.knifeTimer = 0; this.walkTime = 0; this.game = game; this.crouching = false;
  }
  update(dt, input, level, game) {
    const oldBottom = this.y + this.h;
    const axis = (input.down("right") ? 1 : 0) - (input.down("left") ? 1 : 0);
    this.crouching = input.down("down") && this.grounded;
    this.h = this.crouching ? 37 : 54;
    const speed = this.crouching ? 115 : 215;
    this.vx = axis * speed;
    if (axis) { this.facing = Math.sign(axis); this.walkTime += dt * Math.abs(this.vx) * .045; }
    this.x += this.vx * dt;
    this.x = clamp(this.x, 25, level.length - 20);
    this.vy += 920 * dt;
    this.y += this.vy * dt;
    const platform = level.platformAt(this.x, oldBottom, this.y + this.h);
    const ground = level.groundY(this.x + this.w / 2);
    if (platform && this.vy >= 0) {
      this.y = platform.y - this.h; this.vy = 0; this.grounded = true;
    } else if (ground !== null && this.y + this.h >= ground) {
      this.y = ground - this.h; this.vy = 0; this.grounded = true;
    } else this.grounded = false;
    if (this.y > GAME_H + 30) { game.damagePlayer(999, true); this.y = 330; this.vy = 0; }
    if (this.grounded && level.hazardAt(this.x + 5, this.y + this.h - 18, this.w - 10, 15) && this.invincible <= 0) {
      game.damagePlayer(22);
    }
    if (input.pressed("jump") && this.grounded) {
      this.vy = -425; this.grounded = false; game.audio.play("jump");
    }
    if (input.down("up")) this.facing = this.facing || 1;
    if (input.pressed("knife")) { this.knifeTimer = .2; game.melee(this); game.audio.play("knife"); }
    if (input.down("shoot")) {
      if (this.fireTimer <= 0) this.shoot(input, game);
    }
    if (input.pressed("grenade") && this.grenades > 0 && this.grenadeTimer <= 0) {
      this.grenades--; this.grenadeTimer = .65;
      const direction = this.aimDirection(input);
      game.spawnBullet(this.x + this.w / 2, this.y + 20, direction.x * 255, -265 + direction.y * 115, 80,
        { color: "#a7e17c", radius: 5, life: 1.05, fromPlayer: true, grenade: true, explosive: true });
      game.audio.play("grenade");
    }
    this.fireTimer = Math.max(0, this.fireTimer - dt);
    this.grenadeTimer = Math.max(0, this.grenadeTimer - dt);
    this.knifeTimer = Math.max(0, this.knifeTimer - dt);
    this.invincible = Math.max(0, this.invincible - dt);
  }
  aimDirection(input) {
    let x = (input.down("right") ? 1 : 0) - (input.down("left") ? 1 : 0);
    let y = (input.down("down") ? 1 : 0) - (input.down("up") ? 1 : 0);
    if (!x && !y) x = this.facing;
    const length = Math.hypot(x, y) || 1;
    return { x: x / length, y: y / length };
  }
  shoot(input, game) {
    let weapon = WEAPONS[this.weapon];
    if (this.ammo[this.weapon] <= 0 && this.weapon !== 0) {
      this.weapon = 0; weapon = WEAPONS[0]; game.ui.toast("PISTOL");
    }
    const direction = this.aimDirection(input);
    const crouchOffset = this.crouching ? 9 : 0;
    const x = this.x + this.w / 2 + direction.x * 18;
    const y = this.y + 19 + direction.y * 14 + crouchOffset;
    const add = (angle, damage = weapon.damage, speed = weapon.speed, options = {}) => {
      const a = Math.atan2(direction.y, direction.x) + angle;
      game.spawnBullet(x, y, Math.cos(a) * speed, Math.sin(a) * speed, damage,
        { color: weapon.color, radius: weapon.name === "ROCKET LAUNCHER" ? 5 : 3, fromPlayer: true,
          life: weapon.name === "FLAMETHROWER" ? .58 : this.weapon === 3 ? .5 : 1.4,
          explosive: weapon.name === "ROCKET LAUNCHER", flame: weapon.name === "FLAMETHROWER", ...options });
    };
    if (this.weapon === 2) [-.32, 0, .32].forEach(a => add(a));
    else if (this.weapon === 3) [-.19, -.07, .07, .19].forEach(a => add(a, weapon.damage, weapon.speed * rand(.88, 1.08)));
    else add(0);
    if (this.weapon !== 0) this.ammo[this.weapon]--;
    if (this.weapon === 4) {
      for (let i = 0; i < 2; i++) game.particlesAt(x, y, weapon.color, 2, 1);
    } else game.particlesAt(x, y, "#ffe8a3", 3, 0);
    game.spawnParticle(x, y, "#fff1bd", 3, this.facing * 28, rand(-12, 12), .08);
    if (this.weapon !== 4 && Math.random() < .72) {
      game.spawnParticle(this.x + this.w / 2, this.y + 35, "#d8b15f", 2, rand(-45, 45), rand(-30, 20), .32);
    }
    this.fireTimer = weapon.rate;
    game.audio.play("shot");
  }
  draw(ctx, cameraX, time) {
    if (this.invincible > 0 && Math.floor(time * 16) % 2 === 0) return;
    const x = Math.round(this.x - cameraX), y = Math.round(this.y);
    const face = this.facing;
    ctx.save(); ctx.translate(x + this.w / 2, y); ctx.scale(face, 1);
    const step = Math.sin(this.walkTime) * (this.grounded ? 3 : 0);
    ctx.fillStyle = "#d3a26d"; ctx.fillRect(-6, 5, 14, 14);
    ctx.fillStyle = "#dfd3a0"; ctx.fillRect(-8, 3, 18, 5);
    ctx.fillStyle = "#243b30"; ctx.fillRect(-10, 19, 20, 20);
    ctx.fillStyle = "#526448"; ctx.fillRect(-9, 21, 17, 7);
    ctx.fillStyle = "#be8a58"; ctx.fillRect(4, 24, 13, 5);
    ctx.fillStyle = "#c69b6b";
    ctx.fillRect(-8, 36, 7, 13 + step); ctx.fillRect(2, 36, 7, 13 - step);
    ctx.fillStyle = "#282c27"; ctx.fillRect(-10, 48 + step, 11, 5); ctx.fillRect(1, 48 - step, 11, 5);
    const aimY = this.crouching ? 28 : 19;
    ctx.fillStyle = "#272a26"; ctx.fillRect(8, aimY, 20, 5); ctx.fillRect(22, aimY - 2, 8, 2);
    if (this.shield > 0) {
      ctx.strokeStyle = "#73dded"; ctx.lineWidth = 2; ctx.globalAlpha = .52 + Math.sin(time * 8) * .14;
      ctx.beginPath(); ctx.arc(0, 27, 24, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (this.knifeTimer > 0) { ctx.fillStyle = "#d9e8d2"; ctx.fillRect(19, 27, 18, 3); }
    ctx.restore();
  }
}

class Enemy {
  constructor(type, x, game) {
    this.type = type; this.x = x; this.y = type === "helicopter" ? 205 : type === "sniper" ? 395 : 418;
    this.w = ["vehicle", "helicopter", "boat"].includes(type) ? 78 : type === "turret" ? 38 : 28;
    this.h = ["vehicle", "helicopter", "boat"].includes(type) ? 48 : type === "turret" ? 30 : 54;
    const hp = { rifle: 30, thrower: 38, knife: 35, sniper: 28, turret: 65, dog: 24, vehicle: 170, helicopter: 125, boat: 145 };
    const multiplier = game.difficulty === "Easy" ? .75 : game.difficulty === "Hard" ? 1.5 : 1;
    this.maxHealth = Math.round((hp[type] || 30) * multiplier);
    this.health = this.maxHealth; this.speed = type === "dog" ? 145 : type === "knife" ? 84 : type === "vehicle" ? 30 : 38;
    this.fireTimer = rand(.5, 1.5); this.direction = -1; this.flash = 0; this.dead = false;
    this.game = game; this.age = 0; this.aiming = 0;
  }
  update(dt, game, player) {
    if (this.dead) return;
    this.age += dt; this.fireTimer -= dt; this.flash = Math.max(0, this.flash - dt);
    const dx = player.x - this.x;
    this.direction = Math.sign(dx) || -1;
    if (this.type === "knife" || this.type === "dog") this.x += this.direction * this.speed * dt;
    else if (this.type === "rifle" || this.type === "thrower") this.x += Math.sin(this.age * 1.8) * 11 * dt;
    if (this.type === "helicopter") this.y = 180 + Math.sin(this.age * 2.4) * 42;
    if (this.type === "sniper") {
      this.aiming = this.fireTimer < .45 ? 1 : 0;
      this.y = 395 + Math.sin(this.age * 1.4) * 4;
    }
    const range = ["turret", "sniper", "vehicle", "helicopter", "boat"].includes(this.type) ? 760 : 540;
    if (this.fireTimer <= 0 && Math.abs(dx) < range) {
      this.attack(game, player, dx);
      this.fireTimer = this.type === "sniper" ? 2.25 : this.type === "helicopter" ? 1.05 : this.type === "thrower" ? 1.65 : rand(1.05, 1.9);
    }
    if (Math.abs(dx) < 34 && (this.type === "knife" || this.type === "dog")) {
      game.damagePlayer(this.type === "dog" ? 10 : 14);
      this.x -= this.direction * 32;
    }
  }
  attack(game, player, dx) {
    const sx = this.x + this.w / 2, sy = this.y + 24;
    if (this.type === "thrower") {
      game.spawnBullet(sx, sy, Math.sign(dx) * 160, -140, 16, { color: "#d9a14d", radius: 5, life: 2, grenade: true });
      return;
    }
    if (this.type === "vehicle" || this.type === "boat") {
      game.spawnEnemyShot(sx, sy + 3, player.x, player.y + 24, 26, 310, "#ffbd68");
      if (this.type === "boat") for (let i = -1; i <= 1; i++) game.spawnBullet(sx, sy, Math.sign(dx) * 260, i * 55, 11, { color: "#ffc46b" });
      return;
    }
    if (this.type === "helicopter") {
      for (let i = -1; i <= 1; i++) game.spawnEnemyShot(sx, sy + i * 7, player.x, player.y + 20 + i * 24, 13, 330, "#ffdc8a");
      return;
    }
    if (this.type === "sniper") {
      game.spawnEnemyShot(sx, sy, player.x, player.y + 23, 24, 660, "#ff5d53");
      return;
    }
    const damage = this.type === "turret" ? 13 : this.type === "knife" ? 12 : 9;
    game.spawnEnemyShot(sx, sy, player.x, player.y + 24, damage, this.type === "turret" ? 370 : 290, "#ff8c63");
  }
  hurt(damage) { this.health -= damage; this.flash = .1; if (this.health <= 0) this.dead = true; }
  draw(ctx, cameraX, time) {
    if (this.dead) return;
    const x = Math.round(this.x - cameraX), y = Math.round(this.y);
    ctx.save(); ctx.translate(x + this.w / 2, y); ctx.scale(this.direction, 1);
    const c = this.flash > 0 ? "#fff2da" : ({ rifle: "#8a4734", thrower: "#a47733", knife: "#894d4b", sniper: "#64724b", turret: "#62645e", dog: "#875f3b", vehicle: "#77746b", helicopter: "#5c6e57", boat: "#806c47" })[this.type];
    if (this.type === "turret") {
      ctx.fillStyle = "#343934"; ctx.fillRect(-17, 16, 34, 13);
      ctx.fillStyle = c; ctx.fillRect(-12, 0, 25, 18);
      ctx.fillStyle = "#252825"; ctx.fillRect(4, 3, 34, 5);
      ctx.fillStyle = "#c9a765"; ctx.fillRect(-3, 13, 7, 10);
    } else if (this.type === "vehicle" || this.type === "boat" || this.type === "helicopter") {
      ctx.fillStyle = c; ctx.fillRect(-this.w / 2, 12, this.w, 27);
      ctx.fillStyle = "#272d2c"; ctx.fillRect(-this.w / 2 + 11, 4, this.w - 22, 18);
      ctx.fillStyle = this.type === "helicopter" ? "#a9c5a1" : "#c2a15f";
      ctx.fillRect(-this.w / 2 + 19, 9, 12, 7); ctx.fillRect(9, 9, 12, 7);
      if (this.type === "helicopter") {
        ctx.fillStyle = "#343a36"; ctx.fillRect(-43, 0, 86, 4); ctx.fillRect(-3, -9, 6, 12);
        ctx.fillRect(-this.w / 2, 28, this.w + 13, 4);
      } else {
        ctx.fillStyle = "#272a27"; ctx.fillRect(10, 2, 37, 5);
        ctx.fillStyle = "#272a27"; ctx.fillRect(-this.w / 2 + 6, 37, 12, 7); ctx.fillRect(this.w / 2 - 18, 37, 12, 7);
      }
    } else if (this.type === "dog") {
      ctx.fillStyle = c; ctx.fillRect(-13, 17, 25, 14); ctx.fillRect(6, 9, 14, 12);
      ctx.fillStyle = "#362e25"; ctx.fillRect(-11, 29, 5, 12); ctx.fillRect(6, 29, 5, 12);
      ctx.fillRect(-18, 15, 8, 3); ctx.fillStyle = "#e88b58"; ctx.fillRect(16, 13, 3, 3);
    } else {
      ctx.fillStyle = "#c99a68"; ctx.fillRect(-5, 3, 13, 14);
      ctx.fillStyle = "#d3c8a4"; ctx.fillRect(-8, 1, 18, 5);
      ctx.fillStyle = c; ctx.fillRect(-10, 17, 20, 20);
      ctx.fillStyle = "#373d32"; ctx.fillRect(-9, 36, 7, 13); ctx.fillRect(2, 36, 7, 13);
      ctx.fillStyle = "#252925"; ctx.fillRect(4, 21, 30, 5);
      if (this.type === "sniper" && this.aiming) { ctx.fillStyle = "#f43d37"; ctx.fillRect(32, 21, 25, 1); }
      if (this.type === "thrower") { ctx.fillStyle = "#e5aa54"; ctx.fillRect(8, 24, 9, 8); }
      if (this.type === "knife") { ctx.fillStyle = "#e6e2d5"; ctx.fillRect(20, 25, 15, 2); }
    }
    ctx.restore();
    if (this.health < this.maxHealth && !["rifle", "dog"].includes(this.type)) {
      const barW = this.w;
      ctx.fillStyle = "#302a27"; ctx.fillRect(x, y - 8, barW, 4);
      ctx.fillStyle = "#dc5a43"; ctx.fillRect(x, y - 8, barW * clamp(this.health / this.maxHealth, 0, 1), 4);
    }
    if (this.type === "helicopter") {
      ctx.fillStyle = "#d1d1b3"; ctx.fillRect(x + 14, y + this.h + Math.sin(time * 20) * 3, 3, 7);
    }
  }
}

class Boss {
  constructor(index, x, game) {
    this.index = index; this.data = STAGES[index]; this.x = x; this.y = index === 3 ? 340 : 365;
    this.w = 116; this.h = 100; this.maxHealth = (index === 0 ? 920 : 1080) * (game.difficulty === "Easy" ? .8 : game.difficulty === "Hard" ? 1.3 : 1);
    this.health = this.maxHealth; this.fireTimer = 1.3; this.age = 0; this.flash = 0; this.dead = false;
    this.entered = false; this.direction = -1; this.game = game; this.phase = 0;
  }
  update(dt, game, player) {
    if (this.dead) return;
    this.age += dt; this.flash = Math.max(0, this.flash - dt);
    this.x += (this.x - (player.x + 180)) * -Math.min(1, dt * .7);
    this.x = Math.max(player.x + 165, Math.min(this.x, player.x + 360));
    if (this.index === 1) this.y = 350 + Math.sin(this.age * 1.8) * 22;
    if (this.index === 3) this.y = 320 + Math.sin(this.age * 1.25) * 35;
    if (this.index === 4) this.y = 335 + Math.sin(this.age * 1.1) * 18;
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      this.attack(game, player);
      this.phase++;
      this.fireTimer = this.health < this.maxHealth * .4 ? .8 : 1.25;
    }
  }
  attack(game, player) {
    const sx = this.x + 8, sy = this.y + 47;
    const hard = game.difficulty === "Hard";
    if (this.index === 0) {
      if (this.phase % 2 === 0) {
        for (let i = -1; i <= 1; i++) game.spawnEnemyShot(sx, sy + i * 11, player.x, player.y + 24 + i * 50, 20, 330, "#ff9d53");
      } else game.spawnEnemyShot(sx, sy - 22, player.x, player.y + 20, 26, 410, "#ffed96");
    } else if (this.index === 1) {
      for (let i = -2; i <= 2; i++) game.spawnBullet(sx, sy + 12, -280, i * 74, 15, { color: "#8be6ef", radius: 5 });
    } else if (this.index === 2) {
      for (let i = -1; i <= 1; i++) game.spawnEnemyShot(sx, sy + i * 14, player.x, player.y + 20 + i * 30, 18, 360, "#ffa45c");
      if (this.phase % 3 === 0) game.spawnBullet(sx, sy, -220, -200, 30, { color: "#e5b35a", radius: 8, life: 2, grenade: true });
    } else if (this.index === 3) {
      for (let i = 0; i < 6; i++) {
        const a = Math.PI + (i / 5) * Math.PI;
        game.spawnBullet(sx, sy, Math.cos(a) * 240, Math.sin(a) * 240, 13, { color: "#66e3c9", radius: 5 });
      }
    } else {
      game.spawnEnemyShot(sx, sy, player.x, player.y + 20, 25, hard ? 440 : 360, "#ff7358");
      if (this.phase % 2 === 0) for (let i = -1; i <= 1; i++) game.spawnBullet(sx, sy + 34, -300, i * 90, 17, { color: "#ffba62" });
    }
    game.audio.play("boss");
  }
  hurt(damage) {
    this.health -= damage; this.flash = .12;
    if (this.health <= 0) { this.health = 0; this.dead = true; }
  }
  draw(ctx, cameraX, time) {
    if (this.dead) return;
    const x = Math.round(this.x - cameraX), y = Math.round(this.y);
    ctx.save(); ctx.translate(x + this.w / 2, y); ctx.scale(-1, 1);
    const main = this.flash > 0 ? "#fff2df" : ["#7d4938", "#806744", "#656c68", "#445d57", "#754a4b"][this.index];
    if (this.index === 1) {
      ctx.fillStyle = "#765238"; ctx.fillRect(-68, 43, 136, 35);
      ctx.fillStyle = "#b89458"; ctx.fillRect(-45, 28, 92, 26);
      ctx.fillStyle = "#312e2b"; ctx.fillRect(-15, 8, 56, 23); ctx.fillRect(27, 12, 69, 7);
      ctx.fillStyle = "#f56b49"; ctx.fillRect(48, 14, 12, 3);
      ctx.fillStyle = "#564a37"; ctx.fillRect(-50, 66, 29, 12); ctx.fillRect(27, 66, 29, 12);
    } else if (this.index === 3) {
      ctx.fillStyle = main; ctx.fillRect(-49, 18, 98, 68);
      ctx.fillStyle = "#a36b54"; ctx.fillRect(-57, 0, 114, 35);
      ctx.fillStyle = "#252926"; ctx.fillRect(-37, 13, 19, 10); ctx.fillRect(20, 13, 19, 10);
      ctx.fillStyle = "#a8f3d9"; ctx.fillRect(-31, 16, 8, 4); ctx.fillRect(25, 16, 8, 4);
      ctx.fillStyle = "#d2c18c"; ctx.fillRect(-52, 48, 24, 20); ctx.fillRect(30, 48, 24, 20);
    } else if (this.index === 4) {
      ctx.fillStyle = main; ctx.fillRect(-46, 26, 92, 69);
      ctx.fillStyle = "#d1a26d"; ctx.fillRect(-19, 2, 42, 30);
      ctx.fillStyle = "#d7c58d"; ctx.fillRect(-24, -4, 52, 12);
      ctx.fillStyle = "#252624"; ctx.fillRect(8, 10, 7, 5);
      ctx.fillStyle = "#97362d"; ctx.fillRect(-50, 49, 28, 19); ctx.fillRect(24, 49, 28, 19);
      ctx.fillStyle = "#d6c6a5"; ctx.fillRect(-41, 52, 7, 3); ctx.fillRect(33, 52, 7, 3);
      ctx.fillStyle = "#252927"; ctx.fillRect(-7, 60, 31, 8);
    } else {
      ctx.fillStyle = main; ctx.fillRect(-48, 27, 96, 65);
      ctx.fillStyle = "#b28759"; ctx.fillRect(-25, 2, 51, 32);
      ctx.fillStyle = "#373733"; ctx.fillRect(-20, 13, 12, 7); ctx.fillRect(9, 13, 12, 7);
      ctx.fillStyle = "#e9c384"; ctx.fillRect(-34, 44, 67, 10);
      ctx.fillStyle = "#3b3c37"; ctx.fillRect(-65, 36, 20, 39); ctx.fillRect(45, 36, 20, 39);
      ctx.fillStyle = "#bf6c49"; ctx.fillRect(-67, 44, 14, 8); ctx.fillRect(52, 44, 14, 8);
      ctx.fillStyle = "#292a27"; ctx.fillRect(-35, 83, 25, 15); ctx.fillRect(10, 83, 25, 15);
    }
    ctx.restore();
    ctx.fillStyle = "#ffe08a"; ctx.globalAlpha = .75 + Math.sin(time * 12) * .15;
    ctx.fillRect(x + 8, y + 44, 5, 4); ctx.globalAlpha = 1;
  }
}
