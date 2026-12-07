// Senja Derby — menggambar semuanya ke canvas:
// lapangan, gawang, pemain, bola, partikel, HUD, menu, dan layar akhir.

import { VIEW, PITCH, GOAL, TEAMS, DIFFS, MODES, pitchCenterY, goalMouthTop, goalMouthBottom } from './config.js';

const CX = PITCH.x + PITCH.w / 2;
const CY = pitchCenterY();

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPitch(ctx) {
  // Rumput belang (stripes) + pinggir gelap.
  ctx.fillStyle = '#2c7a38';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const stripes = 12;
  const sw = PITCH.w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PITCH.base : PITCH.stripe;
    ctx.fillRect(PITCH.x + i * sw, PITCH.y, sw + 1, PITCH.h);
  }
  // Bingkai lapangan.
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 10;
  ctx.strokeRect(PITCH.x - 5, PITCH.y - 5, PITCH.w + 10, PITCH.h + 10);

  ctx.strokeStyle = PITCH.line;
  ctx.fillStyle = PITCH.line;
  ctx.lineWidth = 3;

  // Garis luar.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Garis tengah + lingkaran tengah.
  ctx.beginPath();
  ctx.moveTo(CX, PITCH.y);
  ctx.lineTo(CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(CX, CY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Kotak penalti + kotak gawang, kiri dan kanan.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const s = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + s * 150), CY - 170, 150, 340);
    ctx.strokeRect(Math.min(x0, x0 + s * 62), CY - 105, 62, 210);
    // Titik penalti + busur.
    const px = x0 + s * 108;
    ctx.beginPath();
    ctx.arc(px, CY, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(px, CY, 74, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Sudut tendangan (corner arc).
    const cyTop = side === 0 ? PITCH.y : PITCH.y;
    ctx.beginPath();
    ctx.arc(x0, PITCH.y, 16, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x0, PITCH.y + PITCH.h, 16, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const s = side === 0 ? -1 : 1;
    const top = goalMouthTop();
    const bottom = goalMouthBottom();
    // Jaring: kotak bergaris di luar garis gawang.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(Math.min(x0, x0 + s * GOAL.depth), top, GOAL.depth, bottom - top);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let gx = 0; gx <= GOAL.depth; gx += 8) {
      ctx.beginPath();
      ctx.moveTo(x0 + s * gx, top);
      ctx.lineTo(x0 + s * gx, bottom);
      ctx.stroke();
    }
    for (let gy = top; gy <= bottom; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x0 + s * GOAL.depth, gy);
      ctx.stroke();
    }
    // Tiang + mistar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 - 3, top - 3, 6, bottom - top + 6);
    ctx.fillRect(Math.min(x0, x0 + s * GOAL.depth) - 2, top - 3, GOAL.depth + 4, 6);
    ctx.fillRect(Math.min(x0, x0 + s * GOAL.depth) - 2, bottom - 3, GOAL.depth + 4, 6);
  }
}

function drawPlayer(ctx, p, state) {
  const team = TEAMS[p.team];
  const controlled = state.controlled.has(p);
  // Bayangan.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(p.x + 2, p.y + 12, 15, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cincin pemain yang dikendalikan.
  if (controlled) {
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 23, 0, Math.PI * 2);
    ctx.stroke();
    // Panah arah kecil di atas kepala.
    ctx.fillStyle = '#ffe14d';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 30);
    ctx.lineTo(p.x - 6, p.y - 21);
    ctx.lineTo(p.x + 6, p.y - 21);
    ctx.closePath();
    ctx.fill();
  }
  // Badan: lingkaran kit + garis trim.
  ctx.fillStyle = team.color;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.dark;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 10, p.facing - 1.1, p.facing + 1.1);
  ctx.stroke();
  // Nomor punggung.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.num), p.x, p.y + 0.5);
  // Bar stamina di bawah pemain yang dikendalikan.
  if (controlled) {
    const w = 40;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    roundRect(ctx, p.x - w / 2, p.y + 22, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = p.stamina > 30 ? '#7CFC66' : '#ffcf3d';
    roundRect(ctx, p.x - w / 2 + 1, p.y + 23, (w - 2) * (p.stamina / 100), 4, 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(p.sprinting ? 'SPRINT' : 'STAMINA', p.x - w / 2, p.y + 40);
  }
}

function drawBall(ctx, ball) {
  const lift = ball.z || 0;
  const scale = 1 + lift / 90;
  // Bayangan di rumput.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x + 2, ball.y + 7, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const y = ball.y - lift;
  // Bola putih dengan panel hitam.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, y, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(ball.x, y, 3.2 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#444';
  ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    const a = ball.spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(ball.x + Math.cos(a) * 3.2, y + Math.sin(a) * 3.2);
    ctx.lineTo(ball.x + Math.cos(a) * 8, y + Math.sin(a) * 8);
    ctx.stroke();
  }
}

function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - 4, pt.y - 3, 8, 6);
  }
  ctx.globalAlpha = 1;
}

function fmtClock(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawHUD(ctx, state) {
  // Papan skor atas tengah.
  const w = 560;
  const x = (VIEW.w - w) / 2;
  ctx.fillStyle = 'rgba(8, 24, 12, 0.88)';
  roundRect(ctx, x, 10, w, 56, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, 10, w, 56, 12);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = TEAMS.home.color;
  ctx.fillText('SENJA', x + 168, 38);
  ctx.textAlign = 'left';
  ctx.fillStyle = TEAMS.away.color;
  ctx.fillText('PANTAI', x + w - 168, 38);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${state.score.home}  -  ${state.score.away}`, x + w / 2, 38);

  // Jam pertandingan.
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText(fmtClock(state.clock), x + w / 2, 60);

  // Info mode + difficulty di pojok.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = '13px system-ui, sans-serif';
  const diffLabel = DIFFS[state.diffIndex].label;
  const modeLabel = MODES.find((m) => m.id === state.mode)?.label ?? '';
  ctx.fillText(`${modeLabel} · ${diffLabel}`, 16, 24);
  ctx.fillText(state.phase === 'play' ? 'WASD gerak · Spasi umpan · J tembak · K sprint' : '', 16, 44);
  ctx.textAlign = 'right';
  ctx.fillText('M: suara ' + (state.audioOn ? 'nyala' : 'mati'), VIEW.w - 16, 24);
  ctx.fillText('R: mulai ulang', VIEW.w - 16, 44);
}

function drawCenterBanner(ctx, title, sub, color = '#ffe14d') {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 250, VIEW.w, 130);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText(title, VIEW.w / 2, 300);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(sub, VIEW.w / 2, 348);
}

function drawMenu(ctx, state) {
  // Langit senja di atas lapangan.
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#ff9a3d');
  grad.addColorStop(0.45, '#e85d3d');
  grad.addColorStop(0.75, '#7a3d6e');
  grad.addColorStop(1, '#2c2a55');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Matahari terbenam.
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.arc(1050, 210, 64, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,215,110,0.25)';
  ctx.beginPath();
  ctx.arc(1050, 210, 96, 0, Math.PI * 2);
  ctx.fill();
  // Siluet tribun bawah.
  ctx.fillStyle = 'rgba(20,16,40,0.85)';
  ctx.fillRect(0, 560, VIEW.w, 160);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(20 + i * 32, 576 + (i % 3) * 18, 14, 10);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 18;
  ctx.fillText('SENJA DERBY', VIEW.w / 2, 118);
  ctx.shadowBlur = 0;
  ctx.font = '24px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9b0';
  ctx.fillText('Sepak bola 2D · Senja United vs Pantai Biru · 2 menit, siapa paling banyak gol?', VIEW.w / 2, 172);

  // Tombol-tombol menu (posisinya juga dipakai logika klik di main.js).
  drawMenuButtons(ctx, state);

  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('P1: WASD gerak · Spasi umpan · J tembak · K sprint   |   P2: Panah · Enter umpan · / tembak · Shift kanan sprint', VIEW.w / 2, 512);
  ctx.fillText('Klik tombol atau tekan Enter untuk mulai · D = demo otomatis', VIEW.w / 2, 540);
}

// Menggambar tombol menu dan mengembalikan daftar hit-box-nya.
export function menuButtons(state) {
  const buttons = [];
  const bw = 250;
  const bh = 58;
  const y = 218;
  DIFFS.forEach((d, i) => {
    const x = VIEW.w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20);
    buttons.push({ id: `diff:${i}`, x, y, w: bw, h: bh, label: d.label, sub: d.sub, selected: state.diffIndex === i });
  });
  MODES.forEach((m, i) => {
    const x = VIEW.w / 2 - (bw * 3 + 40) / 2 + i * (bw + 20);
    buttons.push({ id: `mode:${m.id}`, x, y: y + 84, w: bw, h: bh, label: m.label, sub: m.sub, selected: state.mode === m.id });
  });
  buttons.push({ id: 'start', x: VIEW.w / 2 - 140, y: y + 168, w: 280, h: 64, label: 'MULAI MAIN', sub: 'Enter / klik', selected: true });
  return buttons;
}

function drawMenuButtons(ctx, state) {
  for (const b of menuButtons(state)) {
    const hover = state.mouse.x >= b.x && state.mouse.x <= b.x + b.w && state.mouse.y >= b.y && state.mouse.y <= b.y + b.h;
    ctx.fillStyle = b.selected ? (b.id === 'start' ? '#ff8c1a' : 'rgba(255,255,255,0.92)') : 'rgba(20,16,40,0.72)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.fill();
    ctx.strokeStyle = hover ? '#ffe14d' : 'rgba(255,255,255,0.4)';
    ctx.lineWidth = hover ? 3 : 1.5;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = b.selected && b.id !== 'start' ? '#1d1a33' : '#ffffff';
    ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 - 8);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = b.selected && b.id !== 'start' ? '#4a4360' : 'rgba(255,255,255,0.8)';
    ctx.fillText(b.sub, b.x + b.w / 2, b.y + b.h / 2 + 15);
  }
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(8, 12, 30, 0.72)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const winner =
    state.score.home > state.score.away
      ? 'SENJA UNITED MENANG!'
      : state.score.away > state.score.home
        ? 'PANTAI BIRU MENANG!'
        : 'SERI! IMBANG!';
  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 58px system-ui, sans-serif';
  ctx.fillText('FULL-TIME', VIEW.w / 2, 180);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px system-ui, sans-serif';
  ctx.fillText(winner, VIEW.w / 2, 246);
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText(`${state.score.home}  -  ${state.score.away}`, VIEW.w / 2, 340);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Senja United vs Pantai Biru · 2 menit penuh · Terima kasih sudah main!', VIEW.w / 2, 420);
  // Tombol main lagi.
  const bx = VIEW.w / 2 - 150;
  const by = 470;
  ctx.fillStyle = '#ff8c1a';
  roundRect(ctx, bx, by, 300, 64, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffe14d';
  ctx.lineWidth = 3;
  roundRect(ctx, bx, by, 300, 64, 12);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('MAIN LAGI  (R)', VIEW.w / 2, by + 32);
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('atau tekan M untuk kembali ke menu', VIEW.w / 2, by + 92);
}

export function draw(ctx, state) {
  ctx.clearRect(0, 0, VIEW.w, VIEW.h);
  if (state.phase === 'menu') {
    drawMenu(ctx, state);
    return;
  }
  drawPitch(ctx);
  drawGoals(ctx);
  // Urutkan gambar supaya pemain bawah menutupi yang atas sedikit.
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state);
  drawBall(ctx, state.ball);
  drawParticles(ctx, state.particles);
  drawHUD(ctx, state);

  if (state.phase === 'kickoff') {
    drawCenterBanner(ctx, 'KICK-OFF!', 'Siap-siap…', '#ffffff');
  } else if (state.phase === 'goal') {
    const scorer = state.lastGoalTeam === 'home' ? 'SENJA UNITED' : 'PANTAI BIRU';
    drawCenterBanner(ctx, 'GOOOL!', `${scorer} mencetak gol!  Skor ${state.score.home}-${state.score.away}`, '#ffe14d');
  } else if (state.phase === 'fulltime') {
    drawFullTime(ctx, state);
  } else if (state.paused) {
    drawCenterBanner(ctx, 'JEDA', 'Tekan P untuk lanjut', '#ffffff');
  }
}
