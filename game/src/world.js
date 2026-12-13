// Pancing Senja — the world: one fishing day on Teluk Kiluan.
// State machine: idle -> casting (power meter) -> waiting (bobber in the water)
// -> bite (a short window to hook) -> fight (read the fish, reel when it is tired)
// -> caught (banner, counted in the log) -> idle. The clock runs 05:30 to 18:30;
// when it ends the day, the log shows what the day was worth.
// Spots, times of day, gear and bait all change what bites and how hard it fights.

import { DAY, GEAR, MISSION_DEFS, PHASES, SPECIES, SPOTS } from './config.js';
import { pickWeighted, range } from './random.js';

export const EVENT_BITE = 1;
export const EVENT_CATCH = 2;
export const EVENT_SNAP = 4;
export const EVENT_ESCAPE = 8;
export const EVENT_DAYEND = 16;
export const EVENT_MISSION = 32;

export const PHASE_IDLE = 'idle';
export const PHASE_CASTING = 'casting';
export const PHASE_WAITING = 'waiting';
export const PHASE_BITE = 'bite';
export const PHASE_FIGHT = 'fight';
export const PHASE_CAUGHT = 'caught';

export function phaseForClock(minutes) {
  for (const phase of PHASES) {
    if (minutes >= phase.from && minutes < phase.to) return phase;
  }
  return PHASES[PHASES.length - 1];
}

export function createWorld(random) {
  const state = {
    day: 1,
    clockMin: DAY.startMin,
    spot: 0,
    coins: 0,
    dayCoins: 0,
    catches: 0,
    dayCatches: [],
    log: [],
    missions: [],
    gear: { rod: 0, reel: 0, bait: 0 },
    phase: PHASE_IDLE,
    power: 0,
    powerDir: 1,
    aimX: 640,
    bobberX: 0,
    bobberY: 0,
    bobberDip: 0,
    waitT: 0,
    biteAt: 0,
    biteWindow: 1.2,
    fish: null,
    tension: 0,
    message: '',
    banner: null,
    bannerT: 0,
    dayOver: false,
    shopOpen: false,
    time: 0,
    ambient: [],
    splashT: 0,
    bestDay: 0,
  };

  function gearRow(kind) {
    return GEAR[kind][state.gear[kind]];
  }

  function pickMissions() {
    const pool = [...MISSION_DEFS];
    const picked = [];
    while (picked.length < 3 && pool.length > 0) {
      const index = Math.floor(random() * pool.length);
      picked.push({ ...pool.splice(index, 1)[0], done: false, progress: 0 });
    }
    return picked;
  }

  function reset() {
    state.day = 1;
    state.clockMin = DAY.startMin;
    state.spot = 0;
    state.coins = 0;
    state.dayCoins = 0;
    state.catches = 0;
    state.dayCatches = [];
    state.log = [];
    state.missions = pickMissions();
    state.gear = { rod: 0, reel: 0, bait: 0 };
    state.phase = PHASE_IDLE;
    state.power = 0;
    state.bobberX = 0;
    state.bobberY = 0;
    state.bobberDip = 0;
    state.waitT = 0;
    state.biteAt = 0;
    state.fish = null;
    state.tension = 0;
    state.message = 'Klik air atau tekan Spasi untuk melempar kail.';
    state.banner = null;
    state.bannerT = 0;
    state.dayOver = false;
    state.shopOpen = false;
    state.time = 0;
    state.splashT = 0;
    state.ambient = [];
    for (let i = 0; i < 6; i += 1) {
      state.ambient.push({
        x: random() * 1280, y: 300 + random() * 320, speed: 12 + random() * 22,
        dir: random() < 0.5 ? 1 : -1, size: 18 + random() * 22, wob: random() * 6.28,
        color: ['#7fa8b8', '#8a9a7a', '#b8a86a'][i % 3],
      });
    }
  }

  function advanceClock(minutes) {
    state.clockMin += minutes;
    if (state.clockMin >= DAY.endMin && !state.dayOver) {
      state.dayOver = true;
      state.phase = PHASE_IDLE;
      state.fish = null;
      return true;
    }
    return false;
  }

  function chooseFish() {
    const spot = SPOTS[state.spot];
    const phase = phaseForClock(state.clockMin);
    const bait = gearRow('bait');
    const table = {};
    for (const key of Object.keys(spot.fish)) {
      let weight = spot.fish[key];
      if (weight <= 0) continue;
      // Big fish hunt at dusk; rare fish answer only to good bait.
      if (key === 'kuwe' || key === 'tenggiri') weight *= phase.id === 'senja' ? 1.8 : 0.6;
      if (key === 'kuwe' || key === 'kerapu') weight *= 1 + bait.rare * 0.6;
      table[key] = weight;
    }
    return pickWeighted(random, table);
  }

  function startCast() {
    state.phase = PHASE_CASTING;
    state.power = 0;
    state.powerDir = 1;
    state.message = 'Tekan lagi untuk melempar — meteran penuh, lemparan jauh.';
  }

  function throwLine() {
    const rod = gearRow('rod');
    const spot = SPOTS[state.spot];
    const distance = Math.round((rod.cast + spot.castBonus) * (0.25 + 0.75 * state.power));
    const span = 1150 - 330;
    state.bobberX = 330 + (span * distance) / 130;
    state.bobberY = 268 + random() * 26;
    state.phase = PHASE_WAITING;
    state.waitT = 0;
    const bait = gearRow('bait');
    const phase = phaseForClock(state.clockMin);
    state.biteAt = range(random, 2.2, 6.5) / (bait.bite * phase.bite);
    state.biteWindow = 1.1 + rod.line / 220;
    state.message = `Kail mendarat ${distance} m. Tunggu gigitan…`;
    advanceClock(DAY.castCostMin);
  }

  function hookFish() {
    const speciesId = chooseFish();
    const spec = SPECIES[speciesId];
    const weight = range(random, spec.weightKg[0], spec.weightKg[1]);
    const rod = gearRow('rod');
    state.fish = {
      id: speciesId, spec, weight,
      distance: Math.round((rod.cast + SPOTS[state.spot].castBonus) * (0.25 + 0.75 * state.power)),
      stamina: spec.stamina * range(random, 0.85, 1.15),
      maxStamina: spec.stamina,
      surge: false, surgeT: range(random, spec.surgeEvery[0], spec.surgeEvery[1]),
      surgeLeft: 0, x: state.bobberX, y: state.bobberY + 46, thrash: 0,
    };
    state.phase = PHASE_FIGHT;
    state.tension = 18;
    state.message = `${spec.name} menggigit! Baca gerakannya — gulung saat ia lelah.`;
  }

  function landCatch() {
    const fish = state.fish;
    const value = Math.max(1, Math.round(fish.weight * fish.spec.price));
    state.coins += value;
    state.dayCoins += value;
    state.catches += 1;
    const entry = {
      name: fish.spec.name, weight: fish.weight, value,
      spot: SPOTS[state.spot].name, phase: phaseForClock(state.clockMin).name,
      time: clockText(),
    };
    state.dayCatches.push(entry);
    state.log.push(entry);
    state.banner = { ...entry, kind: 'catch' };
    state.bannerT = 2.6;
    state.phase = PHASE_CAUGHT;
    state.fish = null;
    state.tension = 0;
    state.message = `${entry.name} ${entry.weight.toFixed(1)} kg — ${value} koin masuk keranjang.`;
    advanceClock(DAY.catchCostMin);
    return checkMissions(entry);
  }

  function checkMissions(entry) {
    let completed = 0;
    for (const mission of state.missions) {
      if (mission.done) continue;
      if (mission.id === 'catch5') mission.progress = state.dayCatches.length;
      else if (mission.id === 'kakap2') mission.progress = state.dayCatches.filter((c) => c.name === 'Kakap Merah').length;
      else if (mission.id === 'heavy2') mission.progress = state.dayCatches.filter((c) => c.weight >= 2).length ? 1 : 0;
      else if (mission.id === 'coins150') mission.progress = state.dayCoins;
      else if (mission.id === 'karang2') mission.progress = state.dayCatches.filter((c) => c.spot === 'Karang Kiluan').length;
      else if (mission.id === 'kuwe1') mission.progress = state.dayCatches.filter((c) => c.name === 'Kuwe Gerong').length;
      const target = mission.id === 'catch5' ? 5 : mission.id === 'kakap2' ? 2 : mission.id === 'heavy2' ? 1
        : mission.id === 'coins150' ? 150 : mission.id === 'karang2' ? 2 : 1;
      if (mission.progress >= target) {
        mission.done = true;
        state.coins += mission.bonus;
        state.dayCoins += mission.bonus;
        completed += 1;
      }
    }
    return completed;
  }

  function clockText() {
    const hours = Math.floor(state.clockMin / 60);
    const minutes = Math.floor(state.clockMin % 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function buy(kind, tier) {
    const item = GEAR[kind][tier];
    if (!item || tier <= state.gear[kind]) return false;
    if (state.coins < item.price) return false;
    state.coins -= item.price;
    state.gear[kind] = tier;
    state.message = `Dibeli: ${item.name} (${item.price} koin).`;
    return true;
  }

  function nextDay() {
    state.day += 1;
    state.clockMin = DAY.startMin;
    state.dayCoins = 0;
    state.dayCatches = [];
    state.missions = pickMissions();
    state.dayOver = false;
    state.shopOpen = false;
    state.phase = PHASE_IDLE;
    state.message = `Hari ${state.day} di Teluk Kiluan. Fajar baru, ikan baru.`;
  }

  /** Advance the world one fixed step. `ctl` carries the frame's input. Returns event flags. */
  function step(dt, ctl) {
    state.time += dt;
    let events = 0;
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.splashT > 0) state.splashT -= dt;
    if (state.bobberDip > 0) state.bobberDip = Math.max(0, state.bobberDip - dt * 3);

    // Ambient fish drift through the water.
    for (const fish of state.ambient) {
      fish.x += fish.dir * fish.speed * dt;
      fish.wob += dt * 2;
      if (fish.x < -40) { fish.x = 1320; fish.dir = -1; }
      if (fish.x > 1320) { fish.x = -40; fish.dir = 1; }
    }

    if (ctl.spot && ctl.spot >= 1 && ctl.spot <= SPOTS.length && state.phase === PHASE_IDLE) {
      state.spot = ctl.spot - 1;
      state.message = `${SPOTS[state.spot].name} — ${SPOTS[state.spot].desc}.`;
    }
    if (ctl.buy) {
      const [kind, tier] = ctl.buy;
      if (buy(kind, tier)) events |= EVENT_MISSION;
    }

    if (state.phase === PHASE_CASTING) {
      state.power += state.powerDir * dt * 1.6;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      if (ctl.confirm) throwLine();
      return events;
    }

    if (state.phase === PHASE_WAITING) {
      state.waitT += dt;
      state.clockMin += dt * 0.6;
      if (state.clockMin >= DAY.endMin && !state.dayOver) {
        state.dayOver = true;
        state.phase = PHASE_IDLE;
        return events | EVENT_DAYEND;
      }
      if (state.waitT >= state.biteAt) {
        state.phase = PHASE_BITE;
        state.biteT = state.biteWindow;
        state.bobberDip = 1;
        state.splashT = 0.5;
        state.message = 'GIGIT! Tekan Spasi / klik SEKARANG!';
        return events | EVENT_BITE;
      }
      return events;
    }

    if (state.phase === PHASE_BITE) {
      state.biteT -= dt;
      if (ctl.confirm) {
        hookFish();
        return events;
      }
      if (state.biteT <= 0) {
        state.phase = PHASE_IDLE;
        state.message = 'Ikan lepas… umpan hilang. Lempar lagi.';
        if (advanceClock(DAY.missCostMin)) return events | EVENT_DAYEND;
      }
      return events;
    }

    if (state.phase === PHASE_FIGHT) {
      const fish = state.fish;
      const rod = gearRow('rod');
      const reel = gearRow('reel');
      // Surge cycle: the fish fights in bursts; reel while it rests.
      fish.surgeT -= dt;
      if (fish.surge && fish.surgeLeft > 0) {
        fish.surgeLeft -= dt;
        if (fish.surgeLeft <= 0) {
          fish.surge = false;
          fish.surgeT = range(random, fish.spec.surgeEvery[0], fish.spec.surgeEvery[1]);
        }
      } else if (!fish.surge && fish.surgeT <= 0) {
        fish.surge = true;
        fish.surgeLeft = range(random, fish.spec.surgeLen[0], fish.spec.surgeLen[1]);
      }
      fish.thrash += dt * (fish.surge ? 14 : 5);
      const reeling = ctl.hold;
      if (reeling) {
        const gain = reel.speed * (fish.surge ? 0.25 : 1);
        fish.distance = Math.max(0, fish.distance - gain * dt);
        fish.stamina -= (fish.surge ? 2 : 9) * dt;
        state.tension += (fish.surge ? 26 : 9) * fish.spec.pull * dt;
        if (fish.stamina <= 0 || fish.distance <= 1.5) {
          const done = landCatch();
          return events | EVENT_CATCH | (done > 0 ? EVENT_MISSION : 0);
        }
      } else {
        state.tension -= 16 * dt;
        if (fish.surge) fish.distance += fish.spec.runSpeed * dt;
      }
      state.tension = Math.max(0, state.tension);
      // The line snaps past its strength; a fish that runs too far escapes.
      if (state.tension >= rod.line) {
        state.phase = PHASE_IDLE;
        state.fish = null;
        state.tension = 0;
        state.message = 'Tali PUTUS! Tarikan terlalu kuat — lepas saat ikan melawan.';
        if (advanceClock(DAY.missCostMin)) return events | EVENT_DAYEND;
        return events | EVENT_SNAP;
      }
      if (fish.distance > 150) {
        state.phase = PHASE_IDLE;
        state.fish = null;
        state.tension = 0;
        state.message = 'Ikan kabur ke tengah teluk… gulung lebih cepat lain kali.';
        if (advanceClock(DAY.missCostMin)) return events | EVENT_DAYEND;
        return events | EVENT_ESCAPE;
      }
      // The hooked fish swims under the bobber, thrashing.
      fish.x = state.bobberX + Math.sin(fish.thrash) * 14;
      fish.y = state.bobberY + 52 + Math.sin(fish.thrash * 0.7) * 10;
      return events;
    }

    if (state.phase === PHASE_CAUGHT) {
      if (state.bannerT <= 0) {
        state.banner = null;
        state.phase = PHASE_IDLE;
        state.message = 'Lempar lagi — hari masih panjang.';
      }
      return events;
    }

    // PHASE_IDLE: a confirm starts a cast; the clock idles.
    if (ctl.confirm && !state.dayOver && !state.shopOpen) startCast();
    return events;
  }

  return {
    state,
    reset,
    step,
    clockText,
    phaseForClock: () => phaseForClock(state.clockMin),
    gearRow,
    buy,
    nextDay,
    events: { EVENT_BITE, EVENT_CATCH, EVENT_SNAP, EVENT_ESCAPE, EVENT_DAYEND, EVENT_MISSION },
  };
}
