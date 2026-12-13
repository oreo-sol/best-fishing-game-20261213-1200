// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, shop, day end and paused.
//
// ?seed=N fixes the fishing pattern. ?shot=start|bite|catch|shop (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_KEY, SAVE_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_NEXT_DAY, ACTION_PAUSE, ACTION_SHOP, createInput } from './input.js';
import { createRenderer, SCREEN_DAYEND, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SHOP, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function saveGame() {
  try {
    const s = world.state;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ coins: s.coins, catches: s.catches, bestDay: s.bestDay, gear: s.gear }));
  } catch {
    // Best effort only.
  }
}

function loadGame() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.coins === 'number') world.state.coins = saved.coins;
    if (typeof saved.catches === 'number') world.state.catches = saved.catches;
    if (saved.gear) world.state.gear = saved.gear;
  } catch {
    // A corrupt save is ignored; the day starts fresh.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let muted = false;
  let reelTick = 0;
  // A confirm pressed on the play screen is kept here: handleActions reads the
  // one-shot flags first, and step() takes the press from this slot.
  let pendingConfirm = false;

  world.reset();
  loadGame();
  world.state.bestDay = best;

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    loadGame();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Memancing di Teluk Kiluan. Klik air atau tekan Spasi untuk melempar.');
  }

  function openShop() {
    world.state.shopOpen = true;
    screen = SCREEN_SHOP;
    announce('Toko pancing dan catatan hari ini.');
  }

  function closeShop() {
    world.state.shopOpen = false;
    screen = SCREEN_PLAY;
    announce('Kembali memancing.');
  }

  function showDayEnd() {
    screen = SCREEN_DAYEND;
    if (world.state.dayCoins > best) {
      best = world.state.dayCoins;
      saveBest(best);
    }
    saveGame();
    announce(`Hari selesai. Nilai hari ini ${world.state.dayCoins} koin.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const spotKey = input.takeSpotKey();
    const buyKey = input.takeBuyKey();
    if (actions & ACTION_SHOP) {
      if (screen === SCREEN_SHOP) closeShop();
      else if (screen === SCREEN_PLAY) openShop();
    }
    if (spotKey >= 1 && spotKey <= 3 && screen === SCREEN_PLAY) {
      world.step(STEP, { hold: false, confirm: false, spot: spotKey, buy: null });
    }
    if (buyKey >= 1 && buyKey <= 9 && screen === SCREEN_SHOP) {
      const kinds = ['rod', 'reel', 'bait'];
      const kind = kinds[Math.floor((buyKey - 1) / 3)];
      const tier = (buyKey - 1) % 3;
      world.step(STEP, { hold: false, confirm: false, spot: 0, buy: [kind, tier] });
      audio.plip();
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_DAYEND) {
        world.nextDay();
        screen = SCREEN_PLAY;
        announce('Hari baru di Teluk Kiluan.');
      } else if (screen === SCREEN_PLAY) {
        pendingConfirm = true;
      }
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Jeda.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Lanjut memancing.');
      }
    }
    if (actions & ACTION_NEXT_DAY && screen === SCREEN_DAYEND) {
      world.nextDay();
      screen = SCREEN_PLAY;
    }
  }

  function step() {
    const ctl = {
      hold: input.reelHeld(),
      confirm: pendingConfirm,
      spot: 0,
      buy: null,
    };
    pendingConfirm = false;
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { hold: false, confirm: false, spot: 0, buy: null });
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const events = world.step(STEP, ctl);
    if (events & 1) {
      audio.bite();
      announce(world.state.message);
    }
    if (events & 2) {
      audio.fanfare();
      announce(world.state.message);
    }
    if (events & 4) audio.snap();
    if (events & 16) showDayEnd();
    if (ctl.hold && world.state.phase === 'fight') {
      reelTick += 1;
      if (reelTick % 8 === 0) audio.click();
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the bite pass unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      muted = audio.toggleMute();
      announce(muted ? 'Suara mati.' : 'Suara hidup.');
    }
  });

  announce('Pancing Senja, Teluk Kiluan. Tekan Spasi atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
