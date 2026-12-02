// Drawing only: the world's state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Canvas shapes and text only — every sprite is drawn in code,
// so the game needs no image files. Text that holds a number is rebuilt only when
// the number changes, so a frame allocates nothing.
import { ENEMY, FIELD, FONT, LIVES, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The panel's width; its height grows with its lines: room for the title, the lines and the prompt. */
const PANEL = { width: 640, top: 150, line: 32, bottom: 72 };
const LIFE_SIZE = 26;

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('SCORE ');
  const waveLabel = cachedLabel('WAVE ');
  const multLabel = cachedLabel('x');
  const finalLabel = cachedLabel('FINAL SCORE ');
  const bestLabel = cachedLabel('BEST ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Convert a window pixel into playfield coordinates (for pointer steering). */
  function toField(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const px = (clientX - rect.left) * ratio;
    const py = (clientY - rect.top) * ratio;
    return { x: (px - view.x) / view.scale, y: (py - view.y) / view.scale };
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawNebula() {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.space);
    gradient.addColorStop(0.6, PALETTE.nebulaA);
    gradient.addColorStop(1, PALETTE.nebulaB);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawStars(state) {
    context.fillStyle = PALETTE.star;
    for (const star of state.stars) {
      context.globalAlpha = 0.4 + (star.size - 1) * 0.4;
      context.fillRect(star.x, star.y, star.size, star.size * 3);
    }
    context.globalAlpha = 1;
  }

  function drawShip(x, y, width, height, color, core) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(x, y - height / 2);
    context.lineTo(x + width / 2, y + height / 2);
    context.lineTo(x + width / 5, y + height / 4);
    context.lineTo(x - width / 5, y + height / 4);
    context.lineTo(x - width / 2, y + height / 2);
    context.closePath();
    context.fill();
    context.fillStyle = core;
    context.beginPath();
    context.arc(x, y + 2, 6, 0, Math.PI * 2);
    context.fill();
  }

  function drawEnemy(enemy) {
    const x = enemy.x;
    const y = enemy.y;
    const r = enemy.radius;
    context.save();
    context.translate(x, y);
    if (enemy.kind === 'drifter') {
      context.fillStyle = PALETTE.drifter;
      context.beginPath();
      context.moveTo(0, -r);
      context.lineTo(r * 0.8, 0);
      context.lineTo(0, r);
      context.lineTo(-r * 0.8, 0);
      context.closePath();
      context.fill();
      context.fillStyle = '#fff3d6';
      context.beginPath();
      context.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      context.fill();
    } else if (enemy.kind === 'darter') {
      context.rotate(Math.PI);
      context.fillStyle = PALETTE.darter;
      context.beginPath();
      context.moveTo(0, -r);
      context.lineTo(r * 0.7, r * 0.8);
      context.lineTo(0, r * 0.3);
      context.lineTo(-r * 0.7, r * 0.8);
      context.closePath();
      context.fill();
    } else if (enemy.kind === 'weaver') {
      context.rotate(enemy.t * 1.2);
      context.fillStyle = PALETTE.weaver;
      context.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const angle = (i / 6) * Math.PI * 2;
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
      context.fill();
      context.fillStyle = '#f3e8ff';
      context.beginPath();
      context.arc(0, 0, r * 0.32, 0, Math.PI * 2);
      context.fill();
    } else {
      context.fillStyle = PALETTE.bulwark;
      context.fillRect(-r, -r * 0.8, r * 2, r * 1.6);
      context.fillStyle = '#0d1230';
      context.fillRect(-r * 0.55, -r * 0.4, r * 1.1, r * 0.8);
      context.fillStyle = PALETTE.danger;
      context.beginPath();
      context.arc(0, 0, r * 0.28, 0, Math.PI * 2);
      context.fill();
    }
    context.restore();
    if (enemy.hp > 1) {
      context.fillStyle = 'rgba(255,255,255,0.25)';
      context.fillRect(x - r, y - r - 10, r * 2, 4);
      context.fillStyle = PALETTE.bulwark;
      context.fillRect(x - r, y - r - 10, r * 2 * (enemy.hp / 4), 4);
    }
  }

  function drawField(state) {
    drawNebula();
    drawStars(state);
    for (const enemy of state.enemies) {
      if (enemy.active) drawEnemy(enemy);
    }
    for (const powerup of state.powerups) {
      if (!powerup.active) continue;
      const color = powerup.kind === 'shield' ? PALETTE.powerShield : powerup.kind === 'rapid' ? PALETTE.powerRapid : PALETTE.powerSpread;
      context.fillStyle = color;
      context.beginPath();
      context.arc(powerup.x, powerup.y, 13, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = '#0d1230';
      text(powerup.kind === 'shield' ? 'S' : powerup.kind === 'rapid' ? 'R' : 'W', powerup.x, powerup.y + 5, 15, '#0d1230', 'center');
    }
    for (const bullet of state.bullets) {
      if (!bullet.active) continue;
      context.strokeStyle = PALETTE.bullet;
      context.lineWidth = 4;
      context.beginPath();
      context.moveTo(bullet.x, bullet.y);
      context.lineTo(bullet.x - bullet.vx * 0.02, bullet.y - bullet.vy * 0.02);
      context.stroke();
    }
    for (const bullet of state.ebullets) {
      if (!bullet.active) continue;
      context.fillStyle = PALETTE.enemyBullet;
      context.beginPath();
      context.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
      context.fill();
    }
    const player = state.player;
    if (player.invulnerable === 0 || Math.floor(player.invulnerable * 10) % 2 === 1) {
      drawShip(player.x, player.y, player.width, player.height, PALETTE.player, PALETTE.playerCore);
      // Engine flame, flickering with time.
      context.fillStyle = '#ffb347';
      const flame = 10 + Math.random() * 8;
      context.beginPath();
      context.moveTo(player.x - 7, player.y + player.height / 2);
      context.lineTo(player.x, player.y + player.height / 2 + flame);
      context.lineTo(player.x + 7, player.y + player.height / 2);
      context.closePath();
      context.fill();
    }
    if (player.shield) {
      context.strokeStyle = 'rgba(76,224,255,0.8)';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(player.x, player.y, 36, 0, Math.PI * 2);
      context.stroke();
    }
    for (const p of state.particles) {
      if (!p.active) continue;
      context.globalAlpha = Math.max(0, p.life / p.maxLife);
      context.fillStyle = p.color;
      context.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    context.globalAlpha = 1;
  }

  function drawHud(state) {
    context.textBaseline = 'top';
    text(scoreLabel(state.score), 24, 18, 28, PALETTE.text, 'left');
    if (state.mult > 1) text(multLabel(state.mult), 24, 50, 20, PALETTE.bullet, 'left');
    text(waveLabel(state.wave), FIELD.width / 2, 18, 28, PALETTE.text, 'center');
    const firstLife = FIELD.width - 24 - LIVES * (LIFE_SIZE + 8) + 8;
    text('SHIPS', firstLife - 14, 18, 28, PALETTE.text, 'right');
    for (let life = 0; life < LIVES; life += 1) {
      if (life < state.lives) {
        drawShip(firstLife + life * (LIFE_SIZE + 8) + LIFE_SIZE / 2, 34, LIFE_SIZE, LIFE_SIZE * 0.8, PALETTE.player, PALETTE.playerCore);
      } else {
        context.strokeStyle = PALETTE.muted;
        context.lineWidth = 2;
        context.strokeRect(firstLife + life * (LIFE_SIZE + 8), 22, LIFE_SIZE, LIFE_SIZE);
      }
    }
    // Power-up timers as thin bars under the score.
    let barY = 52;
    if (state.mult > 1) barY = 78;
    if (state.player.rapidT > 0) {
      context.fillStyle = 'rgba(255,228,94,0.35)';
      context.fillRect(24, barY, 120, 6);
      context.fillStyle = PALETTE.powerRapid;
      context.fillRect(24, barY, 120 * (state.player.rapidT / 8), 6);
      barY += 12;
    }
    if (state.player.spreadT > 0) {
      context.fillStyle = 'rgba(255,138,216,0.35)';
      context.fillRect(24, barY, 120, 6);
      context.fillStyle = PALETTE.powerSpread;
      context.fillRect(24, barY, 120 * (state.player.spreadT / 10), 6);
    }
    // Wave banner during the break between waves.
    if (state.waveState === 'break' && !state.over) {
      text(`WAVE ${state.wave + 1} INCOMING`, FIELD.width / 2, 300, 44, PALETTE.bullet, 'center');
      text(`Wave bonus +${100 * state.wave}`, FIELD.width / 2, 352, 24, PALETTE.muted, 'center');
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, PANEL.width, height);
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.strokeRect(x, y, PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.text, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.bullet, 'center');
  }

  const TITLE_LINES = [
    'Blast the void swarm. Chain kills to raise your multiplier.',
    'Close-range kills pay a +50% risk bonus. Grab S, R and W power-ups.',
    'Move with arrows or WASD, or steer with the mouse. Fire with Space or click.',
    'P pauses, M mutes.',
    '',
  ];
  const PAUSED_LINES = ['The swarm will wait for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 24 : 0;
    const shakeY = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 24 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawField(state);
    if (screen === SCREEN_TITLE) {
      TITLE_LINES[4] = bestLabel(best);
      drawPanel('VOIDBREAKER', TITLE_LINES, 'Press Space or click to launch');
      return;
    }
    drawHud(state);
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = `Wave ${state.wave}  •  ${state.kills} kills`;
      OVER_LINES[2] = bestLabel(best);
      drawPanel('GAME OVER', OVER_LINES, 'Press Space or click to fly again');
    }
    if (state.flash > 0) {
      context.fillStyle = `rgba(255,93,122,${state.flash * 0.9})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
