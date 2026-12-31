/**
 * Main Portal Page Template (index.html)
 * Houses all 4 interactive TaxEase India modules + JSON-LD schemas.
 */

import { SITE_ORIGIN } from './layout.mjs';

export const INDEX_JSON_LD = [
  {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'TaxEase India — TY 2026-27 Tax Regime Comparator & AIS Reader',
    url: `${SITE_ORIGIN}/`,
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Any (Web Browser)',
    inLanguage: ['en-IN', 'hi-IN'],
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'INR',
    },
    featureList: [
      'Tax Year 2026-27 New vs Old Tax Regime Comparator (Sec 202 / 115BAC)',
      'Section 87A / 156 Rebate up to ₹12L (₹12.75L Salaried) & Marginal Relief',
      'Client-side AIS JSON, Form 26AS CSV, and Form 16 Reader in English & Hindi',
      'ICAI 10th Edition F&O Turnover & Section 44ADA / 44AB Audit Calculator',
      'CA-Ready Printable Tax Summary & Local Report Vault',
    ],
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [
      {
        '@type': 'Question',
        name: 'How much income is tax-free under the New Tax Regime in Tax Year 2026-27?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'For Tax Year 2026-27 (FY 2026-27 under Income-tax Act, 2025), resident individuals with normal taxable income up to ₹12,00,000 pay zero slab tax via Section 156 (formerly 87A) rebate up to ₹60,000. For salaried taxpayers, the ₹75,000 standard deduction effectively makes gross salary up to ₹12,75,000 tax-free (excluding special-rate capital gains).',
        },
      },
      {
        '@type': 'Question',
        name: 'Are STCG (20%) and LTCG (12.5%) covered by the ₹12 lakh Section 87A / 156 rebate?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'No. Under the New Tax Regime (Sec 202 / 115BAC), rebate u/s 156 (formerly 87A) applies only to normal slab-rate income and cannot offset special-rate capital gains such as STCG u/s 111A/196 (20%) or LTCG u/s 112A/198 (12.5% above ₹1.25 lakh exemption).',
        },
      },
      {
        '@type': 'Question',
        name: 'How is F&O turnover calculated for TY 2026-27 tax audit u/s 44AB (Sec 63)?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Per the ICAI 10th Edition Guidance Note (Revised 2025), Futures turnover is the sum of absolute profits and losses, while Options turnover is the sum of absolute profits and losses plus option-sale premium received (unless already netted in broker P&L). Tax audit applies above ₹10 Crore if 95%+ transactions are digital, or ₹1 Crore otherwise.',
        },
      },
      {
        '@type': 'Question',
        name: 'What is the Section 44ADA (Sec 58) presumptive tax limit for freelancers?',
        acceptedAnswer: {
          '@type': 'Answer',
          text: 'Specified professionals (IT consultants, engineers, designers, doctors, CAs, lawyers) can declare 50% of gross receipts as taxable profit without full books of account up to ₹50 lakh, or up to ₹75 lakh if cash receipts do not exceed 5% of total receipts.',
        },
      },
    ],
  },
];

export const INDEX_BODY_HTML = `
  <section class="hero">
    <div class="container hero-grid">
      <div>
        <div class="hero-kicker">Income-tax Act, 2025 · Finance Act 2026 · Tax Year 2026-27</div>
        <h1>Plan TY 2026-27 Taxes, Decode AIS/26AS in English &amp; हिंदी, and Verify F&amp;O Audits</h1>
        <p class="hero-lead">
          An institutional, privacy-first Indian tax workbench. Compare New Regime (Sec 202) vs Old Regime with exact
          ₹12.75L salaried rebate &amp; marginal relief, inspect AIS JSON / 26AS CSV files locally in your browser,
          compute ICAI 10th-edition F&amp;O turnover, and export CA-ready summaries.
        </p>
        <div class="hero-actions">
          <a href="#comparator" class="btn btn-primary">Compare Tax Regimes</a>
          <a href="#ais-reader" class="btn btn-secondary">Read AIS / 26AS / Form 16</a>
          <a href="#fo-audit" class="btn btn-secondary">Check F&amp;O &amp; 44ADA Audit</a>
        </div>
      </div>

      <aside class="hero-summary-card" aria-label="Verified TY 2026-27 Statutory Constants">
        <h2>Verified TY 2026-27 Statutory Constants</h2>
        <ul class="fact-list">
          <li><span>New Regime Rebate (Sec 156 / 87A)</span><strong class="num">₹12,00,000 (₹12.75L Salaried)</strong></li>
          <li><span>Standard Deduction (Sec 19 / 16(ia))</span><strong class="num">₹75,000 New · ₹50,000 Old</strong></li>
          <li><span>Equity STCG / LTCG (111A / 112A)</span><strong class="num">20% STCG · 12.5% (&gt; ₹1.25L)</strong></li>
          <li><span>Sec 44ADA / Sec 58 Presumptive</span><strong class="num">50% Profit · ₹75L (≤5% Cash)</strong></li>
          <li><span>F&amp;O Audit Threshold (Sec 63 / 44AB)</span><strong class="num">₹10 Cr Digital · ₹1 Cr Cash</strong></li>
        </ul>
      </aside>
    </div>
  </section>

  <nav class="workbench-bar" aria-label="Workbench modules">
    <div class="container workbench-bar-inner">
      <div class="module-jump-list">
        <a class="jump-link" href="#comparator"><span class="jump-num">1</span> Regime Comparator</a>
        <a class="jump-link" href="#ais-reader"><span class="jump-num">2</span> AIS / 26AS Reader (EN/HI)</a>
        <a class="jump-link" href="#fo-audit"><span class="jump-num">3</span> F&amp;O &amp; 44ADA Audit</a>
        <a class="jump-link" href="#vault"><span class="jump-num">4</span> Report Vault &amp; Dept API</a>
      </div>
      <span class="small-muted">100% client-side computation · Indian ₹ Lakh/Crore formatting</span>
    </div>
  </nav>

  <main class="container portal-main">

    <!-- MODULE 1: TY 2026-27 TAX REGIME COMPARATOR -->
    <section id="comparator" class="module-section">
      <div class="module-header">
        <div>
          <span class="module-tag">Module 1 · Section 202 (115BAC) vs Old Regime</span>
          <h2>TY 2026-27 Tax Regime Comparator</h2>
          <p class="module-desc">Live side-by-side calculation with 87A/156 marginal relief, special-rate capital gains carve-out, surcharge relief, and quarterly Advance Tax.</p>
        </div>
        <div class="hero-actions">
          <button type="button" id="btn-save-to-vault" class="btn btn-teal">Save Snapshot to Vault</button>
          <button type="button" id="btn-print-ca-summary" class="btn btn-secondary">Print CA Summary</button>
          <button type="button" id="btn-download-ca-html" class="btn btn-secondary">Download HTML</button>
        </div>
      </div>

      <div class="surface-card" id="local-fetch-bar" style="margin-bottom:16px; border-left:4px solid #0F766E; background:#F8FAFC;">
        <div class="toolbar-row" style="gap:12px; align-items:center;">
          <div style="flex:1; min-width:240px;">
            <strong style="display:block; font-size:0.98rem;">Fetch Local Data from Your Computer (Salary Slip PDF · Form 16 PDF · AIS / 26AS PDF / CSV / JSON)</strong>
            <span class="small-muted">100% browser-side PDF parsing via local pdf.js — auto-fills Salary, Basic, PF (80C), TDS &amp; Reconciliation without uploading your file.</span>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
            <label class="file-input-label" style="margin:0;">
              <span>Upload Salary / Form 16 / AIS PDF</span>
              <input type="file" id="top-doc-upload" accept=".pdf,.json,.csv,.txt" />
            </label>
            <input type="password" id="top-doc-password" placeholder="PDF Password (if locked)" style="width:205px; padding:8px 10px; border:1px solid #CBD5E1; border-radius:8px; font-size:0.86rem;" />
            <label class="checkbox-row" style="margin:0; font-size:0.84rem;" title="Multiply monthly Salary Slip figures by 12 for full financial year">
              <input type="checkbox" id="chk-annualize-payslip" checked />
              <span>12× Annualize Monthly Slip</span>
            </label>
          </div>
        </div>
        <div id="top-doc-status" class="notice notice--info" hidden style="margin-top:10px;"></div>
      </div>

      <div class="preset-strip" role="group" aria-label="Quick taxpayer scenarios">
        <button type="button" class="btn-chip" data-preset="zeroTaxSalaried">Salaried ₹12.75L (Zero Tax)</button>
        <button type="button" class="btn-chip is-active" data-preset="salariedEquity">Salaried ₹18L + Equity Gains</button>
        <button type="button" class="btn-chip" data-preset="salariedHighDed">Salaried ₹22L + HRA/Home Loan</button>
        <button type="button" class="btn-chip" data-preset="freelancer44ada">Freelancer ₹42L (44ADA)</button>
        <button type="button" class="btn-chip" data-preset="foHybrid">Salaried ₹16L + F&amp;O ₹3.8L</button>
      </div>

      <div class="split-grid">
        <!-- Comparator Form -->
        <form id="comparator-form" class="surface-card" onsubmit="return false;">
          <div class="form-group-title">Taxpayer Profile</div>
          <div class="fields-grid">
            <div class="field">
              <label for="inp-ageBracket">Age Bracket (TY 2026-27)</label>
              <select id="inp-ageBracket">
                <option value="under60">Below 60 Years</option>
                <option value="senior">Senior Citizen (60–79 Yrs)</option>
                <option value="superSenior">Super Senior (80+ Yrs)</option>
              </select>
            </div>
            <div class="field">
              <label for="inp-employerType">Employer Type (NPS Cap)</label>
              <select id="inp-employerType">
                <option value="private">Private / Corporate / PSU</option>
                <option value="govt">Central / State Govt (14% Old)</option>
              </select>
            </div>
            <div class="field">
              <label class="checkbox-row">
                <input type="checkbox" id="inp-isResident" checked />
                <span>Resident Individual (Eligible for 87A/156)</span>
              </label>
            </div>
            <div class="field">
              <label class="checkbox-row">
                <input type="checkbox" id="inp-isPresumptive" />
                <span>Presumptive 44AD/44ADA (15 Mar Adv. Tax)</span>
              </label>
            </div>
          </div>

          <div class="form-group-title">Income Heads (1 Apr 2026 – 31 Mar 2027)</div>
          <div class="fields-grid">
            <div class="field">
              <label for="inp-grossSalary">Gross Salary / Pension <span class="field-hint">Auto Std Ded</span></label>
              <input type="number" id="inp-grossSalary" min="0" step="1000" value="1800000" />
            </div>
            <div class="field">
              <label for="inp-basicPlusDa">Basic + DA (Optional) <span class="field-hint">For 14% NPS cap</span></label>
              <input type="number" id="inp-basicPlusDa" min="0" step="1000" value="900000" />
            </div>
            <div class="field">
              <label for="inp-businessProfit">Freelance / F&amp;O Net Profit <span class="field-hint">Can be negative</span></label>
              <input type="number" id="inp-businessProfit" step="1000" value="0" />
            </div>
            <div class="field">
              <label for="inp-savingsInterest">Savings Account Interest <span class="field-hint">80TTA/TTB</span></label>
              <input type="number" id="inp-savingsInterest" min="0" step="500" value="14000" />
            </div>
            <div class="field">
              <label for="inp-otherIncome">FD Interest / Dividends / Net Rent</label>
              <input type="number" id="inp-otherIncome" min="0" step="500" value="46000" />
            </div>
            <div class="field">
              <label for="inp-tdsPaid">TDS / Advance Tax Already Paid</label>
              <input type="number" id="inp-tdsPaid" min="0" step="500" value="195000" />
            </div>
            <div class="field">
              <label for="inp-stcg111A">STCG Equity u/s 111A / 196 <span class="field-hint">20% Flat</span></label>
              <input type="number" id="inp-stcg111A" min="0" step="1000" value="140000" />
            </div>
            <div class="field">
              <label for="inp-ltcg112A">LTCG Equity u/s 112A / 198 <span class="field-hint">12.5% &gt; ₹1.25L</span></label>
              <input type="number" id="inp-ltcg112A" min="0" step="1000" value="265000" />
            </div>
          </div>

          <div class="form-group-title">Deductions &amp; Exemptions</div>
          <div class="fields-grid">
            <div class="field field--full">
              <label for="inp-employerNps80CCD2">
                Employer NPS u/s 80CCD(2) / Sec 124
                <span class="field-hint">Allowed in BOTH Regimes (14% New / 10% Pvt Old)</span>
              </label>
              <input type="number" id="inp-employerNps80CCD2" min="0" step="1000" value="90000" />
            </div>
            <div class="field">
              <label for="inp-sec80C">Sec 80C / Sec 123 (Old) <span class="field-hint">Max ₹1.5L</span></label>
              <input type="number" id="inp-sec80C" min="0" max="150000" step="1000" value="150000" />
            </div>
            <div class="field">
              <label for="inp-sec80CCD1B">Self NPS 80CCD(1B) (Old) <span class="field-hint">Max ₹50k</span></label>
              <input type="number" id="inp-sec80CCD1B" min="0" max="50000" step="1000" value="50000" />
            </div>
            <div class="field">
              <label for="inp-sec80D">Health Insurance 80D / 126 (Old) <span class="field-hint">Max ₹1L</span></label>
              <input type="number" id="inp-sec80D" min="0" max="100000" step="1000" value="25000" />
            </div>
            <div class="field">
              <label for="inp-homeLoan24B">Home Loan Int. 24(b) / 22 (Old) <span class="field-hint">Max ₹2L</span></label>
              <input type="number" id="inp-homeLoan24B" min="0" max="200000" step="1000" value="0" />
            </div>
            <div class="field">
              <label for="inp-hraExemption">HRA Exemption u/s 10(13A) (Old)</label>
              <input type="number" id="inp-hraExemption" min="0" step="1000" value="180000" />
            </div>
            <div class="field">
              <label for="inp-otherOldDeductions">Other Old Ded. (80E / 80G / PT)</label>
              <input type="number" id="inp-otherOldDeductions" min="0" step="500" value="2500" />
            </div>
          </div>

          <details class="hra-details">
            <summary>Need to calculate HRA Exemption u/s 10(13A)?</summary>
            <div class="hra-inner">
              <div class="field">
                <label for="hra-basic">Annual Basic Salary</label>
                <input type="number" id="hra-basic" min="0" value="900000" />
              </div>
              <div class="field">
                <label for="hra-da">Annual Dearness Allowance</label>
                <input type="number" id="hra-da" min="0" value="0" />
              </div>
              <div class="field">
                <label for="hra-received">Annual HRA Received</label>
                <input type="number" id="hra-received" min="0" value="360000" />
              </div>
              <div class="field">
                <label for="hra-rent">Annual Rent Paid</label>
                <input type="number" id="hra-rent" min="0" value="300000" />
              </div>
              <div class="field">
                <label for="hra-metro">City Category</label>
                <select id="hra-metro">
                  <option value="metro">Metro (Delhi/Mumbai/Chennai/Kolkata — 50%)</option>
                  <option value="nonmetro">Non-Metro (Bengaluru/Pune/Hyd/Others — 40%)</option>
                </select>
              </div>
              <div class="field" style="justify-content:flex-end;">
                <button type="button" id="btn-calc-hra" class="btn btn-secondary">Apply HRA Exemption</button>
              </div>
            </div>
          </details>
        </form>

        <!-- Comparator Output -->
        <div class="surface-card">
          <div id="verdict-banner" class="verdict-banner" data-winner="new">
            <h3 id="verdict-headline">Calculating…</h3>
            <p id="verdict-sub"></p>
          </div>

          <div class="kpi-grid">
            <div class="kpi-tile">
              <span class="kpi-label">New Regime Tax</span>
              <span class="kpi-val num" id="kpi-new-tax">₹0</span>
              <span class="kpi-sub num" id="kpi-new-eff">0.00% eff.</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">Old Regime Tax</span>
              <span class="kpi-val num" id="kpi-old-tax">₹0</span>
              <span class="kpi-sub num" id="kpi-old-eff">0.00% eff.</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">Est. Monthly TDS</span>
              <span class="kpi-val num" id="kpi-monthly-tds">₹0</span>
              <span class="kpi-sub">Optimal Regime ÷ 12</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">ITR Due Date</span>
              <span class="kpi-val" id="kpi-itr-due" style="font-size:0.84rem; line-height:1.25;">31 July 2027</span>
            </div>
          </div>

          <div class="bar-compare" aria-label="Tax liability visual comparison">
            <div class="bar-row">
              <strong>New Regime</strong>
              <div class="bar-track"><div id="bar-new-fill" class="bar-fill bar-fill--new" style="width:0%"></div></div>
              <span id="bar-new-amount" class="num" style="text-align:right; font-weight:700;">₹0</span>
            </div>
            <div class="bar-row">
              <strong>Old Regime</strong>
              <div class="bar-track"><div id="bar-old-fill" class="bar-fill bar-fill--old" style="width:0%"></div></div>
              <span id="bar-old-amount" class="num" style="text-align:right; font-weight:700;">₹0</span>
            </div>
          </div>

          <div id="comparator-dynamic-notes" class="notice notice--info" hidden></div>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Computation Line (IT Act 1961 → 2025)</th>
                  <th class="num">New Regime</th>
                  <th class="num">Old Regime</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Gross Income (All Heads)</td><td class="num" id="cmp-new-gross">₹0</td><td class="num" id="cmp-old-gross">₹0</td></tr>
                <tr><td>Less: Standard Deduction (Sec 19)</td><td class="num" id="cmp-new-std">₹0</td><td class="num" id="cmp-old-std">₹0</td></tr>
                <tr><td>Less: Employer NPS 80CCD(2) (Sec 124)</td><td class="num" id="cmp-new-nps">₹0</td><td class="num" id="cmp-old-nps">₹0</td></tr>
                <tr><td>Less: 80C / 80D / HRA / Home Loan 24(b)</td><td class="num" id="cmp-new-via">₹0</td><td class="num" id="cmp-old-via">₹0</td></tr>
                <tr><td>Net Taxable Normal Income</td><td class="num" id="cmp-new-normal-taxable">₹0</td><td class="num" id="cmp-old-normal-taxable">₹0</td></tr>
                <tr><td>Taxable Capital Gains (111A + 112A &gt; ₹1.25L)</td><td class="num" id="cmp-new-cg-taxable">₹0</td><td class="num" id="cmp-old-cg-taxable">₹0</td></tr>
                <tr><td>Normal Income Slab Tax</td><td class="num" id="cmp-new-slab-tax">₹0</td><td class="num" id="cmp-old-slab-tax">₹0</td></tr>
                <tr><td>Capital Gains Tax (20% STCG + 12.5% LTCG)</td><td class="num" id="cmp-new-cg-tax">₹0</td><td class="num" id="cmp-old-cg-tax">₹0</td></tr>
                <tr><td>Less: Rebate u/s 87A/156 &amp; Marginal Relief</td><td class="num" id="cmp-new-rebate">₹0</td><td class="num" id="cmp-old-rebate">₹0</td></tr>
                <tr><td>Surcharge (with 15% CG Cap &amp; Relief)</td><td class="num" id="cmp-new-surcharge">₹0</td><td class="num" id="cmp-old-surcharge">₹0</td></tr>
                <tr><td>Health &amp; Education Cess (4%)</td><td class="num" id="cmp-new-cess">₹0</td><td class="num" id="cmp-old-cess">₹0</td></tr>
                <tr class="row-total"><td>Total Tax Liability</td><td class="num" id="cmp-new-total-tax">₹0</td><td class="num" id="cmp-old-total-tax">₹0</td></tr>
                <tr><td>Effective Tax Rate</td><td class="num" id="cmp-new-eff-rate">0%</td><td class="num" id="cmp-old-eff-rate">0%</td></tr>
                <tr><td>Less: TDS / Advance Tax Paid</td><td class="num" id="cmp-new-tds-paid">₹0</td><td class="num" id="cmp-old-tds-paid">₹0</td></tr>
                <tr class="row-total"><td>Balance Tax Payable / (Refund)</td><td class="num" id="cmp-new-balance">₹0</td><td class="num" id="cmp-old-balance">₹0</td></tr>
              </tbody>
            </table>
          </div>

          <details class="slab-details">
            <summary>View Slab-by-Slab Breakdown (New vs Old)</summary>
            <div class="slab-compare-grid">
              <div class="slab-col">
                <h4>New Regime Slabs (TY 2026-27)</h4>
                <div id="slab-list-new"></div>
              </div>
              <div class="slab-col">
                <h4>Old Regime Slabs (Age-Specific)</h4>
                <div id="slab-list-old"></div>
              </div>
            </div>
          </details>

          <div class="form-group-title" style="margin-top:18px;">Advance Tax Quarterly Installments (Recommended Regime · Sec 408 / 211)</div>
          <div id="advance-tax-notice" class="notice notice--info" hidden></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Due Date</th>
                  <th>Installment</th>
                  <th class="num">Cumulative %</th>
                  <th class="num">Installment Due</th>
                </tr>
              </thead>
              <tbody id="advance-tax-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    </section>

    <!-- MODULE 2: AIS / FORM 26AS / FORM 16 READER -->
    <section id="ais-reader" class="module-section">
      <div class="module-header">
        <div>
          <span class="module-tag">Module 2 · Bilingual Pre-Filing Reconciliation</span>
          <h2>AIS / Form 26AS / Form 16 Reader &amp; Plain-Language Explainer</h2>
          <p class="module-desc">Parse AIS JSON, Form 26AS CSV, or Form 16 summaries locally in your browser with automatic duplicate/short-deposit detection in English &amp; आसान हिंदी.</p>
        </div>
        <div class="lang-toggle" role="group" aria-label="Explanation Language Toggle">
          <button type="button" class="is-active" data-lang="en" aria-pressed="true">English</button>
          <button type="button" data-lang="hi" aria-pressed="false">आसान हिंदी</button>
        </div>
      </div>

      <div class="surface-card">
        <div class="upload-row">
          <label class="file-input-label">
            <span>Upload Salary PDF / Form 16 PDF / AIS / 26AS</span>
            <input type="file" id="ais-file-upload" accept=".pdf,.json,.csv,.txt" />
          </label>
          <input type="password" id="ais-pdf-password" placeholder="PDF Password (if locked)" style="width:205px; padding:8px 10px; border:1px solid #CBD5E1; border-radius:8px; font-size:0.86rem;" />
          <button type="button" id="btn-sample-ais-json" class="btn btn-secondary">Load Sample Salaried + F&amp;O AIS JSON</button>
          <button type="button" id="btn-sample-26as-csv" class="btn btn-secondary">Load Sample Freelancer 26AS CSV</button>
          <button type="button" id="btn-sample-form16" class="btn btn-secondary">Load Sample Form 16 Summary</button>
        </div>

        <div class="field">
          <label for="ais-raw-input">Paste Raw Text or Extracted Salary/Form 16 PDF Text (or AIS JSON / 26AS CSV) <span class="field-hint">Zero data leaves your device</span></label>
          <textarea id="ais-raw-input" rows="6" placeholder="Upload a Salary Slip PDF / Form 16 PDF / AIS JSON / Form 26AS CSV above, or paste raw text here…"></textarea>
        </div>

        <div class="toolbar-row" style="margin-top:12px;">
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" id="btn-parse-ais" class="btn btn-primary">Parse &amp; Explain Document</button>
            <button type="button" id="btn-apply-ais-to-calc" class="btn btn-teal" disabled>Apply Extracted Figures to Tax Comparator</button>
          </div>
          <span id="ais-meta-badge" class="vault-status-pill">Waiting for document</span>
        </div>

        <div id="ais-summary-grid" class="kpi-grid" hidden style="margin-top:14px;">
          <div class="kpi-tile">
            <span class="kpi-label" id="ais-lbl-income">Extracted Gross Credits</span>
            <span class="kpi-val num" id="ais-val-income">₹0</span>
          </div>
          <div class="kpi-tile">
            <span class="kpi-label" id="ais-lbl-tds">Total TDS / TCS Credited</span>
            <span class="kpi-val num text-teal" id="ais-val-tds">₹0</span>
          </div>
          <div class="kpi-tile">
            <span class="kpi-label" id="ais-lbl-turnover">Reported Equity / F&amp;O Value</span>
            <span class="kpi-val num" id="ais-val-turnover">₹0</span>
          </div>
          <div class="kpi-tile">
            <span class="kpi-label" id="ais-lbl-alerts">Reconciliation Alerts</span>
            <span class="kpi-val num" id="ais-val-alerts">0</span>
          </div>
        </div>

        <div id="ais-alerts-list" style="margin-top:12px;"></div>
        <div id="ais-entries-list" class="ais-entry-list"></div>
      </div>
    </section>

    <!-- MODULE 3: F&O & FREELANCER PRESUMPTIVE / AUDIT CALCULATOR -->
    <section id="fo-audit" class="module-section">
      <div class="module-header">
        <div>
          <span class="module-tag">Module 3 · ICAI 10th Edition GN (Rev. 2025) &amp; Sec 58 / 63</span>
          <h2>F&amp;O Turnover &amp; Freelancer Presumptive / Tax Audit Calculator</h2>
          <p class="module-desc">Verify exact absolute-profit F&amp;O turnover (including option-sale premium rules) and Section 44ADA / 44AD / 44AB tax audit thresholds.</p>
        </div>
      </div>

      <div class="two-col-grid">
        <!-- F&O Turnover & Sec 44AB Card -->
        <div class="surface-card">
          <div class="form-group-title">A. F&amp;O &amp; Intraday Turnover (ICAI 10th Ed. AY 2026-27+)</div>
          <div class="fields-grid">
            <div class="field">
              <label for="fo-fut-profit">Futures Total Profits (₹)</label>
              <input type="number" id="fo-fut-profit" min="0" step="1000" value="180000" />
            </div>
            <div class="field">
              <label for="fo-fut-loss">Futures Total Losses (+ve ₹)</label>
              <input type="number" id="fo-fut-loss" min="0" step="1000" value="95000" />
            </div>
            <div class="field">
              <label for="fo-opt-profit">Options Total Profits (₹)</label>
              <input type="number" id="fo-opt-profit" min="0" step="1000" value="220000" />
            </div>
            <div class="field">
              <label for="fo-opt-loss">Options Total Losses (+ve ₹)</label>
              <input type="number" id="fo-opt-loss" min="0" step="1000" value="140000" />
            </div>
            <div class="field field--full">
              <label for="fo-opt-premium">Option Sale (Writing) Premium Received (₹)</label>
              <input type="number" id="fo-opt-premium" min="0" step="1000" value="650000" />
              <label class="checkbox-row">
                <input type="checkbox" id="fo-premium-netted" />
                <span>Broker P&amp;L already nets option sale premium into per-trade P&amp;L (anti-double-count)</span>
              </label>
            </div>
            <div class="field">
              <label for="fo-intra-profit">Intraday Speculative Profit (₹)</label>
              <input type="number" id="fo-intra-profit" min="0" step="500" value="35000" />
            </div>
            <div class="field">
              <label for="fo-intra-loss">Intraday Speculative Loss (+ve ₹)</label>
              <input type="number" id="fo-intra-loss" min="0" step="500" value="15000" />
            </div>
            <div class="field">
              <label for="fo-other-turnover">Other Business Turnover (₹)</label>
              <input type="number" id="fo-other-turnover" min="0" step="1000" value="0" />
            </div>
            <div class="field">
              <label for="fo-digital-pct">Digital Receipts &amp; Payments (%)</label>
              <input type="number" id="fo-digital-pct" min="0" max="100" step="0.5" value="100" />
            </div>
            <div class="field field--full">
              <label class="checkbox-row">
                <input type="checkbox" id="fo-opted-out" />
                <span>Declared Sec 44AD profit in last 5 years &amp; opting out now (44AD(4) lock-in check)</span>
              </label>
            </div>
          </div>

          <div class="table-wrap" style="margin-top:12px;">
            <table class="data-table">
              <tbody>
                <tr><td>Futures Turnover (|Profit| + |Loss|)</td><td class="num" id="fo-out-fut-turn">₹0</td></tr>
                <tr><td>Options Turnover (|Profit| + |Loss| + Premium)</td><td class="num" id="fo-out-opt-turn">₹0</td></tr>
                <tr class="row-total"><td>Total F&amp;O Turnover (Non-Speculative)</td><td class="num" id="fo-out-fo-turn">₹0</td></tr>
                <tr><td>Intraday Speculative Turnover</td><td class="num" id="fo-out-intra-turn">₹0</td></tr>
                <tr><td>Combined Business Turnover (44AB Test)</td><td class="num" id="fo-out-combined-turn">₹0</td></tr>
                <tr class="row-total"><td>Net Trading Profit / (Loss)</td><td class="num" id="fo-out-net-profit">₹0</td></tr>
              </tbody>
            </table>
          </div>

          <div id="fo-audit-badge" class="status-banner" data-status="ok">Checking…</div>
          <ul id="fo-audit-reasons" class="reasons-list"></ul>
          <button type="button" id="btn-apply-fo-to-calc" class="btn btn-teal" style="width:100%;">Use Net F&amp;O / Intraday P&amp;L in Tax Comparator</button>
        </div>

        <!-- Freelancer / Small Business Presumptive Card -->
        <div class="surface-card">
          <div class="form-group-title">B. Freelancer &amp; Business Presumptive (Sec 44ADA / 44AD → Sec 58)</div>
          <div class="fields-grid">
            <div class="field field--full">
              <label for="pres-scheme">Taxpayer Scheme</label>
              <select id="pres-scheme">
                <option value="44ADA">Section 44ADA — Specified Professionals (50% Profit · Up to ₹75L)</option>
                <option value="44AD">Section 44AD — Small Business / Traders (6% Digital / 8% Cash · Up to ₹3 Cr)</option>
              </select>
            </div>
            <div class="field">
              <label for="pres-digital">Digital / Bank Gross Receipts (₹)</label>
              <input type="number" id="pres-digital" min="0" step="10000" value="4000000" />
            </div>
            <div class="field">
              <label for="pres-cash">Cash Gross Receipts (₹)</label>
              <input type="number" id="pres-cash" min="0" step="5000" value="100000" />
            </div>
            <div class="field field--full">
              <label for="pres-expenses">Actual Business Expenses (Optional comparison)</label>
              <input type="number" id="pres-expenses" min="0" step="5000" value="650000" />
            </div>
          </div>

          <div class="table-wrap" style="margin-top:12px;">
            <table class="data-table">
              <tbody>
                <tr><td>Total Gross Receipts</td><td class="num" id="pres-out-total">₹0</td></tr>
                <tr><td>Cash Receipts Share</td><td class="num" id="pres-out-cash-pct">0%</td></tr>
                <tr><td>Applicable Presumptive Ceiling</td><td class="num" id="pres-out-limit">₹75,00,000</td></tr>
                <tr class="row-total"><td>Presumptive Taxable Income</td><td class="num" id="pres-out-profit">₹0</td></tr>
                <tr><td>Actual Profit (Receipts − Expenses)</td><td class="num" id="pres-out-actual">₹0</td></tr>
                <tr><td>Advance Tax Schedule</td><td id="pres-out-adv">15 March 2027</td></tr>
              </tbody>
            </table>
          </div>

          <div id="pres-audit-badge" class="status-banner" data-status="ok">Checking…</div>
          <p id="pres-audit-msg" class="small-muted" style="margin:6px 0 14px; font-size:0.84rem; color:var(--ink-secondary);"></p>
          <button type="button" id="btn-apply-pres-to-calc" class="btn btn-teal" style="width:100%;">Use Presumptive Profit in Tax Comparator</button>
        </div>
      </div>
    </section>

    <!-- MODULE 4: TAX REPORT VAULT & DEPT API BLUEPRINT -->
    <!-- MODULE 3B: CRYPTO VDA 115BBH, LTCG HARVESTING & FORM 16 VS AIS RECONCILER -->
    <section id="vda-reconcile" class="module-section">
      <div class="module-header">
        <div>
          <span class="module-tag">Module 3B · Tax Planning &amp; Reconciliation Pack</span>
          <h2>Crypto VDA (30% u/s 115BBH), ₹1.25L LTCG Harvesting &amp; Form 16 vs AIS Reconciler</h2>
          <p class="module-desc">Calculate 30% VDA tax + 1% TDS credit u/s 194S, unlock remaining ₹1.25 Lakh Sec 112A tax-free Equity LTCG harvesting room, and catch Form 16 vs AIS/26AS mismatches or mandatory Foreign RSU Schedule FA triggers before filing.</p>
        </div>
        <div class="hero-actions">
          <button type="button" id="btn-fill-sample-reconcile" class="btn btn-secondary">Load Sample Salaried + Crypto + RSU Case</button>
        </div>
      </div>

      <div class="split-grid">
        <!-- LEFT: CRYPTO VDA & LTCG HARVESTING -->
        <div class="surface-card">
          <div class="form-group-title">1. Crypto / VDA (Sec 115BBH / 194S) &amp; Equity LTCG Harvesting</div>
          <div class="fields-grid">
            <div class="field">
              <label for="vda-gains">Net Crypto / VDA Profit (₹) <span class="field-hint">30% + 4% Cess; Loss Cannot Offset</span></label>
              <input type="number" id="vda-gains" step="1000" value="185000" />
            </div>
            <div class="field">
              <label for="vda-tds">1% VDA TDS Deducted u/s 194S (₹)</label>
              <input type="number" id="vda-tds" min="0" step="100" value="14500" />
            </div>
            <div class="field">
              <label for="harvest-realized">Booked Equity LTCG This FY (₹) <span class="field-hint">Sec 112A Exempt up to ₹1.25L</span></label>
              <input type="number" id="harvest-realized" min="0" step="1000" value="48000" />
            </div>
            <div class="field">
              <label for="harvest-unrealized">Unrealized Eligible Equity LTCG (₹) <span class="field-hint">Available to Harvest</span></label>
              <input type="number" id="harvest-unrealized" min="0" step="1000" value="95000" />
            </div>
          </div>

          <div class="kpi-grid" style="margin-top:14px;">
            <div class="kpi-tile">
              <span class="kpi-label">Total VDA Tax (30% + 4% Cess)</span>
              <span class="kpi-val num" id="out-vda-tax">₹0</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">Net VDA Payable / (194S Refund)</span>
              <span class="kpi-val num text-teal" id="out-vda-net">₹0</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">Unused ₹1.25L LTCG Room</span>
              <span class="kpi-val num" id="out-harvest-room">₹0</span>
            </div>
            <div class="kpi-tile">
              <span class="kpi-label">Est. Future Tax Saved via Harvest</span>
              <span class="kpi-val num text-teal" id="out-harvest-saved">₹0</span>
            </div>
          </div>
          <div id="out-vda-note" class="notice notice--info" style="margin-top:12px;"></div>
        </div>

        <!-- RIGHT: FORM 16 VS AIS & FOREIGN RSU / SCHEDULE FA -->
        <div class="surface-card">
          <div class="form-group-title">2. Form 16 vs AIS Reconciler &amp; Schedule FA Check</div>
          <div class="fields-grid">
            <div class="field">
              <label for="rec-f16-sal">Form 16 Gross Salary (₹)</label>
              <input type="number" id="rec-f16-sal" min="0" step="1000" value="1840000" />
            </div>
            <div class="field">
              <label for="rec-ais-sal">AIS Gross Salary (₹)</label>
              <input type="number" id="rec-ais-sal" min="0" step="1000" value="1840000" />
            </div>
            <div class="field">
              <label for="rec-f16-tds">Form 16 Total TDS (₹)</label>
              <input type="number" id="rec-f16-tds" min="0" step="500" value="198500" />
            </div>
            <div class="field">
              <label for="rec-ais-tds">AIS / 26AS Total TDS Credit (₹)</label>
              <input type="number" id="rec-ais-tds" min="0" step="500" value="207700" />
            </div>
            <div class="field">
              <label for="rec-ais-int">AIS Bank/FD Interest (₹)</label>
              <input type="number" id="rec-ais-int" min="0" step="500" value="24500" />
            </div>
            <div class="field">
              <label for="rec-dec-int">Declared Interest in ITR (₹)</label>
              <input type="number" id="rec-dec-int" min="0" step="500" value="14000" />
            </div>
            <div class="field">
              <label for="rec-ais-div">AIS Dividends (₹)</label>
              <input type="number" id="rec-ais-div" min="0" step="500" value="18000" />
            </div>
            <div class="field">
              <label for="rec-dec-div">Declared Dividends (₹)</label>
              <input type="number" id="rec-dec-div" min="0" step="500" value="18000" />
            </div>
            <div class="field">
              <label for="rec-rsu">Foreign ESOP / RSU Vested (₹)</label>
              <input type="number" id="rec-rsu" min="0" step="1000" value="320000" />
            </div>
            <div class="field">
              <label for="rec-fa">Foreign Bank / Equity Holdings (₹)</label>
              <input type="number" id="rec-fa" min="0" step="1000" value="0" />
            </div>
          </div>

          <div id="out-reconcile-status" class="notice notice--info" style="margin-top:12px;"></div>
          <ul id="out-reconcile-flags" style="margin:10px 0 0;padding-left:18px;font-size:0.9rem;line-height:1.5;"></ul>
        </div>
      </div>
    </section>

    <section id="vault" class="module-section">
      <div class="module-header">
        <div>
          <span class="module-tag">Module 4 · Local SQLite Vault, CA Print &amp; ERI Blueprint</span>
          <h2>Tax Report Vault &amp; Income Tax Department API Blueprint</h2>
          <p class="module-desc">Save tax comparison snapshots to local SQLite (FastAPI port 8001) or browser storage on GitHub Pages, print CA-ready schedules, and inspect the future ERI roadmap.</p>
        </div>
        <span id="vault-backend-status" class="vault-status-pill">Detecting vault backend…</span>
      </div>

      <div class="surface-card">
        <div class="fields-grid" style="margin-bottom:14px;">
          <div class="field">
            <label for="vault-profile-name">Snapshot Profile Title</label>
            <input type="text" id="vault-profile-name" placeholder="e.g., TY 2026-27 Salaried + Zerodha Equity Plan" />
          </div>
          <div class="field">
            <label for="vault-notes">CA / Filing Notes (Optional)</label>
            <input type="text" id="vault-notes" placeholder="e.g., Pending HDFC Form 16A check before 31 Jul 2027" />
          </div>
        </div>
        <div style="margin-bottom:18px; display:flex; gap:10px; flex-wrap:wrap; align-items:center;">
          <button type="button" id="btn-vault-save-inline" class="btn btn-primary">Save Current Computation to Vault</button>
          <button type="button" id="btn-vault-export-json" class="btn btn-secondary">Export Local Backup (.json)</button>
          <label class="file-input-label" style="margin:0;">
            <span>Import Local Backup (.json)</span>
            <input type="file" id="vault-import-file" accept=".json" />
          </label>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Profile &amp; Notes</th>
                <th class="num">Gross Income</th>
                <th>Winner Regime</th>
                <th class="num">Tax Saved</th>
                <th>Saved Timestamp</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="vault-tbody">
              <tr><td colspan="6" class="muted-cell">Loading saved reports…</td></tr>
            </tbody>
          </table>
        </div>

        <div class="notice notice--info" style="margin-top:20px;">
          <strong>Income Tax Department ERI Integration Roadmap:</strong>
          TaxEase India intentionally never scrapes <code>incometax.gov.in</code> or asks for your IT Portal password. Live prefill, AIS API ingestion, and ITR-1/2/3/4 submission require registration as an authorized <strong>e-Return Intermediary (ERI Type 2 / Type 3)</strong> under CBDT guidelines.
          <a href="./dept-api/" style="font-weight:700; margin-left:6px;">Read Full Technical ERI Architecture Blueprint →</a>
        </div>
      </div>
    </section>

  </main>
`;
