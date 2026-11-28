import assert from "node:assert/strict";
import { test } from "node:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ms } from "./ms.ts";
import { zh } from "./zh.ts";
import { ta } from "./ta.ts";
import { protectionCategories } from "../data/protection.ts";
import { demoPersona } from "../demo/demoData.ts";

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
    for (const block of src.match(/<(?:TextField|Choice|Section|StepButtons|ReviewBlock|SectionHead|Block)\b(?:=>|[^=>]|=(?!>))*?\/?>/g) ?? []) {
      for (const m of block.matchAll(/\b(?:label|legend|hint|title|lead|nextLabel|backLabel|overline)="([^"]+)"/g)) add(m[1], rel);
      for (const m of block.matchAll(/\b(?:label|legend|hint|title|lead|nextLabel|backLabel|overline)=\{([^{}]*)\}/g)) for (const s of m[1].matchAll(/(?:\?|"\s*:)\s*"([^"]+)"/g)) add(s[1], rel);
      if (block.startsWith("<ReviewBlock")) for (const m of block.matchAll(/"([A-Z][^"]*)"/g)) add(m[1], rel);
    }
    for (const m of src.matchAll(/\bl: "([^"]+)"/g)) add(m[1], rel);
  }
  // Shown through t(variable): category names, short descriptions, risk events and panel titles,
  // and the sample persona's occupation.
  for (const c of protectionCategories) for (const k of [c.purpose, c.short, c.event, ...c.mayHelpTitles, ...c.notAutomaticTitles]) add(k, "data/protection.ts");
  add(demoPersona.occupation, "demo/demoData.ts");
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
