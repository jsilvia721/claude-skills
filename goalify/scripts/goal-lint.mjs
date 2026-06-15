#!/usr/bin/env node
// goal-lint — validate a /goal condition draft for verifiability.
//
// Usage:
//   node goal-lint.mjs --text "<condition>"
//   node goal-lint.mjs <path-to-file>
//   echo "<condition>" | node goal-lint.mjs
//
// Exit 0 if no FAILs (WARNs allowed), exit 1 if any FAIL.
// Tuned for Claude Code's native /goal: the evaluator only reads what Claude
// surfaces in the transcript, so conditions must be transcript-demonstrable.

import { readFileSync } from "node:fs";

const MAX_LEN = 4000;

function loadInput() {
  const args = process.argv.slice(2);
  const textFlag = args.indexOf("--text");
  if (textFlag !== -1 && args[textFlag + 1] !== undefined) {
    return args[textFlag + 1];
  }
  const pathArg = args.find((a) => !a.startsWith("--"));
  if (pathArg) return readFileSync(pathArg, "utf8");
  try {
    return readFileSync(0, "utf8"); // stdin
  } catch {
    return "";
  }
}

const text = loadInput().trim();
const lower = text.toLowerCase();
const findings = [];
const add = (level, msg) => findings.push({ level, msg });

if (!text) {
  console.error("No condition text provided. Pass --text, a file path, or pipe via stdin.");
  process.exit(1);
}

// --- Hard checks (FAIL) -----------------------------------------------------

// 1. Length limit.
if (text.length > MAX_LEN) {
  add("FAIL", `Over the 4,000-char /goal limit (${text.length}). Trim it.`);
} else {
  add("PASS", `Length ${text.length}/${MAX_LEN} chars.`);
}

// 2. A measurable end state — at least one concrete, checkable signal.
const measurableSignals = [
  /\bexit(s|ed)?\s*(code\s*)?0\b/, /\bexits?\s+0\b/,
  /\b(all\s+)?tests?\s+(pass|green|succeed)/, /\bpass(es|ing)?\b/,
  /\bgit\s+status\b/, /\bclean\b/, /\bempty\b/,
  /\b\d+\s*(errors?|warnings?|failures?|lines?|files?|%|percent)\b/,
  /\b(0|zero)\s+(errors?|warnings?|failures?|todos?|matches?)\b/,
  /\b(typecheck|lint|build|compile)s?\b/,
  /\bunder\s+\d+\b/, /\bless than\s+\d+\b/, /\bat most\s+\d+\b/,
  /`[^`]+`/, // a backticked command/artifact
  /\breturns? (nothing|empty|no\b)/,
];
if (measurableSignals.some((re) => re.test(lower))) {
  add("PASS", "Has at least one measurable end-state signal.");
} else {
  add("FAIL", "No measurable end state found. Name a test result, exit code, count, threshold, or a backticked command whose output proves done.");
}

// --- Soft checks (WARN) -----------------------------------------------------

// 3. In-transcript proof. A command or explicit "shown"/"in the transcript".
const provesInTranscript =
  /`[^`]+`/.test(text) ||
  /\b(shown|surfac|output|transcript|report(ed|s)?|print(ed|s)?)\b/.test(lower);
if (provesInTranscript) {
  add("PASS", "References a transcript-visible proof (command/output).");
} else {
  add("WARN", "No transcript-visible proof. The evaluator can't run tools — state the command Claude runs and that its output is shown (e.g. \"`pnpm test` shown exiting 0\").");
}

// 4. Vague unverifiable verbs.
const vague = [
  "works well", "works fine", "better", "improve", "improved", "optimize",
  "clean up", "cleaner", "robust", "properly", "correctly", "nicely",
  "good enough", "make sure it works", "looks good", "high quality",
  "user is happy", "feels", "seamless", "polish",
];
const hits = vague.filter((v) => lower.includes(v));
if (hits.length) {
  add("WARN", `Vague/unverifiable wording: ${hits.map((h) => `"${h}"`).join(", ")}. Replace with a measurable check or remove.`);
} else {
  add("PASS", "No vague unverifiable wording detected.");
}

// 5. External state the evaluator can't observe.
const external = [
  "deployed", "in production", "in prod", "on staging", "live site",
  "the server is up", "url loads", "page loads", "users can", "customer",
  "in the browser", "pushed to", "merged to main",
];
const extHits = external.filter((v) => lower.includes(v));
if (extHits.length) {
  add("WARN", `Possible external/unobservable state: ${extHits.map((h) => `"${h}"`).join(", ")}. The evaluator only sees the transcript — gate on a command output instead, or have Claude paste the evidence into the conversation.`);
}

// 6. Bound clause for unattended runs.
const bounded = /\b(after|within|max(imum)?|under)\s+\d+\s*(turn|min|minute|hour|second)/.test(lower) ||
  /\bstop after\b/.test(lower);
if (bounded) {
  add("PASS", "Has a turn/time bound.");
} else {
  add("WARN", "No bound clause. For unattended runs add \"or stop after N turns / M minutes\".");
}

// 7. Anti-gaming constraint.
const guarded = /\b(do not|don't|without|must not|never)\b/.test(lower);
if (guarded) {
  add("PASS", "Has an anti-gaming / constraint clause.");
} else {
  add("WARN", "No constraint clause. Forbid the obvious shortcut (e.g. \"do not delete or skip tests\", \"do not weaken assertions\").");
}

// --- Report -----------------------------------------------------------------

const order = { FAIL: 0, WARN: 1, PASS: 2 };
findings.sort((a, b) => order[a.level] - order[b.level]);
const icon = { FAIL: "✗", WARN: "!", PASS: "✓" };
const fails = findings.filter((f) => f.level === "FAIL").length;
const warns = findings.filter((f) => f.level === "WARN").length;

console.log("goal-lint report");
console.log("─".repeat(60));
for (const f of findings) console.log(`  ${icon[f.level]} ${f.level.padEnd(4)} ${f.msg}`);
console.log("─".repeat(60));
console.log(`${fails} fail · ${warns} warn · verdict: ${fails ? "NOT READY" : "READY"}`);

process.exit(fails ? 1 : 0);
