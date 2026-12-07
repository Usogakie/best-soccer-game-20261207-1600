// Senja Derby — input keyboard + mouse.
// Menyimpan tombol yang sedang ditekan dan yang baru ditekan (edge),
// plus posisi dan klik mouse untuk menu.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: false, down: false };

  const codeOf = (e) => e.code;

  window.addEventListener('keydown', (e) => {
    // Jangan scroll halaman saat main dengan panah / spasi.
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(codeOf(e));
    keys.add(codeOf(e));
  });
  window.addEventListener('keyup', (e) => keys.delete(codeOf(e)));
  window.addEventListener('blur', () => {
    keys.clear();
    mouse.down = false;
  });

  const toGame = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  };

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e.clientX, e.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  return {
    // Apakah tombol sedang ditahan.
    down(code) {
      return keys.has(code);
    },
    // Apakah tombol baru ditekan sejak frame lalu (sekali saja).
    wasPressed(code) {
      return pressed.has(code);
    },
    // Arah gerak dari sekumpulan tombol: {x, y} ternormalisasi.
    axis(up, downKey, left, right) {
      let x = 0;
      let y = 0;
      if (keys.has(up)) y -= 1;
      if (keys.has(downKey)) y += 1;
      if (keys.has(left)) x -= 1;
      if (keys.has(right)) x += 1;
      if (x !== 0 && y !== 0) {
        const s = Math.SQRT1_2;
        x *= s;
        y *= s;
      }
      return { x, y };
    },
    mouse,
    // Dipanggil di akhir tiap frame: bersihkan edge + klik.
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
    },
    // Ada aktivitas apa pun (untuk membatalkan mode attract/demo).
    anyActivity() {
      return pressed.size > 0 || mouse.clicked;
    },
  };
}
