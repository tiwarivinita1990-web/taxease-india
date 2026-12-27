/**
 * TaxEase India — F&O Turnover (ICAI 10th Edition Guidance Note, Revised 2025)
 * & Freelancer/Business Presumptive Taxation (Sec 44ADA/44AD -> Sec 58 of IT Act 2025)
 * + Tax Audit (Sec 44AB -> Sec 63 of IT Act 2025) Evaluator.
 */

import { clampNonNegative } from './tax-engine.js';

/**
 * Calculates F&O and Intraday turnover under ICAI Guidance Note (10th Ed, AY 2026-27 / TY 2026-27+).
 *
 * Futures Turnover = |Profit| + |Loss|
 * Options Turnover = |Profit| + |Loss| + (Option Sale Premium Received, if not already netted in broker P&L)
 * Intraday Speculative Turnover = |Profit| + |Loss|
 */
export function calculateFoTurnover({
  futuresProfit = 0,
  futuresLoss = 0,
  optionsProfit = 0,
  optionsLoss = 0,
  optionSalePremium = 0,
  premiumAlreadyNettedInPnl = false,
  intradayProfit = 0,
  intradayLoss = 0,
  otherBusinessTurnover = 0,
  digitalTxnPct = 100,
  optedOutOf44ADRecently = false,
} = {}) {
  const fProf = clampNonNegative(futuresProfit);
  const fLoss = clampNonNegative(futuresLoss);
  const oProf = clampNonNegative(optionsProfit);
  const oLoss = clampNonNegative(optionsLoss);
  const optPrem = clampNonNegative(optionSalePremium);
  const iProf = clampNonNegative(intradayProfit);
  const iLoss = clampNonNegative(intradayLoss);
  const otherTurn = clampNonNegative(otherBusinessTurnover);
  const digitalPct = Math.min(100, Math.max(0, Number(digitalTxnPct) || 0));

  const futuresTurnover = fProf + fLoss;
  const optionsAbsPnl = oProf + oLoss;
  const optionPremiumAdded = premiumAlreadyNettedInPnl ? 0 : optPrem;
  const optionsTurnover = optionsAbsPnl + optionPremiumAdded;
  const foTurnover = futuresTurnover + optionsTurnover;

  const intradayTurnover = iProf + iLoss;
  const totalCombinedTurnover = foTurnover + intradayTurnover + otherTurn;

  const netFoProfit = fProf - fLoss + (oProf - oLoss);
  const netIntradayProfit = iProf - iLoss;
  const netTotalProfit = netFoProfit + netIntradayProfit;

  const isDigital95Plus = digitalPct >= 95;
  const auditThreshold = isDigital95Plus ? 100000000 : 10000000; // ₹10 Cr vs ₹1 Cr

  // Section 44AB / Sec 63 audit applicability logic
  let auditStatus = 'no_audit'; // 'no_audit' | 'conditional_44ad' | 'mandatory'
  const reasons = [];

  if (totalCombinedTurnover > auditThreshold) {
    auditStatus = 'mandatory';
    reasons.push(
      `Combined business turnover exceeds the ${isDigital95Plus ? '₹10 Crore (≥95% digital)' : '₹1 Crore (>5% cash)'} threshold under Sec 44AB(a) / Sec 63.`
    );
  } else if (
    optedOutOf44ADRecently &&
    netFoProfit < foTurnover * 0.06 &&
    totalCombinedTurnover > 0
  ) {
    auditStatus = 'conditional_44ad';
    reasons.push(
      'Net profit is below 6% of turnover after previously opting into Sec 44AD within the last 5 years — triggers Tax Audit u/s 44AB(e) if total income exceeds the basic exemption limit.'
    );
  } else {
    reasons.push(
      `Turnover is within the ${isDigital95Plus ? '₹10 Crore' : '₹1 Crore'} audit threshold (digital transactions ${digitalPct.toFixed(1)}%).`
    );
  }

  if (netFoProfit < 0) {
    reasons.push(
      'F&O losses are non-speculative business losses: cannot offset Salary, can offset non-salary heads (Rent/Interest/Capital Gains), or carry forward up to 8 years if ITR-3 is filed on time.'
    );
  }
  if (netIntradayProfit < 0) {
    reasons.push(
      'Intraday equity losses are speculative losses: can ONLY offset speculative gains and carry forward up to 4 years if ITR-3 is filed before due date.'
    );
  }

  return {
    futuresTurnover,
    optionsAbsPnl,
    optionPremiumAdded,
    optionsTurnover,
    foTurnover,
    intradayTurnover,
    otherBusinessTurnover: otherTurn,
    totalCombinedTurnover,
    netFoProfit,
    netIntradayProfit,
    netTotalProfit,
    digitalPct,
    isDigital95Plus,
    auditThreshold,
    auditStatus,
    reasons,
  };
}

/**
 * Evaluates Presumptive Taxation under Section 44ADA / 44AD (Section 58 of Income-tax Act, 2025).
 */
export function calculatePresumptiveTax({
  scheme = '44ADA', // '44ADA' | '44AD'
  digitalReceipts = 0,
  cashReceipts = 0,
  actualExpenses = 0,
} = {}) {
  const digital = clampNonNegative(digitalReceipts);
  const cash = clampNonNegative(cashReceipts);
  const totalReceipts = digital + cash;
  const expenses = clampNonNegative(actualExpenses);

  const cashRatio = totalReceipts > 0 ? (cash / totalReceipts) * 100 : 0;
  const cashWithin5Pct = cashRatio <= 5;

  if (scheme === '44ADA') {
    const limit = cashWithin5Pct ? 7500000 : 5000000; // ₹75L vs ₹50L
    const eligible = totalReceipts <= limit;
    const presumptiveIncome = Math.round(totalReceipts * 0.5);
    const actualProfit = totalReceipts - expenses;
    const recommendedTaxableProfit = eligible
      ? Math.min(presumptiveIncome, Math.max(0, actualProfit)) === actualProfit && actualProfit < presumptiveIncome
        ? presumptiveIncome
        : presumptiveIncome
      : Math.max(0, actualProfit);

    const lowerProfitAuditRisk = eligible && actualProfit < presumptiveIncome;

    return {
      scheme: '44ADA',
      act2025Section: 'Section 58 (Professionals — formerly 44ADA)',
      totalReceipts,
      digitalReceipts: digital,
      cashReceipts: cash,
      cashRatioPct: cashRatio,
      cashWithin5Pct,
      turnoverLimit: limit,
      eligible,
      presumptiveRateLabel: '50% of Gross Receipts',
      presumptiveIncome,
      actualProfit,
      lowerProfitAuditRisk,
      taxableProfitForComparator: eligible ? presumptiveIncome : Math.max(0, actualProfit),
      advanceTaxRule: eligible
        ? 'Single 100% installment due on or before 15 March 2027'
        : 'Standard 4 quarterly installments (15 Jun / 15 Sep / 15 Dec / 15 Mar)',
      auditAlert: !eligible
        ? `Gross receipts exceed the ₹${(limit / 100000).toFixed(0)} Lakh Sec 44ADA limit — mandatory books of account & Tax Audit u/s 44AB / Sec 63.`
        : lowerProfitAuditRisk
          ? 'Your actual profit is lower than 50%. Declaring below 50% requires maintaining books u/s 44AA & getting a Tax Audit u/s 44AB(d) if total income exceeds basic exemption.'
          : 'Eligible for Sec 44ADA (Sec 58): no books of account or Tax Audit required; file ITR-4 (Sugam) by 31 August 2027.',
    };
  }

  // Section 44AD (Small Business / Eligible Traders)
  const limit = cashWithin5Pct ? 30000000 : 20000000; // ₹3 Cr vs ₹2 Cr
  const eligible = totalReceipts <= limit;
  const presumptiveIncome = Math.round(digital * 0.06 + cash * 0.08);
  const actualProfit = totalReceipts - expenses;
  const lowerProfitAuditRisk = eligible && actualProfit < presumptiveIncome;

  return {
    scheme: '44AD',
    act2025Section: 'Section 58 (Business — formerly 44AD)',
    totalReceipts,
    digitalReceipts: digital,
    cashReceipts: cash,
    cashRatioPct: cashRatio,
    cashWithin5Pct,
    turnoverLimit: limit,
    eligible,
    presumptiveRateLabel: '6% of Digital + 8% of Cash Receipts',
    presumptiveIncome,
    actualProfit,
    lowerProfitAuditRisk,
    taxableProfitForComparator: eligible ? presumptiveIncome : Math.max(0, actualProfit),
    advanceTaxRule: eligible
      ? 'Single 100% installment due on or before 15 March 2027'
      : 'Standard 4 quarterly installments (15 Jun / 15 Sep / 15 Dec / 15 Mar)',
    auditAlert: !eligible
      ? `Turnover exceeds the ₹${(limit / 10000000).toFixed(0)} Crore Sec 44AD limit — check Sec 44AB (₹1 Cr / ₹10 Cr digital) Tax Audit applicability.`
      : lowerProfitAuditRisk
        ? 'Actual profit is below 6%/8% presumptive floor. Opting out triggers 5-year lock-out and Tax Audit u/s 44AB(e) if income exceeds basic exemption.'
        : 'Eligible for Sec 44AD (Sec 58): 6% digital / 8% cash presumptive profit, file ITR-4 / ITR-3 by 31 August 2027.',
  };
}
