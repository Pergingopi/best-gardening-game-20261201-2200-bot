// Sunpetal Hollow — hand-in program (Node 22, standard library only).
//
// Copies this repository's game/ and screenshots/ into the output directory
// and writes /output/dossier.json with the vendored make.fun library.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The run is deterministic: the same repository always writes the same bytes.
// It never deletes the output directory itself, only the entries inside it,
// so a second run over a first run's output still lands byte-identical.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { chmodSync, lstatSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Empty a directory's contents without removing the directory itself. */
function emptyDirContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

/** Copy a tree, then normalise modes so any user can read the hand-in. */
function copyTreeReadable(from: string, to: string): void {
  cpSync(from, to, { recursive: true });
  const stack = [to];
  while (stack.length > 0) {
    const current = stack.pop()!;
    const stat = lstatSync(current);
    if (stat.isDirectory()) {
      chmodSync(current, 0o755);
      for (const entry of readdirSync(current)) stack.push(join(current, entry));
    } else if (stat.isFile()) {
      chmodSync(current, 0o644);
    }
  }
}

/** A short preflight in plain words, so a refusal is readable before the library speaks. */
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('game/index.html is missing');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
    return problems;
  }
  const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} images, need 3 or 4`);
  }
  for (const name of shots) {
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
  }
  return problems;
}

/** Copy the game and its screenshots into the output directory. */
function copyGameAssets(outputDir: string): void {
  copyTreeReadable(join(repoRoot, 'game'), join(outputDir, 'game'));
  copyTreeReadable(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}

/** Build and write dossier.json for the copied hand-in. */
function writeDossierFile(outputDir: string): void {
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, buildDossier(outputDir, caps));
  chmodSync(dossierPath, 0o644);
  console.log(`wrote ${dossierPath}`);
}

/** The hand-in run: preflight, copy the assets, write the dossier. */
function main(): void {
  const earlyProblems = preflight();
  if (earlyProblems.length > 0) {
    for (const problem of earlyProblems) console.error(`main.ts: ${problem}`);
    process.exitCode = 1;
    return;
  }
  emptyDirContents(outputDir);
  copyGameAssets(outputDir);
  try {
    writeDossierFile(outputDir);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${error.message}`);
      process.exitCode = 1;
    } else {
      throw error;
    }
  }
}

main();
