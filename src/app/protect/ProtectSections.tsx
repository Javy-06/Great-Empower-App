import { ArrowRight, ClipboardCheck, Scale, ShieldCheck, UserRound, Search } from "lucide-react";
import { useT, t as tx } from "@/i18n";
import { msg } from "@/i18n/msg";
import { LogoMark } from "@/components/brand/Logo";
import { Container } from "@/components/layout/Editorial";
import { protectionCategories } from "@/data/protection";
import { categoryIcons, categoryTones } from "@/app/protection/ProtectionHub";
import { cn } from "@/lib/cn";
import { startAdviserRequest } from "./AdviserRequest";

const go = (hash: string, top = false) => {
  window.location.hash = hash;
  if (top) window.scrollTo({ top: 0 });
};

/**
 * GREAT EMPOWER 2.0 journey, shown at the top of Protect:
 * Check → See gaps → Understand cover → Compare products → Get cover. Every step stays in Protect;
 * "Get cover" is a handoff to the insurer or a licensed adviser, never an application in the app.
 */
const steps = [
  { n: 1, label: msg("Check"), hint: msg("8 quick answers"), icon: ClipboardCheck, to: "app/protect/check" },
  { n: 2, label: msg("See gaps"), hint: msg("From your answers"), icon: Search, to: "#protect-gaps" },
  { n: 3, label: msg("Understand"), hint: msg("Five kinds of cover"), icon: ShieldCheck, to: "#protect-cover" },
  { n: 4, label: msg("Compare"), hint: msg("Verified products"), icon: Scale, to: "app/protect/products" },
  { n: 5, label: msg("Apply"), hint: msg("In the app"), icon: UserRound, to: "app/protect/get-cover" },
];

export function ProtectJourney() {
  const t = useT();
  return (
    <Container className="mt-6">
      <nav aria-label={t("Your protection journey")}>
        <ol className="-mx-5 flex snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 scrollbar-none sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
          {steps.map((s, i) => (
            <li key={s.n} className="relative w-[8.5rem] shrink-0 snap-start sm:w-auto">
              {i < steps.length - 1 && <span className="absolute left-[2.6rem] right-[-0.5rem] top-[1.6rem] hidden h-px bg-navy-200 sm:block" aria-hidden />}
              <button
                type="button"
                onClick={() => (s.to.startsWith("#") ? document.getElementById(s.to.slice(1))?.scrollIntoView({ behavior: "smooth" }) : go(s.to, true))}
                className="group relative flex w-full flex-col items-start gap-2 rounded-2xl p-2 text-left hover:bg-navy-50/60"
              >
                <span className="relative inline-flex size-10 items-center justify-center rounded-full bg-navy-900 text-white ring-4 ring-canvas">
                  <s.icon size={18} aria-hidden />
                  <span className="absolute -right-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-crimson-600 text-[12px] font-bold">{s.n}</span>
                </span>
                <span>
                  <span className="block text-body-sm font-semibold text-navy-950">{t(s.label)}</span>
                  <span className="block text-caption text-ink-muted">{t(s.hint)}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </Container>
  );
}

/** Photo: Mikhail Nilov / Pexels (see docs/visual-assets.md). A real photo, not one of the fictional demo advisors. */
export const ADVISER_PHOTO = { src: "/images/pexels/adviser-consultant-office.webp", alt: "A smiling consultant in a black blazer in a modern office." };

/**
 * Get cover: the FIRST section on Protect. Two ways in (apply in the app, or an adviser's help),
 * then one primary action into the Get cover flow.
 */
export function GetCoverSection() {
  const t = useT();
  return (
    <section aria-labelledby="protect-apply-title" id="protect-apply" className="scroll-mt-24 rounded-2xl bg-surface p-4 shadow-e2 ring-1 ring-ink/[0.06] sm:p-5">
      <h2 id="protect-apply-title" className="font-brand text-[1.75rem] font-semibold leading-tight text-navy-950">{t("Get cover")}</h2>
      <p className="mt-0.5 text-body-sm text-ink-secondary">{t("Understand a kind of cover, get ready, then apply in the app.")}</p>
      <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
        <li>
          <button
            type="button"
            onClick={() => go("app/protect/get-cover", true)}
            className="group flex h-full w-full items-center gap-3 rounded-2xl bg-sunken/60 p-3 text-left ring-1 ring-ink/[0.06] transition-shadow hover:shadow-e1 hover:ring-ink/15"
          >
            <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ring-ink/[0.08]">
              <LogoMark size={40} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm font-semibold text-navy-950">{t("Apply in GREAT EMPOWER")}</span>
              <span className="block text-caption text-ink-secondary">{t("Fill in your application here, step by step, and review it before you finish.")}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-crimson-600 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => startAdviserRequest()}
            className="group flex h-full w-full items-center gap-3 rounded-2xl bg-sunken/60 p-3 text-left ring-1 ring-ink/[0.06] transition-shadow hover:shadow-e1 hover:ring-ink/15"
          >
            <img src={ADVISER_PHOTO.src} alt="" width={56} height={56} loading="lazy" decoding="async" className="size-14 shrink-0 rounded-xl object-cover object-[71%_22%]" />
            <span className="min-w-0 flex-1">
              <span className="block text-body-sm font-semibold text-navy-950">{t("Talk to an adviser")}</span>
              <span className="block text-caption text-ink-secondary">{t("Want help first? Prepare a request for a licensed adviser. Under 18? A parent or guardian can join.")}</span>
            </span>
            <ArrowRight size={18} className="shrink-0 text-crimson-600 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </button>
        </li>
      </ul>
      <button
        type="button"
        onClick={() => go("app/protect/get-cover", true)}
        className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-crimson-600 text-body-sm font-bold text-white hover:bg-crimson-700 sm:w-auto sm:px-6"
      >
        {t("Explore cover options")} <ArrowRight size={16} aria-hidden />
      </button>
      <p className="mt-2 text-caption text-ink-muted">
        {t("GREAT EMPOWER is independent and doesn't sell insurance. Applications completed here stay on your device and aren't sent to an insurer yet, so they don't give you cover.")}
      </p>
    </section>
  );
}

/** Understand → Compare → Apply: the five kinds of cover, the product explorer and how people get cover. */
export function ExploreCover() {
  const t = useT();
  return (
    <>
      <Container className="mt-9 scroll-mt-24" id="protect-cover">
        <h2 className="font-brand text-[1.875rem] font-semibold leading-tight text-navy-950">{t("Five kinds of cover")}</h2>
        <p className="mt-0.5 text-body-sm text-ink-secondary">{t("What each one does — and doesn't.")}</p>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
          {protectionCategories.map((c) => {
            const Icon = categoryIcons[c.slug];
            return (
              <li key={c.slug} className="last:col-span-2 sm:last:col-span-1">
                <button
                  type="button"
                  onClick={() => go(`app/learn/protection/${c.slug}`)}
                  className="group flex h-full w-full flex-col gap-3 rounded-2xl bg-surface p-3.5 text-left ring-1 ring-ink/[0.08] transition-shadow hover:shadow-e2"
                >
                  <span className={cn("inline-flex size-11 items-center justify-center rounded-xl", categoryTones[c.slug])}>
                    <Icon size={22} aria-hidden />
                  </span>
                  <span>
                    <span className="block text-body-sm font-semibold leading-snug text-navy-950">{t(c.purpose)}</span>
                    <span className="mt-0.5 block text-caption text-ink-muted">{tx(c.event)}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Container>

      <Container className="mt-9">
        <button
          type="button"
          onClick={() => go("app/protect/products", true)}
          className="group relative flex w-full items-center gap-4 overflow-hidden rounded-[1.25rem] bg-navy-950 p-5 text-left text-white shadow-e2 sm:p-6"
        >
          <span className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-teal-600/25" aria-hidden />
          <span className="relative inline-flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/10"><Scale size={24} aria-hidden /></span>
          <span className="relative min-w-0 flex-1">
            <span className="block font-brand text-[1.5rem] font-semibold leading-tight">{t("Explore and compare products")}</span>
            <span className="mt-0.5 block text-body-sm text-white/80">{t("8 products with facts verified in official documents. Side by side — no rankings or prices.")}</span>
          </span>
          <ArrowRight size={20} className="relative shrink-0 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </button>
      </Container>

    </>
  );
}
