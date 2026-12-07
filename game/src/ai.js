// Senja Derby — kecerdasan buatan: rekan setim dan lawan.
// Setiap pemain AI mengejar posisi formasinya, menekan pemilik bola,
// mengumpan saat tertekan, dan menembak saat dekat gawang.
// `diff` mengatur kecepatan, reaksi, dan seberapa sering AI salah arah.

import { PITCH, GOAL, PLAYER, FORMATION, pitchCenterY, goalMouthTop, goalMouthBottom } from './config.js';
import { stepPlayer, kickToward, dist } from './physics.js';

function attackDir(team) {
  return team === 'home' ? 1 : -1;
}

function goalX(team) {
  // x gawang yang diserang tim ini.
  return team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
}

function ownGoalX(team) {
  return team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
}

// Posisi formasi pemain, digeser mengikuti bola supaya tim tetap kompak.
function homePosition(p, ball) {
  const slot = FORMATION[p.slot];
  const dir = attackDir(p.team);
  const baseX = ownGoalX(p.team) + dir * slot.fx * PITCH.w;
  const baseY = PITCH.y + slot.fy * PITCH.h;
  // Geser setengah lapangan mengikuti bola (kecuali kiper).
  const shift = p.role === 'GK' ? 0.12 : 0.38;
  const bx = (ball.x - (PITCH.x + PITCH.w / 2)) * shift;
  const by = (ball.y - pitchCenterY()) * (p.role === 'GK' ? 0.25 : 0.45);
  return { x: baseX + bx, y: baseY + by };
}

function nearestTo(list, x, y) {
  let best = null;
  let bd = Infinity;
  for (const p of list) {
    const d = dist(p.x, p.y, x, y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return { p: best, d: bd };
}

function ballOwner(players, ball) {
  let best = null;
  let bd = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  return bd < 42 ? best : null;
}

function moveToward(p, tx, ty, speed, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    stepPlayer(p, 0, 0, false, speed);
    return;
  }
  stepPlayer(p, dx / d, dy / d, sprint, speed);
}

// Satu keputusan AI untuk satu pemain. Dipanggil tiap frame.
export function updateAIPlayer(state, p) {
  const { ball, players, diff } = state;
  const dir = attackDir(p.team);
  const gx = goalX(p.team);
  const teammates = players.filter((q) => q.team === p.team && q !== p);
  const opponents = players.filter((q) => q.team !== p.team);
  const owner = ballOwner(players, ball);
  const iHaveBall = owner === p;
  const myTeamHasBall = owner && owner.team === p.team;
  const speed = diff.speed;
  const err = diff.err;

  // --- Kiper: jaga garis gawang, ikuti arah bola. ---
  if (p.role === 'GK') {
    const gxOwn = ownGoalX(p.team);
    const tx = gxOwn + (p.team === 'home' ? 26 : -26);
    const ty = pitchCenterY() + (ball.y - pitchCenterY()) * 0.55;
    const ballNear = Math.abs(ball.x - gxOwn) < 260;
    if (ballNear && myTeamHasBall === false && owner && owner.team !== p.team) {
      // Bola dekat: maju sedikit untuk menutup sudut.
      moveToward(p, tx + dir * 30, ty, speed, false);
    } else {
      moveToward(p, tx, Math.max(goalMouthTop() + 30, Math.min(goalMouthBottom() - 30, ty)), speed, false);
    }
    return;
  }

  // --- Punya bola: giring ke gawang, umpan bila tertekan, tembak bila dekat. ---
  if (iHaveBall) {
    const goalDist = Math.abs(gx - ball.x);
    const nearestFoe = nearestTo(opponents, ball.x, ball.y);
    const pressured = nearestFoe.d < 70;
    const shootRange = 330 * diff.shoot + 120;

    if (goalDist < shootRange && Math.random() < diff.react * 0.06) {
      // Tembak ke tiang jauh, dengan sedikit salah arah sesuai difficulty.
      const aimY = pitchCenterY() + (Math.random() < 0.5 ? -1 : 1) * (GOAL.half - 18);
      const wobble = (Math.random() - 0.5) * err * 90;
      kickToward(ball, gx, aimY + wobble, PLAYER.kickPower * (0.9 + Math.random() * 0.25));
      state.lastKick = { team: p.team, kind: 'shoot', at: state.time };
      return;
    }
    if (pressured && Math.random() < diff.react * 0.09) {
      // Umpan ke rekan paling maju yang jalurnya cukup terbuka.
      let bestMate = null;
      let bestScore = -Infinity;
      for (const mate of teammates) {
        if (mate.role === 'GK') continue;
        const forward = (mate.x - ball.x) * dir;
        const foeNear = nearestTo(opponents, mate.x, mate.y).d;
        const score = forward * 0.6 + foeNear * 0.8 + Math.random() * 60 * err;
        if (score > bestScore) {
          bestScore = score;
          bestMate = mate;
        }
      }
      if (bestMate) {
        kickToward(ball, bestMate.x + bestMate.vx * 6, bestMate.y + bestMate.vy * 6, PLAYER.passPower);
        state.lastKick = { team: p.team, kind: 'pass', at: state.time };
        return;
      }
    }
    // Giring: ke gawang sambil menghindari lawan terdekat.
    let tx = gx;
    let ty = pitchCenterY() + (Math.random() - 0.5) * 40 * err;
    if (nearestFoe.d < 90) {
      // Belok menjauhi lawan.
      const away = Math.atan2(ball.y - nearestFoe.p.y, ball.x - nearestFoe.p.x);
      tx = ball.x + Math.cos(away) * 120 + dir * 140;
      ty = ball.y + Math.sin(away) * 120;
    }
    moveToward(p, tx, ty, speed, nearestFoe.d > 160);
    return;
  }

  // --- Lawan pegang bola: pemain terdekat menekan, sisanya jaga zona. ---
  if (owner && owner.team !== p.team) {
    const mine = nearestTo(players.filter((q) => q.team === p.team && q.role !== 'GK'), ball.x, ball.y);
    if (mine.p === p) {
      // Kejar bola, potong jalurnya sedikit ke depan.
      const lead = 0.35 * diff.react;
      moveToward(p, ball.x + ball.vx * lead * 8, ball.y + ball.vy * lead * 8, speed, true);
    } else {
      // Jaga zona antara bola dan gawang sendiri.
      const hp = homePosition(p, ball);
      const guardX = hp.x * 0.55 + ball.x * 0.45;
      moveToward(p, guardX, hp.y * 0.7 + ball.y * 0.3, speed, false);
    }
    return;
  }

  // --- Rekan pegang bola: buka ruang ke depan. ---
  if (myTeamHasBall) {
    const hp = homePosition(p, ball);
    const pushX = hp.x + dir * 90;
    const pushY = hp.y + (p.slot % 2 === 0 ? -70 : 70) * 0.5;
    moveToward(p, pushX, pushY, speed, false);
    return;
  }

  // --- Bola bebas: pemain terdekat mengejar, sisanya kembali ke formasi. ---
  const mine = nearestTo(players.filter((q) => q.team === p.team && q.role !== 'GK'), ball.x, ball.y);
  if (mine.p === p) {
    moveToward(p, ball.x, ball.y, speed, true);
  } else {
    const hp = homePosition(p, ball);
    moveToward(p, hp.x, hp.y, speed, false);
  }
}

// Perbarui semua pemain AI dalam satu frame.
// `human` = Set berisi pemain yang dikendalikan manusia.
export function updateAI(state, human) {
  for (const p of state.players) {
    if (human.has(p)) continue;
    updateAIPlayer(state, p);
  }
}
