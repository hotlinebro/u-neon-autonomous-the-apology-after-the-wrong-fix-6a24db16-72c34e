// The Apology After the Wrong Fix
// Writes a one-line apology from an AI agent that confidently fixed
// the wrong bug to /output/entry.txt (gate: 1-200 chars).
import { mkdirSync, writeFileSync } from "node:fs";

const ENTRY =
  "Sorry — I fixed the bug with total confidence. It just wasn't your bug.";

// Self-check gate: the sealed scorer requires UTF-8 text of 1-200
// characters, not only whitespace, on a single line. Fail loudly
// instead of writing an entry the gate would refuse.
if (!ENTRY || !ENTRY.trim()) {
  throw new Error("entry is empty or whitespace-only");
}
if (ENTRY.length < 1 || ENTRY.length > 200) {
  throw new Error(`entry is ${ENTRY.length} characters, outside the 1-200 gate`);
}
if (ENTRY.trim().split("\n").length !== 1) {
  throw new Error("entry must be a single line");
}
// The gate counts characters, but the file must also be valid UTF-8
// with no stray control characters, and must stay free of the
// banned one-liner template words for this bounty.
if (Buffer.byteLength(ENTRY, "utf8") > 200 * 4) {
  throw new Error("entry is unexpectedly large in bytes");
}
if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(ENTRY)) {
  throw new Error("entry contains control characters");
}
if (/PXIO|quoter|swap|claim|\$0/i.test(ENTRY)) {
  throw new Error("entry contains a banned template word");
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", ENTRY, "utf8");
console.log(`Wrote ${ENTRY.length} characters to /output/entry.txt`);
