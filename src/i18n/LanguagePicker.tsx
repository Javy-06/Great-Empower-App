import { Check, Languages } from "lucide-react";
import { cn } from "@/lib/cn";
import { LANGS, languageNames, setLang, useLang, useT, type Lang } from "./index";

/**
 * Choose the app language: four options by their native names (no flags: a language isn't a
 * country). A radio group: Tab reaches the selected option, arrow keys move and choose, and the
 * selected option is shown by colour AND a tick. Changing language never reloads or resets anything.
 */
export function LanguagePicker({ tone = "light", className, compact }: { tone?: "light" | "dark"; className?: string; compact?: boolean }) {
  const lang = useLang();
  const t = useT();
  const dark = tone === "dark";
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const next = LANGS[(i + d + LANGS.length) % LANGS.length];
    setLang(next);
    (e.currentTarget.parentElement?.querySelector(`[data-lang="${next}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div className={className}>
      {!compact && (
        <p id="ge-language-label" className={cn("flex items-center gap-1.5 text-caption font-semibold uppercase tracking-[0.12em]", dark ? "text-white/85" : "text-ink-muted")}>
          <Languages size={15} aria-hidden /> {t("Choose your language")}
        </p>
      )}
      <div
        role="radiogroup"
        aria-label={compact ? t("Language") : undefined}
        aria-labelledby={compact ? undefined : "ge-language-label"}
        className={cn("mt-2 grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap", compact && "mt-0")}
      >
        {LANGS.map((l: Lang, i) => {
          const on = l === lang;
          return (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={on}
              data-lang={l}
              lang={languageNames[l].htmlLang}
              tabIndex={on ? 0 : -1}
              onClick={() => setLang(l)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-4 text-body-sm font-semibold transition-colors",
                on
                  ? dark
                    ? "bg-white text-navy-950"
                    : "bg-navy-900 text-white"
                  : dark
                    ? "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20"
                    : "bg-surface text-navy-900 ring-1 ring-ink/15 hover:ring-navy-300",
              )}
            >
              {on && <Check size={15} strokeWidth={2.5} aria-hidden />}
              {languageNames[l].native}
            </button>
          );
        })}
      </div>
    </div>
  );
}
