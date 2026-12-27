/**
 * TaxEase India — Tax Report Vault Client & CA-Ready Report Generator
 * Syncs with local FastAPI + SQLite API (127.0.0.1:8001) when running locally,
 * and gracefully falls back to browser localStorage when hosted statically on GitHub Pages.
 */

import { formatINR } from './tax-engine.js';

const LOCAL_STORAGE_KEY = 'taxease_india_vault_v1';
const DEFAULT_API_BASE = 'http://127.0.0.1:8001';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isLocalHostname() {
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export class VaultClient {
  constructor() {
    this.mode = 'localStorage'; // 'sqlite' | 'localStorage'
    this.apiBase = DEFAULT_API_BASE;
  }

  async detectBackend() {
    if (!isLocalHostname()) {
      this.mode = 'localStorage';
      return { mode: this.mode, detail: 'Static mode (Browser Local Storage)' };
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1100);
      const res = await fetch(`${this.apiBase}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      clearTimeout(timer);
      if (res.ok) {
        const data = await res.json();
        if (data && data.status === 'ok') {
          this.mode = 'sqlite';
          return { mode: 'sqlite', detail: 'SQLite API Connected (127.0.0.1:8001)' };
        }
      }
    } catch {
      // FastAPI not running locally; silently fall back to localStorage
    }
    this.mode = 'localStorage';
    return { mode: 'localStorage', detail: 'Browser Local Storage (FastAPI offline)' };
  }

  readLocalReports() {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  writeLocalReports(reports) {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(reports));
  }

  async listReports() {
    if (this.mode === 'sqlite') {
      try {
        const res = await fetch(`${this.apiBase}/api/reports`);
        if (res.ok) return await res.json();
      } catch {
        this.mode = 'localStorage';
      }
    }
    return this.readLocalReports();
  }

  async saveReport(entry) {
    const recordBody = {
      profile_name: entry.profileName,
      tax_year: '2026-27',
      recommended_regime: entry.comparison.recommendedRegime,
      new_regime_tax: entry.comparison.newRegime.totalTaxLiability,
      old_regime_tax: entry.comparison.oldRegime.totalTaxLiability,
      tax_savings: entry.comparison.savings,
      gross_income: Math.round(entry.comparison.newRegime.grossIncomeAllHeads),
      notes: entry.notes || '',
      payload: {
        inputs: entry.comparison.inputs,
        newRegime: entry.comparison.newRegime,
        oldRegime: entry.comparison.oldRegime,
        advanceTax: entry.comparison.advanceTax,
        itrDueDate: entry.comparison.itrDueDate,
        foSummary: entry.foSummary || null,
        aisSummary: entry.aisSummary || null,
      },
    };

    if (this.mode === 'sqlite') {
      try {
        const res = await fetch(`${this.apiBase}/api/reports`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recordBody),
        });
        if (res.ok) {
          return await res.json();
        }
      } catch {
        this.mode = 'localStorage';
      }
    }

    const existing = this.readLocalReports();
    const localRecord = {
      id: Date.now(),
      ...recordBody,
      created_at: new Date().toISOString(),
    };
    const updated = [localRecord, ...existing].slice(0, 50);
    this.writeLocalReports(updated);
    return localRecord;
  }

  async deleteReport(id) {
    if (this.mode === 'sqlite') {
      try {
        const res = await fetch(`${this.apiBase}/api/reports/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
        if (res.ok) return true;
      } catch {
        this.mode = 'localStorage';
      }
    }
    const existing = this.readLocalReports();
    const updated = existing.filter((item) => String(item.id) !== String(id));
    this.writeLocalReports(updated);
    return true;
  }
}

/**
 * Generates a standalone, CA-ready printable HTML Tax Computation Summary for Tax Year 2026-27.
 */
export function buildPrintableCaSummaryHtml({
  profileName = 'Individual Resident Taxpayer',
  comparison,
  foSummary = null,
  notes = '',
}) {
  const { newRegime, oldRegime, recommendedRegime, savings, advanceTax, itrDueDate, inputs } = comparison;
  const winnerLabel =
    recommendedRegime === 'new'
      ? 'New Tax Regime (Sec 202 / 115BAC)'
      : 'Old Tax Regime (Chapter VI-A)';
  const generatedDate = new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const advanceRows = advanceTax.applicable
    ? advanceTax.installments
        .map(
          (inst) => `
      <tr>
        <td>${escapeHtml(inst.dueDate)}</td>
        <td>${escapeHtml(inst.label)}</td>
        <td class="num">${inst.cumulativePct}%</td>
        <td class="num">${formatINR(inst.installmentAmount)}</td>
        <td class="num">${formatINR(inst.cumulativeAmount)}</td>
      </tr>`
        )
        .join('')
    : `<tr><td colspan="5">${escapeHtml(advanceTax.exemptReason)}</td></tr>`;

  const foSectionHtml = foSummary
    ? `
    <section class="block">
      <h2>3. F&amp;O &amp; Presumptive Audit Summary (ICAI 10th Ed. / Sec 44ADA &amp; Sec 44AB)</h2>
      <table>
        <tbody>
          <tr><td>Combined Non-Speculative F&amp;O Turnover</td><td class="num">${formatINR(foSummary.foTurnover || 0)}</td></tr>
          <tr><td>Net F&amp;O Profit / (Loss)</td><td class="num">${formatINR(foSummary.netFoProfit || 0)}</td></tr>
          <tr><td>Intraday Speculative Turnover</td><td class="num">${formatINR(foSummary.intradayTurnover || 0)}</td></tr>
          <tr><td>Audit Applicability</td><td>${escapeHtml(foSummary.auditStatusLabel || 'Checked')}</td></tr>
        </tbody>
      </table>
    </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>CA Tax Computation Summary — TY 2026-27 (${escapeHtml(profileName)})</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0F2740; margin: 28px; line-height: 1.5; background: #fff; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #163A5F; padding-bottom: 14px; margin-bottom: 18px; }
    .brand { font-size: 20px; font-weight: 700; color: #163A5F; }
    .sub { font-size: 12px; color: #475569; }
    .verdict { background: #ECFDF5; border: 1px solid #0F766E; border-radius: 6px; padding: 12px 16px; margin-bottom: 18px; }
    .verdict strong { color: #0F766E; font-size: 15px; }
    h2 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; color: #163A5F; margin: 20px 0 8px; border-bottom: 1px solid #DCE3EC; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 12px; }
    th, td { border: 1px solid #DCE3EC; padding: 7px 10px; text-align: left; }
    th { background: #F6F8FB; font-weight: 600; color: #163A5F; }
    .num { text-align: right; font-variant-numeric: tabular-nums; font-weight: 500; }
    .total-row td { font-weight: 700; background: #F6F8FB; }
    .note { font-size: 12px; color: #475569; margin-top: 14px; border-top: 1px dashed #CBD5E1; padding-top: 10px; }
    .print-btn { background: #163A5F; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; cursor: pointer; font-weight: 600; }
    @media print { .no-print { display: none; } body { margin: 12mm; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">TaxEase India — Computation Statement (TY 2026-27)</div>
      <div class="sub">Prepared under Income-tax Act, 2025 &amp; Finance Act, 2026 (1 Apr 2026 – 31 Mar 2027)</div>
      <div class="sub">Profile: <strong>${escapeHtml(profileName)}</strong> · Age Bracket: ${escapeHtml(inputs.ageBracket)} · Residential Status: ${inputs.isResident ? 'Resident Individual' : 'Non-Resident'}</div>
    </div>
    <div style="text-align:right">
      <div class="sub">Generated: ${escapeHtml(generatedDate)}</div>
      <div class="sub">Suggested Due Date: <strong>${escapeHtml(itrDueDate)}</strong></div>
      <button class="print-btn no-print" onclick="window.print()" style="margin-top:8px;">Print / Save as PDF</button>
    </div>
  </div>

  <div class="verdict">
    <strong>Recommended Regime: ${escapeHtml(winnerLabel)}</strong> — Saves <strong>${formatINR(savings)}</strong> compared to the alternative regime.
  </div>

  <section class="block">
    <h2>1. Side-by-Side Regime Computation (Tax Year 2026-27)</h2>
    <table>
      <thead>
        <tr>
          <th>Particulars (1961 Act → 2025 Act Ref)</th>
          <th class="num">New Regime (Sec 202)</th>
          <th class="num">Old Regime</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Gross Total Income (All Heads)</td><td class="num">${formatINR(newRegime.grossIncomeAllHeads)}</td><td class="num">${formatINR(oldRegime.grossIncomeAllHeads)}</td></tr>
        <tr><td>Standard Deduction on Salary (16(ia) → Sec 19)</td><td class="num">-${formatINR(newRegime.deductionBreakdown.standardDeduction)}</td><td class="num">-${formatINR(oldRegime.deductionBreakdown.standardDeduction)}</td></tr>
        <tr><td>Employer NPS 80CCD(2) (→ Sec 124)</td><td class="num">-${formatINR(newRegime.deductionBreakdown.employerNps80CCD2)}</td><td class="num">-${formatINR(oldRegime.deductionBreakdown.employerNps80CCD2)}</td></tr>
        <tr><td>HRA Exemption u/s 10(13A) + Sec 24(b) Home Loan</td><td class="num">₹0</td><td class="num">-${formatINR(oldRegime.deductionBreakdown.hraExemption + oldRegime.deductionBreakdown.homeLoan24B)}</td></tr>
        <tr><td>Chapter VI-A Deductions (80C/123, 80D/126, 80CCD(1B), etc.)</td><td class="num">₹0</td><td class="num">-${formatINR(oldRegime.totalDeductionsClaimed - oldRegime.deductionBreakdown.standardDeduction - oldRegime.deductionBreakdown.hraExemption - oldRegime.deductionBreakdown.homeLoan24B - oldRegime.deductionBreakdown.employerNps80CCD2)}</td></tr>
        <tr><td>Net Taxable Normal Income</td><td class="num">${formatINR(newRegime.normalTaxableIncome)}</td><td class="num">${formatINR(oldRegime.normalTaxableIncome)}</td></tr>
        <tr><td>Taxable Capital Gains (STCG 111A/196 + LTCG 112A/198 above ₹1.25L)</td><td class="num">${formatINR(newRegime.stcgTaxable + newRegime.ltcgTaxable)}</td><td class="num">${formatINR(oldRegime.stcgTaxable + oldRegime.ltcgTaxable)}</td></tr>
        <tr><td>Slab Tax + Special-Rate CG Tax (Before Rebate)</td><td class="num">${formatINR(newRegime.normalSlabTax + newRegime.stcgTaxBeforeRebate + newRegime.ltcgTaxBeforeRebate)}</td><td class="num">${formatINR(oldRegime.normalSlabTax + oldRegime.stcgTaxBeforeRebate + oldRegime.ltcgTaxBeforeRebate)}</td></tr>
        <tr><td>Less: Sec 87A / Sec 156 Rebate &amp; Marginal Relief</td><td class="num">-${formatINR(newRegime.rebate87A + newRegime.marginalRelief87A)}</td><td class="num">-${formatINR(oldRegime.rebate87A + oldRegime.marginalRelief87A)}</td></tr>
        <tr><td>Surcharge (15% Cap on Cap Gains)</td><td class="num">${formatINR(newRegime.surcharge)}</td><td class="num">${formatINR(oldRegime.surcharge)}</td></tr>
        <tr><td>Health &amp; Education Cess @ 4%</td><td class="num">${formatINR(newRegime.cess)}</td><td class="num">${formatINR(oldRegime.cess)}</td></tr>
        <tr class="total-row"><td>Total Tax Liability</td><td class="num">${formatINR(newRegime.totalTaxLiability)}</td><td class="num">${formatINR(oldRegime.totalTaxLiability)}</td></tr>
        <tr><td>Effective Tax Rate</td><td class="num">${newRegime.effectiveTaxRate.toFixed(2)}%</td><td class="num">${oldRegime.effectiveTaxRate.toFixed(2)}%</td></tr>
        <tr><td>Less: TDS / Advance Tax Paid</td><td class="num">-${formatINR(newRegime.tdsPaid)}</td><td class="num">-${formatINR(oldRegime.tdsPaid)}</td></tr>
        <tr class="total-row"><td>Net Balance Payable / (Refund)</td><td class="num">${formatINR(newRegime.netBalanceTax)}</td><td class="num">${formatINR(oldRegime.netBalanceTax)}</td></tr>
      </tbody>
    </table>
  </section>

  <section class="block">
    <h2>2. Advance Tax Installment Schedule — Recommended Regime (Sec 408 / Sec 211)</h2>
    <table>
      <thead>
        <tr><th>Due Date</th><th>Installment</th><th class="num">Cumulative %</th><th class="num">Installment Due</th><th class="num">Cumulative Paid</th></tr>
      </thead>
      <tbody>${advanceRows}</tbody>
    </table>
  </section>

  ${foSectionHtml}

  ${notes ? `<section class="block"><h2>4. Taxpayer / Reviewer Notes</h2><p>${escapeHtml(notes)}</p></section>` : ''}

  <div class="note">
    <strong>Verification Notice:</strong> Prepared via TaxEase India (local computation engine). Confirm bank interest certificates, AIS/26AS feedback status, and Schedule CG scrip-wise entries with a Chartered Accountant prior to filing ITR on incometax.gov.in.
  </div>
</body>
</html>`;
}
