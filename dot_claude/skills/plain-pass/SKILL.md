---
name: plain-pass
description: >-
  Audit a document for jargon, coined shorthand, and prose a reader has to decode, and report
  each finding with a plain replacement. It reports only, and edits when asked. Use when a
  document is about to be read by someone who was not in the session: "/plain-pass notes/x.md",
  "run a plain-language pass over this", "sanitize the terminology", "check this for jargon".
  Also run it unprompted on a deliverable document before handing it over.
argument-hint: <file-or-diff> [terminology-sheet] [--fix]
---

# Plain-language pass

Read a document the way its reader will, and report every place where the prose makes them work
harder than the content requires.

**Why this is a separate task.** A document drifts into coined terms and dense phrasing over its
own length, and the author cannot see it, because the vocabulary made sense as it built up.
Reading with one job, which is to find what the reader has to decode, catches what writing with
that intention does not.

**This skill reports. It does not rewrite.** Present the findings and let the person decide.
Apply them only when the arguments carry `--fix`, or when the person asks after seeing the
report.

`$ARGUMENTS` is the target: a file path, a folder, or a diff specification. An optional second
path is a terminology sheet to judge against.

## The rules being checked

- One idea per sentence, inside bullets too.
- No invented shorthand. A new term is defined where it first appears, or it is replaced by the
  plain phrase.
- One term for one meaning throughout the document.
- Real names and IDs, not labels made up during the session.
- An abbreviation is spelled out where it first appears.
- An enumeration is a bullet list with one fact per line.
- The plain claim is written out, not a compact phrase that stands for it.

## 1. Resolve the target and the vocabulary

Read the target in full. A partial read produces false findings, because half the job is
noticing that a term means one thing early in the document and another thing later.

Then gather the vocabulary the document is entitled to use, in this order:

1. **The document's own definitions.** A term defined where it first appears is vocabulary. Any
   finding is then about the definition, not about the word.
2. **A terminology sheet or glossary**, when the arguments name one or a `terminology.md` or
   `glossary.md` sits in the document's folder or a parent folder. A term that the sheet retired
   and that appears again is the most valuable finding this skill produces, because someone
   already decided that word was wrong.
3. **The subject's own nouns.** These are the names used in the code, the source material or the
   field the document is about. They are always allowed, spelled the way the source spells them.

If there is no sheet, say so in one line at the top of the report.

## 2. What counts as a finding

There are four classes, reported in this order. Each finding names the phrase, where it is, and
the plain replacement.

**Hard violations.** The document breaks a rule that was already decided:

- a retired term is used again;
- a coined compound is never defined and appears in none of the vocabulary sources;
- one word carries two meanings in the same document;
- a term collides with an abbreviation the project or the field already uses for something else.

**Soft violations.** The reader can work it out, but pays for it:

- jargon from a specialist field that the document's reader would not know;
- a compact, quotable phrase standing in for the claim it compresses;
- a sentence that carries several ideas, or a rule tucked inside nested parentheses;
- a bullet that is really a paragraph of joined clauses;
- a run of items joined by separators or commas where a bullet list belongs;
- a label made up during the session where a real name exists;
- a pointer to another section's number where the content should be stated;
- an abbreviation that is not spelled out at its first appearance.

**Terminology candidates.** A term that recurs, carries real meaning and has no definition. The
fix is to define it, because the document needs the concept. Propose the one-sentence meaning.

**Things left unspecified.** Items that are named but not pinned down: a threshold with no
number, a rule with no owner, a default nobody stated. Report them, because a plain-language
read is the pass that finds them.

Check sentence density with the same weight as vocabulary. A pass that only looks for odd words
lets the dense sentences through.

## 3. What is not a finding

False findings are what make a report useless. A report the reader has to filter gets skimmed,
and the real findings go with it.

- **Established vocabulary.** Words the project, the source material or the field already uses
  are fine, even when a newcomer would have to learn them.
- **Code, identifiers and quoted material.** Anything inside backticks, a code block, a table of
  names, or a quotation from someone else is not to be rewritten.
- **Creative text.** Adventure prose, lyrics, dialogue and similar pieces take the voice the
  piece needs. Audit only the working text around them.
- **Precision that costs a word.** Do not replace an exact term with a phrase that is only
  friendlier.

Drop a finding you are less than about 70 percent sure of. If you are unsure and it still seems
worth raising, put it under soft violations and mark it as low confidence.

## 4. The report

Number the findings in one sequence across all four sections, so the person can answer "take 1,
4 and 7". Use this structure:

```markdown
# Plain-language pass: <document>

**Sheet:** <terminology sheet path, or "none found">
**Read:** <what was covered: the whole file, or the diff range>

## Hard violations

### 1. <the claim, as a short sentence>

`path:line`

> <the phrase as written>

<why it costs the reader, in one or two sentences>

**Plain:** <the replacement, written out>

---

## Soft violations

### 2. <the claim>

`path:line` (low confidence)

...

## Terminology candidates

### 3. <term>: recurs <n> times, never defined

`path:line`

**Propose:** <one-sentence meaning for the sheet or glossary>

## Things left unspecified

### 4. <what is named but not pinned down>

`path:line`

<what is missing and who would have to decide it>

## Verdict

<Clean | Minor edits | Needs a rewrite pass>: <one line>
```

Each finding gets its own heading with a one-sentence claim. The location goes on its own line.
Leave a blank line between blocks and a `---` between findings. Leave out a section that has no
findings. If nothing is found, say so in two lines.

## 5. Applying fixes

Apply fixes only with `--fix`, or after the person picks findings from the report. Then:

- Change only the phrases the findings name. This pass is not a reason to restructure the
  document.
- Keep the file's existing line endings and line width.
- Reread each changed sentence in place. A replacement that is plain but wrong is worse than the
  jargon.
- When a term is promoted to the terminology sheet or glossary, add it there in the same change.
  Otherwise the next pass reports it again.

## Examples

| As written | Plain | Why it is a finding |
|---|---|---|
| "the script hydrates the cache on first touch" | "the script fills the cache the first time a value is asked for" | A coined phrase the reader cannot infer |
| "Storage holds values; code holds meaning" | "The database stores the raw numbers. Totals and ratings are calculated in code." | A quotable phrase that does not say what "meaning" covers |
| "[P1, P99]" | "the 1st to the 99th percentile" | `P1` already meant Phase 1 in the same document |
| "tier" used for a price level and for a group of servers | one of the two renamed | One word with two meanings in the same document |
| "fold into F13" | the content of F13, stated in place | The reader has to look up another section |

In every example the replacement is longer, and that is correct. Being easy to read matters more
than being dense.
