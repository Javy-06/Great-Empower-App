import type { ReactNode } from "react";
import { useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  ClipboardList,
  ExternalLink,
  FileSearch,
  FileText,
  HeartPulse,
  Hourglass,
  Info,
  KeyRound,
  Layers,
  MessagesSquare,
  ShieldCheck,
  Stethoscope,
  Store,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { AdviserSpot, ChecklistSpot } from "@/components/illustrations/Spots";
import { Container } from "@/components/layout/Editorial";
import { PageHero } from "@/components/layout/PageHero";
import { GeIcon } from "@/components/illustrations/GeIcons";
import { cn } from "@/lib/cn";
import { areaLabels, useProfile, type ProtectionArea } from "@/state/profile";
import { useApplications } from "@/state/application";
import { APPLY } from "./ApplyFlow";
import { firstIncompleteStep } from "@/data/application";
import { useStore } from "@/state/store";
import { findProtectionCategory } from "@/data/protection";
import { readinessChecklist } from "@/data/guides";
import { checklistStore } from "@/state/checklist";
import { adviserCallBack, areaToSlug, CHANNELS_CHECKED_ON } from "@/data/applyChannels";
import { protectAreas } from "./ProtectCheck";
import { ADVISER_PHOTO } from "./ProtectSections";
import { Logo } from "@/components/brand/Logo";
import { startAdviserRequest } from "./AdviserRequest";
import { useT, t as tx } from "@/i18n";
import { msg } from "@/i18n/msg";

/**
 * Protect → Get cover (`#app/protect/get-cover/…`): choose a kind of cover → understand it → get
 * ready → apply IN GREAT EMPOWER (`#app/protect/apply/…`, see ApplyFlow) or get an adviser's help.
 * The application stays in the app; there is no insurer API, so it is never "submitted".
 *
 *   get-cover                    pick a kind of cover
 *   get-cover/<area>             1 Understand  (optional simulator, skippable)
 *   get-cover/<area>/ready       2 Get ready   (shared readiness checklist)
 *   get-cover/<area>/how         3 Apply: start the in-app application, or adviser guidance
 *   get-cover/<area>/online      old link: forwards to the in-app application
 *   get-cover/<area>/adviser     adviser guidance (a separate assistance path)
 */
export const GET_COVER = "app/protect/get-cover";
const AREAS: ProtectionArea[] = ["medical", "critical", "life", "accident"];
type Step = "understand" | "ready" | "how" | "online" | "adviser";

const go = (hash: string) => {
  window.location.hash = hash;
  window.scrollTo({ top: 0 });
};

export function readGetCover(segments: string[]): { area?: ProtectionArea; step: Step } {
  const area = AREAS.find((a) => a === segments[0]);
  const s = segments[1];
  const step: Step = s === "ready" || s === "how" || s === "online" || s === "adviser" ? s : "understand";
  return { area, step };
}

export function GetCover({ segments }: { segments: string[] }) {
  const { area, step } = readGetCover(segments);
  if (!area) return <ChooseCover />;
  if (step === "online") return <ForwardToApply area={area} />;
  if (step === "adviser") return <AdviserHandoff area={area} />;
  return <CoverSteps area={area} step={step} />;
}

/** One line under every Get cover page: the independence notice, said once and plainly. */
function Independence() {
  const t = useT();
  return (
    <p className="mt-6 flex gap-2 rounded-2xl bg-gold-50 p-3 text-caption text-navy-950 ring-1 ring-gold-100">
      <Info size={16} className="mt-0.5 shrink-0 text-gold-700" aria-hidden />
      <span>
        {t("GREAT EMPOWER is independent and doesn't sell insurance. Applications you complete here stay on your device and aren't sent to an insurer yet, so they don't give you cover. Only an insurer or takaful operator can accept an application.")}
      </span>
    </p>
  );
}

/* =========================================================================== choose */

function ChooseCover() {
  const t = useT();
  const p = useProfile();
  const { byArea } = useApplications();
  const note = (a: ProtectionArea) =>
    byArea[a]?.status === "completed"
      ? msg("Application completed in the app")
      : byArea[a]
        ? msg("Application draft saved")
        : p.coverage[a] === "yes"
          ? msg("You said you have this")
          : p.coverage[a] === "no" && p.priorities.includes(a)
            ? msg("A priority with no cover yet")
            : null;
  return (
    <>
      <PageHero
        eyebrow="Protect · Get cover"
        title="Explore cover and how to apply."
        text="Pick a kind of cover. We'll explain it, help you get ready, then you can apply right here or get an adviser's help."
        image="/images/pexels/young-professional-savings-planning.webp"
        imagePosition="40% 30%"
        backLabel="Get cover"
        onBack={() => go("app/protect")}
        titleId="get-cover-title"
      />
      <Container className="relative -mt-5 max-w-[48rem]">
        <section aria-labelledby="choose-title" className="rounded-2xl bg-surface p-4 shadow-e2 ring-1 ring-ink/[0.06] sm:p-5">
          <h2 id="choose-title" className="font-brand text-[1.625rem] font-semibold text-navy-950">{t("Which kind of cover?")}</h2>
          <p className="text-body-sm text-ink-secondary">{t("You don't need all of them. Start with the one you're curious about.")}</p>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {AREAS.map((a) => {
              const c = findProtectionCategory(areaToSlug[a])!;
              const meta = protectAreas.find((x) => x.key === a)!;
              const n = note(a);
              return (
                <li key={a}>
                  <button
                    type="button"
                    onClick={() => go(`${GET_COVER}/${a}`)}
                    className="group flex h-full w-full items-center gap-3 rounded-2xl bg-sunken/60 p-3.5 text-left ring-1 ring-ink/[0.06] transition-shadow hover:shadow-e1"
                  >
                    <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-white">
                      <GeIcon name={c.iconName} size={22} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-body font-semibold text-navy-950">{t(areaLabels[a])}</span>
                      <span className="block text-caption text-ink-secondary">{t(meta.hint)}</span>
                      {n && <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-navy-800 ring-1 ring-ink/10">{t(n)}</span>}
                    </span>
                    <ArrowRight size={18} className="shrink-0 text-crimson-600 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-caption text-ink-muted">
            {t("Not sure what any of these mean?")}{" "}
            <a href="#app/learn/protection" className="font-semibold text-navy-800 underline underline-offset-2">{t("See how protection works")}</a>.
          </p>
        </section>
        <Independence />
      </Container>
    </>
  );
}

/* =========================================================================== 3 steps */

const STEPS: Array<{ key: "understand" | "ready" | "how"; label: string; short: string }> = [
  { key: "understand", label: msg("Understand"), short: msg("Basics") },
  { key: "ready", label: msg("Get ready"), short: msg("Ready") },
  { key: "how", label: msg("Apply"), short: msg("Apply") },
];
const stepHash = (area: ProtectionArea, s: "understand" | "ready" | "how") => `${GET_COVER}/${area}${s === "understand" ? "" : `/${s}`}`;

function CoverSteps({ area, step }: { area: ProtectionArea; step: "understand" | "ready" | "how" }) {
  const t = useT();
  const c = findProtectionCategory(areaToSlug[area])!;
  const i = STEPS.findIndex((s) => s.key === step);
  return (
    <>
      <PageHero
        eyebrow={`Get cover · ${areaLabels[area]}`}
        title={c.purpose}
        text={c.short}
        image={c.photo.src}
        imagePosition={c.photo.position}
        backLabel={areaLabels[area]}
        onBack={() => go(i === 0 ? GET_COVER : stepHash(area, STEPS[i - 1].key))}
        titleId="cover-step-title"
      />
      <Container className="relative -mt-5 max-w-[44rem]">
        <nav aria-label={t("Get cover steps")}>
          <ol className="flex items-center justify-between gap-1 rounded-full bg-surface p-1.5 shadow-e2 ring-1 ring-ink/[0.06]">
            {STEPS.map((s, n) => {
              const active = n === i;
              const done = n < i;
              return (
                <li key={s.key} className="min-w-0 flex-1">
                  <a
                    href={`#${stepHash(area, s.key)}`}
                    aria-current={active ? "step" : undefined}
                    className={cn(
                      "flex h-11 w-full items-center justify-center gap-1.5 rounded-full px-1 text-[12px] font-bold uppercase tracking-[0.03em] sm:text-caption",
                      active ? "bg-crimson-50 text-crimson-600" : "text-navy-900",
                    )}
                  >
                    <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[12px]", active ? "bg-crimson-600 text-white" : done ? "bg-navy-900 text-white" : "bg-sunken text-navy-900")}>
                      {done ? <Check size={13} aria-hidden /> : n + 1}
                    </span>
                    <span className="truncate sm:hidden">{t(s.short)}</span>
                    <span className="hidden truncate sm:inline">{t(s.label)}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
        {step === "understand" && <UnderstandStep area={area} />}
        {step === "ready" && <ReadyStep area={area} />}
        {step === "how" && <HowStep area={area} />}
        <Independence />
      </Container>
    </>
  );
}

function UnderstandStep({ area }: { area: ProtectionArea }) {
  const t = useT();
  const c = findProtectionCategory(areaToSlug[area])!;
  const myth = c.misunderstandings[0];
  return (
    <div className="pt-5">
      <p className="text-body text-ink">{c.summary}</p>
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        <section aria-labelledby="may-help" className="rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.08]">
          <h2 id="may-help" className="flex items-center gap-2 text-body font-semibold text-teal-800"><Check size={18} aria-hidden /> {t("May help with")}</h2>
          <ul className="mt-2 grid gap-1.5 text-body-sm text-navy-950">
            {c.mayHelpTitles.slice(0, 4).map((m) => <li key={m}>{tx(m)}</li>)}
          </ul>
        </section>
        <section aria-labelledby="not-auto" className="rounded-2xl bg-crimson-50/70 p-4 ring-1 ring-crimson-100">
          <h2 id="not-auto" className="flex items-center gap-2 text-body font-semibold text-crimson-700"><X size={18} aria-hidden /> {t("Doesn't automatically cover")}</h2>
          <ul className="mt-2 grid gap-1.5 text-body-sm text-navy-950">
            {c.notAutomatic.slice(0, 3).map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      </div>
      {myth && (
        <p className="mt-3 rounded-2xl bg-navy-50 p-4 text-body-sm text-navy-950">
          <span className="font-semibold">{t("Common mix-up:")} </span>{myth.myth.replace(/[“”]/g, "")} <span className="text-ink-secondary">{myth.reality}</span>
        </p>
      )}
      <a href={`#app/learn/protection/${c.slug}`} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-navy-800 underline underline-offset-2">
        {tx("Read the full guide to {purpose}", { purpose: tx(c.purpose).toLowerCase() })}
      </a>

      {c.scenario && (
        <section aria-labelledby="optional-tool" className="mt-4 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.08]">
          <p className="text-overline uppercase tracking-[0.14em] text-teal-700">{t("Optional")}</p>
          <h2 id="optional-tool" className="mt-0.5 text-body font-semibold text-navy-950">{t("Try it with numbers first")}</h2>
          <p className="text-body-sm text-ink-secondary">{c.scenario.text}</p>
          <button type="button" onClick={() => go(c.scenario!.href)} className="mt-2 inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-crimson-600">
            {c.scenario.label} <ArrowRight size={15} aria-hidden />
          </button>
        </section>
      )}

      <StepNav next={{ label: t(c.scenario ? "Skip and continue" : "Continue"), to: stepHash(area, "ready") }} />
    </div>
  );
}

function ReadyStep({ area }: { area: ProtectionArea }) {
  const t = useT();
  const { done } = useStore(checklistStore);
  const toggle = (id: string) => checklistStore.set({ done: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] });
  return (
    <div className="pt-5">
      <div className="flex items-center gap-3">
        <ChecklistSpot className="w-16 shrink-0" />
        <div>
          <h2 className="font-brand text-[1.625rem] font-semibold leading-tight text-navy-950">{t("Before you apply")}</h2>
          <p className="text-body-sm text-ink-secondary">{t("Tick what's true. Optional, and shared with Guide.")}</p>
        </div>
      </div>
      <ul className="mt-3 grid gap-2">
        {readinessChecklist.map((item) => {
          const checked = done.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => toggle(item.id)}
                className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-surface px-4 py-2 text-left ring-1 ring-ink/[0.08]"
              >
                <span className={cn("inline-flex size-6 shrink-0 items-center justify-center rounded-md ring-2", checked ? "bg-teal-600 text-white ring-teal-600" : "ring-ink/25")}>
                  {checked && <Check size={15} aria-hidden />}
                </span>
                <span className={cn("text-body-sm", checked ? "text-success-700" : "text-navy-950")}>{item.label}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <section aria-labelledby="always" className="mt-5">
        <h2 id="always" className="text-body font-semibold text-navy-950">{t("Three things that always matter")}</h2>
        <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          <Tile icon={FileSearch}>{msg("Read the PDS: benefits, limits, exclusions and costs.")}</Tile>
          <Tile icon={ShieldCheck}>{msg("Answer health questions honestly, or a claim can be refused.")}</Tile>
          <Tile icon={Hourglass}>{msg("Free-look period: usually 15 days to cancel a new policy.")}</Tile>
        </ul>
      </section>
      <StepNav back={stepHash(area, "understand")} next={{ label: t("Continue to apply"), to: stepHash(area, "how") }} />
    </div>
  );
}

function HowStep({ area }: { area: ProtectionArea }) {
  const t = useT();
  const app = useApplications().byArea[area];
  const cta = t(app?.status === "completed" ? "View your application" : app ? "Continue your application" : "Start your application");
  return (
    <div className="pt-5">
      <h2 className="font-brand text-[1.625rem] font-semibold text-navy-950">{t("Ready to apply?")}</h2>
      <p className="text-body-sm text-ink-secondary">{t("Apply here in GREAT EMPOWER, step by step. If you'd like someone to talk it through first, an adviser can help.")}</p>
      <section aria-label={t("Apply in GREAT EMPOWER")} className="mt-3 rounded-2xl bg-navy-950 p-5 text-white shadow-e2">
        <Logo tone="white" size="sm" />
        <h3 className="mt-3 font-brand text-[1.625rem] font-semibold leading-tight">{t("Apply in GREAT EMPOWER")}</h3>
        <p className="mt-1 text-body-sm text-white/80">{t("Fill in your application here. It takes about five minutes.")}</p>
        <ol className="mt-4 grid grid-cols-4 gap-1 text-center" aria-label={t("The four steps")}>
          {[
            { icon: UserRound, label: msg("Your details") },
            { icon: ShieldCheck, label: msg("Your cover") },
            { icon: HeartPulse, label: msg("Health") },
            { icon: ClipboardList, label: msg("Review") },
          ].map((st, i) => (
            <li key={st.label} className="relative flex flex-col items-center gap-1.5">
              {i < 3 && <span className="absolute left-[calc(50%+1.25rem)] right-[calc(-50%+1.25rem)] top-5 h-px bg-white/30" aria-hidden />}
              <span className="inline-flex size-10 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/25"><st.icon size={18} aria-hidden /></span>
              <span className="text-[12px] font-semibold leading-tight text-white/90">{i + 1}. {t(st.label)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-caption text-white/75">{t("Saved on this device as you go · You review every answer · Not sent to an insurer yet")}</p>
        <button type="button" onClick={() => go(`${APPLY}/${area}/${!app ? "details" : app.status === "completed" ? "done" : firstIncompleteStep(app)}`)} className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-crimson-600 text-body-sm font-bold text-white hover:bg-crimson-700 sm:w-auto sm:px-6">
          {cta} <ArrowRight size={16} aria-hidden />
        </button>
      </section>
      <section aria-labelledby="talk-adviser" className="mt-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.1]">
        <button type="button" onClick={() => startAdviserRequest(area)} className="group flex w-full items-center gap-3 text-left">
          <img src={ADVISER_PHOTO.src} alt="" width={64} height={64} loading="lazy" decoding="async" className="size-16 shrink-0 rounded-xl object-cover object-[71%_22%]" />
          <span className="min-w-0 flex-1">
            <span id="talk-adviser" className="block text-body font-semibold text-navy-950">{t("Want help first? Talk to an adviser")}</span>
            <span className="block text-body-sm text-ink-secondary">{t("Prepare a short request for a licensed adviser. Under 18? A parent or guardian joins in.")}</span>
            <span className="mt-1 inline-flex items-center gap-1 text-body-sm font-semibold text-crimson-600">
              {t("Request an adviser")} <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </span>
        </button>
        <a href={`#${GET_COVER}/${area}/adviser`} className="mt-2 inline-flex min-h-11 items-center gap-1.5 border-t border-ink/10 pt-2 text-body-sm font-semibold text-navy-800 underline underline-offset-2 sm:w-full">
          {t("Or read: what to ask an adviser")}
        </a>
      </section>
      <p className="mt-3 text-caption text-ink-muted">{t("Have cover through work? Check your employer's scheme first; group cover usually ends when you leave the job.")}</p>
      <StepNav back={stepHash(area, "ready")} />
    </div>
  );
}

/** Old `…/online` links (the earlier external-website route) open the in-app application instead. */
function ForwardToApply({ area }: { area: ProtectionArea }) {
  useEffect(() => {
    window.location.replace(`#${APPLY}/${area}/details`);
  }, [area]);
  return null;
}

function StepNav({ back, next }: { back?: string; next?: { label: string; to: string } }) {
  const t = useT();
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      {next && (
        <button type="button" onClick={() => go(next.to)} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-crimson-600 px-5 text-body-sm font-bold text-white hover:bg-crimson-700 sm:flex-none">
          {next.label} <ArrowRight size={16} aria-hidden />
        </button>
      )}
      {back && (
        <button type="button" onClick={() => go(back)} className="inline-flex h-12 items-center gap-2 rounded-full px-4 text-body-sm font-semibold text-navy-900 ring-1 ring-ink/15">
          <ArrowLeft size={16} aria-hidden /> {t("Back")}
        </button>
      )}
    </div>
  );
}

/* =========================================================================== handoffs */

function HandoffShell({ area, eyebrow, title, text, children }: { area: ProtectionArea; eyebrow: string; title: string; text: string; children: ReactNode }) {
  const t = useT();
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} text={text} backLabel="Apply" onBack={() => go(stepHash(area, "how"))} titleId="handoff-title" />
      <Container className="max-w-[44rem] pt-5">
        {children}
        <section aria-labelledby="after" className="mt-6 rounded-2xl bg-navy-950 p-5 text-white">
          <h2 id="after" className="font-brand text-[1.5rem] font-semibold leading-tight">{t("Got cover through an adviser?")}</h2>
          <p className="mt-1 text-body-sm text-white/75">{t("Once an insurer has accepted you, update your check so Protect shows it. It stays on this device.")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => go("app/protect/check")} className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-body-sm font-bold text-navy-950">
              {t("Update my check")} <ArrowRight size={16} aria-hidden />
            </button>
            <button type="button" onClick={() => go("app/protect")} className="inline-flex h-12 items-center rounded-full px-4 text-body-sm font-semibold text-white ring-1 ring-white/30">
              {t("Back to my protection")}
            </button>
          </div>
        </section>
        <Independence />
      </Container>
    </>
  );
}

function Block({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const t = useT();
  return (
    <section aria-labelledby={id} className="mt-5">
      <h2 id={id} className="font-brand text-[1.5rem] font-semibold leading-tight text-navy-950">{t(title)}</h2>
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** An official page outside GREAT EMPOWER: always says so, always a new tab, so the app stays where it was. */
function OfficialLink({ href, children }: { href: string; children: ReactNode }) {
  const t = useT();
  return (
    <a href={href} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold text-crimson-600 underline-offset-2 hover:underline">
      {children} <ExternalLink size={14} aria-hidden />
      <span className="sr-only"> {t("(leaves GREAT EMPOWER, opens in a new tab)")}</span>
    </a>
  );
}

/** A small icon tile: the shape of a list item without a paragraph. */
function Tile({ icon: Icon, children, tone = "bg-navy-50 text-navy-800" }: { icon: typeof Check; children: ReactNode; tone?: string }) {
  const t = useT();
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-surface p-3 ring-1 ring-ink/[0.07]">
      <span className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", tone)}><Icon size={19} aria-hidden /></span>
      <span className="text-body-sm font-medium text-navy-950">{typeof children === "string" ? t(children) : children}</span>
    </li>
  );
}

function AdviserHandoff({ area }: { area: ProtectionArea }) {
  const t = useT();
  const p = useProfile();
  const answered = protectAreas.filter((a) => p.coverage[a.key]);
  return (
    <HandoffShell
      area={area}
      eyebrow={`Adviser guidance · ${areaLabels[area]}`}
      title={t("Get guidance from an adviser.")}
      text={t("Guidance, not an application. A licensed adviser explains plans and helps you apply with an insurer.")}
    >
      <div className="flex items-center gap-4 rounded-2xl bg-navy-50 p-4">
        <AdviserSpot className="w-24 shrink-0 sm:w-28" />
        <p className="text-body-sm text-navy-950">
          <span className="block font-semibold">{t("Talk first, decide later.")}</span>
          GREAT EMPOWER doesn&apos;t arrange advisers. Use this page to prepare, then contact one through an official channel.
        </p>
      </div>
      <button type="button" onClick={() => startAdviserRequest(area)} className="mt-3 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-crimson-600 px-6 text-body-sm font-bold text-white hover:bg-crimson-700 sm:w-auto">
        Prepare an adviser request <ArrowRight size={16} aria-hidden />
      </button>

      <Block id="why-adviser" title={msg("When an adviser helps most")}>
        <ul className="grid gap-2 sm:grid-cols-2">
          <Tile icon={HeartPulse}>{msg("A health condition or a higher-risk job")}</Tile>
          <Tile icon={Layers}>{msg("More than one kind of cover")}</Tile>
          <Tile icon={Store}>{msg("Plans only sold through agents")}</Tile>
          <Tile icon={MessagesSquare}>{msg("You want terms explained first")}</Tile>
        </ul>
      </Block>

      <Block id="ask-adviser" title={msg("Questions to ask")}>
        <ol className="grid gap-2 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.07] sm:grid-cols-2 sm:gap-x-6">
          {[
            msg("What's covered, and what isn't?"),
            msg("Annual limit, deductible and co-payment?"),
            msg("Is there a waiting period?"),
            msg("Can the premium or contribution rise?"),
            msg("How do I make a claim?"),
            msg("Are you paid a commission for this plan?"),
          ].map((q, i) => (
            <li key={q} className="flex items-start gap-2.5 text-body-sm text-navy-950">
              <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[12px] font-bold text-white">{i + 1}</span>
              {t(q)}
            </li>
          ))}
        </ol>
      </Block>

      <Block id="prepare-adviser" title={msg("What to bring")}>
        <ul className="grid gap-2 sm:grid-cols-2">
          <Tile icon={FileText} tone="bg-teal-50 text-teal-800">{msg("Cover you already have (work, parents)")}</Tile>
          <Tile icon={Wallet} tone="bg-teal-50 text-teal-800">{msg("What you can spend each month")}</Tile>
          <Tile icon={Users} tone="bg-teal-50 text-teal-800">{msg("Who depends on your income")}</Tile>
          <Tile icon={Stethoscope} tone="bg-teal-50 text-teal-800">{msg("Your health history")}</Tile>
        </ul>
        {answered.length > 0 && (
          <div className="mt-3 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.08]">
            <p className="text-caption font-semibold uppercase tracking-[0.1em] text-ink-muted">{t("Your answers from your check")}</p>
            <ul className="mt-1.5 grid gap-1 text-body-sm text-navy-950">
              {answered.map((a) => (
                <li key={a.key}>{t(areaLabels[a.key])}: {t(p.coverage[a.key] === "yes" ? "I have this cover" : p.coverage[a.key] === "no" ? "I don't have this cover" : "Not sure")}</li>
              ))}
            </ul>
          </div>
        )}
      </Block>

      <Block id="check-adviser" title={msg("Stay safe")}>
        <ul className="grid gap-2">
          <Tile icon={BadgeCheck} tone="bg-gold-50 text-gold-700">{msg("Ask which insurer they represent and for their registration details, then confirm with that company.")}</Tile>
          <Tile icon={KeyRound} tone="bg-gold-50 text-gold-700">{msg("Never share passwords or one-time codes (OTPs).")}</Tile>
          <Tile icon={Hourglass} tone="bg-gold-50 text-gold-700">{msg("Take your time. Read the PDS before you sign.")}</Tile>
        </ul>
      </Block>

      <Block id="contact-adviser" title={msg("Reach an adviser officially")}>
        <p className="text-body-sm text-ink-secondary">{t("Use the insurer's own website or customer line. One example:")}</p>
        <div className="mt-2 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.08]">
          <h3 className="text-body font-semibold text-navy-950">{adviserCallBack.label}</h3>
          <ul className="mt-1 grid list-disc pl-5 marker:text-navy-300 gap-1 text-body-sm text-navy-950">
            {adviserCallBack.pageSays.map((s) => <li key={s}>{s}</li>)}
          </ul>
          <p className="mt-1 text-caption text-ink-muted">Checked {CHANNELS_CHECKED_ON}. GREAT EMPOWER isn&apos;t affiliated with Great Eastern and sends nothing for you.</p>
          <OfficialLink href={adviserCallBack.url}>{t("Open the official call-back page")}</OfficialLink>
        </div>
      </Block>

      <button type="button" onClick={() => go(`${APPLY}/${area}/details`)} className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-left text-body-sm font-semibold text-navy-800">
        {t("Prefer to fill it in yourself? Apply in GREAT EMPOWER")} <ArrowRight size={15} aria-hidden />
      </button>
    </HandoffShell>
  );
}
