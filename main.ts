// main.ts — hands STORM LANTERN in: copies game/ and screenshots/ to the
// output directory and writes dossier.json with the kit's buildDossier.
// Node 22, standard library only, erasable TypeScript.
// Paths resolve from this file's own directory, never from the working
// directory: the grader runs it as `node /bot/main.ts` from anywhere.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  mkdirSync(out, { recursive: true });
  cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    process.stderr.write(`dossier refused: ${err.message}\n`);
    const reasons = (err as { reasons?: string[] }).reasons;
    if (reasons && reasons.length > 0) {
      for (const reason of reasons) process.stderr.write(`- ${reason}\n`);
    }
    process.exit(1);
  }
  throw err;
}

// The dossier caps come from the competition gate; keep them in sync with
// the kit's gate.json if the kit ever changes them.
