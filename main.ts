// "Tideledger" — a fishing game for the make.fun bounty
// "Make the best fishing game" (Node 22, standard library only).
//
// The game itself is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html, game/styles.css and
// the ES modules under game/src/ — no library, no network request).
// Three spots, a day that turns from dawn to night, a cast power meter,
// a bobber to read, surging fish fought on a tension line, a creel, a
// tackle shop and a logbook that remembers every species.
//
// This program hands the entry in: it copies game/ and screenshots/
// from beside this file to /output and writes /output/dossier.json, the
// summary the judge reads, with the vendored make.fun library
// (vendor/makefun-game.ts, copied from the kit unchanged).
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: at most 4 screenshots of 256 KiB each, a
// bounded game/ tree, and a dossier text budget the source outline
// must fit in.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`Tideledger handed in: game/ and screenshots/ copied to ${out}, dossier.json written (three spots, four screenshots).`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`dossier refused: ${err.message}`);
  process.exitCode = 1;
}
