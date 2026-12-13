// Pancing Senja — Teluk Kiluan. Every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, horizonY: 208, waterTop: 208 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One fishing day runs 05:30 to 18:30 WIB, in minutes after midnight. */
export const DAY = { startMin: 330, endMin: 1110, castCostMin: 10, catchCostMin: 20, missCostMin: 10 };

/** The three times of day: name, clock range, sky and water colours, bite bonus. */
export const PHASES = [
  {
    id: 'fajar', name: 'Fajar', from: 330, to: 480,
    skyTop: '#2b3a6b', skyMid: '#e08a5a', skyLow: '#f7c873',
    sun: '#ffd98a', waterTop: '#3f6d8e', waterDeep: '#16324a',
    bite: 1.15, label: 'ikan bangun, umpan cepat disambar',
  },
  {
    id: 'siang', name: 'Siang', from: 480, to: 900,
    skyTop: '#2f7fc4', skyMid: '#7ec0e8', skyLow: '#cfeefb',
    sun: '#fff3b0', waterTop: '#2f7fa8', waterDeep: '#0f3a5c',
    bite: 1.0, label: 'air jernih, ikan berenang dalam',
  },
  {
    id: 'senja', name: 'Senja', from: 900, to: 1110,
    skyTop: '#3a2a5e', skyMid: '#c65a6e', skyLow: '#f7a35c',
    sun: '#ff9e5e', waterTop: '#4a4a7e', waterDeep: '#1c2340',
    bite: 1.3, label: 'ikan besar keluar berburu',
  },
];

/** The three fishing spots on Teluk Kiluan, each with its own fish table. */
export const SPOTS = [
  {
    id: 'dermaga', name: 'Dermaga Kayu', depth: 'dangkal 2 m', castBonus: 0,
    desc: 'Air tenang di bawah dermaga tua',
    fish: { bandeng: 5, baronang: 4, kakap: 2, kerapu: 1, tenggiri: 0, kuwe: 0 },
  },
  {
    id: 'karang', name: 'Karang Kiluan', depth: 'karang 8 m', castBonus: 6,
    desc: 'Karang tempat kerapu bersembunyi',
    fish: { bandeng: 2, baronang: 2, kakap: 4, kerapu: 5, tenggiri: 2, kuwe: 1 },
  },
  {
    id: 'muara', name: 'Muara Way', depth: 'muara 14 m', castBonus: 12,
    desc: 'Arus muara, ikan besar lewat',
    fish: { bandeng: 2, baronang: 1, kakap: 3, kerapu: 2, tenggiri: 5, kuwe: 3 },
  },
];

/** Six species of Teluk Kiluan. weightKg is [min, max]; price is coins per kg. */
export const SPECIES = {
  bandeng: {
    name: 'Bandeng', latin: 'Chanos chanos', weightKg: [0.5, 1.6], price: 8,
    stamina: 26, pull: 0.5, runSpeed: 3, surgeEvery: [3.5, 5.5], surgeLen: [0.8, 1.4],
    body: '#c8ccd0', belly: '#eef0f2', fin: '#8a929c', pattern: 'plain',
    size: 46, desc: 'Ikan tambak yang tenang, tarikan ringan.',
  },
  baronang: {
    name: 'Baronang', latin: 'Siganus canaliculatus', weightKg: [0.3, 0.9], price: 12,
    stamina: 20, pull: 0.4, runSpeed: 2.5, surgeEvery: [4, 6], surgeLen: [0.6, 1.0],
    body: '#d8c25e', belly: '#f2e3a0', fin: '#a8892e', pattern: 'spots',
    size: 36, desc: 'Kecil tapi lincah, suka menggigit umpan.',
  },
  kakap: {
    name: 'Kakap Merah', latin: 'Lutjanus argentimaculatus', weightKg: [0.8, 3.2], price: 30,
    stamina: 46, pull: 0.8, runSpeed: 6, surgeEvery: [2.5, 4], surgeLen: [1.0, 1.8],
    body: '#c94f43', belly: '#f0b09a', fin: '#8e2f26', pattern: 'stripes',
    size: 58, desc: 'Merah menyala, larinya cepat dan tiba-tiba.',
  },
  kerapu: {
    name: 'Kerapu Batu', latin: 'Epinephelus areolatus', weightKg: [1.0, 4.5], price: 25,
    stamina: 55, pull: 1.0, runSpeed: 4, surgeEvery: [2, 3.5], surgeLen: [1.2, 2.2],
    body: '#7a6a4a', belly: '#c9b98a', fin: '#5a4c33', pattern: 'spots',
    size: 64, desc: 'Kuat dan bandel, suka menarik ke karang.',
  },
  tenggiri: {
    name: 'Tenggiri', latin: 'Scomberomorus commerson', weightKg: [1.0, 5.0], price: 22,
    stamina: 60, pull: 0.9, runSpeed: 9, surgeEvery: [2, 3], surgeLen: [1.4, 2.4],
    body: '#7fa8b8', belly: '#e8f0f2', fin: '#3f6a7a', pattern: 'stripes',
    size: 72, desc: 'Pelari jarak jauh, larinya panjang sekali.',
  },
  kuwe: {
    name: 'Kuwe Gerong', latin: 'Caranx ignobilis', weightKg: [3.0, 12.0], price: 40,
    stamina: 95, pull: 1.5, runSpeed: 8, surgeEvery: [1.5, 2.5], surgeLen: [1.6, 2.8],
    body: '#5e7a5e', belly: '#cfd8b0', fin: '#3a523a', pattern: 'plain',
    size: 96, desc: 'Raja muara. Jarang muncul, tarikannya brutal.',
  },
};

/** Gear sold in the toko. rod: cast distance + line strength. reel: reel speed. */
export const GEAR = {
  rod: [
    { name: 'Joran Bambu', price: 0, cast: 42, line: 62, desc: 'Bambu warisan ayah. Lentur, sederhana.' },
    { name: 'Joran Fiberglass', price: 120, cast: 72, line: 84, desc: 'Lebih jauh, tali lebih kuat.' },
    { name: 'Joran Karbon Kiluan', price: 320, cast: 112, line: 100, desc: 'Ringan dan kaku: lemparan terjauh di teluk.' },
  ],
  reel: [
    { name: 'Gulungan Kayu', price: 0, speed: 3.2, desc: 'Putaran pelan, tapi setia.' },
    { name: 'Gulungan Nilon', price: 100, speed: 5.2, desc: 'Gulung lebih cepat, ikan tak sempat lari.' },
    { name: 'Gulungan Baja', price: 260, speed: 8.0, desc: 'Tarik secepat kilat saat ikan lelah.' },
  ],
  bait: [
    { name: 'Cacing Tanah', price: 0, bite: 1.0, rare: 0, desc: 'Umpan biasa, ikan biasa.' },
    { name: 'Udang Segar', price: 30, bite: 1.5, rare: 0.5, desc: 'Aroma udang memanggil ikan besar.' },
    { name: 'Umpan Hidup', price: 90, bite: 2.1, rare: 1.2, desc: 'Ikan kecil hidup: kuwe pun tergoda.' },
  ],
};

/** Daily missions: the day's targets, picked by seed. bonus is paid in coins. */
export const MISSION_DEFS = [
  { id: 'catch5', text: 'Tangkap 5 ekor hari ini', bonus: 40 },
  { id: 'kakap2', text: 'Tangkap 2 Kakap Merah', bonus: 50 },
  { id: 'heavy2', text: 'Tangkap ikan di atas 2 kg', bonus: 60 },
  { id: 'coins150', text: 'Hasilkan 150 koin hari ini', bonus: 45 },
  { id: 'karang2', text: 'Tangkap 2 ekor di Karang Kiluan', bonus: 50 },
  { id: 'kuwe1', text: 'Tangkap 1 Kuwe Gerong', bonus: 120 },
];

export const PALETTE = {
  panel: 'rgba(12, 20, 32, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.16)',
  text: '#f4efe4',
  muted: '#b8c4cc',
  gold: '#f2c94c',
  danger: '#ff6b5e',
  good: '#7ddc8a',
  accent: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best day's worth is kept between visits (this browser only). */
export const BEST_KEY = 'pancing-senja.best-day';
export const SAVE_KEY = 'pancing-senja.save';
