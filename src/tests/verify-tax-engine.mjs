import assert from 'node:assert/strict';
import {
  compareTaxRegimes,
  calculateHraExemption,
  computeAdvanceTaxSchedule,
} from '../js/tax-engine.js';
import { calculateFoTurnover, calculatePresumptiveTax } from '../js/fo-audit.js';
import { parseTaxDocument } from '../js/ais-parser.js';
import {
  SAMPLE_SALARIED_FO_AIS_JSON,
  SAMPLE_FREELANCER_26AS_CSV,
  SAMPLE_FORM16_TEXT,
} from '../data/samples.js';

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

check('Salaried ₹12,75,000 gets ₹75,000 std ded + ₹60,000 Sec 87A/156 rebate -> Zero Tax', () => {
  const res = compareTaxRegimes({ grossSalary: 1275000 });
  assert.equal(res.newRegime.normalTaxableIncome, 1200000);
  assert.equal(res.newRegime.normalSlabTax, 60000);
  assert.equal(res.newRegime.rebate87A, 60000);
  assert.equal(res.newRegime.totalTaxLiability, 0);
});

check('Non-salaried ₹12,00,000 gets Zero Tax under New Regime', () => {
  const res = compareTaxRegimes({ businessProfit: 1200000 });
  assert.equal(res.newRegime.normalTaxableIncome, 1200000);
  assert.equal(res.newRegime.totalTaxLiability, 0);
});

check('Marginal relief at ₹12,10,000 normal income caps tax to ₹10,000 + 4% cess = ₹10,400', () => {
  const res = compareTaxRegimes({ businessProfit: 1210000 });
  assert.equal(res.newRegime.normalSlabTax, 61500);
  assert.equal(res.newRegime.marginalRelief87A, 51500);
  assert.equal(res.newRegime.totalTaxLiability, 10400);
});

check('Salaried ₹14,00,000 with ₹4,20,000 deductions -> New ₹81,900 vs Old ₹1,02,440', () => {
  const res = compareTaxRegimes({
    grossSalary: 1400000,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80D: 20000,
    homeLoan24B: 200000,
  });
  assert.equal(res.newRegime.totalTaxLiability, 81900);
  assert.equal(res.oldRegime.totalTaxLiability, 102440);
  assert.equal(res.recommendedRegime, 'new');
  assert.equal(res.savings, 20540);
});

check('Special-rate STCG (20%) is NOT wiped by New Regime 87A rebate (₹10L normal + ₹1L STCG -> ₹20,800)', () => {
  const res = compareTaxRegimes({
    businessProfit: 1000000,
    stcg111A: 100000,
  });
  assert.equal(res.newRegime.rebate87A, 40000);
  assert.equal(res.newRegime.stcgTaxBeforeRebate, 20000);
  assert.equal(res.newRegime.totalTaxLiability, 20800);
});

check('LTCG 112A up to ₹5,25,000 with ₹0 normal income is tax-free under New Regime', () => {
  const res = compareTaxRegimes({ ltcg112A: 525000 });
  assert.equal(res.newRegime.ltcgTaxable, 0);
  assert.equal(res.newRegime.totalTaxLiability, 0);
});

check('LTCG 112A of ₹3,25,000 alongside ₹15L salary taxes ₹2,00,000 @ 12.5% = ₹25,000 (+cess)', () => {
  const res = compareTaxRegimes({ grossSalary: 1575000, ltcg112A: 325000 });
  // Salary taxable = 15,00,000 -> slab tax 1,05,000
  // LTCG taxable = 2,00,000 -> 25,000
  // Total = 1,30,000 + 4% cess = 1,35,200
  assert.equal(res.newRegime.normalSlabTax, 105000);
  assert.equal(res.newRegime.ltcgTaxBeforeRebate, 25000);
  assert.equal(res.newRegime.totalTaxLiability, 135200);
});

check('Surcharge above ₹5 Crore is capped at 25% in New Regime vs 37% in Old Regime', () => {
  const res = compareTaxRegimes({ businessProfit: 60000000 });
  assert.equal(res.newRegime.surchargeRateApplied, 0.25);
  assert.equal(res.oldRegime.surchargeRateApplied, 0.37);
  assert.ok(res.newRegime.totalTaxLiability < res.oldRegime.totalTaxLiability);
});

check('Senior (60-79) and Super Senior (80+) basic exemptions apply in Old Regime only', () => {
  const sr = compareTaxRegimes({ ageBracket: 'senior', businessProfit: 300000 });
  const ssr = compareTaxRegimes({ ageBracket: 'superSenior', businessProfit: 500000 });
  assert.equal(sr.oldRegime.normalSlabTax, 0);
  assert.equal(ssr.oldRegime.normalSlabTax, 0);
});

check('Business loss cannot offset Salary income (Sec 71(2A)/109)', () => {
  const res = compareTaxRegimes({ grossSalary: 1475000, businessProfit: -200000 });
  assert.equal(res.newRegime.normalTaxableIncome, 1400000);
  assert.equal(res.newRegime.carryForwardBusinessLoss, 200000);
});

check('HRA Exemption helper calculates Metro vs Non-Metro accurately', () => {
  const metro = calculateHraExemption({
    basicSalary: 600000,
    hraReceived: 300000,
    rentPaid: 280000,
    isMetro: true,
  });
  // min(300000, 300000, 280000 - 60000 = 220000) = 220000
  assert.equal(metro, 220000);
});

check('F&O Turnover (ICAI 10th Ed Revised 2025) includes Option Sale Premium with anti-double-count', () => {
  const fo1 = calculateFoTurnover({
    futuresProfit: 180000,
    futuresLoss: 95000,
    optionsProfit: 220000,
    optionsLoss: 140000,
    optionSalePremium: 650000,
    premiumAlreadyNettedInPnl: false,
  });
  assert.equal(fo1.futuresTurnover, 275000);
  assert.equal(fo1.optionsTurnover, 1010000);
  assert.equal(fo1.foTurnover, 1285000);
  assert.equal(fo1.netFoProfit, 165000);

  const fo2 = calculateFoTurnover({
    futuresProfit: 180000,
    futuresLoss: 95000,
    optionsProfit: 220000,
    optionsLoss: 140000,
    optionSalePremium: 650000,
    premiumAlreadyNettedInPnl: true,
  });
  assert.equal(fo2.foTurnover, 635000);
});

check('Section 44ADA enhanced ₹75L limit triggers when cash <= 5%', () => {
  const ok = calculatePresumptiveTax({ scheme: '44ADA', digitalReceipts: 7200000, cashReceipts: 200000 });
  assert.equal(ok.turnoverLimit, 7500000);
  assert.equal(ok.eligible, true);
  assert.equal(ok.presumptiveIncome, 3700000);

  const overCash = calculatePresumptiveTax({ scheme: '44ADA', digitalReceipts: 5000000, cashReceipts: 1000000 });
  assert.equal(overCash.turnoverLimit, 5000000);
  assert.equal(overCash.eligible, false);
});

check('Advance tax splits standard 15/45/75/100 vs presumptive single Mar 15 installment', () => {
  const std = computeAdvanceTaxSchedule(100000, { isPresumptive: false });
  assert.equal(std.installments.length, 4);
  assert.equal(std.installments[0].installmentAmount, 15000);
  assert.equal(std.installments[1].installmentAmount, 30000);
  assert.equal(std.installments[2].installmentAmount, 30000);
  assert.equal(std.installments[3].installmentAmount, 25000);

  const pres = computeAdvanceTaxSchedule(100000, { isPresumptive: true });
  assert.equal(pres.installments.length, 1);
  assert.equal(pres.installments[0].dueDate, '15 Mar 2027');
});

check('AIS JSON, 26AS CSV, and Form 16 parsers extract totals & detect discrepancies cleanly', () => {
  const ais = parseTaxDocument(SAMPLE_SALARIED_FO_AIS_JSON);
  assert.equal(ais.meta.format, 'json');
  assert.equal(ais.prefill.grossSalary, 1840000);
  assert.equal(ais.summary.totalTdsCredited, 207700);
  assert.ok(ais.alerts.length >= 1);

  const csv = parseTaxDocument(SAMPLE_FREELANCER_26AS_CSV);
  assert.equal(csv.meta.format, 'csv');
  assert.equal(csv.entries.length, 6);
  assert.ok(csv.alerts.some((a) => a.severity === 'warning'));

  const f16 = parseTaxDocument(SAMPLE_FORM16_TEXT);
  assert.equal(f16.meta.format, 'form16');
  assert.equal(f16.prefill.grossSalary, 1840000);
  assert.equal(f16.prefill.tdsPaid, 198500);
});

const { computeVdaAndHarvesting, reconcileForm16VsAis } = await import('../js/tax-engine.js');

check('Crypto VDA u/s 115BBH applies 30% + 4% cess with 194S credit and Rs 1.25L LTCG Harvesting', () => {
  const pos = computeVdaAndHarvesting({
    vdaGains: 100000,
    vdaTds194S: 12000,
    realizedEquityLtcg: 45000,
    unrealizedEquityLtcg: 150000,
  });
  assert.equal(pos.baseVdaTax, 30000);
  assert.equal(pos.vdaCess, 1200);
  assert.equal(pos.totalVdaTax, 31200);
  assert.equal(pos.netVdaPayable, 19200);
  assert.equal(pos.remainingExemptionRoom, 80000);
  assert.equal(pos.harvestableGainNow, 80000);
  assert.equal(pos.futureTaxSaved, 10400);

  const loss = computeVdaAndHarvesting({
    vdaGains: -50000,
    vdaTds194S: 4500,
    realizedEquityLtcg: 125000,
    unrealizedEquityLtcg: 50000,
  });
  assert.equal(loss.totalVdaTax, 0);
  assert.equal(loss.unabsorbedVdaLoss, 50000);
  assert.equal(loss.vdaTdsRefund, 4500);
  assert.equal(loss.remainingExemptionRoom, 0);
});

check('Form 16 vs AIS Reconciler detects salary/TDS mismatch & flags Schedule FA ITR-2', () => {
  const mismatch = reconcileForm16VsAis({
    form16Salary: 1840000,
    aisSalary: 1900000,
    form16Tds: 210000,
    aisTds: 202000,
    bankInterestAis: 25000,
    declaredInterest: 10000,
    rsuVestInr: 450000,
  });
  assert.equal(mismatch.status, 'MISMATCH_DETECTED');
  assert.equal(mismatch.requiresForeignSchedule, true);
  assert.ok(mismatch.recommendedItr.includes('ITR-2'));
  assert.ok(mismatch.flags.some((f) => f.title.includes('Salary Mismatch')));
  assert.ok(mismatch.flags.some((f) => f.title.includes('TDS Shortfall')));
  assert.ok(mismatch.flags.some((f) => f.title.includes('Schedule FA')));

  const clean = reconcileForm16VsAis({
    form16Salary: 1500000,
    aisSalary: 1500000,
    form16Tds: 150000,
    aisTds: 150000,
    bankInterestAis: 12000,
    declaredInterest: 12000,
  });
  assert.equal(clean.status, 'RECONCILED');
  assert.equal(clean.flags.length, 0);
});

const { extractPdfTextFromBytes, reconstructPdfLinesFromItems } = await import('../js/pdf-reader.js');

check('Monthly Salary Slip PDF & Form 16 PDF text parsers extract salary, Basic, 80C, and TDS cleanly', () => {
  const slipText = `ACME TECH INDIA PVT LTD
PAYSLIP FOR NOVEMBER 2026  Employee PAN: ABCDE1234F
Basic Salary  75,000.00
House Rent Allowance (HRA)  30,000.00
Special Allowance  45,000.00
Gross Earnings  1,50,000.00
EPF Employee Contribution  9,000.00
Professional Tax  200.00
Income Tax / TDS  16,500.00`;

  const annualParsed = parseTaxDocument(slipText, { annualizePayslip: true });
  assert.equal(annualParsed.meta.format, 'salary-pdf');
  assert.equal(annualParsed.meta.isMonthlyPayslip, true);
  assert.equal(annualParsed.meta.pan, 'ABCDE1234F');
  assert.equal(annualParsed.prefill.grossSalary, 1800000);
  assert.equal(annualParsed.prefill.basicPlusDa, 900000);
  assert.equal(annualParsed.prefill.sec80C, 108000);
  assert.equal(annualParsed.prefill.otherOldDeductions, 2400);
  assert.equal(annualParsed.prefill.tdsPaid, 198000);

  const rawMonthParsed = parseTaxDocument(slipText, { annualizePayslip: false });
  assert.equal(rawMonthParsed.prefill.grossSalary, 150000);
  assert.equal(rawMonthParsed.prefill.tdsPaid, 16500);

  const form16PdfText = `FORM NO. 16
Certificate under section 203 of the Income-tax Act
PAN of the Employee: BXYZK5678M   TAN of Deductor: MUMT12345A
Salary as per provisions contained in section 17(1)   21,60,000.00
Allowance to the extent exempt u/s 10(13A) HRA   1,80,000.00
Employer NPS contribution u/s 80CCD(2)   90,000.00
Deductions under section 80C   1,50,000.00
Deduction u/s 80D Health Insurance   25,000.00
Total amount of tax deducted u/s 192   2,45,000.00`;

  const f16Parsed = parseTaxDocument(form16PdfText);
  assert.equal(f16Parsed.meta.format, 'form16-pdf');
  assert.equal(f16Parsed.meta.pan, 'BXYZK5678M');
  assert.equal(f16Parsed.prefill.grossSalary, 2160000);
  assert.equal(f16Parsed.prefill.hraExemption, 180000);
  assert.equal(f16Parsed.prefill.employerNps80CCD2, 90000);
  assert.equal(f16Parsed.prefill.sec80C, 150000);
  assert.equal(f16Parsed.prefill.sec80D, 25000);
  assert.equal(f16Parsed.prefill.tdsPaid, 245000);
});

check('reconstructPdfLinesFromItems aligns multi-column PDF coordinates & feeds Salary parser', async () => {
  const unorderedItems = [
    { str: '11,000.00', transform: [1, 0, 0, 1, 350, 675] },
    { str: 'SOLARIS SYSTEMS PVT LTD - PAYSLIP DEC 2026', transform: [1, 0, 0, 1, 40, 780] },
    { str: '60,000.00', transform: [1, 0, 0, 1, 350, 725] },
    { str: 'PAN: PQRST9012L', transform: [1, 0, 0, 1, 40, 755] },
    { str: 'Gross Earnings', transform: [1, 0, 0, 1, 40, 700] },
    { str: 'Basic Salary', transform: [1, 0, 0, 1, 40, 725] },
    { str: 'Income Tax / TDS', transform: [1, 0, 0, 1, 40, 675] },
    { str: '1,20,000.00', transform: [1, 0, 0, 1, 350, 700] },
  ];
  const lines = reconstructPdfLinesFromItems(unorderedItems);
  assert.equal(lines[0], 'SOLARIS SYSTEMS PVT LTD - PAYSLIP DEC 2026');
  assert.equal(lines[2], 'Basic Salary  60,000.00');
  assert.equal(lines[3], 'Gross Earnings  1,20,000.00');
  assert.equal(lines[4], 'Income Tax / TDS  11,000.00');

  const mockPdfjs = {
    getDocument() {
      return {
        promise: Promise.resolve({
          numPages: 1,
          getPage: async () => ({
            getTextContent: async () => ({ items: unorderedItems }),
          }),
        }),
      };
    },
  };
  const ext = await extractPdfTextFromBytes(new Uint8Array([37, 80, 68, 70]), { pdfjsModule: mockPdfjs });
  const parsed = parseTaxDocument(ext.text, { annualizePayslip: true });
  assert.equal(parsed.meta.pan, 'PQRST9012L');
  assert.equal(parsed.prefill.grossSalary, 1440000);
  assert.equal(parsed.prefill.basicPlusDa, 720000);
  assert.equal(parsed.prefill.tdsPaid, 132000);
});

console.log(`\nAll ${passed} TaxEase India tax-engine & parser assertions PASSED.`);
