import type {
  Engine2AmountOutput,
  Engine2PublicRequest,
  Engine2StageName,
  Engine2Success,
} from "../../calculation-engine/engine-2.ts";

interface StageDetails {
  title: string;
  explanation: string;
}

type Translate = (text: string, vars?: Record<string, string | number>) => string;

const interpolateEnglish: Translate = (text, vars) =>
  text.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
    vars?.[key] === undefined ? placeholder : String(vars[key]),
  );

export const medicalClaimStageDetails: Record<Engine2StageName, StageDetails> = {
  waiting_period_exclusion_gate: {
    title: "Waiting-period / exclusion gate",
    explanation:
      "Applies the selected hypothetical gate. It does not confirm a real policy waiting period, exclusion, or coverage decision.",
  },
  non_eligible_charges: {
    title: "Non-eligible charges",
    explanation:
      "Uses the selected charge-line eligibility assumptions. On the gated path, these labels are trace information and this stage is skipped.",
  },
  room_and_board_sub_limits: {
    title: "Room & Board and sub-limits",
    explanation:
      "Reports the supported Room & Board and sub-limit handling. Modeled Room & Board and non-empty sub-limits are outside this prototype.",
  },
  room_upgrade_proration: {
    title: "Room-upgrade adjustment",
    explanation:
      "Uses the supported room-upgrade setting; this prototype does not model Room & Board charges or benefits.",
  },
  employer_coordination: {
    title: "Employer coordination",
    explanation:
      "Applies the hypothetical non-gated employer coordination input. A gated scenario uses its separate employer input and skips this stage.",
  },
  patient_cost_sharing: {
    title: "Patient cost sharing",
    explanation:
      "Applies the selected hypothetical deductible, cost-share, and waiver configuration. This stage is skipped on a gated path.",
  },
  current_claim_limits: {
    title: "Current-claim limits",
    explanation:
      "Applies explicit limits to this claim's personal-insurer output. It does not update a persistent annual or lifetime balance.",
  },
};

export interface MedicalClaimStagePresentation {
  number: number;
  stage: Engine2StageName;
  title: string;
  status: "CALCULATED" | "APPLIED" | "SKIPPED_GATE";
  explanation: string;
  skippedBecauseGated: boolean;
  values: Record<string, string>;
}

export interface MedicalClaimPaymentPresentation {
  label: string;
  source: string;
  amount: Engine2AmountOutput;
}

export interface MedicalClaimBreakdownRow {
  id: string;
  type: "payer" | "patient" | "adjustment" | "unallocated";
  label: string;
  amount: Engine2AmountOutput;
  note: string;
}

export interface MedicalClaimInsight {
  title: string;
  explanation: string;
}

export interface MedicalClaimResultPresentation {
  resultStatus: Engine2Success["result_status"];
  isGated: boolean;
  grossBill: Engine2AmountOutput;
  patientPayable: Engine2AmountOutput;
  paymentRows: MedicalClaimBreakdownRow[];
  unallocatedAmount: Engine2AmountOutput;
  isReconciled: boolean;
  stages: MedicalClaimStagePresentation[];
  insights: MedicalClaimInsight[];
}

function gateLabel(gate: Engine2PublicRequest["inputs"]["coverage_gate"], t: Translate) {
  switch (gate) {
    case "APPLY_WAITING_PERIOD":
      return t("waiting-period gate");
    case "APPLY_EXCLUSION":
      return t("exclusion gate");
    case "PROCEED_WITHOUT_GATE_ASSUMPTION":
      return t("no gate assumption");
  }
}

function costSharingInsight(request: Engine2PublicRequest, t: Translate) {
  if (
    request.inputs.employer_coordination.path !== "NON_GATED" ||
    !("share_components" in request.inputs) ||
    !request.inputs.share_components
  ) {
    return null;
  }

  const { cost_sharing_order: order, share_components: shares } = request.inputs;
  const activeShare = shares.co_payment ?? shares.co_insurance;
  if (!activeShare) return null;

  const orderLabel = t(order === "DEDUCTIBLE_FIRST" ? "deductible first" : "co-payment first");
  const shareLabel = t(shares.co_payment ? "co-payment" : "co-insurance");

  return {
    title: t("Cost-sharing selections"),
    explanation: t(
      "You selected {order} and a {share} rate of {rate}. Engine 2's returned deductible and patient-share amounts are shown in the calculation details.",
      { order: orderLabel, share: shareLabel, rate: activeShare.rate },
    ),
  };
}

export function buildMedicalClaimResultPresentation(
  result: Engine2Success,
  request: Engine2PublicRequest,
  t: Translate = interpolateEnglish,
): MedicalClaimResultPresentation {
  const { outputs } = result;
  const isGated = request.inputs.employer_coordination.path === "GATED";
  const employerIsExternal = outputs.employer_payment.kind === "EXTERNAL_EMPLOYER_PAYMENT";
  const gate = gateLabel(request.inputs.coverage_gate, t);
  const gateInsight: MedicalClaimInsight = isGated
    ? {
        title: t("Selected gate scenario"),
        explanation: t(
          "You selected a hypothetical {gate}. Engine 2 returned one external employer payment and marked the personal-policy stages as skipped. This does not confirm a real policy gate or coverage decision.",
          { gate },
        ),
      }
    : {
        title: t("Selected gate scenario"),
        explanation: t(
          "You selected no gate assumption. Engine 2 ran the personal-policy stages using your scenario inputs; this does not confirm coverage under any policy.",
        ),
      };
  const eligibilityInsight: MedicalClaimInsight = isGated
    ? {
        title: t("Eligibility labels"),
        explanation: t(
          "Charge-line eligibility labels are your scenario assumptions. On the gated path they are recorded for trace purposes; personal-policy stages are not run.",
        ),
      }
    : {
        title: t("Eligibility labels"),
        explanation: t(
          "Charge-line eligibility labels are your assumptions, not verified coverage. Under those assumptions, Engine 2 returned {amount} as non-eligible charges.",
          { amount: outputs.non_eligible_amount.display_myr },
        ),
      };
  const paymentInsight: MedicalClaimInsight = isGated
    ? {
        title: t("Payer and patient amounts"),
        explanation: t(
          "The external employer amount appears once as Employer payment. Engine 2 separately returned {insurerAmount} as personal-insurer payment and {patientAmount} as patient payable.",
          {
            insurerAmount: outputs.personal_insurer_payment.display_myr,
            patientAmount: outputs.patient_payable.display_myr,
          },
        ),
      }
    : {
        title: t("Payer and patient amounts"),
        explanation: t(
          "Employer coordination, personal-insurer payment, and patient payable are separate Engine 2 outputs. Waived amounts are nonpayer adjustments, not payments.",
        ),
      };

  const stages = outputs.stage_results.map((stage, index) => {
    const details = medicalClaimStageDetails[stage.stage];
    return {
      number: index + 1,
      stage: stage.stage,
      title: details.title,
      status: stage.status,
      explanation: details.explanation,
      skippedBecauseGated: stage.status === "SKIPPED_GATE",
      values: stage.values,
    };
  });
  const costSharing = costSharingInsight(request, t);
  const employerPayment: MedicalClaimPaymentPresentation = {
    label: t("Employer payment"),
    source: t(employerIsExternal ? "External employer payment" : "Employer coordination"),
    amount: outputs.employer_payment.amount,
  };
  const paymentRows: MedicalClaimBreakdownRow[] = [
    {
      id: "employer-payment",
      type: "payer",
      label: employerPayment.label,
      amount: employerPayment.amount,
      note: employerPayment.source,
    },
    {
      id: "personal-insurer-payment",
      type: "payer",
      label: t("Insurer payment"),
      amount: outputs.personal_insurer_payment,
      note: t("Personal-insurer amount returned by Engine 2"),
    },
    {
      id: "patient-payable",
      type: "patient",
      label: t("Patient payable"),
      amount: outputs.patient_payable,
      note: t("Patient amount returned by Engine 2"),
    },
  ];
  if (!isGated) {
    paymentRows.push(
      {
        id: "waived-copayment",
        type: "adjustment",
        label: t("Waived copayment"),
        amount: outputs.WAIVED_COPAYMENT,
        note: t("Nonpayer adjustment; not an insurer or employer payment"),
      },
      {
        id: "waived-deductible",
        type: "adjustment",
        label: t("Waived deductible"),
        amount: outputs.WAIVED_DEDUCTIBLE,
        note: t("Nonpayer adjustment; not an insurer or employer payment"),
      },
    );
  }
  paymentRows.push({
    id: "unallocated-amount",
    type: "unallocated",
    label: t("Unallocated amount"),
    amount: outputs.unallocated_amount,
    note: t("Settlement remainder returned by Engine 2"),
  });

  return {
    resultStatus: result.result_status,
    isGated,
    grossBill: outputs.gross_bill,
    patientPayable: outputs.patient_payable,
    paymentRows,
    unallocatedAmount: outputs.unallocated_amount,
    isReconciled: outputs.unallocated_amount.sen === "0",
    stages,
    insights: [
      gateInsight,
      eligibilityInsight,
      paymentInsight,
      ...(costSharing ? [costSharing] : []),
    ],
  };
}
