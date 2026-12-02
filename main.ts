import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyPublicTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(sourceDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(sourceDir, entry.name);
    const dstPath = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyPublicTree(srcPath, dstPath);
    } else if (entry.isFile()) {
      const data = readFileSync(srcPath);
      writeFileSync(dstPath, data, { mode: 0o644 });
    }
  }
}

function directoryExists(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

function packageEntry(): void {
  if (!directoryExists(OUTPUT_DIR)) {
    mkdirSync(OUTPUT_DIR, { recursive: true, mode: 0o755 });
  }

  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');

  copyPublicTree(gameSource, join(OUTPUT_DIR, 'game'));
  if (directoryExists(shotsSource)) {
    copyPublicTree(shotsSource, join(OUTPUT_DIR, 'screenshots'));
  } else {
    mkdirSync(join(OUTPUT_DIR, 'screenshots'), { recursive: true, mode: 0o755 });
  }

  try {
    const dossierJson = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
    writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossierJson, { mode: 0o644 });
  } catch (error) {
    if (error instanceof DossierError) {
      console.error(`Failed to build dossier.json: ${error.message}`);
      process.exitCode = 1;
      return;
    }
    throw error;
  }
}

packageEntry();
