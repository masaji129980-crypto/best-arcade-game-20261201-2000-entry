// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (stay under the nearest threat's gap, drift toward the lowest enemy,
// fire constantly), so the frame is what a short game really looks like and the same
// seed always gives the same frame. The end scene's pilot never fires and never
// dodges, so the swarm catches it, as a hurried player is caught out.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 24;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/** Steer toward the x of the lowest enemy, away from the nearest falling bullet. */
function autopilot(state) {
  const player = state.player;
  let threat = null;
  for (const bullet of state.ebullets) {
    if (!bullet.active) continue;
    if (Math.abs(bullet.x - player.x) < 70 && bullet.y < player.y && bullet.y > player.y - 260) {
      if (threat === null || bullet.y > threat.y) threat = bullet;
    }
  }
  if (threat !== null) return { dx: threat.x > player.x ? -1 : 1, dy: 0 };
  let target = null;
  for (const enemy of state.enemies) {
    if (!enemy.active) continue;
    if (target === null || enemy.y > target.y) target = enemy;
  }
  if (target === null) return { dx: 0, dy: 0 };
  const centre = target.x;
  if (centre > player.x + 12) return { dx: 1, dy: 0 };
  if (centre < player.x - 12) return { dx: -1, dy: 0 };
  return { dx: 0, dy: 0 };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { dx: 0, dy: 0 }, false, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const skilled = name === 'play';
  for (let index = 0; index < limit / STEP; index += 1) {
    const steer = skilled ? autopilot(world.state) : { dx: 0, dy: 0 };
    if (world.step(STEP, steer, skilled, false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
