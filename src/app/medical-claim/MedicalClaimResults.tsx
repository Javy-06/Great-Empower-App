import { CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type {
  Engine2AmountOutput,
  Engine2PublicRequest,
  Engine2Success,
} from "../../calculation-engine/engine-2.ts";
import { buildMedicalClaimResultPresentation, type MedicalClaimBreakdownRow } from "./medicalClaimResultPresentation";
import { useT } from "@/i18n";

const segmentTone: Record<string, { bar: string; dot: string }> = {
  "employer-payment": { bar: "bg-gold-500", dot: "bg-gold-500" },
  "personal-insurer-payment": { bar: "bg-teal-600", dot: "bg-teal-600" },
  "patient-payable": { bar: "bg-crimson-600", dot: "bg-crimson-600" },
  "unallocated-amount": { bar: "bg-[repeating-linear-gradient(135deg,var(--color-sunken)_0_6px,var(--color-line-strong)_6px_8px)]", dot: "bg-line-strong" },
};

/**
 * "Who pays" at a glance: one bar, one segment per payer row Engine 2 returned. Display only: each
 * width is that row's share of the gross bill (both Engine 2 values); no total is recomputed, and
 * waivers (non-payer adjustments) are not drawn as payments.
 */
function WhoPaysBar({ rows, gross }: { rows: MedicalClaimBreakdownRow[]; gross: Engine2AmountOutput }) {
  const t = useT();
  const total = Number(gross.sen);
  const parts = rows.filter((r) => r.type !== "adjustment" && Number(r.amount.sen) > 0 && segmentTone[r.id]);
  if (!total || !parts.length) return null;
  const label = parts.map((r) => `${t(r.label)} ${r.amount.display_myr}`).join(", ");
  return (
    <figure className="rounded-3xl bg-surface p-4 ring-1 ring-ink/[0.08] sm:p-5" aria-label={t("Who pays: {label}", { label })} data-testid="medical-claim-who-pays">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-subheading text-ink">{t("Who pays")}</span>
        <span className="text-caption text-ink-muted">{t("Share of the {amount} bill", { amount: gross.display_myr })}</span>
      </figcaption>
      <div className="mt-3 flex h-6 overflow-hidden rounded-full bg-sunken" aria-hidden>
        {parts.map((r) => (
          <span key={r.id} className={segmentTone[r.id].bar} style={{ width: `${(Number(r.amount.sen) / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2" aria-hidden>
        {parts.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-3 rounded-xl bg-sunken/60 px-3 py-2 text-body-sm">
            <span className="flex min-w-0 items-center gap-2 text-ink-secondary">
              <span className={`size-3 shrink-0 rounded-full ${segmentTone[r.id].dot}`} />
              <span className="truncate">{t(r.label)}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-ink">
              {r.amount.display_myr} <span className="font-normal text-ink-muted">· {Math.round((Number(r.amount.sen) / total) * 100)}%</span>
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

function MoneyRow({
  label,
  amount,
  note,
  emphasis = false,
}: {
  label: string;
  amount: Engine2AmountOutput | null;
  note?: string;
  emphasis?: boolean;
}) {
  const t = useT();
  return (
    <div className="grid min-w-0 gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline sm:gap-4">
      {/* dt and dd are direct children of the row (valid <dl> grouping); the note is part of the term. */}
      <dt className={`min-w-0 ${emphasis ? "font-semibold text-ink" : "text-body-sm font-medium text-ink"}`}>
        {t(label)}
        {note && <span className="block text-caption font-normal text-ink-muted">{t(note)}</span>}
      </dt>
      <dd
        className={`min-w-0 break-words tabular-nums text-ink ${emphasis ? "text-body font-bold" : "text-body-sm font-semibold"}`}
        data-sen={amount?.sen}
      >
        {amount?.display_myr ?? t("Not calculated for this scenario")}
      </dd>
    </div>
  );
}

function senAsDisplay(sen: string) {
  const padded = sen.padStart(3, "0");
  return `RM${padded.slice(0, -2)}.${padded.slice(-2)}`;
}

function LimitDetail({ success }: { success: Engine2Success }) {
  const t = useT();
  const limit = success.outputs.limit;
  if (!limit) {
    return <p className="text-body-sm text-ink-secondary">{t("Not calculated for this scenario.")}</p>;
  }

  const describeLimit = (label: string, value: (typeof limit)["annual"]) => (
    <li key={label} className="grid gap-1 text-body-sm sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4">
      <span className="text-ink-secondary">{t(label)}</span>
      <span className="break-words font-medium text-ink">
        {value.status === "NO_LIMIT" ? t("No limit assumed") : senAsDisplay(value.remaining_sen)}
      </span>
    </li>
  );

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {describeLimit("Annual remaining limit", limit.annual)}
        {describeLimit("Lifetime remaining limit", limit.lifetime)}
      </ul>
      <p className="border-t border-line pt-2 text-body-sm text-ink-secondary">
        {t("Effective limit:")}{" "}
        <span className="break-words font-medium text-ink">
          {limit.effective_limit_status === "UNBOUNDED"
            ? t("Unbounded under the selected assumptions")
            : limit.effective_limit_sen === null
              ? t("Not available from Engine 2")
              : senAsDisplay(limit.effective_limit_sen)}
        </span>
      </p>
      <p className="text-body-sm text-ink-secondary">
        {t("Applied to this claim:")}{" "}
        <span className="break-words font-medium text-ink">{senAsDisplay(limit.applied_sen)}</span>
      </p>
    </div>
  );
}

export function MedicalClaimResults({
  result,
  request,
}: {
  result: Engine2Success;
  request: Engine2PublicRequest;
}) {
  const t = useT();
  const presentation = buildMedicalClaimResultPresentation(result, request, t);
  const { outputs } = result;
  const statusLabel =
    presentation.resultStatus === "CALCULATED_EDUCATIONAL"
      ? t("Calculated educationally")
      : presentation.resultStatus;

  return (
    <div className="space-y-6" data-testid="medical-claim-calculation-success">
      <section aria-labelledby="medical-claim-result-heading">
        <Card
          variant="navy"
          padding="lg"
          radius="3xl"
          className="border-navy-800 bg-navy-900"
          data-testid="medical-claim-result-summary"
        >
          <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(14rem,0.7fr)] lg:items-center lg:gap-8">
            <div className="min-w-0">
              <Badge tone="teal" variant="solid" icon={CheckCircle2}>
                {t("Calculated educationally")}
              </Badge>
              <h3 id="medical-claim-result-heading" className="mt-4 text-subheading text-white">
                {t("Patient payable")}
              </h3>
              <p
                className="mt-1 break-words text-3xl font-bold leading-tight tabular-nums text-white sm:text-4xl md:text-5xl"
                data-sen={presentation.patientPayable.sen}
              >
                {presentation.patientPayable.display_myr}
              </p>
              <p className="mt-3 max-w-2xl text-body-sm leading-6 text-white/85">
                {t(
                  "This is the patient-payable amount returned by Engine 2 for your selected scenario. It is illustrative, not a guaranteed benefit or insurer decision.",
                )}
              </p>
            </div>
            <div className="min-w-0 rounded-2xl border border-white/15 bg-white/10 p-4 sm:p-5">
              <p className="text-caption font-semibold uppercase tracking-wide text-white/75">
                {t("Gross medical bill")}
              </p>
              <p
                className="mt-2 break-words text-numeric tabular-nums text-white"
                data-sen={presentation.grossBill.sen}
              >
                {presentation.grossBill.display_myr}
              </p>
              <div className="mt-4 border-t border-white/15 pt-3">
                <p className="text-caption text-white/75">{t("Calculation status")}</p>
                <p
                  className="mt-1 text-body-sm font-semibold text-white"
                  aria-label={t("Calculation status: {status}", { status: statusLabel })}
                >
                  {statusLabel}
                </p>
              </div>
            </div>
          </div>
        </Card>
      </section>

      <WhoPaysBar rows={presentation.paymentRows} gross={presentation.grossBill} />

      <section aria-labelledby="payment-breakdown-heading">
        <div className="mb-3">
          <h3 id="payment-breakdown-heading" className="text-subheading text-ink">
            {t("Payment breakdown")}
          </h3>
          <p className="mt-1 text-body-sm text-ink-secondary">
            {t("Amounts below are returned by Engine 2; no totals are recomputed here.")}
          </p>
        </div>
        <Card variant="default" padding="md">
          <dl>
            {presentation.paymentRows.map((row) => (
              <MoneyRow
                key={row.id}
                label={row.label}
                amount={row.amount}
                note={
                  row.id === "employer-payment" && presentation.isGated
                    ? t("{source} · shown once as the Engine 2 employer payment", {
                        source: row.note,
                      })
                    : row.note
                }
                emphasis={row.type === "patient"}
              />
            ))}
          </dl>
          {presentation.isGated && (
            <p className="border-t border-line pt-3 text-caption text-ink-muted">
              {t("Waivers do not apply on this gated path.")}
            </p>
          )}
        </Card>
      </section>

      <section aria-labelledby="reconciliation-heading">
        <Card
          variant={presentation.isReconciled ? "muted" : "default"}
          padding="md"
          className={
            presentation.isReconciled
              ? "border-teal-200 bg-teal-50/60"
              : "border-warning-200 bg-warning-50"
          }
          data-testid="medical-claim-reconciliation"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 id="reconciliation-heading" className="text-subheading text-ink">
                {t("Bill reconciliation")}
              </h3>
              <p className="mt-1 max-w-3xl text-body-sm text-ink-secondary">
                {presentation.isReconciled
                  ? t("Engine 2 reports a reconciled settlement with no unallocated remainder. Waivers, when present, are nonpayer adjustments and are not counted as payments.")
                  : t("Engine 2 returned an unallocated remainder. The dashboard does not assign it to a payer or change any returned amount.")}
              </p>
            </div>
            <Badge tone={presentation.isReconciled ? "teal" : "warning"} dot>
              {t(presentation.isReconciled ? "Settlement reconciled" : "Unallocated remainder")}
            </Badge>
          </div>
        </Card>
      </section>

      <section aria-labelledby="educational-insights-heading">
        <div className="mb-3">
          <h3 id="educational-insights-heading" className="text-subheading text-ink">
            {t("What shaped this result")}
          </h3>
          <p className="mt-1 text-body-sm text-ink-secondary">
            {t("These notes reflect your request and Engine 2's returned values only.")}
          </p>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {presentation.insights.map((insight) => (
            <Card key=            {t(insight.title)} variant="default" padding="md">
              <h4 className="font-semibold text-ink">{insight.title}</h4>
              <p className="mt-1 text-body-sm leading-6 text-ink-secondary">
                {t(insight.explanation)}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="calculation-journey-heading">
        <div className="mb-3">
          <h3 id="calculation-journey-heading" className="text-subheading text-ink">
            {t("Seven-stage calculation journey")}
          </h3>
          <p className="mt-1 text-body-sm text-ink-secondary">
            {t("Stage order and statuses below come directly from Engine 2's trace.")}
          </p>
        </div>
        {presentation.isGated && (
          <p className="mb-3 rounded-xl border border-navy-200 bg-navy-50 p-3 text-body-sm leading-6 text-navy-900">
            {t(
              "This gated scenario skips personal-policy calculation stages. Each skipped stage is marked below and was not executed.",
            )}
          </p>
        )}
        <ol className="space-y-3">
          {presentation.stages.map((stage) => (
            <li
              key={stage.stage}
              className="grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] items-start gap-3"
              data-testid={`medical-claim-stage-${stage.number}`}
              data-stage-status={stage.status}
            >
              <span
                className="mt-4 flex size-8 items-center justify-center rounded-full bg-navy-50 text-body-sm font-semibold text-navy-900"
                aria-hidden="true"
              >
                {stage.number}
              </span>
              <Card variant="default" padding="md">
                <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
                  <h4 className="min-w-0 font-semibold text-ink">{t(stage.title)}</h4>
                  <Badge tone={stage.skippedBecauseGated ? "neutral" : "teal"}>
                    {t(
                      stage.status === "SKIPPED_GATE"
                        ? "Skipped"
                        : stage.status === "APPLIED"
                          ? "Applied"
                          : "Calculated",
                    )}
                  </Badge>
                </div>
                <p className="mt-2 text-body-sm leading-6 text-ink-secondary">
                  {t(stage.explanation)}
                </p>
                {stage.skippedBecauseGated && (
                  <p className="mt-2 text-body-sm font-medium text-navy-800">
                    {t("Skipped because the claim was gated; Engine 2 did not execute this stage.")}
                  </p>
                )}
                <details className="mt-3 rounded-lg bg-sunken/60 p-3">
                  <summary className="min-h-11 cursor-pointer py-2 text-body-sm font-medium text-navy-800">
                    {t("View returned stage values")}
                  </summary>
                  <dl className="mt-2 space-y-2">
                    {Object.entries(stage.values).map(([key, value]) => (
                      <div
                        key={key}
                        className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
                      >
                        <dt className="break-words text-caption text-ink-muted">{key}</dt>
                        <dd className="break-words font-mono text-caption text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </details>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      <details className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold text-ink">
          {t("Advanced calculation details")}
        </summary>
        <div className="mt-4 space-y-5">
          <section aria-labelledby="calculation-details-heading">
            <h4 id="calculation-details-heading" className="font-semibold text-ink">
              {t("Returned amounts and handling")}
            </h4>
            <dl className="mt-2">
              <MoneyRow label="Non-eligible charges" amount={outputs.non_eligible_amount} />
              <MoneyRow label="Eligible claim base" amount={outputs.eligible_claim_base} />
              <MoneyRow label="Employer coordination cap base" amount={outputs.employer_cap_base} />
              <MoneyRow
                label="User out-of-pocket before waivers"
                amount={outputs.user_out_of_pocket}
              />
              <MoneyRow label="Deductible applied" amount={outputs.deductible_applied} />
              <MoneyRow
                label={t("Patient cost share ({type})", {
                  type: t(
                    outputs.patient_cost_share.type === "CO_PAYMENT"
                      ? "co-payment"
                      : "co-insurance",
                  ),
                })}
                amount={outputs.patient_cost_share.amount}
              />
              <MoneyRow label="Limit shortfall" amount={outputs.limit_shortfall} />
              <MoneyRow label="Sub-limit excess" amount={outputs.sub_limit_excess} />
            </dl>
            <div className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
              <div>
                <p className="text-body-sm font-semibold text-ink">{t("Room & Board")}</p>
                <p className="mt-1 text-body-sm text-ink-secondary">
                  {outputs.room_and_board
                    ? t("{status}; amounts are not modeled.", {
                        status: t(
                          outputs.room_and_board.status === "NOT_MODELED"
                            ? "Not modeled"
                            : outputs.room_and_board.status,
                        ),
                      })
                    : t("Not calculated for this scenario.")}
                </p>
              </div>
              <div>
                <p className="text-body-sm font-semibold text-ink">{t("Room-upgrade mode")}</p>
                <p className="mt-1 break-words text-body-sm text-ink-secondary">
                  {outputs.room_upgrade
                    ? t("{mode} · penalty {amount}", {
                        mode: t(
                          outputs.room_upgrade.mode === "EXCESS_ONLY"
                            ? "Excess only"
                            : outputs.room_upgrade.mode,
                        ),
                        amount: outputs.room_upgrade.penalty.display_myr,
                      })
                    : t("Not calculated for this scenario.")}
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="limits-heading" className="border-t border-line pt-4">
            <h4 id="limits-heading" className="font-semibold text-ink">
              {t("Current-claim limits")}
            </h4>
            <div className="mt-3">
              <LimitDetail success={result} />
            </div>
            <p className="mt-3 text-caption leading-5 text-ink-muted">
              {t(
                "These values apply to this illustrative claim only; no persistent limit balance is calculated or updated.",
              )}
            </p>
          </section>

          <section aria-labelledby="configuration-heading" className="border-t border-line pt-4">
            <h4 id="configuration-heading" className="font-semibold text-ink">
              {t("Scenario configuration used")}
            </h4>
            <dl className="mt-2 space-y-2">
              {Object.entries(result.selected_configuration).map(([key, value]) => (
                <div
                  key={key}
                  className="grid min-w-0 gap-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-4"
                >
                  <dt className="break-words text-caption text-ink-muted">{key}</dt>
                  <dd className="break-words font-mono text-caption text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="formula-trace-heading" className="border-t border-line pt-4">
            <h4 id="formula-trace-heading" className="font-semibold text-ink">
              {t("Full Engine 2 formula trace")}
            </h4>
            <ol className="mt-3 space-y-3">
              {result.formula_trace.map((trace, index) => (
                <li
                  key={`${trace.formula_id}-${index}`}
                  className="min-w-0 rounded-xl bg-sunken/60 p-3"
                >
                  <p className="break-words font-semibold text-ink">{trace.formula_id}</p>
                  <p className="mt-1 text-caption text-ink-muted">{trace.stage}</p>
                  <code className="mt-2 block whitespace-pre-wrap break-words text-caption text-ink">
                    {trace.formula}
                  </code>
                  <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                    {(
                      [
                        [t("Inputs"), trace.inputs],
                        [t("Result"), trace.result],
                      ] as const
                    ).map(([label, values]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-caption font-semibold text-ink-secondary">{label}</dt>
                        <dd className="mt-1 space-y-1">
                          {Object.entries(values).map(([key, value]) => (
                            <p
                              key={key}
                              className="break-words font-mono text-caption text-ink-muted"
                            >
                              {key}: {value}
                            </p>
                          ))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          </section>

          {result.assumptions.length > 0 && (
            <section aria-labelledby="assumptions-heading" className="border-t border-line pt-4">
              <h4 id="assumptions-heading" className="font-semibold text-ink">
                {t("Assumptions recorded by Engine 2")}
              </h4>
              <ul className="mt-3 space-y-3">
                {result.assumptions.map((assumption) => (
                  <li key={assumption.assumption_id} className="text-body-sm">
                    <p className="break-words font-medium text-ink">
                      {assumption.assumption_id}: {assumption.value} {assumption.unit}
                    </p>
                    <p className="text-ink-secondary">{t(assumption.explanation)}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {result.warnings.length > 0 && (
            <section
              aria-labelledby="warnings-heading"
              className="rounded-xl border border-warning-200 bg-warning-50 p-4"
            >
              <h4 id="warnings-heading" className="font-semibold text-ink">
                {t("Prototype limitations for this result")}
              </h4>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-ink-secondary">
                {result.warnings.map((warning, index) => (
                  <li key={`${index}-${warning}`}>{t(warning)}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </details>

      <Card variant="muted" padding="md" className="border-navy-200 bg-navy-50">
        <h3 className="font-semibold text-navy-900">{t("Educational limitation")}</h3>
        <p className="mt-1 text-body-sm leading-6 text-navy-900">{t(outputs.disclosure)}</p>
      </Card>
    </div>
  );
}
