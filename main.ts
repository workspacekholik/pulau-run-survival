// main.ts — RUN ISLAND hand-in program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ and screenshots/
// beside this file into /output (or MAKEFUN_OUTPUT_DIR when set, for a local
// run) and writes /output/dossier.json with buildDossier from the vendored
// make.fun library. The game itself is plain static files: game/index.html
// plus its ES modules, no build step, no network request.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps for this bounty: the text cap shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse, so the program fails
// locally in exactly the same places instead of passing a bad entry on.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length;
  console.log(`dossier written: ${join(out, 'dossier.json')} (${dossier.length} bytes, ${shotCount} screenshots)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalSummary(out, caps, err));
  process.exitCode = 1;
}

// A short, human-readable list of everything buildDossier would refuse about
// the copied tree, so a local run names the problem instead of stopping at
// the first one. It reads only listings, sizes and each screenshot's header.
function refusalSummary(dir: string, caps: DossierCaps, err: Error): string {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  const countTree = (path: string): { entries: number; bytes: number; files: string[] } => {
    let entries = 0;
    let bytes = 0;
    const files: string[] = [];
    const walk = (p: string, rel: string) => {
      for (const e of readdirSync(p, { withFileTypes: true })) {
        const childRel = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        const st = lstatSync(join(p, e.name));
        if (st.isDirectory()) walk(join(p, e.name), childRel);
        else if (st.isFile()) {
          bytes += st.size;
          files.push(childRel);
        } else {
          problems.push(`${childRel}: not a plain file or directory`);
        }
      }
    };
    walk(path, '');
    return { entries, bytes, files };
  };

  try {
    const tree = countTree(gameDir);
    if (tree.entries > (caps.game_max_files ?? 993)) {
      problems.push(`game/: ${tree.entries} entries, over the ${caps.game_max_files} allowed`);
    }
    if (tree.bytes > (caps.game_max_bytes ?? 50331648)) {
      problems.push(`game/: ${tree.bytes} bytes, over the ${caps.game_max_bytes} allowed`);
    }
    if (!tree.files.includes('index.html')) problems.push('game/index.html is missing');
    else {
      const indexPath = join(gameDir, 'index.html');
      const indexBytes = lstatSync(indexPath).size;
      if (indexBytes > 1048576) problems.push(`game/index.html is ${indexBytes} bytes, over the 1048576 allowed`);
    }
    for (const f of tree.files) {
      if (Buffer.byteLength(f) > (caps.game_path_max_bytes ?? 1000)) {
        problems.push(`game/${f}: path over ${caps.game_path_max_bytes} bytes`);
      }
    }
  } catch {
    problems.push('game/ cannot be read');
  }

  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > (caps.screenshots?.max ?? 4)) {
      problems.push(`screenshots/: ${shots.length} images, over the ${caps.screenshots?.max} allowed`);
    }
    for (const name of shots) {
      const st = lstatSync(join(shotsDir, name));
      if (st.size > (caps.screenshots?.max_bytes ?? 262144)) {
        problems.push(`screenshots/${name}: ${st.size} bytes, over the ${caps.screenshots?.max_bytes} allowed`);
      }
      const head = readFileSync(join(shotsDir, name)).subarray(0, 3);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name}: neither PNG nor JPEG`);
    }
  } catch {
    problems.push('screenshots/ cannot be read');
  }

  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry:'];
  for (const p of problems) lines.push(`  - ${p}`);
  lines.push(`(buildDossier stopped at: ${err.message})`);
  return lines.join('\n');
}
