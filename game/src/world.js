// VOIDBREAKER's rules and state, with no drawing and no browser in it: the player's
// ship, its bullets, four enemy kinds with their own movement and fire, power-ups,
// particles, waves, the combo multiplier and the score. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react (and play a
// sound) without the world knowing about screens or audio. Nothing here allocates
// after createWorld returns.
import { COMBO, DROP, ENEMY, FIELD, LIVES, PLAYER, POWER, RISK_BONUS, RISK_DISTANCE, SPAWN, WAVE_BREAK } from './config.js';

export const KIND_DRIFTER = 'drifter';
export const KIND_DARTER = 'darter';
export const KIND_WEAVER = 'weaver';
export const KIND_BULWARK = 'bulwark';

export const EVENT_HIT = 1;
export const EVENT_KILL = 2;
export const EVENT_OVER = 4;
export const EVENT_POWERUP = 8;
export const EVENT_WAVE = 16;

const BULLET_POOL = 48;
const ENEMY_POOL = 40;
const EBULLET_POOL = 64;
const POWERUP_POOL = 8;
const PARTICLE_POOL = 160;
const STAR_COUNT = 90;

function distance(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function createWorld(random) {
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({ x: random() * FIELD.width, y: random() * FIELD.height, speed: 18 + random() * 70, size: random() < 0.8 ? 1 : 2 });
  }

  const player = {
    x: FIELD.width / 2,
    y: FIELD.height - 90,
    width: PLAYER.width,
    height: PLAYER.height,
    invulnerable: 0,
    shield: false,
    rapidT: 0,
    spreadT: 0,
    fireTimer: 0,
  };
  const bullets = [];
  for (let index = 0; index < BULLET_POOL; index += 1) bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0 });
  const ebullets = [];
  for (let index = 0; index < EBULLET_POOL; index += 1) ebullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0 });
  const enemies = [];
  for (let index = 0; index < ENEMY_POOL; index += 1) {
    enemies.push({ active: false, kind: KIND_DRIFTER, x: 0, y: 0, hp: 1, speed: 0, radius: 20, points: 50, t: 0, baseX: 0, shootTimer: 0 });
  }
  const powerups = [];
  for (let index = 0; index < POWERUP_POOL; index += 1) powerups.push({ active: false, kind: 'shield', x: 0, y: 0 });
  const particles = [];
  for (let index = 0; index < PARTICLE_POOL; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, color: '#ffffff', size: 2 });
  }

  const state = {
    player,
    bullets,
    ebullets,
    enemies,
    powerups,
    particles,
    stars,
    score: 0,
    lives: LIVES,
    wave: 1,
    comboKills: 0,
    mult: 1,
    kills: 0,
    elapsed: 0,
    spawnTimer: 1,
    toSpawn: 0,
    waveState: 'fight',
    breakTimer: 0,
    shake: 0,
    flash: 0,
    over: false,
  };

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height - 90;
    player.invulnerable = 0;
    player.shield = false;
    player.rapidT = 0;
    player.spreadT = 0;
    player.fireTimer = 0;
    for (const item of bullets) item.active = false;
    for (const item of ebullets) item.active = false;
    for (const item of enemies) item.active = false;
    for (const item of powerups) item.active = false;
    for (const item of particles) item.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.comboKills = 0;
    state.mult = 1;
    state.kills = 0;
    state.elapsed = 0;
    state.spawnTimer = 1;
    state.toSpawn = waveSize(1);
    state.waveState = 'fight';
    state.breakTimer = 0;
    state.shake = 0;
    state.flash = 0;
    state.over = false;
  }

  /** How many enemies wave N fields, before the wave's mix is rolled. */
  function waveSize(wave) {
    return 8 + 3 * wave;
  }

  function free(list) {
    for (let index = 0; index < list.length; index += 1) if (!list[index].active) return list[index];
    return null;
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let index = 0; index < particles.length && made < count; index += 1) {
      const p = particles[index];
      if (p.active) continue;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.4 + random() * 0.8);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v;
      p.maxLife = 0.35 + random() * 0.4;
      p.life = p.maxLife;
      p.color = color;
      p.size = 2 + random() * 3;
      made += 1;
    }
  }

  /** Roll one enemy kind for this wave: darters and weavers join from wave 2, bulwarks from wave 3. */
  function rollKind(wave) {
    const roll = random();
    if (wave >= 3 && roll < 0.1) return KIND_BULWARK;
    if (wave >= 2 && roll < 0.32) return KIND_WEAVER;
    if (wave >= 2 && roll < 0.55) return KIND_DARTER;
    return KIND_DRIFTER;
  }

  function spawnEnemy(kind) {
    const enemy = free(enemies);
    if (enemy === null) return;
    const spec = ENEMY[kind];
    const speedScale = 1 + (state.wave - 1) * 0.06;
    enemy.active = true;
    enemy.kind = kind;
    enemy.hp = spec.hp;
    enemy.speed = spec.speed * speedScale * (0.9 + random() * 0.2);
    enemy.radius = spec.radius;
    enemy.points = spec.points;
    enemy.t = 0;
    enemy.baseX = 60 + random() * (FIELD.width - 120);
    enemy.x = enemy.baseX;
    enemy.y = -spec.radius - 10;
    enemy.shootTimer = 1.2 + random() * 1.6;
  }

  function spawnPowerup(x, y) {
    const powerup = free(powerups);
    if (powerup === null) return;
    const roll = random();
    powerup.active = true;
    powerup.kind = roll < DROP.shield ? 'shield' : roll < DROP.shield + DROP.rapid ? 'rapid' : 'spread';
    powerup.x = x;
    powerup.y = y;
  }

  function fireBullet() {
    const interval = player.rapidT > 0 ? PLAYER.rapidFireInterval : PLAYER.fireInterval;
    if (player.fireTimer > 0) return false;
    player.fireTimer = interval;
    const spread = player.spreadT > 0;
    const offsets = spread ? [-14, 0, 14] : [0];
    const angles = spread ? [-0.16, 0, 0.16] : [0];
    for (let index = 0; index < offsets.length; index += 1) {
      const bullet = free(bullets);
      if (bullet === null) break;
      bullet.active = true;
      bullet.x = player.x + offsets[index];
      bullet.y = player.y - player.height / 2;
      bullet.vx = Math.sin(angles[index]) * PLAYER.bulletSpeed;
      bullet.vy = -Math.cos(angles[index]) * PLAYER.bulletSpeed;
    }
    return true;
  }

  function fireEnemyBullet(x, y, vx, vy) {
    const bullet = free(ebullets);
    if (bullet === null) return;
    bullet.active = true;
    bullet.x = x;
    bullet.y = y;
    bullet.vx = vx;
    bullet.vy = vy;
  }

  function enemyShoot(enemy) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const length = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    const speed = 260;
    if (enemy.kind === KIND_BULWARK) {
      for (const angle of [-0.3, 0, 0.3]) {
        const nx = dx / length;
        const ny = dy / length;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        fireEnemyBullet(enemy.x, enemy.y + enemy.radius, (nx * cos - ny * sin) * speed, (nx * sin + ny * cos) * speed);
      }
    } else {
      fireEnemyBullet(enemy.x, enemy.y + enemy.radius, (dx / length) * speed, (dy / length) * speed);
    }
  }

  function killEnemy(enemy) {
    enemy.active = false;
    state.kills += 1;
    state.comboKills += 1;
    state.mult = Math.min(COMBO.max, 1 + Math.floor(state.comboKills / COMBO.killsPerStep));
    let points = enemy.points * state.mult;
    const close = distance(enemy.x, enemy.y, player.x, player.y) < RISK_DISTANCE;
    if (close) points = Math.round(points * (1 + RISK_BONUS));
    state.score += points;
    burst(enemy.x, enemy.y, '#ffb347', 14, 260);
    if (random() < DROP.chance) spawnPowerup(enemy.x, enemy.y);
  }

  function hurtPlayer() {
    if (player.invulnerable > 0) return 0;
    if (player.shield) {
      player.shield = false;
      player.invulnerable = 1;
      state.flash = 0.25;
      return EVENT_HIT;
    }
    state.lives -= 1;
    state.comboKills = 0;
    state.mult = 1;
    player.invulnerable = PLAYER.invulnerable;
    player.rapidT = 0;
    player.spreadT = 0;
    state.shake = 0.45;
    state.flash = 0.3;
    burst(player.x, player.y, '#ff5d7a', 22, 320);
    if (state.lives <= 0) {
      state.over = true;
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  function liveEnemies() {
    let count = 0;
    for (const enemy of enemies) if (enemy.active) count += 1;
    return count;
  }

  /**
   * One fixed step. `steer` is { dx, dy } for keys or { tx, ty } for a pointer target;
   * `firing` is whether the fire button is held. With `harmless` set (the title
   * screen's backdrop) drifters fall, nothing shoots, nothing collides and nothing scores.
   */
  function step(dt, steer, firing, harmless) {
    let events = 0;
    state.elapsed += dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
    if (player.rapidT > 0) player.rapidT = Math.max(0, player.rapidT - dt);
    if (player.spreadT > 0) player.spreadT = Math.max(0, player.spreadT - dt);
    if (player.fireTimer > 0) player.fireTimer = Math.max(0, player.fireTimer - dt);

    for (const star of stars) {
      star.y += star.speed * dt;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = random() * FIELD.width;
      }
    }

    if (harmless) {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0) {
        spawnEnemy(KIND_DRIFTER);
        state.spawnTimer = 1.4;
      }
    } else if (state.waveState === 'break') {
      state.breakTimer -= dt;
      if (state.breakTimer <= 0) {
        state.wave += 1;
        state.toSpawn = waveSize(state.wave);
        state.spawnTimer = 0.6;
        state.waveState = 'fight';
        events |= EVENT_WAVE;
      }
    } else {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.toSpawn > 0) {
        spawnEnemy(rollKind(state.wave));
        state.toSpawn -= 1;
        const interval = Math.max(SPAWN.min, SPAWN.interval * SPAWN.scale ** (state.wave - 1));
        state.spawnTimer = interval * (0.7 + random() * 0.6);
      }
      if (state.toSpawn === 0 && liveEnemies() === 0) {
        state.score += 100 * state.wave;
        state.waveState = 'break';
        state.breakTimer = WAVE_BREAK;
        events |= EVENT_WAVE;
      }
    }

    // Steering: keys move by a vector, a pointer target is chased at 1.4x speed.
    if (steer.tx !== undefined) {
      const dx = steer.tx - player.x;
      const dy = steer.ty - player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const maxMove = PLAYER.speed * 1.4 * dt;
      if (dist > 4) {
        const move = Math.min(maxMove, dist);
        player.x += (dx / dist) * move;
        player.y += (dy / dist) * move;
      }
    } else {
      const length = Math.sqrt(steer.dx * steer.dx + steer.dy * steer.dy) || 1;
      player.x += (steer.dx / length) * PLAYER.speed * dt * (steer.dx !== 0 || steer.dy !== 0 ? 1 : 0);
      player.y += (steer.dy / length) * PLAYER.speed * dt * (steer.dx !== 0 || steer.dy !== 0 ? 1 : 0);
    }
    player.x = Math.min(FIELD.width - player.width / 2, Math.max(player.width / 2, player.x));
    player.y = Math.min(FIELD.height - 40, Math.max(FIELD.top + 30, player.y));

    if (firing && !harmless && !state.over) fireBullet();

    for (const bullet of bullets) {
      if (!bullet.active) continue;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y < -20 || bullet.x < -20 || bullet.x > FIELD.width + 20) bullet.active = false;
    }
    for (const bullet of ebullets) {
      if (!bullet.active) continue;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.y > FIELD.height + 20 || bullet.x < -20 || bullet.x > FIELD.width + 20) bullet.active = false;
    }
    for (const powerup of powerups) {
      if (!powerup.active) continue;
      powerup.y += POWER.fallSpeed * dt;
      if (powerup.y > FIELD.height + 20) powerup.active = false;
    }
    for (const p of particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
    }

    for (const enemy of enemies) {
      if (!enemy.active) continue;
      enemy.t += dt;
      if (enemy.kind === KIND_DRIFTER) {
        enemy.y += enemy.speed * dt;
        enemy.x = enemy.baseX + Math.sin(enemy.t * 1.5) * 40;
      } else if (enemy.kind === KIND_DARTER) {
        enemy.y += enemy.speed * dt;
        enemy.x += Math.sign(player.x - enemy.x) * 90 * dt;
      } else if (enemy.kind === KIND_WEAVER) {
        enemy.y += enemy.speed * dt;
        enemy.x = enemy.baseX + Math.sin(enemy.t * 2.2) * 90;
        enemy.shootTimer -= dt;
        if (!harmless && enemy.shootTimer <= 0 && enemy.y > 40 && enemy.y < player.y - 120) {
          enemyShoot(enemy);
          enemy.shootTimer = 2.2 + random() * 0.8;
        }
      } else {
        enemy.y += enemy.speed * dt;
        enemy.shootTimer -= dt;
        if (!harmless && enemy.shootTimer <= 0 && enemy.y > 30 && enemy.y < player.y - 140) {
          enemyShoot(enemy);
          enemy.shootTimer = 1.6 + random() * 0.6;
        }
      }
      if (enemy.y > FIELD.height + 60) {
        enemy.active = false;
        if (!harmless) {
          state.comboKills = 0;
          state.mult = 1;
        }
        continue;
      }
      for (const bullet of bullets) {
        if (!bullet.active) continue;
        if (distance(bullet.x, bullet.y, enemy.x, enemy.y) < enemy.radius + 6) {
          bullet.active = false;
          enemy.hp -= 1;
          burst(bullet.x, bullet.y, '#ffe45e', 4, 140);
          if (enemy.hp <= 0) {
            killEnemy(enemy);
            events |= EVENT_KILL;
          }
          break;
        }
      }
    }

    if (!harmless && !state.over) {
      for (const enemy of enemies) {
        if (!enemy.active) continue;
        if (distance(enemy.x, enemy.y, player.x, player.y) < enemy.radius + 16) {
          enemy.active = false;
          burst(enemy.x, enemy.y, '#ff5d7a', 10, 220);
          events |= hurtPlayer();
          if (state.over) break;
        }
      }
      for (const bullet of ebullets) {
        if (!bullet.active) continue;
        if (distance(bullet.x, bullet.y, player.x, player.y) < 18) {
          bullet.active = false;
          events |= hurtPlayer();
          if (state.over) break;
        }
      }
      for (const powerup of powerups) {
        if (!powerup.active) continue;
        if (distance(powerup.x, powerup.y, player.x, player.y) < 34) {
          powerup.active = false;
          if (powerup.kind === 'shield') player.shield = true;
          else if (powerup.kind === 'rapid') player.rapidT = POWER.rapidSeconds;
          else player.spreadT = POWER.spreadSeconds;
          events |= EVENT_POWERUP;
        }
      }
    }

    return events;
  }

  reset();
  return { state, reset, step };
}
