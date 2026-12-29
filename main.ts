// Button or Bust hand-in: copy the static game and its screenshots to the output
// directory and write the dossier with the kit's vendored library. Node standard
// library only; two runs write identical bytes. Locally MAKEFUN_OUTPUT_DIR
// stands in for the grader's output folder.
import { copyFileSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Explicit file list, so nothing stale can ride along into the entry.
const gameFiles = [
  'index.html',
  'src/config.js',
  'src/physics.js',
  'src/ai.js',
  'src/render.js',
  'src/main.js',
];
for (const rel of gameFiles) {
  const dest = join(out, 'game', rel);
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(join(here, 'game', rel), dest);
}
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  for (const name of readdirSync(join(here, 'screenshots')).sort()) {
    if (/\.(png|jpe?g)$/i.test(name)) {
      copyFileSync(join(here, 'screenshots', name), join(out, 'screenshots', name));
    }
  }
}
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('dossier written to', join(out, 'dossier.json'));
