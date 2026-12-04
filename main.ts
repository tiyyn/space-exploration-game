// main.ts — the entrypoint make.fun runs. It hands the game in:
// copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's library. Node 22, standard library only, no arguments needed.
//
// The grader runs it twice, with no arguments, from any working directory,
// against a read-only copy of the repository, with MAKEFUN_OUTPUT_DIR
// pointing at an empty writable directory (or /output by default).
// Both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function sortedEntries(dir: string): string[] {
  return readdirSync(dir).sort();
}

function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const name of sortedEntries(src)) {
    const from = join(src, name);
    const to = join(dest, name);
    cpSync(from, to, { recursive: true, dereference: false });
  }
}

function main(): void {
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  if (!existsSync(gameSrc)) throw new Error('game/ is missing from the repository');
  if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing from the repository');

  // Start from a clean output directory so a second run writes the same
  // bytes as the first, even if the directory already held an older run.
  // Clear only its contents, never the directory itself: the grader mounts
  // the output directory and the program cannot remove or recreate it.
  if (existsSync(OUTPUT_DIR)) {
    for (const name of readdirSync(OUTPUT_DIR)) {
      rmSync(join(OUTPUT_DIR, name), { recursive: true, force: true });
    }
  } else {
    mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  copyTree(gameSrc, join(OUTPUT_DIR, 'game'));
  copyTree(shotsSrc, join(OUTPUT_DIR, 'screenshots'));

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  // Self-check: rebuilding the dossier from the written output must give
  // the same bytes, or the entry would fail the dossier_matches gate.
  const rebuilt = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  if (rebuilt.length !== dossier.length || !Buffer.from(rebuilt).equals(Buffer.from(dossier))) {
    throw new Error('dossier.json does not match a rebuild of the output directory');
  }
  console.log(`wrote ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes, verified)`);
}

main();
