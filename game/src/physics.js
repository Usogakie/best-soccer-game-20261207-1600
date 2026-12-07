// Senja Derby — fisika: gerak pemain & bola, gesekan, benturan,
// pantulan di tepi lapangan, dan deteksi gol.

import { PITCH, GOAL, BALL, PLAYER, goalMouthTop, goalMouthBottom } from './config.js';

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

// Gerakkan satu pemain mengikuti input arah (ax, ay ternormalisasi).
// sprint: boolean; stamina dikelola di sini dan dikembalikan lewat p.stamina.
export function stepPlayer(p, ax, ay, sprint, diffSpeed = 1) {
  const wantSprint = sprint && p.stamina > PLAYER.staminaMinSprint;
  const speed = PLAYER.maxSpeed * diffSpeed * (wantSprint ? PLAYER.sprintMult : 1);
  p.vx += ax * PLAYER.accel;
  p.vy += ay * PLAYER.accel;
  const v = Math.hypot(p.vx, p.vy);
  if (v > speed) {
    p.vx = (p.vx / v) * speed;
    p.vy = (p.vy / v) * speed;
  }
  p.vx *= PLAYER.friction;
  p.vy *= PLAYER.friction;
  p.x += p.vx;
  p.y += p.vy;
  if (ax !== 0 || ay !== 0) p.facing = Math.atan2(ay, ax);
  p.sprinting = wantSprint && (ax !== 0 || ay !== 0);
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen);
  // Pemain tetap di dalam lapangan (kiper boleh sedikit keluar ke jaring).
  p.x = clamp(p.x, PITCH.x + PLAYER.r * 0.5, PITCH.x + PITCH.w - PLAYER.r * 0.5);
  p.y = clamp(p.y, PITCH.y + PLAYER.r * 0.5, PITCH.y + PITCH.h - PLAYER.r * 0.5);
}

// Dorong dua pemain yang bertabrakan supaya tidak menumpuk.
export function separatePlayers(list) {
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      const min = PLAYER.r * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        b.x += nx * push;
        b.y += ny * push;
      }
    }
  }
}

// Satu langkah bola: gesekan, pantulan dinding, dan tiang gawang.
// Mengembalikan 'home' bila Senja United kebobolan (bola masuk gawang kiri),
// 'away' bila Pantai Biru kebobolan (gawang kanan), atau null.
export function stepBall(ball) {
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= BALL.friction;
  ball.vy *= BALL.friction;
  if (Math.abs(ball.vx) < 0.05) ball.vx = 0;
  if (Math.abs(ball.vy) < 0.05) ball.vy = 0;
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.02;

  const top = PITCH.y + BALL.r;
  const bottom = PITCH.y + PITCH.h - BALL.r;
  const left = PITCH.x + BALL.r;
  const right = PITCH.x + PITCH.w - BALL.r;
  const mouthTop = goalMouthTop();
  const mouthBottom = goalMouthBottom();

  // Dinding atas / bawah selalu memantul.
  if (ball.y < top) {
    ball.y = top;
    ball.vy = Math.abs(ball.vy) * 0.82;
  } else if (ball.y > bottom) {
    ball.y = bottom;
    ball.vy = -Math.abs(ball.vy) * 0.82;
  }

  // Sisi kiri / kanan: memantul kecuali masuk mulut gawang.
  if (ball.x < left) {
    if (ball.y > mouthTop && ball.y < mouthBottom) {
      if (ball.x < PITCH.x - GOAL.depth) return 'home'; // gol ke gawang Senja
      // Di dalam jaring: pantulkan pelan di dinding jaring.
      if (ball.x < PITCH.x - GOAL.depth + BALL.r) {
        ball.x = PITCH.x - GOAL.depth + BALL.r;
        ball.vx = Math.abs(ball.vx) * 0.4;
      }
    } else {
      ball.x = left;
      ball.vx = Math.abs(ball.vx) * 0.82;
    }
  } else if (ball.x > right) {
    if (ball.y > mouthTop && ball.y < mouthBottom) {
      if (ball.x > PITCH.x + PITCH.w + GOAL.depth) return 'away'; // gol ke gawang Pantai
      if (ball.x > PITCH.x + PITCH.w + GOAL.depth - BALL.r) {
        ball.x = PITCH.x + PITCH.w + GOAL.depth - BALL.r;
        ball.vx = -Math.abs(ball.vx) * 0.4;
      }
    } else {
      ball.x = right;
      ball.vx = -Math.abs(ball.vx) * 0.82;
    }
  }
  return null;
}

// Benturan pemain-bola: bola terdorong seperti ditendang ringan,
// dan kalau pemain sedang menggiring, bola menempel di depannya.
export function collideBallPlayer(ball, p, dribbling) {
  const dx = ball.x - p.x;
  const dy = ball.y - p.y;
  const d = Math.hypot(dx, dy);
  const min = PLAYER.r + BALL.r;
  if (d >= min || d < 0.001) return;
  const nx = dx / d;
  const ny = dy / d;
  // Pindahkan bola keluar dari badan pemain.
  ball.x = p.x + nx * min;
  ball.y = p.y + ny * min;
  const along = ball.vx * nx + ball.vy * ny;
  const push = Math.max(0, Math.hypot(p.vx, p.vy) * 0.9 - along);
  ball.vx += nx * push + p.vx * 0.55;
  ball.vy += ny * push + p.vy * 0.55;
  if (dribbling) {
    // Giring: bola melambat dan mengikuti arah pemain.
    ball.vx = ball.vx * 0.55 + p.vx * 0.75;
    ball.vy = ball.vy * 0.55 + p.vy * 0.75;
  }
  const sp = Math.hypot(ball.vx, ball.vy);
  if (sp > BALL.maxSpeed) {
    ball.vx = (ball.vx / sp) * BALL.maxSpeed;
    ball.vy = (ball.vy / sp) * BALL.maxSpeed;
  }
}

// Tendangan terarah: ke sudut (tx, ty) dengan kekuatan power.
export function kickToward(ball, tx, ty, power) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.z = Math.min(26, power * 1.1); // bola sedikit terangkat saat ditembak
  ball.vz = 1.6;
}

// Gravitasi sederhana untuk efek bola terangkat (z = ketinggian visual).
export function stepBallHeight(ball) {
  if (ball.z > 0 || ball.vz !== 0) {
    ball.z += ball.vz;
    ball.vz -= 0.22;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = 0;
    }
  }
}
