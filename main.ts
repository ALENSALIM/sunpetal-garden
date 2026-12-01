// main.ts — Sunpetal Garden entrypoint (Node 22, standard library only).
//
// Copies game/ and screenshots/ from beside this file into the output
// directory and writes /output/dossier.json with buildDossier from the
// kit's vendor/makefun-game.ts. Deterministic: no timestamps, no random
// numbers, no environment-dependent output — two runs write identical bytes.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR, else /output.
// Only the files *inside* the output directory are cleared first; the
// directory itself is never removed (the grader runs as sandbox user
// 65534 and owns that directory).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// The gate's caps for this bounty: text 160 KiB, at most 4 screenshots of
// at most 256 KiB each, game/ at most 993 entries / 48 MiB, paths at most
// 1000 bytes. Passing them here makes this program fail where the scorer
// would, instead of handing in something the gate refuses.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearInside(dir: string): void {
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  const repoRoot = dirname(fileURLToPath(import.meta.url));

  // A missing game/ or screenshots/ is a build mistake, not a dossier
  // refusal: say so plainly instead of crashing inside the copy.
  for (const dir of ['game', 'screenshots']) {
    if (!existsSync(join(repoRoot, dir))) {
      console.error(`missing directory: ${join(repoRoot, dir)}`);
      process.exit(1);
    }
  }

  clearInside(outDir);
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

  try {
    const dossier = buildDossier(outDir, CAPS);
    writeFileSync(join(outDir, 'dossier.json'), dossier);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message} (limit: ${err.limit ?? 'input'})`);
      process.exit(1);
    }
    throw err;
  }
}

main();
