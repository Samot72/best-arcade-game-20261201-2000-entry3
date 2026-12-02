// Comet Courier handover program (Node 22, standard library only). The playable game is the
// static game/ folder next to this file — plain HTML and ES modules a desktop browser loads
// fully offline. This program copies game/ and screenshots/ into /output and writes
// /output/dossier.json there with the vendored make.fun library, which is the summary the
// competition judge reads.
//
// Play locally with `node serve.ts` (http://localhost:8080). Build the dossier locally with
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const folder = fileURLToPath(new URL('.', import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(target, { recursive: true });
cpSync(join(folder, 'game'), join(target, 'game'), { recursive: true });
mkdirSync(join(target, 'screenshots'), { recursive: true });
if (existsSync(join(folder, 'screenshots'))) {
  cpSync(join(folder, 'screenshots'), join(target, 'screenshots'), { recursive: true });
}

// Caps taken from this competition's scorer: no more than 4 screenshots, none over 256 KiB,
// dossier text under 160 KiB, and generous limits for the game tree itself.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(target, 'dossier.json'), buildDossier(target, caps));
  console.log('Comet Courier dossier written to', target);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: dossier refused: ${error.message}`);
  process.exitCode = 1;
}
