// Pancing Senja — the renderer: one canvas, four screens (title, play, shop, day
// end). The sky and water follow the time of day; the pier, the angler and the rod
// stay on the left; the interface lives in panels at the edges, never over the water.

import { FIELD, FONT, PALETTE, PHASES, SPOTS, GEAR } from './config.js';
import { phaseForClock } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SHOP = 'shop';
export const SCREEN_DAYEND = 'dayend';
export const SCREEN_PAUSED = 'paused';

const ROD_X = 218;
const ROD_Y = 176;
const ROD_TIP_X = 296;
const ROD_TIP_Y = 128;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  function text(str, x, y, size, color, align, weight) {
    ctx.fillStyle = color || PALETTE.text;
    ctx.font = `${weight || 600} ${size}px ${FONT}`;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  function drawSky(state) {
    const phase = phaseForClock(state.clockMin);
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.horizonY);
    grad.addColorStop(0, phase.skyTop);
    grad.addColorStop(0.55, phase.skyMid);
    grad.addColorStop(1, phase.skyLow);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.horizonY + 1);
    // Sun low over the bay, sliding with the clock.
    const dayFrac = (state.clockMin - 330) / 780;
    const sunX = 180 + dayFrac * 920;
    const sunY = 168 - Math.sin(dayFrac * Math.PI) * 108;
    ctx.fillStyle = phase.sun;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 360 + state.time * 6) % 1400) - 60;
      const cy = 42 + i * 26;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 34, cy + 5, 38, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Green hills across the bay, and a few birds at dusk.
    ctx.fillStyle = 'rgba(38, 74, 52, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, FIELD.horizonY);
    ctx.quadraticCurveTo(220, 118, 480, FIELD.horizonY);
    ctx.quadraticCurveTo(760, 138, 980, FIELD.horizonY);
    ctx.quadraticCurveTo(1160, 150, 1280, FIELD.horizonY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 24, 30, 0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      const bx = 700 + i * 70 + Math.sin(state.time * 0.7 + i) * 12;
      const by = 66 + i * 16;
      ctx.beginPath();
      ctx.moveTo(bx - 12, by);
      ctx.quadraticCurveTo(bx - 4, by - 8, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 8, bx + 12, by);
      ctx.stroke();
    }
  }

  function drawWater(state) {
    const phase = phaseForClock(state.clockMin);
    const grad = ctx.createLinearGradient(0, FIELD.horizonY, 0, FIELD.height);
    grad.addColorStop(0, phase.waterTop);
    grad.addColorStop(0.35, phase.waterTop);
    grad.addColorStop(1, phase.waterDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, FIELD.horizonY, FIELD.width, FIELD.height - FIELD.horizonY);
    // Sun glitter on the surface.
    ctx.fillStyle = 'rgba(255, 220, 140, 0.20)';
    const dayFrac = (state.clockMin - 330) / 780;
    const gx = 180 + dayFrac * 920;
    for (let i = 0; i < 8; i += 1) {
      const w = 60 + i * 22;
      ctx.fillRect(gx - w / 2, FIELD.horizonY + 8 + i * 7, w, 2.5);
    }
    // Moving wave lines.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 7; row += 1) {
      const y = FIELD.horizonY + 34 + row * 62;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 16) {
        const yy = y + Math.sin(x * 0.02 + state.time * 1.4 + row * 1.7) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Light rays under the surface.
    ctx.fillStyle = 'rgba(255, 244, 190, 0.07)';
    for (let i = 0; i < 4; i += 1) {
      const x = 300 + i * 260 + Math.sin(state.time * 0.4 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.horizonY);
      ctx.lineTo(x + 90, FIELD.horizonY);
      ctx.lineTo(x + 190, FIELD.height);
      ctx.lineTo(x + 40, FIELD.height);
      ctx.closePath();
      ctx.fill();
    }
    // Rocks and seaweed on the bed.
    ctx.fillStyle = 'rgba(20, 34, 44, 0.7)';
    ctx.beginPath();
    ctx.ellipse(420, 706, 90, 26, 0, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(1020, 710, 120, 30, 0, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60, 130, 80, 0.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 5; i += 1) {
      const x = 120 + i * 250;
      const sway = Math.sin(state.time * 1.2 + i * 2) * 10;
      ctx.beginPath();
      ctx.moveTo(x, 712);
      ctx.quadraticCurveTo(x + sway, 660, x + sway * 1.6, 622);
      ctx.stroke();
    }
    // Ambient fish drifting in the deep.
    for (const fish of state.ambient) {
      drawFishShape(fish.x, fish.y + Math.sin(fish.wob) * 8, fish.size, fish.color, fish.dir, 0.35);
    }
  }

  /** A fish drawn to look like its species: body, tail, fin and pattern. */
  function drawFishShape(x, y, size, bodyColor, dir, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha === undefined ? 1 : alpha;
    ctx.translate(x, y);
    ctx.scale(dir >= 0 ? 1 : -1, 1);
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.ellipse(0, 0, size / 2, size / 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-size / 2 + 4, 0);
    ctx.lineTo(-size / 2 - size / 3, -size / 5);
    ctx.lineTo(-size / 2 - size / 3, size / 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(size / 6, -size / 5, size / 6, size / 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#10141a';
    ctx.beginPath();
    ctx.arc(size / 3, -size / 22, size / 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSpeciesFish(fish, x, y) {
    const spec = fish.spec;
    const size = spec.size * (0.7 + (fish.weight / spec.weightKg[1]) * 0.6);
    const thrash = Math.sin(fish.thrash) * 0.35;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(thrash * 0.4);
    ctx.scale(1, 1);
    ctx.fillStyle = spec.body;
    ctx.beginPath();
    ctx.ellipse(0, 0, size / 2, size / 4.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = spec.belly;
    ctx.beginPath();
    ctx.ellipse(0, size / 10, size / 2.4, size / 6, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = spec.fin;
    ctx.beginPath();
    ctx.moveTo(-size / 2 + 4, 0);
    ctx.lineTo(-size / 2 - size / 3, -size / 5);
    ctx.lineTo(-size / 2 - size / 3, size / 5);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(size / 6, -size / 5, size / 6, size / 12, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Species pattern: stripes for kakap and tenggiri, spots for baronang and kerapu.
    ctx.fillStyle = 'rgba(20, 20, 20, 0.35)';
    if (spec.pattern === 'stripes') {
      for (let i = -1; i <= 1; i += 1) {
        ctx.fillRect(i * size / 5 - 2, -size / 5, 5, size / 2.5);
      }
    } else if (spec.pattern === 'spots') {
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.arc(-size / 4 + (i % 4) * size / 7, -size / 8 + Math.floor(i / 4) * size / 6, size / 26, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#10141a';
    ctx.beginPath();
    ctx.arc(size / 3, -size / 22, size / 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(size / 3 + 1.5, -size / 22 - 1.5, size / 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return size;
  }

  function drawPier(state) {
    // Wooden pier from the left edge, where the angler stands.
    ctx.fillStyle = '#6b4a2e';
    ctx.fillRect(0, 196, 268, 14);
    ctx.fillStyle = '#7d5a38';
    for (let x = 0; x < 268; x += 34) ctx.fillRect(x, 196, 30, 14);
    ctx.fillStyle = '#54371f';
    ctx.fillRect(24, 210, 10, 60);
    ctx.fillRect(140, 210, 10, 60);
    ctx.fillRect(248, 210, 10, 60);
    // The angler: hat, shirt, rod in hand.
    const bob = Math.sin(state.time * 2) * 1.5;
    const ax = ROD_X;
    const ay = 196 + bob;
    ctx.fillStyle = '#2e2a24';
    ctx.fillRect(ax - 14, ay - 62, 28, 10); // hat brim
    ctx.fillRect(ax - 8, ay - 72, 16, 12); // hat crown
    ctx.fillStyle = '#e8b98a';
    ctx.beginPath();
    ctx.arc(ax, ay - 56, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c65a4a';
    roundRect(ax - 13, ay - 48, 26, 30, 6);
    ctx.fill();
    ctx.fillStyle = '#33415e';
    ctx.fillRect(ax - 11, ay - 18, 9, 18);
    ctx.fillRect(ax + 2, ay - 18, 9, 18);
    // Rod: bends more while a fish fights.
    const bend = state.phase === 'fight' && state.fish ? 26 + state.tension * 0.3 : 6;
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ax + 10, ay - 34);
    ctx.quadraticCurveTo(ROD_TIP_X - 30, ROD_TIP_Y + 26, ROD_TIP_X, ROD_TIP_Y + bend);
    ctx.stroke();
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ROD_TIP_X - 52, ROD_TIP_Y + 26, 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawLine(state) {
    if (state.phase === 'idle' || state.phase === 'casting') return;
    const tipX = ROD_TIP_X;
    const tipY = ROD_TIP_Y + (state.phase === 'fight' && state.fish ? 26 + state.tension * 0.3 : 6);
    const bx = state.bobberX;
    const by = state.bobberY + state.bobberDip * 6;
    const taut = state.phase === 'fight' ? 0.12 : 0.45;
    const midX = (tipX + bx) / 2;
    const midY = Math.max(tipY, by) + (Math.min(tipY, by) + Math.abs(bx - tipX) * 0.08 - Math.min(tipY, by)) * taut + 26 * taut;
    ctx.strokeStyle = state.phase === 'fight' && state.tension > 70 ? '#ff8a7a' : 'rgba(240, 240, 230, 0.9)';
    ctx.lineWidth = state.phase === 'fight' ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(midX, midY, bx, by);
    ctx.stroke();
    if (state.phase === 'fight' && state.fish) {
      // Underwater line from the bobber down to the fish.
      ctx.strokeStyle = 'rgba(240, 240, 230, 0.75)';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(state.fish.x, state.fish.y);
      ctx.stroke();
    }
    // The bobber: red and white, dipping on a bite.
    ctx.fillStyle = '#e23b2e';
    ctx.beginPath();
    ctx.arc(bx, by - 4, 8, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#f4f4ee';
    ctx.beginPath();
    ctx.arc(bx, by + 2, 8, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by - 1, 8, 0, Math.PI * 2);
    ctx.stroke();
    if (state.splashT > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI * (0.15 + i * 0.18);
        const r = 12 + (0.5 - state.splashT) * 40;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a) * r, by + Math.sin(a) * r);
        ctx.stroke();
      }
    }
  }

  function drawPowerMeter(state) {
    if (state.phase !== 'casting') return;
    panel(480, 580, 320, 54);
    text('KEKUATAN LEMPARAN', 496, 602, 13, PALETTE.muted, 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    roundRect(496, 608, 288, 12, 6);
    ctx.fill();
    const grad = ctx.createLinearGradient(496, 0, 784, 0);
    grad.addColorStop(0, '#7ddc8a');
    grad.addColorStop(0.6, '#f2c94c');
    grad.addColorStop(1, '#ff6b5e');
    ctx.fillStyle = grad;
    roundRect(496, 608, 288 * state.power, 12, 6);
    ctx.fill();
    text('Tekan lagi untuk melempar!', 640, 660, 14, PALETTE.gold, 'center', 700);
  }

  function drawFightHud(state) {
    if (state.phase !== 'fight' || !state.fish) return;
    const fish = state.fish;
    const rod = GEAR.rod[state.gear.rod];
    panel(1010, 96, 240, 210);
    text('IKAN DI KAIL', 1030, 122, 13, PALETTE.muted, 'left', 700);
    text(fish.spec.name, 1030, 146, 20, PALETTE.text, 'left', 800);
    text(`${fish.weight.toFixed(1)} kg  ·  ${fish.distance.toFixed(0)} m`, 1030, 168, 14, PALETTE.gold, 'left', 700);
    bar(1030, 192, 200, 'TALI', state.tension / rod.line, state.tension / rod.line > 0.75 ? PALETTE.danger : PALETTE.gold);
    bar(1030, 222, 200, 'STAMINA IKAN', 1 - fish.stamina / fish.maxStamina, PALETTE.good);
    bar(1030, 252, 200, 'JARAK', 1 - fish.distance / 150, '#7ec0e8');
    const hint = fish.surge ? 'IKAN MELAWAN! LEPAS GULUNGAN!' : 'GULUNG! Ikan sedang lelah.';
    text(hint, 1130, 296, 13, fish.surge ? PALETTE.danger : PALETTE.good, 'center', 800);
    if (fish.surge) {
      ctx.fillStyle = 'rgba(255, 107, 94, 0.16)';
      ctx.fillRect(0, FIELD.horizonY, FIELD.width, FIELD.height - FIELD.horizonY);
    }
  }

  function bar(x, y, w, label, frac, color) {
    text(label, x, y - 4, 11, PALETTE.muted, 'left', 700);
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    roundRect(x, y, w, 10, 5);
    ctx.fill();
    ctx.fillStyle = color;
    roundRect(x, y, Math.max(0, Math.min(1, frac)) * w, 10, 5);
    ctx.fill();
  }

  function drawTopBar(state, best) {
    panel(12, 12, 1256, 56);
    text('PANCING SENJA', 28, 40, 20, PALETTE.text, 'left', 800);
    text('Teluk Kiluan, Lampung', 28, 58, 11, PALETTE.muted, 'left', 600);
    const phase = phaseForClock(state.clockMin);
    text(`Hari ${state.day}`, 330, 40, 16, PALETTE.text, 'left', 700);
    text(`${clockText(state)} · ${phase.name}`, 330, 58, 12, PALETTE.gold, 'left', 600);
    text(`Koin  ${state.coins}`, 560, 40, 16, PALETTE.gold, 'left', 800);
    text(`Hari ini: ${state.dayCoins} koin`, 560, 58, 12, PALETTE.muted, 'left', 600);
    text(`Tangkapan  ${state.catches}`, 800, 40, 16, PALETTE.text, 'left', 700);
    text(`Hari ini: ${state.dayCatches.length} ekor`, 800, 58, 12, PALETTE.muted, 'left', 600);
    text(`Rekor hari: ${Math.max(best, state.dayCoins)} koin`, 1060, 40, 14, PALETTE.text, 'left', 700);
    text('[T] Toko  ·  [1-3] Spot  ·  [M] Suara', 1060, 58, 11, PALETTE.muted, 'left', 600);
  }

  function clockText(state) {
    const hours = Math.floor(state.clockMin / 60);
    const minutes = Math.floor(state.clockMin % 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  function drawSpots(state) {
    panel(12, 84, 210, 158);
    text('SPOT MEMANCING', 26, 108, 12, PALETTE.muted, 'left', 700);
    SPOTS.forEach((spot, i) => {
      const y = 120 + i * 36;
      const selected = state.spot === i;
      ctx.fillStyle = selected ? 'rgba(242, 201, 76, 0.25)' : 'rgba(255,255,255,0.05)';
      roundRect(22, y, 190, 30, 6);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      text(`[${i + 1}] ${spot.name}`, 32, y + 19, 13, selected ? PALETTE.gold : PALETTE.text, 'left', selected ? 800 : 600);
    });
    const phase = phaseForClock(state.clockMin);
    text(phase.label, 26, 236, 11, PALETTE.muted, 'left', 600);
  }

  function drawMessage(state) {
    panel(300, 648, 680, 52);
    const msg = state.phase === 'bite' ? 'GIGIT! Tekan Spasi / klik SEKARANG!' : state.message;
    text(msg, 640, 680, 16, state.phase === 'bite' ? PALETTE.danger : PALETTE.text, 'center', 700);
  }

  function drawBiteAlert(state) {
    if (state.phase !== 'bite') return;
    const pulse = 1 + Math.sin(state.time * 14) * 0.12;
    ctx.save();
    ctx.translate(state.bobberX, state.bobberY - 64);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `800 34px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', 0, 2);
    ctx.restore();
  }

  function drawCatchBanner(state) {
    if (!state.banner || state.phase !== 'caught') return;
    const b = state.banner;
    ctx.fillStyle = 'rgba(10, 16, 26, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(390, 220, 500, 240);
    text('TANGKAPAN!', 640, 262, 15, PALETTE.gold, 'center', 800);
    text(b.name, 640, 306, 34, PALETTE.text, 'center', 800);
    text(`${b.weight.toFixed(1)} kg  ·  ${b.spot}  ·  ${b.phase}`, 640, 336, 15, PALETTE.muted, 'center', 600);
    text(`+${b.value} koin`, 640, 382, 30, PALETTE.gold, 'center', 800);
    text(`Tangkapan ke-${state.catches} hari ini`, 640, 414, 14, PALETTE.text, 'center', 600);
    text('Tekan Spasi untuk lanjut memancing', 640, 440, 12, PALETTE.muted, 'center', 600);
  }

  function drawTitle(state, best) {
    drawSky(state);
    drawWater(state);
    drawPier(state);
    drawLine(state);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.42)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('PANCING SENJA', 640, 190, 64, '#fff', 'center', 800);
    text('Teluk Kiluan · Lampung · Fajar, Siang, Senja', 640, 228, 20, PALETTE.gold, 'center', 600);
    panel(340, 270, 600, 190);
    text('Lempar kail dari dermaga kayu. Pilih spot, baca gigitan,', 640, 308, 16, PALETTE.text, 'center', 600);
    text('gulung saat ikan lelah — lepas saat ia melawan, atau talimu putus.', 640, 332, 16, PALETTE.text, 'center', 600);
    text('Enam ikan Teluk Kiluan menunggu: Bandeng, Baronang, Kakap,', 640, 362, 16, PALETTE.text, 'center', 600);
    text('Kerapu, Tenggiri, dan sang raja muara, Kuwe Gerong.', 640, 386, 16, PALETTE.text, 'center', 600);
    text('Spasi / klik: lempar & kait  ·  Tahan: gulung  ·  T: toko  ·  1-3: spot', 640, 424, 14, PALETTE.muted, 'center', 600);
    text('KLIK ATAU TEKAN SPASI UNTUK MULAI', 640, 510, 20, PALETTE.gold, 'center', 800);
    if (best > 0) text(`Rekor harimu: ${best} koin`, 640, 544, 15, PALETTE.text, 'center', 600);
  }

  function drawShop(state) {
    drawSky(state);
    drawWater(state);
    drawPier(state);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(60, 60, 780, 600);
    text('TOKO PANCING — PAK SLAMET', 84, 98, 22, PALETTE.text, 'left', 800);
    text(`Koinmu: ${state.coins}`, 84, 124, 16, PALETTE.gold, 'left', 700);
    text('Tekan T untuk kembali memancing', 816, 98, 13, PALETTE.muted, 'right', 600);
    let y = 150;
    const kinds = [['rod', 'JORAN'], ['reel', 'GULUNGAN'], ['bait', 'UMPAN']];
    kinds.forEach(([kind, label], ki) => {
      text(label, 84, y, 13, PALETTE.muted, 'left', 800);
      y += 8;
      GEAR[kind].forEach((item, tier) => {
        const owned = tier <= state.gear[kind];
        const equipped = tier === state.gear[kind];
        const num = ki * 3 + tier + 1;
        ctx.fillStyle = equipped ? 'rgba(242, 201, 76, 0.22)' : 'rgba(255,255,255,0.05)';
        roundRect(84, y, 732, 40, 8);
        ctx.fill();
        if (equipped) {
          ctx.strokeStyle = PALETTE.gold;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        const price = owned ? (equipped ? 'DIPAKAI' : 'DIMILIKI') : `${item.price} koin  [${num}]`;
        text(item.name, 100, y + 17, 15, PALETTE.text, 'left', 700);
        text(item.desc, 100, y + 34, 12, PALETTE.muted, 'left', 600);
        text(price, 800, y + 24, 14, owned ? PALETTE.good : (state.coins >= item.price ? PALETTE.gold : PALETTE.danger), 'right', 700);
        y += 48;
      });
      y += 12;
    });
    // The day log: what the day has been worth so far.
    panel(860, 60, 360, 600);
    text('CATATAN HARI INI', 884, 98, 18, PALETTE.text, 'left', 800);
    text(`Hari ${state.day} · ${clockText(state)}`, 884, 122, 13, PALETTE.muted, 'left', 600);
    let ly = 150;
    if (state.dayCatches.length === 0) {
      text('Belum ada tangkapan.', 884, ly + 10, 14, PALETTE.muted, 'left', 600);
      text('Lempar kailmu dulu!', 884, ly + 32, 14, PALETTE.muted, 'left', 600);
    }
    for (const c of state.dayCatches.slice(-12)) {
      text(`${c.name} ${c.weight.toFixed(1)} kg`, 884, ly + 10, 13, PALETTE.text, 'left', 600);
      text(`+${c.value}`, 1196, ly + 10, 13, PALETTE.gold, 'right', 700);
      ly += 22;
    }
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(884, 480);
    ctx.lineTo(1196, 480);
    ctx.stroke();
    text('NILAI HARI INI', 884, 512, 14, PALETTE.muted, 'left', 800);
    text(`${state.dayCoins} koin`, 1196, 512, 20, PALETTE.gold, 'right', 800);
    text(`${state.dayCatches.length} ekor ditangkap`, 884, 540, 13, PALETTE.text, 'left', 600);
    text('MISI HARI INI', 884, 580, 13, PALETTE.muted, 'left', 800);
    state.missions.forEach((m, i) => {
      text(`${m.done ? '✓' : '·'} ${m.text} (+${m.bonus})`, 884, 602 + i * 20, 12, m.done ? PALETTE.good : PALETTE.text, 'left', 600);
    });
  }

  function drawDayEnd(state) {
    drawSky(state);
    drawWater(state);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(280, 70, 720, 580);
    text(`HARI ${state.day} SELESAI — MATAHARI TERBENAM`, 640, 112, 20, PALETTE.text, 'center', 800);
    text('Teluk Kiluan gelap. Saatnya menghitung hasil hari ini.', 640, 140, 14, PALETTE.muted, 'center', 600);
    let y = 180;
    text('TANGKAPAN HARI INI', 320, y, 13, PALETTE.muted, 'left', 800);
    y += 14;
    if (state.dayCatches.length === 0) {
      text('Tidak ada tangkapan hari ini. Besok coba lagi.', 320, y + 18, 15, PALETTE.text, 'left', 600);
      y += 30;
    }
    for (const c of state.dayCatches) {
      text(`${c.time}  ${c.name} — ${c.weight.toFixed(1)} kg (${c.spot})`, 320, y + 16, 14, PALETTE.text, 'left', 600);
      text(`+${c.value} koin`, 960, y + 16, 14, PALETTE.gold, 'right', 700);
      y += 24;
    }
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.beginPath();
    ctx.moveTo(320, y + 8);
    ctx.lineTo(960, y + 8);
    ctx.stroke();
    y += 34;
    text('NILAI HARI INI', 320, y, 16, PALETTE.text, 'left', 800);
    text(`${state.dayCoins} koin`, 960, y, 24, PALETTE.gold, 'right', 800);
    y += 30;
    text(`Total koinmu: ${state.coins}  ·  Total tangkapan: ${state.catches} ekor`, 320, y, 14, PALETTE.text, 'left', 600);
    y += 34;
    text('MISI', 320, y, 13, PALETTE.muted, 'left', 800);
    y += 8;
    for (const m of state.missions) {
      text(`${m.done ? '✓ SELESAI' : '· belum'} — ${m.text} (+${m.bonus} koin)`, 320, y + 18, 13, m.done ? PALETTE.good : PALETTE.text, 'left', 600);
      y += 22;
    }
    text('Tekan N atau klik untuk hari berikutnya', 640, 612, 15, PALETTE.gold, 'center', 700);
  }

  function drawPaused(state) {
    drawSky(state);
    drawWater(state);
    drawPier(state);
    drawLine(state);
    ctx.fillStyle = 'rgba(10, 16, 26, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text('JEDA', 640, 330, 48, '#fff', 'center', 800);
    text('Tekan P atau Spasi untuk lanjut', 640, 372, 16, PALETTE.muted, 'center', 600);
  }

  function drawPlay(state, best) {
    drawSky(state);
    drawWater(state);
    drawPier(state);
    drawLine(state);
    if (state.phase === 'fight' && state.fish) {
      drawSpeciesFish(state.fish, state.fish.x, state.fish.y);
    }
    drawTopBar(state, best);
    drawSpots(state);
    drawFightHud(state);
    drawPowerMeter(state);
    drawMessage(state);
    drawBiteAlert(state);
    drawCatchBanner(state);
  }

  function draw(state, screen, best) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_SHOP) drawShop(state);
    else if (screen === SCREEN_DAYEND) drawDayEnd(state);
    else if (screen === SCREEN_PAUSED) drawPaused(state);
    else drawPlay(state, best);
  }

  return { draw, fit };
}
