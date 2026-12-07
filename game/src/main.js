// Senja Derby — titik masuk: game loop, wiring modul, menu, dan hook ?shot=.

import { VIEW, DIFFS } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createState, startMatch, update, applyShot } from './match.js';
import { draw, menuButtons } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w;
canvas.height = VIEW.h;

const input = createInput(canvas);
const audio = createAudio();
const state = createState('1p', 1);

// Hook screenshot: ?shot=menu|kickoff|gol|duel|fulltime (adegan beku dari kode game).
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
}

// Skala canvas mengikuti jendela, tetap 1280x720.
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.w, window.innerHeight / VIEW.h);
  canvas.style.width = `${Math.floor(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.h * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function inside(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function handleMenu(input) {
  // Klik tombol menu.
  if (input.mouse.clicked) {
    audio.unlock();
    for (const b of menuButtons(state)) {
      if (!inside(b, input.mouse.x, input.mouse.y)) continue;
      audio.click();
      if (b.id.startsWith('diff:')) {
        state.diffIndex = Number(b.id.slice(5));
        state.diff = DIFFS[state.diffIndex];
        return;
      }
      if (b.id.startsWith('mode:')) {
        state.mode = b.id.slice(5);
        return;
      }
      if (b.id === 'start') {
        startMatch(state, state.mode, state.diffIndex);
        audio.whistle(1);
        return;
      }
    }
  }
  // Keyboard: 1/2/3 pilih difficulty, Enter mulai 1P, P 2P, D demo.
  if (input.wasPressed('Digit1')) state.diffIndex = 0;
  if (input.wasPressed('Digit2')) state.diffIndex = 1;
  if (input.wasPressed('Digit3')) state.diffIndex = 2;
  if (input.wasPressed('Enter')) {
    audio.unlock();
    startMatch(state, '1p', state.diffIndex);
    audio.whistle(1);
  }
  if (input.wasPressed('KeyP')) {
    audio.unlock();
    startMatch(state, '2p', state.diffIndex);
    audio.whistle(1);
  }
  if (input.wasPressed('KeyD')) {
    audio.unlock();
    startMatch(state, 'demo', state.diffIndex);
    audio.whistle(1);
  }
}

function handleFullTime(input) {
  if (input.wasPressed('KeyR')) {
    startMatch(state, state.mode, state.diffIndex);
    audio.whistle(1);
    return;
  }
  if (input.wasPressed('KeyM')) {
    state.phase = 'menu';
    state.attractTimer = 0;
    return;
  }
  if (input.mouse.clicked) {
    const bx = VIEW.w / 2 - 150;
    const by = 470;
    if (inside({ x: bx, y: by, w: 300, h: 64 }, input.mouse.x, input.mouse.y)) {
      startMatch(state, state.mode, state.diffIndex);
      audio.whistle(1);
    }
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(50, now - last);
  last = now;
  void dt;

  // Pintasan global: M = suara (kecuali di layar full-time, di sana M = menu).
  if (input.wasPressed('KeyM') && state.phase !== 'fulltime') {
    audio.toggle();
    state.audioOn = audio.on;
  }
  if (input.wasPressed('KeyR') && state.phase !== 'menu' && state.phase !== 'fulltime') {
    startMatch(state, state.mode, state.diffIndex);
    audio.whistle(1);
  }
  // Demo: tombol apa pun kembali ke menu.
  if (state.mode === 'demo' && state.phase !== 'menu' && input.anyActivity()) {
    state.phase = 'menu';
    state.attractTimer = 0;
  }

  if (state.phase === 'menu') handleMenu(input);
  else if (state.phase === 'fulltime') handleFullTime(input);

  update(state, input, audio);
  draw(ctx, state);
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
