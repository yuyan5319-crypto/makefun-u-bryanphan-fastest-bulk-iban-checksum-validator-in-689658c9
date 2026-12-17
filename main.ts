// Fast bulk IBAN checksum validator (ISO 13616 mod-97).
// One pass over the raw input bytes: spaces are skipped and a-z is
// upper-cased as bytes arrive, so no per-line strings are ever built.
// The running number is the rearranged IBAN (first four characters
// moved to the end, letters read as 10-35); it is only reduced mod 97
// once it grows past 4e13. One more step multiplies by at most 100,
// reaching at most ~4e15, still below 2^53, so every intermediate is
// exact in a double while the % operation stays rare. As soon as a line is known
// to be invalid (bad character, letter in the check digits, length
// over 34, or fewer than two leading letters) the rest of the line is
// skipped with a native memchr for the newline.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let inName = '';
for (let k = 0; k < names.length; k++) {
  if (names[k].endsWith('.in')) { inName = names[k]; break; }
}
const buf = readFileSync(inDir + '/' + inName);
const n = buf.length;

let out = Buffer.allocUnsafe(n > 2048 ? n >> 1 : 1024);
let o = 0;

// Append "CC VALID\n" or "CC INVALID\n" (cc0/cc1 are byte values).
function emit(cc0, cc1, valid) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }
  out[o] = cc0;
  out[o + 1] = cc1;
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
}

let i = 0;
while (i < n) {
  // First non-space byte of the line.
  let b = buf[i];
  while (b === 32) {
    i++;
    if (i >= n) break;
    b = buf[i];
  }
  if (i >= n) { emit(88, 88, false); break; }
  if (b === 10) { emit(88, 88, false); i++; continue; }
  if (b >= 97 && b <= 122) b -= 32;
  if (b < 65 || b > 90) {
    emit(88, 88, false);
    const j = buf.indexOf(10, i);
    i = j < 0 ? n : j + 1;
    continue;
  }
  const cc0 = b;
  i++;

  // Second non-space byte; both leading bytes must be ASCII letters.
  let cc1 = 0;
  while (i < n) {
    b = buf[i];
    if (b !== 32) break;
    i++;
  }
  if (i < n) {
    b = buf[i];
    if (b >= 97 && b <= 122) b -= 32;
    if (b >= 65 && b <= 90) cc1 = b;
  }
  if (cc1 === 0) {
    emit(88, 88, false);
    const j = buf.indexOf(10, i);
    i = j < 0 ? n : j + 1;
    continue;
  }
  i++;

  // Rest of the line: two check digits, then alphanumerics. The
  // accumulator covers characters from index 4 on; the first four
  // characters are appended at the end, as the rearrangement requires.
  let idx = 2;
  let d2 = 0;
  let d3 = 0;
  let acc = 0;
  let bad = false;
  while (i < n) {
    b = buf[i++];
    if (b === 10) break;
    if (b === 32) continue;
    if (idx < 4) {
      if (b < 48 || b > 57) { bad = true; break; }
      if (idx === 2) d2 = b - 48; else d3 = b - 48;
      idx++;
      continue;
    }
    if (b >= 48 && b <= 57) {
      acc = acc * 10 + (b - 48);
    } else {
      if (b >= 97 && b <= 122) b -= 32;
      if (b < 65 || b > 90) { bad = true; break; }
      acc = acc * 100 + (b - 55);
    }
    idx++;
    if (idx > 34) { bad = true; break; }
    if (acc > 4e13) acc %= 97;
  }
  if (bad) {
    // Skip whatever is left of this line (unless we already ate its LF).
    if (i > 0 && buf[i - 1] !== 10) {
      const j = buf.indexOf(10, i);
      i = j < 0 ? n : j + 1;
    }
    emit(cc0, cc1, false);
    continue;
  }

  let valid = false;
  if (idx >= 15) {
    acc %= 97;
    acc = (acc * 100 + (cc0 - 55)) % 97;
    acc = (acc * 100 + (cc1 - 55)) % 97;
    acc = (acc * 10 + d2) % 97;
    acc = (acc * 10 + d3) % 97;
    valid = acc === 1;
  }
  emit(cc0, cc1, valid);
}

writeFileSync(outDir + '/' + inName.slice(0, -3) + '.out', out.subarray(0, o));
