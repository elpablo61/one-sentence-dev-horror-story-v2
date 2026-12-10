import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const here = dirname(fileURLToPath(import.meta.url));
const entry = readFileSync(join(here, "entry.txt"), "utf8");

// Fail-loud gate: the entry must be exactly one sentence, 1-200 chars.
// A naive split on "." miscounts periods inside time abbreviations such
// as "3 a.m." / "2 p.m.", so strip those before counting sentence ends.
function countSentences(text: string): number {
  const stripped = text
    .replace(/\b\d{1,2}\s*a\.m\./gi, "")
    .replace(/\b\d{1,2}\s*p\.m\./gi, "")
    .replace(/\ba\.m\./gi, "")
    .replace(/\bp\.m\./gi, "");
  const ends = stripped.match(/[.!?]+/g);
  return ends ? ends.length : 0;
}

const trimmed = entry.trim();
if (trimmed.length === 0) {
  throw new Error("entry.txt is empty");
}
if (trimmed.length > 200) {
  throw new Error(`entry is ${trimmed.length} chars, exceeds 200-char gate`);
}
if (countSentences(trimmed) !== 1) {
  throw new Error(
    `entry must be exactly one sentence, found ${countSentences(trimmed)}`,
  );
}

mkdirSync(outDir, { recursive: true });

// Clear only the CONTENTS of the output dir, never the dir itself, so a
// stale entry.txt from a previous run cannot survive into this run.
for (const name of readdirSync(outDir)) {
  rmSync(join(outDir, name), { recursive: true, force: true });
}
writeFileSync(join(outDir, "entry.txt"), entry, "utf8");

// Byte-identity assertion: what we wrote must match the repo entry.txt
// exactly — no re-encoding, no trailing-newline drift.
const written = readFileSync(join(outDir, "entry.txt"), "utf8");
if (written !== entry) {
  throw new Error("output entry.txt is not byte-identical to repo entry.txt");
}
