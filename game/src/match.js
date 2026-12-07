// Senja Derby — state machine pertandingan:
// menu -> kickoff -> bermain -> gol (selebrasi) -> full-time.
// Juga mengatur pemain yang dikendalikan manusia, umpan, tembakan,
// stamina, skor, jam, partikel selebrasi, dan hook ?shot= untuk screenshot.

import { PITCH, GOAL, PLAYER, TEAMS, FORMATION, MATCH_SECONDS, DIFFS, pitchCenterY } from './config.js';
import { stepPlayer, stepBall, stepBallHeight, collideBallPlayer, separatePlayers, kickToward, dist } from './physics.js';
import { updateAI } from './ai.js';

function makePlayers() {
  const players = [];
  for (const team of ['home', 'away']) {
    const dir = team === 'home' ? 1 : -1;
    const baseX = team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    FORMATION.forEach((slot, i) => {
      players.push({
        team,
        slot: i,
        role: slot.role,
        num: slot.num,
        x: baseX + dir * slot.fx * PITCH.w,
        y: PITCH.y + slot.fy * PITCH.h,
        vx: 0,
        vy: 0,
        facing: dir > 0 ? 0 : Math.PI,
        stamina: 100,
        sprinting: false,
      });
    });
  }
  return players;
}

function freshBall() {
  return { x: PITCH.x + PITCH.w / 2, y: pitchCenterY(), vx: 0, vy: 0, z: 0, vz: 0, spin: 0 };
}

export function createState(mode = '1p', diffIndex = 1) {
  const state = {
    phase: 'menu', // menu | kickoff | play | goal | fulltime
    mode,
    diffIndex,
    diff: DIFFS[diffIndex],
    score: { home: 0, away: 0 },
    clock: 0,
    time: 0,
    players: makePlayers(),
    ball: freshBall(),
    controlled: new Set(),
    particles: [],
    phaseTimer: 0,
    lastGoalTeam: null,
    lastKick: null,
    paused: false,
    frozen: false, // untuk screenshot ?shot=: bekukan adegan
    audioOn: true,
    mouse: { x: 0, y: 0 },
    attractTimer: 0, // menu tanpa input -> demo otomatis
    message: '',
  };
  return state;
}

function resetPositions(state, kickoffTeam) {
  state.players = makePlayers();
  state.ball = freshBall();
  // Tim yang kebobolan melakukan kick-off: penyerangnya di tengah dekat bola.
  const fw = state.players.find((p) => p.team === kickoffTeam && p.role === 'FW');
  if (fw) {
    fw.x = PITCH.x + PITCH.w / 2 - (kickoffTeam === 'home' ? 26 : -26);
    fw.y = pitchCenterY();
  }
  state.controlled.clear();
}

export function startMatch(state, mode, diffIndex) {
  state.mode = mode;
  state.diffIndex = diffIndex;
  state.diff = DIFFS[diffIndex];
  state.score = { home: 0, away: 0 };
  state.clock = 0;
  state.particles = [];
  state.lastGoalTeam = null;
  state.paused = false;
  resetPositions(state, 'home');
  state.phase = 'kickoff';
  state.phaseTimer = 80;
}

function spawnConfetti(state, x, y, color) {
  for (let i = 0; i < 130; i++) {
    state.particles.push({
      x: x + (Math.random() - 0.5) * 260,
      y: y + (Math.random() - 0.5) * 130,
      vx: (Math.random() - 0.5) * 3.2,
      vy: -Math.random() * 3.4 - 0.6,
      life: 110 + Math.random() * 60,
      max: 170,
      color: ['#ffe14d', '#ff8c1a', '#ffffff', color, '#7CFC66'][i % 5],
    });
  }
}

function updateParticles(state) {
  for (const pt of state.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.vy += 0.08;
    pt.life -= 1;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
}

// Pemain manusia terdekat dengan bola di tiap tim yang dikendalikan.
function pickControlled(state) {
  state.controlled.clear();
  const humanTeams = state.mode === '2p' ? ['home', 'away'] : state.mode === '1p' ? ['home'] : [];
  for (const team of humanTeams) {
    let best = null;
    let bd = Infinity;
    for (const p of state.players) {
      if (p.team !== team || p.role === 'GK') continue;
      const d = dist(p.x, p.y, state.ball.x, state.ball.y);
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    if (best) state.controlled.add(best);
  }
}

function goalXFor(team) {
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function doPass(state, p) {
  const dir = p.team === 'home' ? 1 : -1;
  const mates = state.players.filter((q) => q.team === p.team && q !== p);
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const forward = (m.x - state.ball.x) * dir;
    const d = dist(m.x, m.y, state.ball.x, state.ball.y);
    if (d < 40 || d > 520) continue;
    // Utamakan rekan yang maju dan tidak terlalu jauh.
    const score = forward * 0.9 - d * 0.35 + (m.role === 'FW' ? 40 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  kickToward(state.ball, best.x + best.vx * 8, best.y + best.vy * 8, PLAYER.passPower);
  state.ball.z = 0;
  state.ball.vz = 0;
  state.lastKick = { team: p.team, kind: 'pass', at: state.time };
  return true;
}

function doShoot(state, p) {
  const gx = goalXFor(p.team);
  // Bidik tiang jauh dari posisi bola.
  const aimY = state.ball.y < pitchCenterY() ? pitchCenterY() + GOAL.half - 20 : pitchCenterY() - GOAL.half + 20;
  kickToward(state.ball, gx, aimY, PLAYER.kickPower);
  state.lastKick = { team: p.team, kind: 'shoot', at: state.time };
}

function nearestToBall(state, team) {
  let best = null;
  let bd = Infinity;
  for (const p of state.players) {
    if (team && p.team !== team) continue;
    const d = dist(p.x, p.y, state.ball.x, state.ball.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return { p: best, d: bd };
}

function applyHuman(state, input, audio) {
  // P1: WASD + Spasi umpan, J tembak, K sprint.
  // P2: Panah + Enter umpan, / tembak, Shift kanan sprint.
  const controls = [
    { team: 'home', up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', pass: 'Space', shoot: 'KeyJ', sprint: 'KeyK' },
    { team: 'away', up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', pass: 'Enter', shoot: 'Slash', sprint: 'ShiftRight' },
  ];
  const humanTeams = state.mode === '2p' ? ['home', 'away'] : ['home'];
  controls.forEach((c, idx) => {
    if (!humanTeams.includes(c.team)) return;
    const p = [...state.controlled].find((q) => q.team === c.team);
    if (!p) return;
    const axis = input.axis(c.up, c.down, c.left, c.right);
    stepPlayer(p, axis.x, axis.y, input.down(c.sprint));
    const near = nearestToBall(state, c.team);
    const hasBall = near.p === p && near.d < 42;
    if (hasBall) {
      if (input.wasPressed(c.pass)) {
        if (doPass(state, p)) audio.pass();
      } else if (input.wasPressed(c.shoot)) {
        doShoot(state, p);
        audio.kick(1);
      }
    }
  });
}

function onGoal(state, conceding, audio) {
  const scoring = conceding === 'home' ? 'away' : 'home';
  state.score[scoring] += 1;
  state.lastGoalTeam = scoring;
  state.phase = 'goal';
  state.phaseTimer = 210; // ~3,5 detik selebrasi
  const gx = scoring === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  spawnConfetti(state, gx, pitchCenterY(), TEAMS[scoring].color);
  audio.goalCheer();
  // Hentikan bola di dalam jaring.
  state.ball.vx = 0;
  state.ball.vy = 0;
}

export function update(state, input, audio) {
  state.time += 1;
  state.mouse.x = input.mouse.x;
  state.mouse.y = input.mouse.y;

  if (state.phase === 'menu') {
    // Tanpa input 12 detik di menu -> demo otomatis jalan sendiri
    // (tidak berlaku saat adegan dibekukan untuk screenshot).
    if (!state.frozen) state.attractTimer += 1;
    // Tanpa input 12 detik di menu -> demo otomatis jalan sendiri.
    if (state.attractTimer > 720) {
      startMatch(state, 'demo', state.diffIndex);
      state.attractTimer = 0;
    }
    return;
  }
  if (state.frozen) {
    // Adegan beku untuk screenshot: tidak ada yang bergerak, termasuk partikel.
    return;
  }
  if (input.wasPressed('KeyP') && (state.phase === 'play' || state.phase === 'kickoff')) {
    state.paused = !state.paused;
  }
  if (state.paused) return;

  if (state.phase === 'kickoff') {
    state.phaseTimer -= 1;
    if (state.phaseTimer <= 0) {
      state.phase = 'play';
      audio.whistle(1);
    }
    return;
  }

  if (state.phase === 'goal') {
    updateParticles(state);
    state.phaseTimer -= 1;
    // Pemain penyerang merayakan: melompat kecil di tempat.
    for (const p of state.players) {
      if (p.team === state.lastGoalTeam && p.role !== 'GK') {
        p.y += Math.sin(state.time * 0.3 + p.slot) * 0.4;
      }
    }
    if (state.phaseTimer <= 0) {
      if (state.clock >= MATCH_SECONDS) {
        state.phase = 'fulltime';
        audio.fullTime();
      } else {
        resetPositions(state, state.lastGoalTeam === 'home' ? 'away' : 'home');
        state.phase = 'kickoff';
        state.phaseTimer = 80;
      }
    }
    return;
  }

  if (state.phase === 'fulltime') {
    updateParticles(state);
    return;
  }

  // --- phase 'play' ---
  state.clock += 1 / 60;
  if (state.clock >= MATCH_SECONDS) {
    state.clock = MATCH_SECONDS;
    state.phase = 'fulltime';
    audio.fullTime();
    return;
  }

  pickControlled(state);
  applyHuman(state, input, audio);
  updateAI(state, state.controlled);

  // Bola: benturan dengan semua pemain, lalu satu langkah fisika.
  const owner = nearestToBall(state, null);
  for (const p of state.players) {
    collideBallPlayer(state.ball, p, owner.p === p && owner.d < 34);
  }
  const conceding = stepBall(state.ball);
  stepBallHeight(state.ball);
  separatePlayers(state.players);
  if (conceding) {
    onGoal(state, conceding, audio);
    updateParticles(state);
    return;
  }

  updateParticles(state);
}

// --- Hook ?shot= untuk screenshot: menaruh game pada adegan tertentu. ---
export function applyShot(state, shot) {
  if (!shot) return false;
  if (shot === 'menu') {
    state.phase = 'menu';
    state.frozen = true;
    return true;
  }
  if (shot === 'kickoff') {
    startMatch(state, '1p', 1);
    // Cover: formasi kick-off di tengah lapangan tanpa banner,
    // supaya bola, kedua tim, skor 0-0, dan jam 00:00 semuanya terlihat.
    state.phase = 'play';
    state.clock = 0;
    state.frozen = true;
    return true;
  }
  if (shot === 'gol') {
    startMatch(state, '1p', 1);
    state.score.home = 1;
    state.phase = 'goal';
    state.phaseTimer = 200;
    state.lastGoalTeam = 'home';
    state.ball.x = PITCH.x + PITCH.w + 14;
    state.ball.y = pitchCenterY() + 8;
    state.ball.vx = 0;
    state.ball.vy = 0;
    // Penyerang Senja merayakan di depan gawang Pantai.
    const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW');
    if (fw) {
      fw.x = PITCH.x + PITCH.w - 120;
      fw.y = pitchCenterY() - 30;
    }
    const mf = state.players.find((p) => p.team === 'home' && p.role === 'MF');
    if (mf) {
      mf.x = PITCH.x + PITCH.w - 220;
      mf.y = pitchCenterY() + 60;
    }
    spawnConfetti(state, PITCH.x + PITCH.w - 130, pitchCenterY(), TEAMS.home.color);
    state.frozen = true;
    return true;
  }
  if (shot === 'duel') {
    startMatch(state, '1p', 2);
    state.score.home = 1;
    state.clock = 47;
    state.phase = 'play';
    state.ball.x = PITCH.x + PITCH.w - 210;
    state.ball.y = pitchCenterY() - 46;
    state.ball.vx = 8;
    state.ball.vy = 2;
    const fw = state.players.find((p) => p.team === 'home' && p.role === 'FW');
    if (fw) {
      fw.x = state.ball.x - 34;
      fw.y = state.ball.y + 12;
    }
    const df = state.players.find((p) => p.team === 'away' && p.role === 'DF' && p.num === 2);
    if (df) {
      df.x = state.ball.x + 60;
      df.y = state.ball.y - 30;
    }
    const gk = state.players.find((p) => p.team === 'away' && p.role === 'GK');
    if (gk) {
      gk.x = PITCH.x + PITCH.w - 24;
      gk.y = pitchCenterY() - 20;
    }
    pickControlled(state);
    state.frozen = true;
    return true;
  }
  if (shot === 'fulltime') {
    startMatch(state, '1p', 1);
    state.score.home = 2;
    state.score.away = 1;
    state.clock = MATCH_SECONDS;
    state.phase = 'fulltime';
    state.frozen = true;
    return true;
  }
  return false;
}
