/**
 * TaxEase India — Main Interactive Workbench Controller
 * Wires Modules 1, 2, 3, and 4 on the portal home page.
 */

import {
  compareTaxRegimes,
  calculateHraExemption,
  computeVdaAndHarvesting,
  reconcileForm16VsAis,
  formatINR,
} from './tax-engine.js';
import { calculateFoTurnover, calculatePresumptiveTax } from './fo-audit.js';
import { parseTaxDocument } from './ais-parser.js';
import { extractPdfTextFromBytes } from './pdf-reader.js';
import {
  SAMPLE_SALARIED_FO_AIS_JSON,
  SAMPLE_FREELANCER_26AS_CSV,
  SAMPLE_FORM16_TEXT,
} from '../data/samples.js';
import {
  VaultClient,
  buildPrintableCaSummaryHtml,
  escapeHtml,
} from './vault.js';

const PRESETS = {
  zeroTaxSalaried: {
    label: 'Salaried ₹12.75L (Zero Tax Check)',
    ageBracket: 'under60',
    isResident: true,
    employerType: 'private',
    isPresumptive: false,
    grossSalary: 1275000,
    basicPlusDa: 640000,
    businessProfit: 0,
    savingsInterest: 8500,
    otherIncome: 0,
    stcg111A: 0,
    ltcg112A: 0,
    employerNps80CCD2: 0,
    sec80C: 150000,
    sec80CCD1B: 0,
    sec80D: 25000,
    hraExemption: 0,
    homeLoan24B: 0,
    otherOldDeductions: 2500,
    tdsPaid: 0,
  },
  salariedHighDed: {
    label: 'Salaried ₹22L + Full Old Deductions',
    ageBracket: 'under60',
    isResident: true,
    employerType: 'private',
    isPresumptive: false,
    grossSalary: 2200000,
    basicPlusDa: 1100000,
    businessProfit: 0,
    savingsInterest: 12000,
    otherIncome: 38000,
    stcg111A: 0,
    ltcg112A: 0,
    employerNps80CCD2: 110000,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80D: 50000,
    hraExemption: 264000,
    homeLoan24B: 200000,
    otherOldDeductions: 2500,
    tdsPaid: 245000,
  },
  salariedEquity: {
    label: 'Salaried ₹18L + STCG/LTCG Equity',
    ageBracket: 'under60',
    isResident: true,
    employerType: 'private',
    isPresumptive: false,
    grossSalary: 1800000,
    basicPlusDa: 900000,
    businessProfit: 0,
    savingsInterest: 14000,
    otherIncome: 46000,
    stcg111A: 140000,
    ltcg112A: 265000,
    employerNps80CCD2: 90000,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80D: 25000,
    hraExemption: 180000,
    homeLoan24B: 0,
    otherOldDeductions: 2500,
    tdsPaid: 195000,
  },
  freelancer44ada: {
    label: 'Freelancer ₹42L (Sec 44ADA 50%)',
    ageBracket: 'under60',
    isResident: true,
    employerType: 'private',
    isPresumptive: true,
    grossSalary: 0,
    basicPlusDa: 0,
    businessProfit: 2100000,
    savingsInterest: 18000,
    otherIncome: 62000,
    stcg111A: 0,
    ltcg112A: 110000,
    employerNps80CCD2: 0,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80D: 35000,
    hraExemption: 0,
    homeLoan24B: 0,
    otherOldDeductions: 60000,
    tdsPaid: 210000,
  },
  foHybrid: {
    label: 'Salaried ₹16L + F&O Profit ₹3.8L',
    ageBracket: 'under60',
    isResident: true,
    employerType: 'private',
    isPresumptive: false,
    grossSalary: 1600000,
    basicPlusDa: 800000,
    businessProfit: 380000,
    savingsInterest: 10000,
    otherIncome: 25000,
    stcg111A: 85000,
    ltcg112A: 175000,
    employerNps80CCD2: 80000,
    sec80C: 150000,
    sec80CCD1B: 50000,
    sec80D: 25000,
    hraExemption: 120000,
    homeLoan24B: 0,
    otherOldDeductions: 2500,
    tdsPaid: 180000,
  },
};

function $(id) {
  return document.getElementById(id);
}

function showToast(msg, tone = 'info') {
  const el = $('app-toast');
  if (!el) return;
  el.textContent = msg;
  el.dataset.tone = tone;
  el.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    el.classList.remove('is-visible');
  }, 3600);
}

document.addEventListener('DOMContentLoaded', () => {
  // Only run interactive portal wiring on main page
  if (!$('comparator-form')) return;

  const vault = new VaultClient();
  let lastComparison = null;
  let lastParsedAis = null;
  let lastFoResult = null;
  let aisLanguage = 'en';

  // -----------------------------
  // MODULE 1: TAX REGIME COMPARATOR
  // -----------------------------
  const inputIds = [
    'ageBracket',
    'isResident',
    'employerType',
    'isPresumptive',
    'grossSalary',
    'basicPlusDa',
    'businessProfit',
    'savingsInterest',
    'otherIncome',
    'stcg111A',
    'ltcg112A',
    'employerNps80CCD2',
    'sec80C',
    'sec80CCD1B',
    'sec80D',
    'hraExemption',
    'homeLoan24B',
    'otherOldDeductions',
    'tdsPaid',
  ];

  function readComparatorInputs() {
    const data = {};
    for (const key of inputIds) {
      const el = $(`inp-${key}`);
      if (!el) continue;
      if (el.type === 'checkbox') {
        data[key] = el.checked;
      } else if (el.tagName === 'SELECT') {
        data[key] = el.value;
      } else {
        data[key] = Number(el.value || 0);
      }
    }
    return data;
  }

  function writeComparatorInputs(values) {
    for (const key of inputIds) {
      const el = $(`inp-${key}`);
      if (!el || values[key] === undefined) continue;
      if (el.type === 'checkbox') {
        el.checked = Boolean(values[key]);
      } else {
        el.value = values[key];
      }
    }
    renderComparator();
  }

  function renderSlabBreakdownList(containerId, slabs) {
    const el = $(containerId);
    if (!el) return;
    el.innerHTML = slabs
      .map(
        (s) => `
      <div class="slab-row">
        <span class="slab-label">${escapeHtml(s.label)} (${(s.rate * 100).toFixed(0)}%)</span>
        <span class="slab-val num">${formatINR(s.tax)}</span>
      </div>`
      )
      .join('');
  }

  function renderComparator() {
    const rawInputs = readComparatorInputs();
    const res = compareTaxRegimes(rawInputs);
    lastComparison = res;

    const { newRegime: nw, oldRegime: ol, recommendedRegime, savings, isTie, breakEven, advanceTax, itrDueDate } = res;

    // Verdict banner
    const verdictBox = $('verdict-banner');
    const verdictHeadline = $('verdict-headline');
    const verdictSub = $('verdict-sub');

    if (isTie && nw.totalTaxLiability === 0) {
      verdictBox.dataset.winner = 'tie';
      verdictHeadline.textContent = 'Zero Income Tax in Both Regimes (₹0)';
      verdictSub.textContent =
        'Your taxable income qualifies for complete rebate / exemption under both regimes. New Regime (Sec 202) requires no investment lock-in.';
    } else if (isTie) {
      verdictBox.dataset.winner = 'tie';
      verdictHeadline.textContent = `Equal Tax Liability: ${formatINR(nw.totalTaxLiability)}`;
      verdictSub.textContent = 'Both regimes yield identical tax. Default New Regime (Sec 202) simplifies documentation.';
    } else if (recommendedRegime === 'new') {
      verdictBox.dataset.winner = 'new';
      verdictHeadline.textContent = `Save ${formatINR(savings)} in New Tax Regime (Sec 202 / 115BAC)`;
      if (breakEven.neededExtraDeductions !== null && breakEven.neededExtraDeductions > 0) {
        verdictSub.textContent = `Old Regime needs ${formatINR(breakEven.neededExtraDeductions)} of eligible Chapter VI-A / HRA / 24(b) deductions (beyond Standard Deduction & 80CCD(2)) just to break even.`;
      } else {
        verdictSub.textContent = 'New Regime yields lower total tax including slab rates, 87A/156 rebate, surcharge & 4% cess.';
      }
    } else {
      verdictBox.dataset.winner = 'old';
      verdictHeadline.textContent = `Save ${formatINR(savings)} in Old Tax Regime`;
      verdictSub.textContent = `Your claimed Old Regime deductions (${formatINR(ol.totalDeductionsClaimed)}) outweigh the wider New Regime slabs.`;
    }

    // Visual summary KPIs
    $('kpi-new-tax').textContent = formatINR(nw.totalTaxLiability);
    $('kpi-old-tax').textContent = formatINR(ol.totalTaxLiability);
    $('kpi-new-eff').textContent = `${nw.effectiveTaxRate.toFixed(2)}% eff.`;
    $('kpi-old-eff').textContent = `${ol.effectiveTaxRate.toFixed(2)}% eff.`;
    $('kpi-monthly-tds').textContent =
      rawInputs.grossSalary > 0
        ? `${formatINR((recommendedRegime === 'new' ? nw : ol).monthlyTdsEstimate)} / mo`
        : 'N/A (Non-Salaried)';
    $('kpi-itr-due').textContent = itrDueDate;

    // Visual bar chart comparison
    const maxTax = Math.max(nw.totalTaxLiability, ol.totalTaxLiability, 1);
    $('bar-new-fill').style.width = `${Math.round((nw.totalTaxLiability / maxTax) * 100)}%`;
    $('bar-old-fill').style.width = `${Math.round((ol.totalTaxLiability / maxTax) * 100)}%`;
    $('bar-new-amount').textContent = formatINR(nw.totalTaxLiability);
    $('bar-old-amount').textContent = formatINR(ol.totalTaxLiability);

    // Side-by-side comparison table cells
    const setPair = (key, newVal, oldVal) => {
      const nEl = $(`cmp-new-${key}`);
      const oEl = $(`cmp-old-${key}`);
      if (nEl) nEl.textContent = newVal;
      if (oEl) oEl.textContent = oldVal;
    };

    setPair('gross', formatINR(nw.grossIncomeAllHeads), formatINR(ol.grossIncomeAllHeads));
    setPair('std', `-${formatINR(nw.deductionBreakdown.standardDeduction)}`, `-${formatINR(ol.deductionBreakdown.standardDeduction)}`);
    setPair('nps', `-${formatINR(nw.deductionBreakdown.employerNps80CCD2)}`, `-${formatINR(ol.deductionBreakdown.employerNps80CCD2)}`);

    const oldChapterViaPlusHra =
      ol.totalDeductionsClaimed -
      ol.deductionBreakdown.standardDeduction -
      ol.deductionBreakdown.employerNps80CCD2;
    setPair('via', '₹0', `-${formatINR(oldChapterViaPlusHra)}`);
    setPair('normal-taxable', formatINR(nw.normalTaxableIncome), formatINR(ol.normalTaxableIncome));
    setPair('cg-taxable', formatINR(nw.stcgTaxable + nw.ltcgTaxable), formatINR(ol.stcgTaxable + ol.ltcgTaxable));
    setPair('slab-tax', formatINR(nw.normalSlabTax), formatINR(ol.normalSlabTax));
    setPair('cg-tax', formatINR(nw.stcgTaxBeforeRebate + nw.ltcgTaxBeforeRebate), formatINR(ol.stcgTaxBeforeRebate + ol.ltcgTaxBeforeRebate));
    setPair(
      'rebate',
      `-${formatINR(nw.rebate87A + nw.marginalRelief87A)}`,
      `-${formatINR(ol.rebate87A + ol.marginalRelief87A)}`
    );
    setPair('surcharge', formatINR(nw.surcharge), formatINR(ol.surcharge));
    setPair('cess', formatINR(nw.cess), formatINR(ol.cess));
    setPair('total-tax', formatINR(nw.totalTaxLiability), formatINR(ol.totalTaxLiability));
    setPair('eff-rate', `${nw.effectiveTaxRate.toFixed(2)}%`, `${ol.effectiveTaxRate.toFixed(2)}%`);
    setPair('tds-paid', `-${formatINR(nw.tdsPaid)}`, `-${formatINR(ol.tdsPaid)}`);

    const fmtBalance = (bal) =>
      bal < 0 ? `${formatINR(Math.abs(bal))} (Refund)` : formatINR(bal);
    setPair('balance', fmtBalance(nw.netBalanceTax), fmtBalance(ol.netBalanceTax));

    // Marginal relief / Carry-forward alerts
    const noteEl = $('comparator-dynamic-notes');
    const notesList = [];
    if (nw.marginalRelief87A > 0) {
      notesList.push(
        `Sec 87A / 156 Marginal Relief applied in New Regime: reduced tax by ${formatINR(nw.marginalRelief87A)} so tax does not exceed income above ₹12,00,000.`
      );
    }
    if (nw.stcgTaxBeforeRebate + nw.ltcgTaxBeforeRebate > 0 && nw.normalTaxableIncome <= 1200000) {
      notesList.push(
        `Special-rate Capital Gains (STCG 20% / LTCG 12.5% above ₹1.25L) cannot be offset by Sec 87A/156 rebate in the New Regime.`
      );
    }
    if (nw.carryForwardBusinessLoss > 0) {
      notesList.push(
        `Unabsorbed Business/F&O Loss of ${formatINR(nw.carryForwardBusinessLoss)} cannot offset Salary (Sec 71(2A)/109) and is carried forward up to 8 years.`
      );
    }
    if (nw.surchargeRateApplied > 0 || ol.surchargeRateApplied > 0) {
      notesList.push(
        `Surcharge applied with 15% cap on STCG 111A / LTCG 112A and marginal relief at statutory surcharge thresholds.`
      );
    }

    if (notesList.length > 0) {
      noteEl.innerHTML = notesList.map((t) => `<p>${escapeHtml(t)}</p>`).join('');
      noteEl.hidden = false;
    } else {
      noteEl.innerHTML = '';
      noteEl.hidden = true;
    }

    // Slab details
    renderSlabBreakdownList('slab-list-new', nw.slabBreakdown);
    renderSlabBreakdownList('slab-list-old', ol.slabBreakdown);

    // Advance Tax schedule
    const advBody = $('advance-tax-tbody');
    const advNotice = $('advance-tax-notice');
    if (!advanceTax.applicable) {
      advNotice.textContent = advanceTax.exemptReason;
      advNotice.hidden = false;
      advBody.innerHTML = `<tr><td colspan="4" class="muted-cell">No Advance Tax installments required.</td></tr>`;
    } else {
      advNotice.hidden = true;
      advBody.innerHTML = advanceTax.installments
        .map(
          (inst) => `
        <tr>
          <td><strong>${escapeHtml(inst.dueDate)}</strong></td>
          <td>${escapeHtml(inst.label)}</td>
          <td class="num">${inst.cumulativePct}%</td>
          <td class="num"><strong>${formatINR(inst.installmentAmount)}</strong></td>
        </tr>`
        )
        .join('');
    }
  }

  // Bind Comparator live events
  for (const key of inputIds) {
    const el = $(`inp-${key}`);
    if (el) {
      el.addEventListener('input', renderComparator);
      el.addEventListener('change', renderComparator);
    }
  }

  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const presetKey = btn.getAttribute('data-preset');
      const preset = PRESETS[presetKey];
      if (!preset) return;
      document.querySelectorAll('[data-preset]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      writeComparatorInputs(preset);
      showToast(`Loaded preset: ${preset.label}`, 'success');
    });
  });

  // HRA inline calculator
  const hraBtn = $('btn-calc-hra');
  if (hraBtn) {
    hraBtn.addEventListener('click', () => {
      const exemption = calculateHraExemption({
        basicSalary: $('hra-basic').value,
        da: $('hra-da').value,
        hraReceived: $('hra-received').value,
        rentPaid: $('hra-rent').value,
        isMetro: $('hra-metro').value === 'metro',
      });
      $('inp-hraExemption').value = exemption;
      renderComparator();
      showToast(`Applied HRA Exemption of ${formatINR(exemption)} to Old Regime`, 'success');
    });
  }

  // -----------------------------
  // MODULE 2: AIS / 26AS / FORM 16 READER
  // -----------------------------
  function renderAisResult() {
    const summaryEl = $('ais-summary-grid');
    const alertsEl = $('ais-alerts-list');
    const cardsEl = $('ais-entries-list');
    const applyBtn = $('btn-apply-ais-to-calc');

    if (!lastParsedAis) {
      summaryEl.hidden = true;
      alertsEl.innerHTML = '';
      cardsEl.innerHTML = `<div class="empty-state">Load a sample AIS JSON / 26AS CSV above or paste your own data to extract TDS, SFT turnover, mismatches, and bilingual English/Hindi explanations.</div>`;
      applyBtn.disabled = true;
      return;
    }

    const { meta, summary, entries, alerts, labels } = lastParsedAis;
    const t = labels[aisLanguage];

    summaryEl.hidden = false;
    $('ais-meta-badge').textContent = `${meta.format.toUpperCase()} · PAN ${meta.pan} · TY ${meta.taxYear}`;
    $('ais-lbl-income').textContent = t.summaryIncome;
    $('ais-lbl-tds').textContent = t.summaryTds;
    $('ais-lbl-turnover').textContent = t.summaryTurnover;
    $('ais-lbl-alerts').textContent = t.summaryAlerts;

    $('ais-val-income').textContent = formatINR(summary.totalIncomeCredits);
    $('ais-val-tds').textContent = formatINR(summary.totalTdsCredited);
    $('ais-val-turnover').textContent = formatINR(summary.equityAndFoTurnover);
    $('ais-val-alerts').textContent = String(summary.alertCount);

    if (alerts.length === 0) {
      alertsEl.innerHTML = `<div class="notice notice--success">${escapeHtml(t.noAlerts)}</div>`;
    } else {
      alertsEl.innerHTML = alerts
        .map(
          (a) => `
        <div class="notice ${a.severity === 'warning' ? 'notice--warn' : 'notice--info'}">
          <strong>${a.severity === 'warning' ? (aisLanguage === 'hi' ? 'सावधानी / अंतर:' : 'Discrepancy Alert:') : (aisLanguage === 'hi' ? 'सूचना:' : 'Guidance:')}</strong>
          ${escapeHtml(a[aisLanguage])}
        </div>`
        )
        .join('');
    }

    cardsEl.innerHTML = entries
      .map((entry) => {
        const exp = entry.explainer[aisLanguage];
        return `
      <article class="ais-entry-card">
        <div class="ais-entry-head">
          <div>
            <span class="sec-tag">${escapeHtml(entry.rawSection)} → ${escapeHtml(entry.explainer.act2025)}</span>
            <h4>${escapeHtml(exp.title)}</h4>
            <p class="ais-party">${escapeHtml(entry.party)} · TAN/Ref: <code>${escapeHtml(entry.tan)}</code> ${entry.note ? `· ${escapeHtml(entry.note)}` : ''}</p>
          </div>
          <div class="ais-amounts">
            <div><span class="meta-cap">Reported</span> <strong class="num">${formatINR(entry.amount)}</strong></div>
            <div><span class="meta-cap">TDS</span> <strong class="num text-teal">${formatINR(entry.tds)}</strong></div>
          </div>
        </div>
        <div class="ais-explain-grid">
          <div>
            <span class="explain-label">${escapeHtml(t.whatIsIt)}</span>
            <p>${escapeHtml(exp.meaning)}</p>
          </div>
          <div>
            <span class="explain-label">${escapeHtml(t.whereInItr)}</span>
            <p>${escapeHtml(exp.itrMapping)}</p>
          </div>
          <div>
            <span class="explain-label">${escapeHtml(t.actionStep)}</span>
            <p>${escapeHtml(exp.action)}</p>
          </div>
        </div>
      </article>`;
      })
      .join('');

    applyBtn.disabled = false;
  }

  let lastRawDocText = '';
  let lastUploadSourceLabel = '';

  function applyParsedDocToWorkbench(parsed, { sourceName = '', applyComparator = true } = {}) {
    if (!parsed) return;
    if (applyComparator) {
      const current = readComparatorInputs();
      const p = parsed.prefill || {};
      const nextInputs = {
        ...current,
        grossSalary: p.grossSalary || current.grossSalary,
        basicPlusDa: p.basicPlusDa || (p.grossSalary ? Math.round(p.grossSalary * 0.5) : current.basicPlusDa),
        tdsPaid: p.tdsPaid || current.tdsPaid,
        hraExemption: p.hraExemption || current.hraExemption,
        employerNps80CCD2: p.employerNps80CCD2 || current.employerNps80CCD2,
        sec80C: p.sec80C || current.sec80C,
        sec80D: p.sec80D || current.sec80D,
        otherOldDeductions: p.otherOldDeductions || current.otherOldDeductions,
        ...(p.businessProfit ? { businessProfit: p.businessProfit, isPresumptive: Boolean(p.isPresumptive) } : {}),
        ...(p.savingsInterest ? { savingsInterest: p.savingsInterest } : {}),
        ...(p.otherIncome ? { otherIncome: p.otherIncome } : {}),
        ...(p.stcg111A ? { stcg111A: p.stcg111A } : {}),
        ...(p.ltcg112A ? { ltcg112A: p.ltcg112A } : {}),
      };
      writeComparatorInputs(nextInputs);

      // Sync Module 3B Form 16 vs AIS Reconciler inputs automatically
      const fmt = parsed.meta?.format || '';
      if (fmt === 'salary-pdf' || fmt === 'form16' || fmt === 'form16-pdf') {
        if ($('rec-f16-sal') && p.grossSalary > 0) $('rec-f16-sal').value = String(p.grossSalary);
        if ($('rec-f16-tds') && p.tdsPaid >= 0) $('rec-f16-tds').value = String(p.tdsPaid);
      } else {
        if ($('rec-ais-sal') && p.grossSalary > 0) $('rec-ais-sal').value = String(p.grossSalary);
        if ($('rec-ais-tds') && p.tdsPaid >= 0) $('rec-ais-tds').value = String(p.tdsPaid);
        if ($('rec-ais-int') && (p.savingsInterest + p.otherIncome) > 0) {
          $('rec-ais-int').value = String(p.savingsInterest + p.otherIncome);
        }
      }
      if (typeof renderForm16Reconciler === 'function') renderForm16Reconciler();
    }

    const statusBanner = $('top-doc-status');
    if (statusBanner && sourceName) {
      statusBanner.hidden = false;
      statusBanner.className = 'notice notice--success';
      const fmtLabel = String(parsed.meta?.format || 'doc').toUpperCase();
      const multNote = parsed.meta?.isMonthlyPayslip
        ? ` (${parsed.meta.annualMultiplier}× Monthly->Annual)`
        : '';
      statusBanner.textContent = `Loaded "${sourceName}" [${fmtLabel}${multNote}] locally -> Gross Salary: ${formatINR(parsed.prefill.grossSalary)}, TDS: ${formatINR(parsed.prefill.tdsPaid)}, Sec 80C/PF: ${formatINR(parsed.prefill.sec80C)} applied to Tax Comparator & Reconciler.`;
    }
  }

  function runAisParse(rawText, opts = {}) {
    try {
      const annualizePayslip = $('chk-annualize-payslip') ? $('chk-annualize-payslip').checked : true;
      lastRawDocText = rawText;
      lastParsedAis = parseTaxDocument(rawText, { annualizePayslip });
      renderAisResult();
      if (opts.autoApply) {
        applyParsedDocToWorkbench(lastParsedAis, { sourceName: opts.sourceName || lastUploadSourceLabel || 'Uploaded File', applyComparator: true });
      }
      showToast(`Extracted ${lastParsedAis.summary.totalEntries} local entries (${lastParsedAis.meta.format.toUpperCase()})`, 'success');
    } catch (err) {
      const statusBanner = $('top-doc-status');
      if (statusBanner && opts.sourceName) {
        statusBanner.hidden = false;
        statusBanner.className = 'notice notice--warn';
        statusBanner.textContent = err.message || 'Unable to parse file';
      }
      showToast(err.message || 'Unable to parse document', 'warn');
    }
  }

  async function handleLocalTaxFile(file, { password = '', autoApply = true } = {}) {
    if (!file) return;
    lastUploadSourceLabel = file.name;
    const statusBanner = $('top-doc-status');
    if (statusBanner) {
      statusBanner.hidden = false;
      statusBanner.className = 'notice notice--info';
      statusBanner.textContent = `Reading "${file.name}" (${(file.size / 1024).toFixed(1)} KB) 100% locally in browser…`;
    }
    try {
      let textContent = '';
      if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
        const bytes = await file.arrayBuffer();
        const extracted = await extractPdfTextFromBytes(bytes, {
          password: password.trim(),
          vendorBaseUrl: './assets/vendor',
        });
        textContent = extracted.text;
      } else {
        textContent = await file.text();
      }
      $('ais-raw-input').value = textContent;
      runAisParse(textContent, { autoApply, sourceName: file.name });
    } catch (err) {
      if (statusBanner) {
        statusBanner.hidden = false;
        statusBanner.className = 'notice notice--warn';
        statusBanner.textContent = err.message || 'Failed to read local file.';
      }
      showToast(err.message || 'Failed to read local file.', 'warn');
    }
  }

  $('btn-parse-ais').addEventListener('click', () => {
    runAisParse($('ais-raw-input').value, { autoApply: false });
  });

  $('btn-sample-ais-json').addEventListener('click', () => {
    $('ais-raw-input').value = SAMPLE_SALARIED_FO_AIS_JSON;
    runAisParse(SAMPLE_SALARIED_FO_AIS_JSON);
  });

  $('btn-sample-26as-csv').addEventListener('click', () => {
    $('ais-raw-input').value = SAMPLE_FREELANCER_26AS_CSV;
    runAisParse(SAMPLE_FREELANCER_26AS_CSV);
  });

  $('btn-sample-form16').addEventListener('click', () => {
    $('ais-raw-input').value = SAMPLE_FORM16_TEXT;
    runAisParse(SAMPLE_FORM16_TEXT);
  });

  $('ais-file-upload').addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const pwd = $('ais-pdf-password')?.value || $('top-doc-password')?.value || '';
    await handleLocalTaxFile(file, { password: pwd, autoApply: true });
    ev.target.value = '';
  });

  if ($('top-doc-upload')) {
    $('top-doc-upload').addEventListener('change', async (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const pwd = $('top-doc-password')?.value || $('ais-pdf-password')?.value || '';
      await handleLocalTaxFile(file, { password: pwd, autoApply: true });
      ev.target.value = '';
    });
  }

  if ($('chk-annualize-payslip')) {
    $('chk-annualize-payslip').addEventListener('change', () => {
      if (lastRawDocText) {
        runAisParse(lastRawDocText, { autoApply: true, sourceName: lastUploadSourceLabel || 'Salary Document' });
      }
    });
  }

  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      aisLanguage = btn.getAttribute('data-lang') === 'hi' ? 'hi' : 'en';
      document.querySelectorAll('[data-lang]').forEach((b) => {
        const active = b.getAttribute('data-lang') === aisLanguage;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      renderAisResult();
    });
  });

  $('btn-apply-ais-to-calc').addEventListener('click', () => {
    if (!lastParsedAis) return;
    applyParsedDocToWorkbench(lastParsedAis, { sourceName: lastUploadSourceLabel || 'Parsed Document', applyComparator: true });
    showToast('Extracted Salary / Form 16 / AIS figures applied to TY 2026-27 Comparator', 'success');
    $('comparator').scrollIntoView({ behavior: 'smooth' });
  });

  // -----------------------------
  // MODULE 3: F&O & 44ADA AUDIT CALCULATOR
  // -----------------------------
  function renderFoAndPresumptive() {
    const foRes = calculateFoTurnover({
      futuresProfit: $('fo-fut-profit').value,
      futuresLoss: $('fo-fut-loss').value,
      optionsProfit: $('fo-opt-profit').value,
      optionsLoss: $('fo-opt-loss').value,
      optionSalePremium: $('fo-opt-premium').value,
      premiumAlreadyNettedInPnl: $('fo-premium-netted').checked,
      intradayProfit: $('fo-intra-profit').value,
      intradayLoss: $('fo-intra-loss').value,
      otherBusinessTurnover: $('fo-other-turnover').value,
      digitalTxnPct: $('fo-digital-pct').value,
      optedOutOf44ADRecently: $('fo-opted-out').checked,
    });

    lastFoResult = foRes;

    $('fo-out-fut-turn').textContent = formatINR(foRes.futuresTurnover);
    $('fo-out-opt-turn').textContent = formatINR(foRes.optionsTurnover);
    $('fo-out-fo-turn').textContent = formatINR(foRes.foTurnover);
    $('fo-out-intra-turn').textContent = formatINR(foRes.intradayTurnover);
    $('fo-out-combined-turn').textContent = formatINR(foRes.totalCombinedTurnover);
    $('fo-out-net-profit').textContent = formatINR(foRes.netTotalProfit);

    const foBadge = $('fo-audit-badge');
    const foAlertText = $('fo-audit-reasons');
    if (foRes.auditStatus === 'mandatory') {
      foBadge.dataset.status = 'alert';
      foBadge.textContent = 'Mandatory Tax Audit u/s 44AB (Sec 63)';
    } else if (foRes.auditStatus === 'conditional_44ad') {
      foBadge.dataset.status = 'warn';
      foBadge.textContent = 'Audit Trigger Risk u/s 44AD(4) / 44AB(e)';
    } else {
      foBadge.dataset.status = 'ok';
      foBadge.textContent = `No Tax Audit Required (Limit: ${formatINR(foRes.auditThreshold)})`;
    }
    foAlertText.innerHTML = foRes.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join('');

    // Presumptive 44ADA / 44AD
    const pres = calculatePresumptiveTax({
      scheme: $('pres-scheme').value,
      digitalReceipts: $('pres-digital').value,
      cashReceipts: $('pres-cash').value,
      actualExpenses: $('pres-expenses').value,
    });

    $('pres-out-total').textContent = formatINR(pres.totalReceipts);
    $('pres-out-cash-pct').textContent = `${pres.cashRatioPct.toFixed(1)}% (${pres.cashWithin5Pct ? '≤ 5% Enhanced Limit' : '> 5% Standard Limit'})`;
    $('pres-out-limit').textContent = formatINR(pres.turnoverLimit);
    $('pres-out-profit').textContent = formatINR(pres.presumptiveIncome);
    $('pres-out-actual').textContent = formatINR(pres.actualProfit);
    $('pres-out-adv').textContent = pres.advanceTaxRule;

    const presBadge = $('pres-audit-badge');
    presBadge.dataset.status = !pres.eligible ? 'alert' : pres.lowerProfitAuditRisk ? 'warn' : 'ok';
    presBadge.textContent = pres.eligible
      ? `Eligible for ${pres.scheme} (${pres.presumptiveRateLabel})`
      : `Exceeds ${pres.scheme} Limit — Tax Audit Applies`;
    $('pres-audit-msg').textContent = pres.auditAlert;
  }

  [
    'fo-fut-profit',
    'fo-fut-loss',
    'fo-opt-profit',
    'fo-opt-loss',
    'fo-opt-premium',
    'fo-premium-netted',
    'fo-intra-profit',
    'fo-intra-loss',
    'fo-other-turnover',
    'fo-digital-pct',
    'fo-opted-out',
    'pres-scheme',
    'pres-digital',
    'pres-cash',
    'pres-expenses',
  ].forEach((id) => {
    const el = $(id);
    if (el) {
      el.addEventListener('input', renderFoAndPresumptive);
      el.addEventListener('change', renderFoAndPresumptive);
    }
  });

  $('btn-apply-fo-to-calc').addEventListener('click', () => {
    if (!lastFoResult) return;
    const current = readComparatorInputs();
    writeComparatorInputs({
      ...current,
      businessProfit: Math.round(lastFoResult.netTotalProfit),
      isPresumptive: false,
    });
    showToast(`Applied F&O / Intraday Net P&L (${formatINR(lastFoResult.netTotalProfit)}) to Comparator`, 'success');
    $('comparator').scrollIntoView({ behavior: 'smooth' });
  });

  $('btn-apply-pres-to-calc').addEventListener('click', () => {
    const pres = calculatePresumptiveTax({
      scheme: $('pres-scheme').value,
      digitalReceipts: $('pres-digital').value,
      cashReceipts: $('pres-cash').value,
      actualExpenses: $('pres-expenses').value,
    });
    const current = readComparatorInputs();
    writeComparatorInputs({
      ...current,
      businessProfit: Math.round(pres.taxableProfitForComparator),
      isPresumptive: pres.eligible,
    });
    showToast(`Applied ${pres.scheme} Profit (${formatINR(pres.taxableProfitForComparator)}) to Comparator`, 'success');
    $('comparator').scrollIntoView({ behavior: 'smooth' });
  });

  // -----------------------------
  // MODULE 3B: CRYPTO VDA, LTCG HARVESTING & FORM 16 VS AIS RECONCILER
  // -----------------------------
  function renderVdaAndHarvesting() {
    if (!$('vda-gains')) return;
    const res = computeVdaAndHarvesting({
      vdaGains: $('vda-gains').value,
      vdaTds194S: $('vda-tds').value,
      realizedEquityLtcg: $('harvest-realized').value,
      unrealizedEquityLtcg: $('harvest-unrealized').value,
    });
    $('out-vda-tax').textContent = formatINR(res.totalVdaTax);
    $('out-vda-net').textContent =
      res.vdaTdsRefund > 0
        ? `(${formatINR(res.vdaTdsRefund)} Refund)`
        : formatINR(res.netVdaPayable);
    $('out-harvest-room').textContent = formatINR(res.remainingExemptionRoom);
    $('out-harvest-saved').textContent = formatINR(res.futureTaxSaved);

    const noteEl = $('out-vda-note');
    if (res.unabsorbedVdaLoss > 0) {
      noteEl.className = 'notice notice--warn';
      noteEl.textContent = `VDA Loss of ${formatINR(res.unabsorbedVdaLoss)} cannot be set off against salary, business, or stock gains u/s 115BBH. Harvest ${formatINR(res.harvestableGainNow)} in Equity LTCG before 31 Mar to save ${formatINR(res.futureTaxSaved)} future tax.`;
    } else {
      noteEl.className = 'notice notice--info';
      noteEl.textContent = `Harvest Suggestion: You can book up to ${formatINR(res.harvestableGainNow)} of tax-free Equity LTCG before 31 Mar (saves ${formatINR(res.futureTaxSaved)} at 12.5% + 4% cess u/s 112A).`;
    }
  }

  function renderForm16Reconciler() {
    if (!$('rec-f16-sal')) return;
    const rec = reconcileForm16VsAis({
      form16Salary: $('rec-f16-sal').value,
      aisSalary: $('rec-ais-sal').value,
      form16Tds: $('rec-f16-tds').value,
      aisTds: $('rec-ais-tds').value,
      bankInterestAis: $('rec-ais-int').value,
      declaredInterest: $('rec-dec-int').value,
      dividendAis: $('rec-ais-div').value,
      declaredDividend: $('rec-dec-div').value,
      rsuVestInr: $('rec-rsu').value,
      foreignAssetsInr: $('rec-fa').value,
    });
    const statusEl = $('out-reconcile-status');
    const flagsEl = $('out-reconcile-flags');
    statusEl.className =
      rec.status === 'MISMATCH_DETECTED'
        ? 'notice notice--warn'
        : rec.status === 'REVIEW_REQUIRED'
          ? 'notice notice--warn'
          : 'notice notice--info';
    statusEl.innerHTML = `<strong>Status: ${escapeHtml(rec.status.replace(/_/g, ' '))}</strong> · Recommended Filing Form: <strong>${escapeHtml(rec.recommendedItr)}</strong>`;
    if (rec.flags.length === 0) {
      flagsEl.innerHTML = '<li style="color:#0F766E;">All checked Form 16, AIS, Interest &amp; Foreign Asset disclosures match cleanly.</li>';
    } else {
      flagsEl.innerHTML = rec.flags
        .map((f) => `<li><strong>${escapeHtml(f.title)}:</strong> ${escapeHtml(f.detail)}</li>`)
        .join('');
    }
  }

  [
    'vda-gains',
    'vda-tds',
    'harvest-realized',
    'harvest-unrealized',
  ].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('input', renderVdaAndHarvesting);
  });

  [
    'rec-f16-sal',
    'rec-ais-sal',
    'rec-f16-tds',
    'rec-ais-tds',
    'rec-ais-int',
    'rec-dec-int',
    'rec-ais-div',
    'rec-dec-div',
    'rec-rsu',
    'rec-fa',
  ].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('input', renderForm16Reconciler);
  });

  const fillSampleReconcileBtn = $('btn-fill-sample-reconcile');
  if (fillSampleReconcileBtn) {
    fillSampleReconcileBtn.addEventListener('click', () => {
      $('vda-gains').value = '240000';
      $('vda-tds').value = '19500';
      $('harvest-realized').value = '35000';
      $('harvest-unrealized').value = '120000';
      $('rec-f16-sal').value = '1840000';
      $('rec-ais-sal').value = '1895000';
      $('rec-f16-tds').value = '210000';
      $('rec-ais-tds').value = '204000';
      $('rec-ais-int').value = '26500';
      $('rec-dec-int').value = '12000';
      $('rec-ais-div').value = '18000';
      $('rec-dec-div').value = '12000';
      $('rec-rsu').value = '480000';
      $('rec-fa').value = '350000';
      renderVdaAndHarvesting();
      renderForm16Reconciler();
      showToast('Loaded Sample Salaried + VDA + Foreign RSU Mismatch Case', 'info');
    });
  }

  renderVdaAndHarvesting();
  renderForm16Reconciler();

  // -----------------------------
  // MODULE 4: REPORT VAULT & CA EXPORT
  // -----------------------------
  async function refreshVaultList() {
    const reports = await vault.listReports();
    const tbody = $('vault-tbody');
    if (!reports || reports.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="muted-cell">No saved tax computations yet. Run a comparison above and click "Save Snapshot to Vault".</td></tr>`;
      return;
    }

    tbody.innerHTML = reports
      .map((r) => {
        const dt = r.created_at
          ? new Date(r.created_at).toLocaleString('en-IN', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })
          : '—';
        const winnerBadge =
          r.recommended_regime === 'new'
            ? '<span class="badge badge--teal">New (Sec 202)</span>'
            : '<span class="badge badge--navy">Old Regime</span>';
        return `
      <tr>
        <td>
          <strong>${escapeHtml(r.profile_name)}</strong>
          ${r.notes ? `<div class="vault-note">${escapeHtml(r.notes)}</div>` : ''}
        </td>
        <td class="num">${formatINR(r.gross_income)}</td>
        <td>${winnerBadge}</td>
        <td class="num text-teal"><strong>${formatINR(r.tax_savings)}</strong></td>
        <td class="small-muted">${escapeHtml(dt)}</td>
        <td class="vault-actions">
          <button type="button" class="btn-xs" data-vault-load="${escapeHtml(r.id)}">Load</button>
          <button type="button" class="btn-xs" data-vault-print="${escapeHtml(r.id)}">CA Report</button>
          <button type="button" class="btn-xs btn-xs--danger" data-vault-del="${escapeHtml(r.id)}">Delete</button>
        </td>
      </tr>`;
      })
      .join('');

    tbody.querySelectorAll('[data-vault-load]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-vault-load');
        const found = reports.find((item) => String(item.id) === String(id));
        if (found?.payload?.inputs) {
          writeComparatorInputs(found.payload.inputs);
          showToast(`Loaded "${found.profile_name}" into Comparator`, 'success');
          $('comparator').scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    tbody.querySelectorAll('[data-vault-print]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-vault-print');
        const found = reports.find((item) => String(item.id) === String(id));
        if (found?.payload) {
          openCaSummary({
            profileName: found.profile_name,
            comparison: compareTaxRegimes(found.payload.inputs),
            foSummary: found.payload.foSummary,
            notes: found.notes,
          });
        }
      });
    });

    tbody.querySelectorAll('[data-vault-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-vault-del');
        await vault.deleteReport(id);
        await refreshVaultList();
        showToast('Report removed from vault', 'info');
      });
    });
  }

  function openCaSummary({ profileName, comparison, foSummary, notes }) {
    const html = buildPrintableCaSummaryHtml({ profileName, comparison, foSummary, notes });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, '_blank', 'noopener');
    if (!win) {
      // Fallback direct download if popups are blocked
      const a = document.createElement('a');
      a.href = url;
      a.download = `taxease-ca-summary-ty2026-27.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  }

  async function handleSaveSnapshot() {
    if (!lastComparison) return;
    const profileInput = $('vault-profile-name');
    const notesInput = $('vault-notes');
    const profileName =
      (profileInput?.value || '').trim() ||
      `TY 2026-27 Profile (${formatINR(lastComparison.newRegime.grossIncomeAllHeads)})`;

    const foSummary = lastFoResult
      ? {
          foTurnover: lastFoResult.foTurnover,
          netFoProfit: lastFoResult.netFoProfit,
          intradayTurnover: lastFoResult.intradayTurnover,
          auditStatusLabel:
            lastFoResult.auditStatus === 'mandatory'
              ? 'Mandatory Tax Audit u/s 44AB'
              : lastFoResult.auditStatus === 'conditional_44ad'
                ? 'Potential Audit u/s 44AD(4)'
                : 'No Tax Audit Triggered',
        }
      : null;

    await vault.saveReport({
      profileName,
      notes: (notesInput?.value || '').trim(),
      comparison: lastComparison,
      foSummary,
      aisSummary: lastParsedAis ? lastParsedAis.summary : null,
    });

    if (profileInput) profileInput.value = '';
    if (notesInput) notesInput.value = '';
    await refreshVaultList();
    showToast(`Saved "${profileName}" (${vault.mode === 'sqlite' ? 'SQLite DB' : 'Browser Storage'})`, 'success');
  }

  $('btn-save-to-vault').addEventListener('click', handleSaveSnapshot);
  $('btn-vault-save-inline').addEventListener('click', handleSaveSnapshot);

  $('btn-print-ca-summary').addEventListener('click', () => {
    if (!lastComparison) return;
    openCaSummary({
      profileName: ($('vault-profile-name')?.value || '').trim() || 'Resident Individual Taxpayer',
      comparison: lastComparison,
      foSummary: lastFoResult,
      notes: ($('vault-notes')?.value || '').trim(),
    });
  });

  $('btn-download-ca-html').addEventListener('click', () => {
    if (!lastComparison) return;
    const html = buildPrintableCaSummaryHtml({
      profileName: ($('vault-profile-name')?.value || '').trim() || 'Resident Individual Taxpayer',
      comparison: lastComparison,
      foSummary: lastFoResult,
      notes: ($('vault-notes')?.value || '').trim(),
    });
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'TaxEase-India-TY2026-27-CA-Summary.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    showToast('Downloaded CA-ready Tax Summary HTML', 'success');
  });

  if ($('btn-vault-export-json')) {
    $('btn-vault-export-json').addEventListener('click', async () => {
      const reports = await vault.listReports();
      const payload = JSON.stringify({ exportedAt: new Date().toISOString(), app: 'TaxEase India', reports }, null, 2);
      const blob = new Blob([payload], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taxease-local-vault-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Exported ${reports.length} local vault snapshots (.json)`, 'success');
    });
  }

  if ($('vault-import-file')) {
    $('vault-import-file').addEventListener('change', async (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.reports) ? parsed.reports : [];
        if (list.length === 0) throw new Error('No vault reports found in JSON backup.');
        let imported = 0;
        for (const r of list) {
          if (r?.payload?.inputs) {
            await vault.saveReport({
              profileName: r.profile_name || 'Imported Snapshot',
              notes: r.notes || '',
              comparison: compareTaxRegimes(r.payload.inputs),
              foSummary: r.payload.foSummary || null,
              aisSummary: r.payload.aisSummary || null,
            });
            imported++;
          }
        }
        await refreshVaultList();
        showToast(`Imported ${imported} snapshot(s) from "${file.name}"`, 'success');
      } catch (err) {
        showToast(err.message || 'Invalid JSON vault backup file', 'warn');
      } finally {
        ev.target.value = '';
      }
    });
  }

  // Initialize default states cleanly
  writeComparatorInputs(PRESETS.salariedEquity);
  renderAisResult();
  renderFoAndPresumptive();

  vault.detectBackend().then((status) => {
    const badge = $('vault-backend-status');
    if (badge) {
      badge.textContent = status.detail;
      badge.dataset.mode = status.mode;
    }
    refreshVaultList();
  });
});
