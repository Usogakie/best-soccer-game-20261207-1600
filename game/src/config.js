// Senja Derby — konstanta lapangan, tim, dan tuning gameplay.
// Semua angka dalam piksel layar logis 1280x720, kecepatan per frame (60 fps).

export const VIEW = { w: 1280, h: 720 };

export const PITCH = {
  x: 64, y: 96, w: 1152, h: 528, // area rumput yang bisa dimainkan
  line: '#f4f8ef', stripe: '#3f9e4d', base: '#379245',
};

export const GOAL = {
  half: 72, // setengah lebar mulut gawang (px)
  depth: 30, // kedalaman jaring di luar garis
  post: 6,
};

export const MATCH_SECONDS = 120; // 2 menit, jam 00:00 -> 02:00

export const BALL = {
  r: 9,
  friction: 0.982, // gesekan rumput per frame
  maxSpeed: 15,
  dribbleRadius: 30, // jarak bola "nempel" saat menggiring
  controlSpeed: 6.5, // bola di bawah kecepatan ini bisa dikontrol
};

export const PLAYER = {
  r: 16,
  accel: 0.62,
  maxSpeed: 3.6,
  sprintMult: 1.5,
  friction: 0.84,
  turn: 0.35,
  staminaMax: 100,
  staminaDrain: 0.9, // per frame saat sprint
  staminaRegen: 0.5, // per frame saat tidak sprint
  staminaMinSprint: 12, // stamina di bawah ini tidak bisa sprint
  kickPower: 13, // tembakan
  passPower: 8.5, // umpan
};

export const TEAMS = {
  home: {
    name: 'Senja United',
    short: 'SENJA',
    color: '#ff8c1a', // oranye senja
    dark: '#b85c00',
    trim: '#fff3e0',
    attacksRight: true,
  },
  away: {
    name: 'Pantai Biru',
    short: 'PANTAI',
    color: '#1f6fd6', // biru laut
    dark: '#0d4a9e',
    trim: '#e3f0ff',
    attacksRight: false,
  },
};

// Formasi 5 pemain: kiper + 2 bek + 1 gelandang + 1 penyerang.
// fx/fy dalam fraksi lapangan (0..1 dari gawang sendiri ke gawang lawan).
export const FORMATION = [
  { role: 'GK', num: 1, fx: 0.04, fy: 0.5 },
  { role: 'DF', num: 2, fx: 0.24, fy: 0.26 },
  { role: 'DF', num: 3, fx: 0.24, fy: 0.74 },
  { role: 'MF', num: 4, fx: 0.48, fy: 0.5 },
  { role: 'FW', num: 5, fx: 0.68, fy: 0.5 },
];

export const DIFFS = [
  { id: 'santai', label: 'Santai', sub: 'AI pelan, cocok pemanasan', speed: 0.78, react: 0.5, err: 0.5, shoot: 0.45 },
  { id: 'seru', label: 'Seru', sub: 'Lawan seimbang, seru', speed: 0.95, react: 0.75, err: 0.25, shoot: 0.65 },
  { id: 'gila', label: 'Gila', sub: 'AI cepat & agresif', speed: 1.12, react: 1.0, err: 0.08, shoot: 0.85 },
];

export const MODES = [
  { id: '1p', label: '1 Pemain', sub: 'Kamu vs AI' },
  { id: '2p', label: '2 Pemain', sub: 'Lokal, satu keyboard' },
  { id: 'demo', label: 'Demo Otomatis', sub: 'AI lawan AI' },
];

export function pitchCenterY() {
  return PITCH.y + PITCH.h / 2;
}

export function goalMouthTop() {
  return pitchCenterY() - GOAL.half;
}

export function goalMouthBottom() {
  return pitchCenterY() + GOAL.half;
}
