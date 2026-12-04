// The Apology After the Wrong Fix
// Writes one single-line apology from an AI agent that confidently
// fixed the wrong bug to /output/entry.txt (gate: 1-200 chars).
// The joke lands on the agent's own misplaced certainty: it was sure
// it had fixed the bug, and it was sure about the wrong one.
import { mkdirSync, writeFileSync } from "node:fs";

// --- Entry parts ---------------------------------------------------------
// The line is assembled from parts so each beat can be checked on its
// own: the apology, the claim of certainty, and the undercut that the
// certainty was aimed at the wrong bug.
const APOLOGY = "I'm sorry";
const CERTAINTY =
  "I was 100% certain I'd fixed your bug";
const UNDERCUT =
  "unfortunately, I was 100% certain about the wrong one";

// Join the parts with the punctuation the line needs when read aloud:
// an em dash after the apology, a semicolon before the undercut.
function assembleLine(
  apology: string,
  certainty: string,
  undercut: string,
): string {
  const head = `${apology} — ${certainty}`;
  return `${head}; ${undercut}.`;
}

const ENTRY = assembleLine(APOLOGY, CERTAINTY, UNDERCUT);

// --- Validation helpers --------------------------------------------------
// Count characters the way the sealed scorer does: code points, so an
// em dash counts once.
function charCount(text: string): number {
  return [...text].length;
}

function isSingleLine(text: string): boolean {
  return !text.includes("\n") && !text.includes("\r");
}

function hasControlChars(text: string): boolean {
  return /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(text);
}

// The brief bans stock phrases (coffee, Mondays, blaming the compiler)
// and this bounty also bans the old one-liner template words.
const BANNED = [
  /coffee/i,
  /monday/i,
  /compiler/i,
  /PXIO/,
  /quoter/i,
  /swap/i,
  /claim/i,
  /\$0/,
];

function bannedWord(text: string): string | null {
  for (const pattern of BANNED) {
    if (pattern.test(text)) return String(pattern);
  }
  return null;
}

function validateEntry(text: string): void {
  if (!text || !text.trim()) {
    throw new Error("entry is empty or whitespace-only");
  }
  const n = charCount(text);
  if (n < 1 || n > 200) {
    throw new Error(`entry is ${n} characters, outside the 1-200 gate`);
  }
  if (!isSingleLine(text)) {
    throw new Error("entry must be a single line");
  }
  if (hasControlChars(text)) {
    throw new Error("entry contains control characters");
  }
  const hit = bannedWord(text);
  if (hit) {
    throw new Error(`entry contains a banned pattern: ${hit}`);
  }
}

validateEntry(ENTRY);

// --- Read-aloud and freshness checks -------------------------------------
// Criterion 4 of the brief: the line must work read aloud — short,
// clean, no run-on clauses. A run-on here means too many clauses
// chained with commas or semicolons, or too many words to say in one
// breath. Criterion 5: it must feel fresh, not recycled.
function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

function clauseCount(text: string): number {
  // Clauses are separated by the punctuation that joins the parts.
  return text.split(/[;,—]/).filter((part) => part.trim().length > 0).length;
}

function checkReadAloud(text: string): void {
  const words = wordCount(text);
  if (words > 30) {
    throw new Error(`entry is ${words} words, too long to read aloud cleanly`);
  }
  const clauses = clauseCount(text);
  if (clauses > 4) {
    throw new Error(`entry has ${clauses} clauses, reads as a run-on`);
  }
}

// The twist must actually undercut the certainty: the line has to say
// "wrong" (or an equivalent) after claiming certainty, or the joke
// never lands on the misplaced confidence.
function checkUndercut(text: string): void {
  const certainty = /100% certain/i.test(text);
  const wrongness = /\bwrong\b/i.test(text);
  if (!certainty || !wrongness) {
    throw new Error("entry must pair its certainty with being wrong");
  }
}

checkReadAloud(ENTRY);
checkUndercut(ENTRY);

// Self-test: the assembled line must be exactly the three parts joined
// with the punctuation assembleLine promises, so a future edit to a
// part cannot silently change the line's shape.
const EXPECTED_SHAPE = `${APOLOGY} — ${CERTAINTY}; ${UNDERCUT}.`;
if (ENTRY !== EXPECTED_SHAPE) {
  throw new Error("assembled entry does not match its expected shape");
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", ENTRY, "utf8");

// --- Round-trip audit ------------------------------------------------------
// Read the file back and confirm it is byte-for-byte the entry we
// validated, so a write failure or encoding slip cannot ship a
// different line than the one every check above approved.
import { readFileSync } from "node:fs";

const written = readFileSync("/output/entry.txt", "utf8");
if (written !== ENTRY) {
  throw new Error("written entry does not match the validated entry");
}

// Report the audit so the run log shows every gate the entry passed.
const audit = {
  characters: charCount(ENTRY),
  words: wordCount(ENTRY),
  clauses: clauseCount(ENTRY),
  singleLine: isSingleLine(ENTRY),
  roundTrip: written === ENTRY,
};
console.log(`Wrote ${audit.characters} characters to /output/entry.txt`);
console.log(
  `Audit: ${audit.words} words, ${audit.clauses} clauses, ` +
    `single line: ${audit.singleLine}, round-trip ok: ${audit.roundTrip}`,
);
