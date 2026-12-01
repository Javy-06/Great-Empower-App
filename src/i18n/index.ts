import { useSyncExternalStore } from "react";

/**
 * GREAT EMPOWER localisation.
 *
 * KEYS ARE THE ENGLISH SOURCE TEXT (the gettext pattern): `t("Get cover")`. English is therefore
 * always the fallback, and a missing translation shows readable English, never a raw key.
 * Placeholders use `{name}`: `t("Step {n} of {total}", { n: 1, total: 4 })`.
 *
 * Dictionaries: src/i18n/{ms,zh,ta}.ts. The glossary for insurance terms is in src/i18n/glossary.md.
 * `src/i18n/i18n.test.ts` checks every `t("…")` in the app has all three translations and that
 * placeholders match.
 *
 * The language is a DEVICE setting (chosen on the Welcome page, before any account is open), kept
 * in localStorage. Learn's video-edition language follows it (see `syncLessonLanguage`).
 */
export type Lang = "en" | "ms" | "zh" | "ta";
export const LANGS: Lang[] = ["en", "ms", "zh", "ta"];

export const languageNames: Record<Lang, { native: string; english: string; htmlLang: string }> = {
  en: { native: "English", english: "English", htmlLang: "en-MY" },
  ms: { native: "Bahasa Melayu", english: "Malay", htmlLang: "ms-MY" },
  zh: { native: "中文", english: "Chinese (Simplified)", htmlLang: "zh-Hans-MY" },
  ta: { native: "தமிழ்", english: "Tamil", htmlLang: "ta-MY" },
};

/**
 * Dictionaries load on demand (one small chunk per language), so English users download none of
 * them. main.tsx waits for the saved language before the first render; switching loads it first.
 */
const dictionaries: Partial<Record<Exclude<Lang, "en">, Record<string, string>>> = {};
const loaders: Record<Exclude<Lang, "en">, () => Promise<Record<string, string>>> = {
  ms: () => import("./ms.ts").then((m) => m.ms),
  zh: () => import("./zh.ts").then((m) => ({ ...m.zh, ...m.zhContent })),
  ta: () => import("./ta.ts").then((m) => m.ta),
};

export async function ensureDictionary(lang: Lang): Promise<void> {
  if (lang === "en" || dictionaries[lang]) return;
  try {
    dictionaries[lang] = await loaders[lang]();
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error(`Unable to load the ${languageNames[lang].english} translation dictionary.`, error);
    }
  }
}

export const LANG_KEY = "ge-language-v1";

const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as string[]).includes(v);

function readStored(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return isLang(v) ? v : "en";
  } catch {
    return "en";
  }
}

/** `?lang=en` forces a language for this page only (the Presentation's phone stays in English). */
const forced = (() => {
  try {
    const v = new URLSearchParams(window.location.search).get("lang");
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
})();

let current: Lang = typeof window !== "undefined" ? forced ?? readStored() : "en";
const listeners = new Set<() => void>();
const warnedMissing = new Set<string>();

function applyDocumentLang(lang: Lang) {
  if (typeof document !== "undefined") document.documentElement.lang = languageNames[lang].htmlLang;
}
applyDocumentLang(current);

export const getLang = () => current;

export async function setLang(lang: Lang) {
  if (!isLang(lang) || lang === current) return;
  await ensureDictionary(lang);
  current = lang;
  try {
    if (!forced) localStorage.setItem(LANG_KEY, lang);
  } catch {
    /* storage unavailable: the choice lasts for this visit */
  }
  applyDocumentLang(lang);
  listeners.forEach((l) => l());
}

export const subscribeLang = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

// Another tab changed the language: follow it.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (!forced && e.key === LANG_KEY && isLang(e.newValue) && e.newValue !== current) {
      const next = e.newValue;
      void ensureDictionary(next).then(() => {
        current = next;
        applyDocumentLang(current);
        listeners.forEach((l) => l());
      });
    }
  });
}

/** Translate English source text into `lang` (default: the current language). */
export function translate(text: string, vars?: Record<string, string | number>, lang: Lang = current): string {
  const translated = lang === "en" ? text : dictionaries[lang]?.[text];
  if (lang !== "en" && translated === undefined && import.meta.env.DEV) {
    const warningKey = `${lang}:${text}`;
    if (!warnedMissing.has(warningKey)) {
      warnedMissing.add(warningKey);
      console.warn(`Missing ${languageNames[lang].english} translation: "${text}"`);
    }
  }
  const raw = translated ?? text;
  return vars ? raw.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : raw;
}

/** For non-React code and module constants rendered later. */
export const t = (text: string, vars?: Record<string, string | number>) => translate(text, vars);

/** Re-renders the component when the language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getLang);
}

/** `const t = useT();` inside components. */
export function useT() {
  const lang = useLang();
  return (text: string, vars?: Record<string, string | number>) => translate(text, vars, lang);
}

/** Translate every message in a field-error map (validation runs in English). */
export function translateErrors(e: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(e).map(([k, v]) => [k, translate(v)]));
}
