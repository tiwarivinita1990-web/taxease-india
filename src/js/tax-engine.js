/**
 * TaxEase India — Deterministic Income Tax Engine for Tax Year 2026-27
 * (FY 2026-27: 1 April 2026 – 31 March 2027)
 * Governed by the Income-tax Act, 2025 & Finance Act, 2026 (Union Budget 2026).
 *
 * Pure ES module — safe for both browser execution and Node.js unit tests.
 */

export const TAX_YEAR_META = {
  taxYear: '2026-27',
  period: '1 Apr 2026 – 31 Mar 2027',
  act: 'Income-tax Act, 2025 (amended by Finance Act, 2026)',
  newRegimeStdDeduction: 75000,
  oldRegimeStdDeduction: 50000,
  newRegimeRebateLimit: 1200000,
  newRegimeRebateMax: 60000,
  oldRegimeRebateLimit: 500000,
  oldRegimeRebateMax: 12500,
  stcg111ARate: 0.20,
  ltcg112ARate: 0.125,
  ltcg112AExemption: 125000,
  cessRate: 0.04,
};

export const NEW_REGIME_SLABS = [
  { from: 0, to: 400000, rate: 0, label: 'Up to ₹4,00,000' },
  { from: 400000, to: 800000, rate: 0.05, label: '₹4,00,001 – ₹8,00,000' },
  { from: 800000, to: 1200000, rate: 0.10, label: '₹8,00,001 – ₹12,00,000' },
  { from: 1200000, to: 1600000, rate: 0.15, label: '₹12,00,001 – ₹16,00,000' },
  { from: 1600000, to: 2000000, rate: 0.20, label: '₹16,00,001 – ₹20,00,000' },
  { from: 2000000, to: 2400000, rate: 0.25, label: '₹20,00,001 – ₹24,00,000' },
  { from: 2400000, to: Infinity, rate: 0.30, label: 'Above ₹24,00,000' },
];

export function getOldRegimeSlabs(ageBracket = 'under60') {
  const basicExemption =
    ageBracket === 'superSenior' ? 500000 : ageBracket === 'senior' ? 300000 : 250000;

  if (ageBracket === 'superSenior') {
    return [
      { from: 0, to: 500000, rate: 0, label: 'Up to ₹5,00,000 (80+)' },
      { from: 500000, to: 1000000, rate: 0.20, label: '₹5,00,001 – ₹10,00,000' },
      { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10,00,000' },
    ];
  }

  return [
    {
      from: 0,
      to: basicExemption,
      rate: 0,
      label:
        ageBracket === 'senior'
          ? 'Up to ₹3,00,000 (60–79)'
          : 'Up to ₹2,50,000 (<60)',
    },
    {
      from: basicExemption,
      to: 500000,
      rate: 0.05,
      label:
        ageBracket === 'senior'
          ? '₹3,00,001 – ₹5,00,000'
          : '₹2,50,001 – ₹5,00,000',
    },
    { from: 500000, to: 1000000, rate: 0.20, label: '₹5,00,001 – ₹10,00,000' },
    { from: 1000000, to: Infinity, rate: 0.30, label: 'Above ₹10,00,000' },
  ];
}

export function clampNonNegative(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseSignedNumber(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n : 0;
}

export function formatINR(amount, { showDecimals = false, signed = false } = {}) {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(showDecimals ? abs : Math.round(abs));
  if (num < 0) return `-₹${formatted}`;
  if (signed && num > 0) return `+₹${formatted}`;
  return `₹${formatted}`;
}

export function computeSlabTax(taxableIncome, slabs) {
  const income = Math.max(0, taxableIncome);
  let totalTax = 0;
  const breakdown = [];

  for (const slab of slabs) {
    if (income <= slab.from) {
      breakdown.push({
        label: slab.label,
        rate: slab.rate,
        taxableInSlab: 0,
        tax: 0,
      });
      continue;
    }
    const upper = slab.to === Infinity ? income : Math.min(income, slab.to);
    const taxableInSlab = Math.max(0, upper - slab.from);
    const tax = taxableInSlab * slab.rate;
    totalTax += tax;
    breakdown.push({
      label: slab.label,
      rate: slab.rate,
      taxableInSlab,
      tax,
    });
  }

  return { totalTax, breakdown };
}

/**
 * Computes surcharge with 15% cap on special-rate capital gains (Sec 111A/112A / Sec 196/198)
 * and statutory marginal relief at ₹50L, ₹1Cr, ₹2Cr, and ₹5Cr thresholds.
 */
export function computeSurchargeWithMarginalRelief({
  regime,
  normalTaxable,
  stcgTaxable,
  ltcgTaxable,
  normalTaxAfterRebate,
  stcgTax,
  ltcgTax,
}) {
  const totalTaxableIncome = normalTaxable + stcgTaxable + ltcgTaxable;
  const totalBaseTax = normalTaxAfterRebate + stcgTax + ltcgTax;

  if (totalTaxableIncome <= 5000000 || totalBaseTax <= 0) {
    return {
      surcharge: 0,
      surchargeRateApplied: 0,
      marginalReliefOnSurcharge: 0,
    };
  }

  const getRatesForIncome = (income) => {
    if (income <= 5000000) return { normalRate: 0, cgRate: 0, threshold: 0 };
    if (income <= 10000000) return { normalRate: 0.10, cgRate: 0.10, threshold: 5000000 };
    if (income <= 20000000) return { normalRate: 0.15, cgRate: 0.15, threshold: 10000000 };
    if (income <= 50000000) return { normalRate: 0.25, cgRate: 0.15, threshold: 20000000 };
    return {
      normalRate: regime === 'new' ? 0.25 : 0.37,
      cgRate: 0.15,
      threshold: 50000000,
    };
  };

  const { normalRate, cgRate, threshold } = getRatesForIncome(totalTaxableIncome);
  const rawSurcharge = normalTaxAfterRebate * normalRate + (stcgTax + ltcgTax) * cgRate;

  // Approximate tax+surcharge at the exact threshold using proportional reduction of normal income first
  const excessOverThreshold = totalTaxableIncome - threshold;
  const prevRates = getRatesForIncome(threshold);

  // Build income mix at the threshold (trim normal income down by excessOverThreshold, then CG if needed)
  let trimLeft = excessOverThreshold;
  const normalAtThresh = Math.max(0, normalTaxable - trimLeft);
  trimLeft = Math.max(0, trimLeft - normalTaxable);
  const stcgAtThresh = Math.max(0, stcgTaxable - trimLeft);
  trimLeft = Math.max(0, trimLeft - stcgTaxable);
  const ltcgAtThresh = Math.max(0, ltcgTaxable - trimLeft);

  const slabs = regime === 'new' ? NEW_REGIME_SLABS : getOldRegimeSlabs('under60');
  const normalBaseAtThresh = computeSlabTax(normalAtThresh, slabs).totalTax;
  const stcgBaseAtThresh = stcgAtThresh * TAX_YEAR_META.stcg111ARate;
  const ltcgBaseAtThresh = ltcgAtThresh * TAX_YEAR_META.ltcg112ARate;

  const surchargeAtThresh =
    normalBaseAtThresh * prevRates.normalRate +
    (stcgBaseAtThresh + ltcgBaseAtThresh) * prevRates.cgRate;
  const maxAllowedTaxPlusSurcharge =
    normalBaseAtThresh + stcgBaseAtThresh + ltcgBaseAtThresh + surchargeAtThresh + excessOverThreshold;

  const uncappedTaxPlusSurcharge = totalBaseTax + rawSurcharge;
  const marginalReliefOnSurcharge = Math.max(0, uncappedTaxPlusSurcharge - maxAllowedTaxPlusSurcharge);
  const finalSurcharge = Math.max(0, rawSurcharge - marginalReliefOnSurcharge);

  return {
    surcharge: finalSurcharge,
    surchargeRateApplied: normalRate,
    marginalReliefOnSurcharge,
  };
}

/**
 * Normalizes and validates raw UI / API inputs into a deterministic computation object.
 */
export function normalizeTaxInputs(raw = {}) {
  return {
    ageBracket: ['under60', 'senior', 'superSenior'].includes(raw.ageBracket)
      ? raw.ageBracket
      : 'under60',
    isResident: raw.isResident !== false,
    employerType: raw.employerType === 'govt' ? 'govt' : 'private',
    isPresumptive: Boolean(raw.isPresumptive),
    grossSalary: clampNonNegative(raw.grossSalary),
    basicPlusDa: clampNonNegative(raw.basicPlusDa),
    businessProfit: parseSignedNumber(raw.businessProfit),
    savingsInterest: clampNonNegative(raw.savingsInterest),
    otherIncome: clampNonNegative(raw.otherIncome),
    stcg111A: clampNonNegative(raw.stcg111A),
    ltcg112A: clampNonNegative(raw.ltcg112A),
    employerNps80CCD2: clampNonNegative(raw.employerNps80CCD2),
    sec80C: clampNonNegative(raw.sec80C),
    sec80CCD1B: clampNonNegative(raw.sec80CCD1B),
    sec80D: clampNonNegative(raw.sec80D),
    hraExemption: clampNonNegative(raw.hraExemption),
    homeLoan24B: clampNonNegative(raw.homeLoan24B),
    otherOldDeductions: clampNonNegative(raw.otherOldDeductions),
    tdsPaid: clampNonNegative(raw.tdsPaid),
  };
}

function computeSingleRegime(inputs, regime) {
  const isNew = regime === 'new';
  const slabs = isNew ? NEW_REGIME_SLABS : getOldRegimeSlabs(inputs.ageBracket);
  const basicExemptionLimit = isNew
    ? 400000
    : inputs.ageBracket === 'superSenior'
      ? 500000
      : inputs.ageBracket === 'senior'
        ? 300000
        : 250000;

  // 1. Salary head
  const stdDeductionCap = isNew ? TAX_YEAR_META.newRegimeStdDeduction : TAX_YEAR_META.oldRegimeStdDeduction;
  const standardDeduction = inputs.grossSalary > 0 ? Math.min(inputs.grossSalary, stdDeductionCap) : 0;

  // HRA u/s 10(13A) is Old Regime only, capped at remaining salary after standard deduction (or gross salary)
  const hraClaimed = !isNew && inputs.grossSalary > 0
    ? Math.min(inputs.hraExemption, Math.max(0, inputs.grossSalary - standardDeduction))
    : 0;

  const taxableSalary = Math.max(0, inputs.grossSalary - standardDeduction - hraClaimed);

  // 2. House property self-occupied interest u/s 24(b) / Sec 22 (Old Regime only; creates loss up to ₹2L)
  const homeLoanDeduction = !isNew ? Math.min(inputs.homeLoan24B, 200000) : 0;

  // 3. Business / Profession profit + Other income + Business loss set-off rules (Sec 71(2A)/Sec 109)
  // Business loss CANNOT be set off against Salary income. It can offset non-salary normal income or capital gains.
  let remainingBizLoss = inputs.businessProfit < 0 ? Math.abs(inputs.businessProfit) : 0;
  const positiveBizProfit = inputs.businessProfit > 0 ? inputs.businessProfit : 0;

  const grossNonSalaryNormal = positiveBizProfit + inputs.savingsInterest + inputs.otherIncome;
  const nonSalaryNormalAfterLoss = Math.max(0, grossNonSalaryNormal - remainingBizLoss);
  remainingBizLoss = Math.max(0, remainingBizLoss - grossNonSalaryNormal);

  let stcgAfterBizLoss = inputs.stcg111A;
  if (remainingBizLoss > 0 && stcgAfterBizLoss > 0) {
    const used = Math.min(stcgAfterBizLoss, remainingBizLoss);
    stcgAfterBizLoss -= used;
    remainingBizLoss -= used;
  }

  let ltcgAfterBizLoss = inputs.ltcg112A;
  if (remainingBizLoss > 0 && ltcgAfterBizLoss > 0) {
    const used = Math.min(ltcgAfterBizLoss, remainingBizLoss);
    ltcgAfterBizLoss -= used;
    remainingBizLoss -= used;
  }

  // Gross normal income before Chapter VI-A & 24(b)
  const normalAfterSalaryAndLoss = Math.max(
    0,
    taxableSalary + nonSalaryNormalAfterLoss - homeLoanDeduction
  );

  // 4. Employer NPS u/s 80CCD(2) / Sec 124
  // Allowed in BOTH regimes: 14% of Basic+DA in New Regime (all employers); 10% private / 14% govt in Old Regime
  let employerNpsAllowed = 0;
  if (inputs.grossSalary > 0 && inputs.employerNps80CCD2 > 0) {
    const npsRateCap = isNew ? 0.14 : inputs.employerType === 'govt' ? 0.14 : 0.10;
    const npsCap =
      inputs.basicPlusDa > 0
        ? Math.min(inputs.basicPlusDa * npsRateCap, 750000)
        : Math.min(inputs.grossSalary, 750000);
    employerNpsAllowed = Math.min(inputs.employerNps80CCD2, npsCap);
  }

  // 5. Chapter VI-A Deductions (Old Regime only, plus 80CCD(2) in both)
  let chapter6AOldOnly = 0;
  const dedBreakdown = {
    standardDeduction,
    hraExemption: hraClaimed,
    homeLoan24B: homeLoanDeduction,
    employerNps80CCD2: 0,
    sec80C: 0,
    sec80CCD1B: 0,
    sec80D: 0,
    sec80TTATB: 0,
    otherOldDeductions: 0,
  };

  if (!isNew) {
    dedBreakdown.sec80C = Math.min(inputs.sec80C, 150000);
    dedBreakdown.sec80CCD1B = Math.min(inputs.sec80CCD1B, 50000);
    dedBreakdown.sec80D = Math.min(inputs.sec80D, 100000);
    const ttLimit = inputs.ageBracket === 'under60' ? 10000 : 50000;
    dedBreakdown.sec80TTATB = Math.min(inputs.savingsInterest, ttLimit);
    dedBreakdown.otherOldDeductions = inputs.otherOldDeductions;

    chapter6AOldOnly =
      dedBreakdown.sec80C +
      dedBreakdown.sec80CCD1B +
      dedBreakdown.sec80D +
      dedBreakdown.sec80TTATB +
      dedBreakdown.otherOldDeductions;
  }

  const totalChapter6A = Math.min(normalAfterSalaryAndLoss, employerNpsAllowed + chapter6AOldOnly);
  dedBreakdown.employerNps80CCD2 = Math.min(employerNpsAllowed, totalChapter6A);

  const normalTaxableIncome = Math.max(0, normalAfterSalaryAndLoss - totalChapter6A);

  // 6. Capital Gains & Unexhausted Basic Exemption Adjustment (Resident individuals only)
  let basicExemptionShortfall = inputs.isResident
    ? Math.max(0, basicExemptionLimit - normalTaxableIncome)
    : 0;

  // Offset 20% STCG first (optimal for taxpayer), then 12.5% LTCG before ₹1.25L exemption (Sec 198(3) / 112A)
  const stcgOffset = Math.min(stcgAfterBizLoss, basicExemptionShortfall);
  const stcgTaxable = Math.max(0, stcgAfterBizLoss - stcgOffset);
  basicExemptionShortfall = Math.max(0, basicExemptionShortfall - stcgOffset);

  const ltcgAfterShortfall = Math.max(0, ltcgAfterBizLoss - basicExemptionShortfall);
  const ltcgExemptionApplied = Math.min(ltcgAfterShortfall, TAX_YEAR_META.ltcg112AExemption);
  const ltcgTaxable = Math.max(0, ltcgAfterShortfall - TAX_YEAR_META.ltcg112AExemption);

  const grossIncomeAllHeads =
    inputs.grossSalary +
    positiveBizProfit +
    inputs.savingsInterest +
    inputs.otherIncome +
    inputs.stcg111A +
    inputs.ltcg112A;

  const totalDeductionsClaimed =
    standardDeduction + hraClaimed + homeLoanDeduction + totalChapter6A;

  const totalTaxableIncome = normalTaxableIncome + stcgTaxable + ltcgTaxable;
  // Note: For 87A income-limit check, total income includes LTCG up to ₹1.25L under IT Act;
  // we compute both totalIncomeFor87ACheck and totalTaxableIncome clearly.
  const totalIncomeFor87A = normalTaxableIncome + stcgTaxable + ltcgAfterShortfall;

  // 7. Tax before rebate
  const slabResult = computeSlabTax(normalTaxableIncome, slabs);
  const normalSlabTax = slabResult.totalTax;
  const stcgTaxBeforeRebate = stcgTaxable * TAX_YEAR_META.stcg111ARate;
  const ltcgTaxBeforeRebate = ltcgTaxable * TAX_YEAR_META.ltcg112ARate;

  // 8. Rebate u/s 87A (Sec 156) & Marginal Relief
  let rebate87A = 0;
  let marginalRelief87A = 0;
  let normalTaxAfterRebate = normalSlabTax;
  let stcgTaxAfterRebate = stcgTaxBeforeRebate;
  const ltcgTaxAfterRebate = ltcgTaxBeforeRebate; // Never eligible for 87A rebate (Sec 198(7)/112A(6))

  if (inputs.isResident) {
    if (isNew) {
      if (totalIncomeFor87A <= TAX_YEAR_META.newRegimeRebateLimit) {
        // Rebate up to ₹60,000 applies ONLY to normal slab-rate tax under New Regime (Sec 156(3))
        rebate87A = Math.min(normalSlabTax, TAX_YEAR_META.newRegimeRebateMax);
        normalTaxAfterRebate = Math.max(0, normalSlabTax - rebate87A);
      } else {
        // Marginal relief on normal income slab tax above ₹12,00,000 (Sec 156(2) proviso)
        const excessAbove12L = totalIncomeFor87A - TAX_YEAR_META.newRegimeRebateLimit;
        if (normalSlabTax > excessAbove12L && excessAbove12L > 0) {
          marginalRelief87A = normalSlabTax - excessAbove12L;
          normalTaxAfterRebate = excessAbove12L;
        }
      }
    } else {
      // Old Regime: Rebate up to ₹12,500 if total income <= ₹5,00,000 (applies to normal + STCG 111A, NOT LTCG 112A)
      if (totalIncomeFor87A <= TAX_YEAR_META.oldRegimeRebateLimit) {
        const eligibleTax = normalSlabTax + stcgTaxBeforeRebate;
        rebate87A = Math.min(eligibleTax, TAX_YEAR_META.oldRegimeRebateMax);
        let remRebate = rebate87A;
        const normalUsed = Math.min(normalTaxAfterRebate, remRebate);
        normalTaxAfterRebate -= normalUsed;
        remRebate -= normalUsed;
        stcgTaxAfterRebate = Math.max(0, stcgTaxAfterRebate - remRebate);
      }
    }
  }

  const taxAfterRebate = normalTaxAfterRebate + stcgTaxAfterRebate + ltcgTaxAfterRebate;

  // 9. Surcharge + Marginal Relief on Surcharge
  const { surcharge, surchargeRateApplied, marginalReliefOnSurcharge } =
    computeSurchargeWithMarginalRelief({
      regime,
      normalTaxable: normalTaxableIncome,
      stcgTaxable,
      ltcgTaxable,
      normalTaxAfterRebate,
      stcgTax: stcgTaxAfterRebate,
      ltcgTax: ltcgTaxAfterRebate,
    });

  // 10. Health & Education Cess @ 4%
  const taxPlusSurcharge = taxAfterRebate + surcharge;
  const cess = Math.round(taxPlusSurcharge * TAX_YEAR_META.cessRate);
  const totalTaxLiability = Math.round(taxPlusSurcharge + cess);

  const effectiveTaxRate =
    grossIncomeAllHeads > 0 ? (totalTaxLiability / grossIncomeAllHeads) * 100 : 0;

  // Salary share monthly TDS estimate (or total/12 when salaried)
  const monthlyTdsEstimate =
    inputs.grossSalary > 0 ? Math.round(totalTaxLiability / 12) : 0;

  const netBalanceTax = totalTaxLiability - inputs.tdsPaid;

  return {
    regime,
    label: isNew ? 'New Tax Regime (Sec 202 / 115BAC)' : 'Old Tax Regime',
    basicExemptionLimit,
    grossIncomeAllHeads,
    grossNormalIncome: inputs.grossSalary + positiveBizProfit + inputs.savingsInterest + inputs.otherIncome,
    totalDeductionsClaimed,
    deductionBreakdown: dedBreakdown,
    normalTaxableIncome,
    stcgTaxable,
    ltcgExemptionApplied,
    ltcgTaxable,
    totalTaxableIncome,
    carryForwardBusinessLoss: remainingBizLoss,
    slabBreakdown: slabResult.breakdown,
    normalSlabTax: Math.round(normalSlabTax),
    stcgTaxBeforeRebate: Math.round(stcgTaxBeforeRebate),
    ltcgTaxBeforeRebate: Math.round(ltcgTaxBeforeRebate),
    rebate87A: Math.round(rebate87A),
    marginalRelief87A: Math.round(marginalRelief87A),
    taxAfterRebate: Math.round(taxAfterRebate),
    surcharge: Math.round(surcharge),
    surchargeRateApplied,
    marginalReliefOnSurcharge: Math.round(marginalReliefOnSurcharge),
    cess,
    totalTaxLiability,
    effectiveTaxRate,
    monthlyTdsEstimate,
    tdsPaid: Math.round(inputs.tdsPaid),
    netBalanceTax: Math.round(netBalanceTax),
  };
}

/**
 * Computes Old Regime break-even extra deductions needed beyond Standard Deduction
 * + already-claimed Employer NPS so that Old Regime matches/beats New Regime.
 */
export function computeBreakEvenDeductions(rawInputs, newRegimeTax) {
  const inputs = normalizeTaxInputs(rawInputs);
  const baseNoOldDed = {
    ...inputs,
    sec80C: 0,
    sec80CCD1B: 0,
    sec80D: 0,
    hraExemption: 0,
    homeLoan24B: 0,
    otherOldDeductions: 0,
  };
  const oldAtZero = computeSingleRegime(baseNoOldDed, 'old');
  if (oldAtZero.totalTaxLiability <= newRegimeTax) {
    return { neededExtraDeductions: 0, alreadyBeatsNew: true };
  }

  // Binary search on `otherOldDeductions` to find exact break-even extra deductions
  const maxSearch = Math.max(0, oldAtZero.normalTaxableIncome);
  let lo = 0;
  let hi = maxSearch;
  let best = null;

  for (let i = 0; i < 40; i++) {
    const mid = Math.round((lo + hi) / 2);
    const probe = computeSingleRegime({ ...baseNoOldDed, otherOldDeductions: mid }, 'old');
    if (probe.totalTaxLiability <= newRegimeTax) {
      best = mid;
      hi = mid - 1;
    } else {
      lo = mid + 1;
    }
  }

  if (best === null) {
    return { neededExtraDeductions: null, alreadyBeatsNew: false };
  }
  return { neededExtraDeductions: best, alreadyBeatsNew: false };
}

/**
 * Builds Advance Tax quarterly schedule (Sec 408 / Sec 211).
 * Applicable when net tax after TDS >= ₹10,000 (exempt for resident senior citizens 60+ with no business income).
 */
export function computeAdvanceTaxSchedule(netTaxPayable, { isPresumptive = false, isSeniorNonBusiness = false } = {}) {
  const payable = Math.max(0, Math.round(netTaxPayable));
  const exemptReason = isSeniorNonBusiness
    ? 'Resident Senior Citizens (60+) with no business/profession income are exempt from Advance Tax (Sec 403(2) / 207(2)).'
    : payable < 10000
      ? 'Advance Tax is not required because net tax liability after TDS is below ₹10,000 (Sec 404 / 208).'
      : null;

  if (exemptReason) {
    return {
      applicable: false,
      exemptReason,
      totalPayable: payable,
      installments: [],
    };
  }

  if (isPresumptive) {
    return {
      applicable: true,
      exemptReason: null,
      mode: 'presumptive',
      totalPayable: payable,
      installments: [
        {
          dueDate: '15 Mar 2027',
          label: 'Single Presumptive Installment (Sec 44AD / 44ADA → Sec 58)',
          cumulativePct: 100,
          cumulativeAmount: payable,
          installmentAmount: payable,
        },
      ],
    };
  }

  const jun = Math.round(payable * 0.15);
  const sepCum = Math.round(payable * 0.45);
  const decCum = Math.round(payable * 0.75);
  const marCum = payable;

  return {
    applicable: true,
    exemptReason: null,
    mode: 'standard',
    totalPayable: payable,
    installments: [
      {
        dueDate: '15 Jun 2026',
        label: 'Q1 Installment',
        cumulativePct: 15,
        cumulativeAmount: jun,
        installmentAmount: jun,
      },
      {
        dueDate: '15 Sep 2026',
        label: 'Q2 Installment',
        cumulativePct: 45,
        cumulativeAmount: sepCum,
        installmentAmount: sepCum - jun,
      },
      {
        dueDate: '15 Dec 2026',
        label: 'Q3 Installment',
        cumulativePct: 75,
        cumulativeAmount: decCum,
        installmentAmount: decCum - sepCum,
      },
      {
        dueDate: '15 Mar 2027',
        label: 'Q4 Installment',
        cumulativePct: 100,
        cumulativeAmount: marCum,
        installmentAmount: marCum - decCum,
      },
    ],
  };
}

/**
 * Full New vs Old Regime Comparison for Tax Year 2026-27.
 */
export function compareTaxRegimes(rawInputs) {
  const inputs = normalizeTaxInputs(rawInputs);
  const newRegime = computeSingleRegime(inputs, 'new');
  const oldRegime = computeSingleRegime(inputs, 'old');

  const diff = oldRegime.totalTaxLiability - newRegime.totalTaxLiability;
  const recommendedRegime = diff >= 0 ? 'new' : 'old';
  const savings = Math.abs(diff);

  const recommendedResult = recommendedRegime === 'new' ? newRegime : oldRegime;
  const isSeniorNonBusiness =
    inputs.isResident &&
    inputs.ageBracket !== 'under60' &&
    inputs.businessProfit <= 0;

  const advanceTax = computeAdvanceTaxSchedule(recommendedResult.netBalanceTax, {
    isPresumptive: inputs.isPresumptive,
    isSeniorNonBusiness,
  });

  const breakEven = computeBreakEvenDeductions(inputs, newRegime.totalTaxLiability);

  let itrDueDate = '31 July 2027 (Salaried / Non-Business)';
  if (inputs.businessProfit !== 0) {
    itrDueDate = '31 August 2027 (Non-Audit Business/Profession — Budget 2026) or 31 October 2027 (if Tax Audit u/s 63 / 44AB)';
  }

  return {
    taxYear: TAX_YEAR_META.taxYear,
    inputs,
    newRegime,
    oldRegime,
    recommendedRegime,
    savings,
    isTie: diff === 0,
    breakEven,
    advanceTax,
    itrDueDate,
  };
}

/**
 * HRA Exemption helper u/s 10(13A) (Old Regime)
 */
export function calculateHraExemption({ basicSalary, da = 0, hraReceived, rentPaid, isMetro = true }) {
  const basic = clampNonNegative(basicSalary) + clampNonNegative(da);
  const hra = clampNonNegative(hraReceived);
  const rent = clampNonNegative(rentPaid);
  if (basic <= 0 || hra <= 0 || rent <= 0) return 0;

  const rule1 = hra;
  const rule2 = (isMetro ? 0.5 : 0.4) * basic;
  const rule3 = Math.max(0, rent - 0.1 * basic);
  return Math.round(Math.min(rule1, rule2, rule3));
}

/**
 * Crypto / Virtual Digital Asset (VDA) Tax u/s 115BBH (30% + 4% Cess),
 * 1% TDS credit u/s 194S, and Rs 1.25L Equity LTCG Tax-Harvesting Optimizer u/s 112A.
 */
export function computeVdaAndHarvesting(raw = {}) {
  const vdaGains = parseSignedNumber(raw.vdaGains ?? raw.vdaNetProfit ?? 0);
  const vdaTds194S = clampNonNegative(raw.vdaTds194S ?? 0);
  const realizedLtcg = clampNonNegative(raw.realizedEquityLtcg ?? 0);
  const unrealizedLtcg = clampNonNegative(raw.unrealizedEquityLtcg ?? 0);

  const taxableVdaGain = vdaGains > 0 ? Math.round(vdaGains) : 0;
  const unabsorbedVdaLoss = vdaGains < 0 ? Math.round(Math.abs(vdaGains)) : 0;
  const baseVdaTax = Math.round(taxableVdaGain * 0.30);
  const vdaCess = Math.round(baseVdaTax * TAX_YEAR_META.cessRate);
  const totalVdaTax = baseVdaTax + vdaCess;
  const netVdaPayable = Math.max(0, totalVdaTax - Math.round(vdaTds194S));
  const vdaTdsRefund = Math.max(0, Math.round(vdaTds194S) - totalVdaTax);

  const exemptionCap = TAX_YEAR_META.ltcg112AExemption; // 125000
  const usedExemption = Math.min(exemptionCap, Math.round(realizedLtcg));
  const remainingExemptionRoom = Math.max(0, exemptionCap - usedExemption);
  const harvestableGainNow = Math.min(remainingExemptionRoom, Math.round(unrealizedLtcg));
  const futureTaxSaved = Math.round(harvestableGainNow * TAX_YEAR_META.ltcg112ARate * (1 + TAX_YEAR_META.cessRate));
  const excessTaxableLtcg = Math.max(0, Math.round(realizedLtcg) - exemptionCap);

  return {
    taxableVdaGain,
    unabsorbedVdaLoss,
    baseVdaTax,
    vdaCess,
    totalVdaTax,
    vdaTds194S: Math.round(vdaTds194S),
    netVdaPayable,
    vdaTdsRefund,
    exemptionCap,
    usedExemption,
    remainingExemptionRoom,
    harvestableGainNow,
    futureTaxSaved,
    excessTaxableLtcg,
  };
}

/**
 * Form 16 vs AIS / 26AS Mismatch Reconciler & Schedule FA / Foreign RSU Readiness Checker.
 */
export function reconcileForm16VsAis(raw = {}) {
  const form16Salary = clampNonNegative(raw.form16Salary ?? 0);
  const aisSalary = clampNonNegative(raw.aisSalary ?? 0);
  const form16Tds = clampNonNegative(raw.form16Tds ?? 0);
  const aisTds = clampNonNegative(raw.aisTds ?? 0);
  const interestAis = clampNonNegative(raw.bankInterestAis ?? 0);
  const interestDeclared = clampNonNegative(raw.declaredInterest ?? 0);
  const dividendAis = clampNonNegative(raw.dividendAis ?? 0);
  const dividendDeclared = clampNonNegative(raw.declaredDividend ?? 0);
  const foreignAssetsInr = clampNonNegative(raw.foreignAssetsInr ?? 0);
  const rsuVestInr = clampNonNegative(raw.rsuVestInr ?? 0);

  const salaryDiff = Math.round(aisSalary - form16Salary);
  const tdsDiff = Math.round(aisTds - form16Tds);
  const interestDiff = Math.round(interestAis - interestDeclared);
  const dividendDiff = Math.round(dividendAis - dividendDeclared);

  const flags = [];
  if (Math.abs(salaryDiff) > 1000) {
    flags.push({
      severity: 'mismatch',
      title: `Salary Mismatch (${formatINR(Math.abs(salaryDiff))})`,
      detail: salaryDiff > 0
        ? 'AIS shows higher salary than Form 16 — check un-mapped bonus, previous employer, or perquisites before filing.'
        : 'Form 16 exceeds AIS — check quarterly TDS return (24Q Q4) update or exempt allowances.',
    });
  }
  if (tdsDiff < 0) {
    flags.push({
      severity: 'mismatch',
      title: `TDS Shortfall in AIS/26AS (${formatINR(Math.abs(tdsDiff))})`,
      detail: 'Employer/deductor deducted TDS in Form 16 that is not yet reflected in 26AS/AIS. Do not file ITR until trace updates.',
    });
  } else if (tdsDiff > 0) {
    flags.push({
      severity: 'info',
      title: `Extra TDS Credit in AIS (+${formatINR(tdsDiff)})`,
      detail: 'AIS reflects extra TDS (bank FD, dividends, or 194S/194J) — claim this in Schedule TDS2.',
    });
  }
  if (interestDiff > 500) {
    flags.push({
      severity: 'warning',
      title: `Unreported AIS Savings/FD Interest (+${formatINR(interestDiff)})`,
      detail: 'AIS tracks bank interest across all accounts; leaving this out triggers u/s 143(1) defective notice.',
    });
  }
  if (dividendDiff > 500) {
    flags.push({
      severity: 'warning',
      title: `Unreported Dividend Income (+${formatINR(dividendDiff)})`,
      detail: 'Verify AIS dividend entries and enter quarterly breakup in Income from Other Sources.',
    });
  }

  const requiresForeignSchedule = foreignAssetsInr > 0 || rsuVestInr > 0;
  if (requiresForeignSchedule) {
    flags.push({
      severity: 'warning',
      title: 'Mandatory Schedule FA & ITR-2 / ITR-3 Required',
      detail: `Foreign RSUs/ESOPs or offshore holdings (${formatINR(foreignAssetsInr + rsuVestInr)}) disqualify ITR-1 Sahaj. Declare calendar-year peak & closing balance in Schedule FA to prevent Black Money Act penalties.`,
    });
  }

  const status = flags.some((f) => f.severity === 'mismatch')
    ? 'MISMATCH_DETECTED'
    : flags.some((f) => f.severity === 'warning')
      ? 'REVIEW_REQUIRED'
      : 'RECONCILED';

  return {
    status,
    recommendedItr: requiresForeignSchedule ? 'ITR-2 / ITR-3 (Schedule FA Mandatory)' : 'ITR-1 / ITR-2 Eligible',
    salaryDiff,
    tdsDiff,
    interestDiff,
    dividendDiff,
    requiresForeignSchedule,
    flags,
  };
}

