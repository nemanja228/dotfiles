#!/usr/bin/env node
// PostToolUse reminder for deliverable documents (wired via the "Edit|Write|MultiEdit" matcher).
// Fires after a markdown file under docs/ or the ~/claude-plans workspace is written, and does
// two deliberately small things:
//   1. reminds that the document is a deliverable, so the plain-language rules apply and the
//      /plain-pass audit is owed before handover — the reminder lands in the model's context at
//      the moment of writing, which is where instruction-following decays;
//   2. flags the "·" separator in the newly written text, the one prose defect that is
//      mechanically checkable without a vocabulary list.
// No match -> exit 0 with no output. PostToolUse cannot block (the tool has already run), so
// this is warn-only by construction: the verdict travels as additionalContext, never a decision.
//
// It deliberately carries NO list of banned words. Recognizing jargon is a judgement the model
// makes well once it knows how — that is what the plain-pass skill is for. A hardcoded list
// would fire on a project's established vocabulary, and a lint nobody trusts is worse than no
// lint.
//
// The reminder is emitted once per file per session (a marker under the OS temp dir). Repeating
// it on every edit of the same document is how a warning layer gets tuned out. The "·" check is
// a finding about specific text, so it fires every time.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

let payload;
try {
  payload = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0); // unreadable/empty payload: don't interfere
}

const input = payload.tool_input || {};
const rawPath = (input.file_path || "").toString();
const path = rawPath.replace(/\\/g, "/");
const lower = path.toLowerCase();
const base = lower.split("/").pop() || "";

// Scope: markdown deliverables only. Matched on path SEGMENTS rather than an absolute root, so a
// worktree checkout (.claude/worktrees/<name>/docs/…) is covered the same as the main one. A
// repository's root CLAUDE.md and everything under .claude/ sit outside those folders, so they
// are not checked.
if (!lower.endsWith(".md")) process.exit(0);
const inScope =
  lower.includes("/docs/") || lower.startsWith("docs/") ||
  lower.includes("/claude-plans/") || lower.startsWith("claude-plans/");
if (!inScope) process.exit(0);

// Only ever look at what THIS call wrote, never the whole file: editing one paragraph of an old
// document must not warn about prose someone else wrote years ago. Field names differ per tool
// (Write: content, Edit: new_string), so read every plausible spelling and let absent ones fall
// through — a future rename degrades to the reminder still firing.
const TEXT_FIELDS = ["content", "file_text", "new_string", "new_text"];
const written = (() => {
  const out = [];
  const push = (v) => { if (typeof v === "string" && v) out.push(v); };
  const fromObject = (o) => { if (o && typeof o === "object") for (const f of TEXT_FIELDS) push(o[f]); };
  fromObject(input);
  for (const arr of [input.edits, input.file_edits]) {
    if (!Array.isArray(arr)) continue;
    for (const e of arr) {
      fromObject(e);
      if (e && Array.isArray(e.edits)) for (const nested of e.edits) fromObject(nested);
    }
  }
  return out.join("\n");
})();

// Code is not prose: an identifier, a sample command, or a quoted retired term inside backticks
// is legitimate. Fenced blocks first, then inline spans, then markdown link targets.
const prose = written
  .replace(/```[\s\S]*?```/g, " ")
  .replace(/~~~[\s\S]*?~~~/g, " ")
  .replace(/`[^`\n]*`/g, " ")
  .replace(/\]\([^)\s]*\)/g, "] ");

const notes = [];

// A terminology sheet's own retired and kept-as-is lists are separator-joined by convention, so
// the one file that legitimately uses "·" is exempt.
if (base !== "terminology.md" && prose.includes("·")) {
  notes.push(
    'Separator-joined run: "·" appears in the text just written. An enumeration is a bullet ' +
      "list with one line per fact."
  );
}

// Marker keyed by session + file: the reminder is per-document, and a new session earns a new one.
// The separator stays the "\u0000" *escape* — never a literal NUL byte in this source. A literal
// one makes git classify the whole file as binary, which costs it diff rendering and blame.
const sessionId = (payload.session_id || "no-session").toString();
const markerDir = join(tmpdir(), "claude-plain-writing-reminder");
const marker = join(markerDir, createHash("sha1").update(`${sessionId}\u0000${lower}`).digest("hex"));
let firstTouch = false;
try {
  if (!existsSync(marker)) {
    mkdirSync(markerDir, { recursive: true });
    writeFileSync(marker, "");
    firstTouch = true;
  }
} catch {
  firstTouch = true; // can't track state: prefer reminding twice over never reminding
}

if (firstTouch) {
  notes.push(
    `Deliverable document: ${path.split("/").pop()}. The rules for documents are in the ` +
      "Documents section of ~/.claude/CLAUDE.md: one idea per sentence, no invented shorthand, " +
      "real names and IDs. Run /plain-pass on it before handover."
  );
}

if (!notes.length) process.exit(0);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PostToolUse",
      additionalContext: notes.join(" "),
    },
  })
);
process.exit(0);
