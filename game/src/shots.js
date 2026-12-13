// The screenshot scenes behind ?shot=start|bite|catch|shop. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (cast at good power, hook on the bite, reel when the fish rests and ease
// off while it surges), so the frame is what a short game really looks like and the
// same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_DAYEND, SCREEN_PLAY, SCREEN_SHOP, SCREEN_TITLE } from './render.js';

const SAMPLE = 1 / 30;

/** Step the world with a fixed control until `until(state)` is true, or the limit.
 * `ctl` may be a control object or a function returning one each step (the autopilot
 * needs a fresh read of the fish every step). */
function runUntil(world, limitSeconds, until, ctl) {
  const limit = Math.floor(limitSeconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    const control = typeof ctl === 'function' ? ctl(world) : ctl;
    const events = world.step(STEP, control);
    if (until(world.state, events)) return true;
  }
  return false;
}

/** The autopilot's reel policy: hold while the fish rests, let go while it surges. */
function reelControl(world) {
  const fish = world.state.fish;
  return { hold: !!fish && !fish.surge, confirm: false, spot: 0, buy: null };
}

/** Cast once with the autopilot: confirm to start the power meter, then throw at 0.8. */
function castOnce(world) {
  world.step(STEP, { hold: false, confirm: true, spot: 0, buy: null });
  for (let index = 0; index < 60; index += 1) {
    world.step(STEP, { hold: false, confirm: false, spot: 0, buy: null });
    if (world.state.power >= 0.8) break;
  }
  world.step(STEP, { hold: false, confirm: true, spot: 0, buy: null });
}

/** Play one whole catch: cast, wait for the bite, hook, reel it in. */
function playOneCatch(world) {
  castOnce(world);
  // Wait for the bite, then hook at once.
  runUntil(world, 30, (s) => s.phase === 'bite', { hold: false, confirm: false, spot: 0, buy: null });
  if (world.state.phase !== 'bite') return false;
  world.step(STEP, { hold: false, confirm: true, spot: 0, buy: null });
  if (world.state.phase !== 'fight') return false;
  // Reel by the read-the-fish policy until the catch lands (or the line snaps).
  const caught = runUntil(world, 120, (s) => s.phase === 'caught' || s.phase === 'idle', () => reelControl(world));
  return caught && world.state.phase === 'caught';
}

/**
 * Set `world` to the named scene (start, bite, catch or shop; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  world.state.coins = 86;
  if (name !== 'bite' && name !== 'catch' && name !== 'shop') {
    // Dawn title: let the water and sky settle for a few seconds.
    for (let index = 0; index < 5 / STEP; index += 1) {
      world.step(STEP, { hold: false, confirm: false, spot: 0, buy: null });
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'bite') {
    // Cast, hook, and freeze mid-fight while the fish is still on the line:
    // reel in short pulls for three seconds, then stop. Never wait for a surge
    // here — a small fish is landed before one comes.
    castOnce(world);
    runUntil(world, 30, (s) => s.phase === 'bite', { hold: false, confirm: false, spot: 0, buy: null });
    if (world.state.phase === 'bite') {
      world.step(STEP, { hold: false, confirm: true, spot: 0, buy: null });
    }
    for (let index = 0; index < Math.floor(3 / STEP); index += 1) {
      const s = world.state;
      if (s.phase !== 'fight') break;
      world.step(STEP, { hold: !s.fish.surge && s.tension < 55, confirm: false, spot: 0, buy: null });
    }
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'catch') {
    // Land one catch so the banner shows the fish, its weight and its coins.
    playOneCatch(world);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // shop: land three catches first, so the log shows what the day was worth.
  for (let n = 0; n < 3; n += 1) {
    if (!playOneCatch(world)) break;
    // Let the catch banner clear before the next cast.
    runUntil(world, 5, (s) => s.phase === 'idle', { hold: false, confirm: false, spot: 0, buy: null });
  }
  world.state.shopOpen = true;
  return { screen: SCREEN_SHOP, best: world.state.dayCoins };
}
