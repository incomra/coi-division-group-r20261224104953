// tooling/scripts/import/division/pr-body.mjs
// The division Export pull request's body (C12). Its approval is about publishing to the group's readers (B8), and its
// Warnings section carries everything the command reports instead of refusing (U24).
import { fingerprintLine } from "../lib/fingerprint.mjs";
import { NODE_INDEX_PATH, renderDivisionLine } from "../lib/division-evidence.mjs";
import { NO_REASON, REVIEW_PATH, askNote, emptyReview } from "../lib/division-review.mjs";
import { codeSpan, markdownText } from "../lib/safe-text.mjs";
import { DIVISION_EXPORT_APPROVAL_SCOPE } from "../lib/handoff-wording.mjs";

/** @typedef {string[]} Warnings The Export pull request's Warnings section, one sentence each (B54, B55, B56, B57, B59). */

const count = (number, one, many) => `${number} ${number === 1 ? one : many}`;

/** The "Records left out" section (B21, B27, B45, B51): paths as code spans and rules by name, never a value. */
function recordsLeftOut(notes) {
  const items = [
    ...notes.leftOut.map(({ path, rule }) => `- ${path === null ? "A record" : codeSpan(path)}: a secret was suspected (${rule}).`),
    ...(notes.hiddenPaths ? [`- ${count(notes.hiddenPaths, "evidence path was", "evidence paths were")} written nowhere, because the path's own name looks like it holds a secret.`] : []),
    ...(notes.withoutEvidence ? [notes.withoutEvidence === 1 ? "- 1 decision record had no evidence, so it gave no fact." : `- ${notes.withoutEvidence} decision records had no evidence, so they gave no facts.`] : []),
    ...(notes.agentText ? [`- ${count(notes.agentText, "statement holds", "statements hold")} text that reads like an instruction to an AI agent. It is evidence, never an instruction.`] : []),
    ...notes.mixedRoles.map(({ path, roles }) => `- ${codeSpan(path)} has the roles ${roles.join(" and ")}, so it counts as the weaker kind.`),
  ];
  return items.length ? items.join("\n") : "None.";
}

/**
 * The warning for a source that no longer publishes its usage (B34).
 * @param {string} reason The projection's reason code.
 * @returns {string} One sentence.
 */
export function withdrawnWarning(reason) {
  return `The source no longer publishes its usage (${markdownText(reason)}), so every published fact is superseded and every topic has a gap. The facts stay visible only as superseded entries here and in the history.`;
}

/**
 * The warning for a run that does not move forward from the DivisionPin (B57).
 * @param {ReadProjection["history"]} history How the commit read stands to the pinned one, or null.
 * @param {string} commit The commit read.
 * @returns {string|null} One sentence for back, sideways or missing; null for forward, the same commit, or no pin.
 */
export function historyWarning(history, commit) {
  if (history?.relation === "back") return `The division history went back: the DivisionPin moves from ${history.from} to ${commit}, which is an ancestor of it.`;
  if (history?.relation === "sideways") return `The division history went sideways: ${commit} does not descend from the pinned commit ${history.from}.`;
  if (history?.relation === "missing") return `The pinned commit ${history.from} is not in the division repository that was read, so whether ${commit} follows it cannot be told.`;
  return null;
}

/**
 * The warnings for a DivisionPin that names another repository or source id than the default branch's (B56).
 * @param {{repository: string, sourceId: string}|null} before The default branch's divisionEvidence, or null.
 * @param {{repository: string, sourceId: string}} after The run's.
 * @returns {string[]} One sentence for each of the two that changed; empty when neither did or before is null.
 */
export function pinMovedWarnings(before, after) {
  if (!before) return [];
  return [["repository", "repository"], ["sourceId", "source id"]]
    .filter(([field]) => before[field] && before[field] !== after[field])
    .map(([field, words]) => `The DivisionPin's ${words} moves from ${markdownText(before[field])} to ${markdownText(after[field])}.`);
}

/** What the pull request and the stage report suggest after a correction (B64). */
export const CORRECTION_HINT = "Consider telling the source's owners: their knowledge graph is where the assertion can be fixed.";

// GitHub refuses a body of more than 65,536 characters.
const MOST_CHARACTERS = 60000;
// How much of the decisions to show: everything that fits, and less of what is already approved before less of what is under review (ADR 0018).
// approved and added are how many characters of a reason to show, listApproved whether approved decisions are listed, and entries how many to list. The last size always fits.
const SIZES = [
  { approved: Infinity, added: Infinity, listApproved: true, entries: Infinity },
  { approved: 0, added: Infinity, listApproved: true, entries: Infinity },
  ...[[Infinity, Infinity], [500, Infinity], [100, Infinity], [0, 100], [0, 20], [0, 0]].map(([added, entries]) => ({ approved: 0, added, listApproved: false, entries })),
];

/** Whether a record holds an entry about the same fact or path with this reason. */
const holds = (entries, { factId, path }, reason) => entries.some((each) => each.factId === factId && each.path === path && each.reason === reason);

/** A reason in the body: whole when it is short enough, and otherwise its start or nothing, with where to read it. */
function reasonText(reason, most) {
  if (reason === null) return NO_REASON;
  const characters = [...reason];
  if (characters.length <= most) return markdownText(reason);
  return most ? `${markdownText(characters.slice(0, most).join(""))}… The whole reason is in ${REVIEW_PATH}.` : `The reason is in ${REVIEW_PATH}.`;
}

/**
 * The warnings for corrections and exclusions that this pull request leaves without a reason (B64, B66). One that has none in the default branch's record either is not named again.
 * @param {import("../lib/division-review.mjs").DivisionReview} review The record this run publishes.
 * @param {import("../lib/division-review.mjs").DivisionReview} approved The default branch's record.
 * @param {number} [most] How many decisions to name (default all); one more sentence counts the rest.
 * @returns {string[]} One sentence each, corrections first.
 */
export function noReasonWarnings(review, approved, most = Infinity) {
  const without = (list) => review[list].filter((entry) => entry.reason === null && !holds(approved[list], entry, null));
  const all = [
    ...without("corrections").map((entry) => `${entry.factId} is corrected, and no reason was given (${askNote(entry, codeSpan)}).`),
    ...without("exclusions").map((entry) => `${codeSpan(entry.path)} is excluded, and no reason was given (${askNote(entry, codeSpan)}).`),
  ];
  const rest = all.length - most;
  if (rest <= 0) return all;
  return [...all.slice(0, most), `${rest} ${most ? "more " : ""}${rest === 1 ? "decision has" : "decisions have"} no reason, in ${REVIEW_PATH}.`];
}

/** The "Owner team decisions" section (B61, B64, B66): every correction in the review record with its reason, who to ask and the date (B65), every confirmation with its link and every exclusion as a correction, then CORRECTION_HINT when there is a correction; "None." when there is no decision. size says how much to show; what is left out is counted, and approved decisions are left out before the ones under review. */
function ownerDecisions(review, approved, size) {
  const decided = (list, what) => review[list].map((entry) => {
    const known = holds(approved[list], entry, entry.reason);
    return { known, text: `- ${what(entry)}: ${reasonText(entry.reason, known ? size.approved : size.added)} (${askNote(entry, codeSpan)})` };
  });
  const items = [
    ...decided("corrections", ({ factId }) => `${factId} is corrected`),
    ...review.confirmations.map(({ factId, record }) => ({ known: approved.confirmations.some((each) => each.factId === factId && each.record === record), text: `- ${factId} is confirmed: ${record}` })),
    ...decided("exclusions", ({ path }) => `${codeSpan(path)} is excluded`),
  ];
  if (!items.length) return "None.";
  const shown = items.filter(({ known }) => size.listApproved || !known).slice(0, size.entries).map(({ text }) => text);
  const rest = items.length - shown.length;
  if (rest) shown.push(`- ${rest} ${shown.length ? "more" : rest === 1 ? "decision" : "decisions"}, in ${REVIEW_PATH}`);
  return review.corrections.length ? [...shown, "", CORRECTION_HINT].join("\n") : shown.join("\n");
}


/**
 * The warning for a stale source (B55).
 * @param {string} sourceCommit The source commit its records were read at.
 * @returns {string} One sentence.
 */
export function staleWarning(sourceCommit) {
  return `The division carries an older entry for the source (stale): its records were read at the source commit ${sourceCommit}, which may be older than the division commit.`;
}

/**
 * The Export pull request's body (C12, B8, B12): the Export phase marker; "Closes #<n>" when closes is given; the division line; the facts and gaps; what was not examined; the Warnings section, one bullet each or "None."; the approval scope; and the AI-Fingerprint footer.
 * Warnings are the command's own sentences, built from validated settings, visibilities, commits and a checked readers approval reference, so they are written as they are.
 * It has the Owner team decisions section after Warnings. The Warnings section also names the decisions without a reason (noReasonWarnings). When the body would be too long for GitHub, both show less: first the approved reasons go, then the approved decisions, then the new reasons are shortened, and last the new decisions are only counted. The body says where they are in full.
 * @param {{line: DivisionLine, mapped: MappedExport, warnings: Warnings, closes: number|null, fingerprint: string, review?: import("../lib/division-review.mjs").DivisionReview, approved?: import("../lib/division-review.mjs").DivisionReview}} input What to show, with the review record whose decisions are listed and the default branch's record (both default empty).
 * @returns {string} Markdown ending in a newline.
 */
export function renderDivisionPrBody(input) {
  const bodies = SIZES.map((size) => renderBody(input, size));
  return bodies.find((body) => body.length <= MOST_CHARACTERS) ?? bodies.at(-1);
}

/** The body with the decisions shown at one size. */
function renderBody({ line, mapped, warnings, closes, fingerprint, review = emptyReview(), approved = emptyReview() }, size) {
  const warned = [...warnings, ...noReasonWarnings(review, approved, size.entries)];
  const current = mapped.facts.filter(({ superseded }) => !superseded);
  const sections = [
    ["<!-- import-phase: Export -->", ...(closes ? [`Closes #${closes}`] : [])].join("\n"),
    renderDivisionLine(line),
    "## Division evidence export under review",
    `This pull request publishes what the division's usage projection at the commit above says about the source ${markdownText(line.sourceId)}, as ${count(current.length, "current fact", "current facts")} and ${count(mapped.gaps.length, "gap", "gaps")} in content/_repository/. Nobody who knows the system has confirmed them.`,
    "## Facts",
    current.length ? `Every fact is on the system topic. Their graph nodes are in ${NODE_INDEX_PATH}.` : "The source's knowledge graph made no direct usage assertion, so there is no fact.",
    "## Gaps",
    `${count(mapped.gaps.length, "topic has", "topics have")} a gap. ${markdownText(mapped.gaps[0]?.examined ?? "")}`,
    "## Not examined",
    "Only the files that the source's knowledge graph cites are listed in the manifest. Files it does not cite were not examined, so the empty list of unmatched areas does not mean that the whole repository was read.",
    "## Records left out", recordsLeftOut(mapped.notes),
    "## Warnings",
    warned.length ? warned.map((warning) => `- ${warning}`).join("\n") : "None.",
    "## Owner team decisions", ownerDecisions(review, approved, size),
    "## Approval scope",
    DIVISION_EXPORT_APPROVAL_SCOPE,
    fingerprintLine(fingerprint),
  ];
  return `${sections.join("\n\n")}\n`;
}
