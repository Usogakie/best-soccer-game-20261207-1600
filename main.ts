// Senja Derby — program penyerahan (hand-in) untuk make.fun.
// Menyalin game/ dan screenshots/ dari repo ini ke direktori output,
// lalu menulis /output/dossier.json dengan buildDossier dari
// vendor/makefun-game.ts. Deterministik: dua run menghasilkan byte yang sama.
// Dijalankan dengan Node 22+: `MAKEFUN_OUTPUT_DIR=out node main.ts`.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTreeInto(name: string): void {
  const src = join(here, name);
  const dst = join(outDir, name);
  if (!existsSync(src)) {
    throw new Error(`main.ts: ./${name}/ tidak ditemukan di repo`);
  }
  // Hapus salinan lama di dalam output (bukan direktori output itu sendiri),
  // supaya file yang sudah tidak ada di repo tidak ikut terserahkan.
  if (existsSync(dst)) rmSync(dst, { recursive: true, force: true });
  mkdirSync(dirname(dst), { recursive: true });
  cpSync(src, dst, { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  copyTreeInto('game');
  copyTreeInto('screenshots');
  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  });
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const games = readdirSync(join(outDir, 'game')).length;
  const shots = readdirSync(join(outDir, 'screenshots')).length;
  console.log(`Senja Derby: ${games} entri game/, ${shots} screenshot, dossier.json ${dossier.length} byte -> ${outDir}`);
}

main();
