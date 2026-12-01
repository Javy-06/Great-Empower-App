import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ms } from "./ms.ts";
import { zh, zhContent } from "./zh.ts";
import { ta } from "./ta.ts";
import { protectionCategories } from "../data/protection.ts";
import { demoPersona } from "../demo/demoData.ts";
import { notifications } from "../data/notifications.ts";
import { featuredNews } from "../data/news.ts";
import { guides, guideCategories, readinessChecklist } from "../data/guides.ts";
import { quizzes } from "../data/quizzes.ts";
import { videos, infographics, mediaTopicLabels } from "../data/learn-media.ts";
import { demoLessons, demoLearningCategories, protectionPurposes } from "../data/demo-courses.ts";
import { advisors, ethnicityLabels, ADVISOR_DISCLAIMER } from "../data/advisors.ts";
import { medicalClaimStageDetails } from "../app/medical-claim/medicalClaimResultPresentation.ts";

/**
 * Translation completeness. Collects every English source string the app shows through the i18n
 * layer, then checks Bahasa Melayu, Chinese and Tamil all have it, with the same {placeholders}.
 *
 * Collected from: `t("…")`, `tr("…")`, `msg("…")`; PageHero eyebrow/title/text/backLabel (eyebrows
 * by " · " part); props of components that translate their own text (TextField, Choice, Section,
 * StepButtons, ReviewBlock, SectionHead, Block); and Choice option labels (`l: "…"`).
 */
const SRC = join(import.meta.dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return files(p);
    return /\.(ts|tsx)$/.test(f) && !/\.test\.ts$/.test(f) && !p.includes(`${join("i18n", "ms")}`) ? [p] : [];
  });
}

const unescape = (s: string) => s.replace(/\\(["'\\])/g, "$1");
const hasWords = (s: string) => /[A-Za-z]{2,}/.test(s);

const medicalClaimValidationCopy = [
  "Enter an amount. Use 0 when zero applies.",
  "Negative amounts are not supported.",
  "Enter a non-negative MYR amount with up to 2 decimal places. Do not include RM or commas.",
  "The amount can have at most 128 digits before the decimal point.",
  "Enter a share rate from 0 to 1.",
  "The share-rate value is too long.",
  "Enter a decimal share rate from 0 to 1 without a percent sign.",
  "The share rate must be between 0 and 1.",
  "Complete this required field.",
  "Choose an explicit supported assumption. This prototype cannot calculate an unknown or unmodeled selection.",
  "Choose exactly one supported share type.",
  "The employer inputs do not match the selected scenario gate. Review the Scenario and Employer steps.",
  "This value exceeds the supported prototype limit.",
  "This selection or combination is not supported. Review the selected options.",
  "Product-specific calculations are disabled. This simulator supports generic educational scenarios only.",
  "Engine 2 could not produce a safe result. No financial result is available. Review or edit this scenario.",
  "Review this input and choose a supported value.",
  "Choose a supported care setting.",
  "Choose a supported scenario gate.",
  "Add at least one bill line.",
  "Use no more than 256 bill lines.",
  "Enter a bill-line category or short description.",
  "“Not sure” is not supported. Choose an explicit eligible or non-eligible scenario assumption.",
  "Choose an explicit eligibility assumption.",
  "Choose yes or no for the deductible-credit assumption.",
  "Choose a supported cost-sharing order.",
  "Choose an explicit supported waiver assumption.",
  "Copayment waiver assumptions cannot be paired with co-insurance.",
  "Choose an explicit annual limit amount or “Assume no limit”.",
  "Choose an explicit lifetime limit amount or “Assume no limit”.",
  "This Room & Board or sub-limit configuration is outside the supported prototype scope.",
  "The scenario metadata could not be validated. Close and reopen the simulator to try again.",
  "Gross medical bill is required. Enter an amount. Use 0 when zero applies.",
  "Line amount is required. Enter an amount. Use 0 when zero applies.",
  "External employer payment is required. Enter an amount. Use 0 when zero applies.",
  "Employer scenario maximum is required. Enter an amount. Use 0 when zero applies.",
  "Remaining deductible is required. Enter an amount. Use 0 when zero applies.",
  "Annual remaining amount is required. Enter an amount. Use 0 when zero applies.",
  "Lifetime remaining amount is required. Enter an amount. Use 0 when zero applies.",
] as const;

const medicalClaimStepLabels = [
  "Introduction",
  "Visit & cover",
  "Medical bill",
  "Eligibility",
  "Employer",
  "Cost sharing",
  "Review & results",
] as const;

const medicalClaimResultStatuses = ["Skipped", "Applied", "Calculated"] as const;

const medicalClaimChoiceCopy = [
  "Inpatient",
  "Not sure",
  "Yes",
  "No",
  "Co-payment",
  "Co-insurance",
  "Deductible",
  "A hypothetical hospital admission.",
  "Day surgery",
  "A separate setting; not treated as inpatient.",
  "Outpatient",
  "A hypothetical outpatient visit.",
  "Emergency",
  "A hypothetical emergency visit.",
  "Assume it's covered",
  "Continue to deductible, co-payment and limits. This is an assumption, not a real coverage finding.",
  "Not covered yet — waiting period",
  "Explore a bill during a waiting period. Your personal policy is left out of the calculation.",
  "Not covered — exclusion",
  "Explore a bill for an excluded condition. Your personal policy is left out of the calculation.",
  "Choose an assumption only when you want to explore that hypothetical.",
  "Assume eligible",
  "A user-selected scenario assumption only.",
  "Assume non-eligible",
  "Engine 2 cannot calculate while eligibility is unknown.",
  "For this hypothetical scenario, should the modeled employer payment reduce the remaining deductible?",
  "This is an explicit scenario choice, not an employer-plan rule.",
  "Apply the selected scenario rule.",
  "Leave the selected deductible unchanged.",
  "Choose an order for this hypothetical calculation; there is no universal default.",
  "Deductible first",
  "Apply the selected deductible before the share.",
  "Co-payment first",
  "Apply the selected share before the deductible.",
  "Select one hypothetical component.",
  "A selected co-payment share component.",
  "Select “No waiver assumption” before changing to co-insurance.",
  "A selected co-insurance share component.",
  "Co-payment waiver assumptions require co-payment as the selected share type.",
  "This is not a statutory or product entitlement; it does not reassign payment to a payer.",
  "No waiver assumption",
  "Keep selected patient cost-sharing amounts.",
  "Assume selected co-payment is waived",
  "Unavailable with co-insurance. Select co-payment to use this assumption.",
  "Only available as a hypothetical co-payment scenario.",
  "Assume co-payment and deductible are waived",
  "A combined educational assumption, not a coverage promise.",
  "Required. Choose a scenario state; missing is not zero or unlimited.",
  "Enter remaining amount",
  "For this hypothetical claim only.",
  "Assume no limit",
  "An explicit scenario choice, not a plan finding.",
  "Bill line {number}",
  "Annual current-claim limit",
  "Lifetime current-claim limit",
] as const;

export function collectKeys(): Map<string, string> {
  const keys = new Map<string, string>(); // key → first file it was seen in
  const add = (k: string, file: string) => {
    k = unescape(k).trim();
    if (k && hasWords(k) && !keys.has(k)) keys.set(k, file);
  };
  for (const file of files(SRC)) {
    if (file.includes(join("i18n", "ms.ts")) || file.includes(join("i18n", "zh.ts")) || file.includes(join("i18n", "ta.ts"))) continue;
    const src = readFileSync(file, "utf8");
    const rel = file.slice(SRC.length + 1);
    for (const m of src.matchAll(/\b(?:t|tr|tx|msg)\(\s*(["'])((?:(?!\1)[^\\]|\\.)*)\1/g)) add(m[2], rel);
    // t(cond ? "A" : "B"): both branches
    for (const m of src.matchAll(/\b(?:t|tr|tx)\((?!\s*["'])([^()]*)/g)) for (const s of m[1].matchAll(/(?:\?|"\s*:)\s*"([^"]+)"/g)) add(s[1], rel);
    // PageHero props (eyebrows are translated part by part)
    for (const block of src.match(/<PageHero\b(?:=>|[^=>]|=(?!>))*?\/?>/g) ?? []) {
      for (const m of block.matchAll(/\b(eyebrow|title|text|backLabel)="([^"]+)"/g)) {
        for (const part of m[1] === "eyebrow" ? m[2].split(" · ") : [m[2]]) add(part, rel);
      }
      for (const m of block.matchAll(/\b(?:eyebrow|title|text|backLabel)=\{([^}]*)\}/g)) {
        // Display strings only: skip internal values like `context === "protect"`.
        for (const s of m[1].matchAll(/"([^"]+)"/g)) if (/[A-Z ]/.test(s[1])) for (const part of s[1].split(" · ")) add(part, rel);
        for (const s of m[1].matchAll(/`([^`]+)`/g)) for (const part of s[1].replace(/\$\{[^}]*\}/g, "\u0000").split(" · ")) if (!part.includes("\u0000")) add(part, rel);
      }
    }
    // Components that translate their own text props
    for (const block of src.match(/<(?:TextField|Choice|ChoiceGroup|Section|StepButtons|ReviewBlock|SectionHead|Block)\b(?:=>|[^=>]|=(?!>))*?\/?>/g) ?? []) {
      for (const m of block.matchAll(/\b(?:label|legend|hint|title|lead|nextLabel|backLabel|overline)="([^"]+)"/g)) add(m[1], rel);
      for (const m of block.matchAll(/\b(?:label|legend|hint|title|lead|nextLabel|backLabel|overline)=\{([^{}]*)\}/g)) for (const s of m[1].matchAll(/(?:\?|"\s*:)\s*"([^"]+)"/g)) add(s[1], rel);
      if (block.startsWith("<ReviewBlock")) for (const m of block.matchAll(/"([A-Z][^"]*)"/g)) add(m[1], rel);
    }
    for (const m of src.matchAll(/\bl: "([^"]+)"/g)) add(m[1], rel);
  }
  // Shown through t(variable): category names, short descriptions, risk events and panel titles,
  // and the sample persona's occupation, city and existing-cover description.
  for (const c of protectionCategories) for (const k of [c.purpose, c.short, c.event, ...c.mayHelpTitles, ...c.notAutomaticTitles]) add(k, "data/protection.ts");
  add(demoPersona.occupation, "demo/demoData.ts");
  add(demoPersona.city, "demo/demoData.ts");
  add(demoPersona.existingCover, "demo/demoData.ts");
  for (const label of medicalClaimStepLabels) add(label, "app/MedicalClaimSimulator.tsx");
  for (const copy of medicalClaimChoiceCopy) add(copy, "app/MedicalClaimSimulator.tsx");
  for (const { title, explanation } of Object.values(medicalClaimStageDetails)) {
    add(title, "app/medical-claim/medicalClaimResultPresentation.ts");
    add(explanation, "app/medical-claim/medicalClaimResultPresentation.ts");
  }
  for (const status of medicalClaimResultStatuses) {
    add(status, "app/medical-claim/MedicalClaimResults.tsx");
  }
  for (const message of medicalClaimValidationCopy) {
    add(message, "app/medical-claim/buildEngine2Request.ts");
  }
  return keys;
}

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

const keys = collectKeys();
if (process.env.PRINT_I18N_KEYS) console.log(JSON.stringify([...keys.keys()], null, 1));

for (const [name, dict] of [["ms", ms], ["zh", zh], ["ta", ta]] as const) {
  test(`${name}: every UI string has a translation`, () => {
    const missing = [...keys.keys()].filter((k) => !(k in dict));
    assert.deepEqual(missing, [], `${missing.length} missing in ${name}`);
  });
  test(`${name}: placeholders match the English text`, () => {
    const wrong = [...keys.keys()].filter((k) => k in dict && placeholders(k) !== placeholders(dict[k]));
    assert.deepEqual(wrong, []);
  });
  test(`${name}: no empty translations`, () => {
    assert.deepEqual(Object.entries(dict).filter(([, v]) => !v.trim()).map(([k]) => k), []);
  });
}

test("the three dictionaries cover the same keys", () => {
  const a = Object.keys(ms).sort();
  assert.deepEqual(Object.keys(zh).sort(), a);
  assert.deepEqual(Object.keys(ta).sort(), a);
});

test("Simplified Chinese covers every notification content record", () => {
  const keys = notifications.flatMap((item) => [item.label, item.title, item.body]);
  assert.deepEqual(keys.filter((key) => !(key in zhContent) && !(key in zh)), []);
});

test("Simplified Chinese covers every curated news story", () => {
  const keys = featuredNews.flatMap((story) => [
    story.teaser.title,
    story.teaser.text,
    story.headline,
    story.summary,
    story.infographic.alt,
    ...story.reported.flatMap(({ label, text }) => [label, text]),
    ...story.concepts.flatMap(({ term, text }) => [term, text]),
    ...story.forYou,
  ]);
  assert.deepEqual(keys.filter((key) => !(key in zhContent) && !(key in zh)), []);
});

test("Simplified Chinese covers all guide and checklist content", () => {
  const keys = [
    ...guideCategories.map(({ label }) => label),
    ...guides.flatMap((guide) => [
      guide.title,
      guide.summary,
      ...guide.points,
      ...(guide.related ?? []).map(({ label }) => label),
      ...(guide.furtherReading ?? []).map(({ label }) => label),
    ]),
    ...readinessChecklist.map(({ label }) => label),
  ];
  const missing = [...new Set(keys)].filter((key) => !(key in zhContent) && !(key in zh));
  assert.deepEqual(missing, []);
});

test("Simplified Chinese covers every quiz prompt, option and explanation", () => {
  const keys = quizzes.flatMap((quiz) =>
    quiz.questions.flatMap((question) => [
      question.prompt,
      question.explanation,
      ...question.options.map(({ text }) => text),
    ]),
  );
  const missing = [...new Set(keys)].filter((key) => !(key in zhContent) && !(key in zh));
  assert.deepEqual(missing, []);
});

test("Simplified Chinese covers lesson and media metadata", () => {
  const keys = [
    ...demoLearningCategories.flatMap(({ label, description }) => [label, description]),
    ...demoLessons.flatMap(({ categoryLabel, title, level }) => [categoryLabel, title, ...(level ? [level] : [])]),
    ...protectionPurposes.flatMap(({ title, description }) => [title, description]),
    ...Object.values(mediaTopicLabels),
    ...videos.flatMap(({ title, description, summary = [] }) => [title, description, ...summary]),
    ...infographics.flatMap(({ title, description }) => [title, description]),
  ];
  const missing = [...new Set(keys)].filter((key) => !(key in zhContent) && !(key in zh));
  assert.deepEqual(missing, []);
});

test("Simplified Chinese covers fictional adviser descriptions", () => {
  const keys = [
    ADVISOR_DISCLAIMER,
    ...Object.values(ethnicityLabels),
    ...advisors.flatMap(({ specialization, intro }) => [specialization, intro]),
  ];
  const missing = [...new Set(keys)].filter((key) => !(key in zhContent) && !(key in zh));
  assert.deepEqual(missing, []);
});

test("Simplified Chinese covers Engine 2 disclosure and result warnings", () => {
  const keys = [
    "Illustrative educational scenario. This does not reproduce any specific insurance or Takaful product, establish coverage, predict claim acceptance, or provide financial advice.",
    "Personal-policy stages are skipped by the selected gate; the external employer amount is a generic educational input.",
    "Room and Board and sub-limit calculations are not modeled in this prototype.",
  ];
  assert.deepEqual(keys.filter((key) => !(key in zhContent) && !(key in zh)), []);
});
