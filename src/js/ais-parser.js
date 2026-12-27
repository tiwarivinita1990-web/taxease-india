/**
 * Client-Side AIS JSON / Form 26AS CSV / Form 16 Text Parser & Reconciliation Engine
 * Runs 100% locally in browser memory — zero PII transmitted over the network.
 */

import { SECTION_EXPLANATIONS, UI_LABELS } from '../data/bilingual-copy.js';

function toNum(val) {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string') {
    const cleaned = val.replace(/[₹,\s]/g, '').trim();
    const num = Number(cleaned);
    return Number.isFinite(num) ? num : 0;
  }
  return 0;
}

function normalizeSectionCode(raw) {
  const s = String(raw || '').toUpperCase().trim();
  if (!s) return 'GENERIC';
  if (s.includes('194IB') || s.includes('194-IB')) return '194I';
  if (s.includes('194I')) return '194I';
  if (s.includes('194J')) return '194J';
  if (s.includes('194C')) return '194C';
  if (s.includes('194A')) return '194A';
  if (s === '194' || s.includes('DIVIDEND') || s.includes('SEC 194 ')) return '194';
  if (s.includes('192')) return '192';
  if (s.includes('SFT-FNO') || s.includes('F&O') || s.includes('DERIVATIVE')) return 'SFT-FNO';
  if (s.includes('SFT-017') || s.includes('SFT-SEC') || s.includes('SECURIT') || s.includes('EQUITY') || s.includes('MUTUAL')) return 'SFT-SEC';
  if (s.includes('SFT-016') || s.includes('SFT-INT') || s.includes('INTEREST')) return 'SFT-INT';
  if (s.includes('FORM16') || s.includes('FORM 16')) return 'FORM16';
  return 'GENERIC';
}

/**
 * RFC-4180 aware CSV line splitter
 */
export function parseCsvRows(text) {
  const lines = String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  return lines.map((line) => {
    const cells = [];
    let curr = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          curr += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        cells.push(curr.trim());
        curr = '';
      } else {
        curr += ch;
      }
    }
    cells.push(curr.trim());
    return cells;
  });
}

function detectFormat(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return 'empty';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (/form\s*16/i.test(trimmed) && trimmed.includes(':') && !trimmed.includes(',')) return 'form16';
  if (trimmed.includes(',') && trimmed.split('\n').length >= 2) return 'csv';
  if (trimmed.includes(':')) return 'form16';
  return 'csv';
}

/**
 * Parses AIS JSON, Form 26AS CSV, or Form 16 summary text into unified entries,
 * comparator prefill metrics, and mismatch/reconciliation alerts.
 */
export function parseTaxDocument(rawText) {
  const format = detectFormat(rawText);
  if (format === 'empty') {
    throw new Error('Paste or upload an AIS JSON, Form 26AS CSV, or Form 16 summary first.');
  }

  const entries = [];
  const alerts = [];
  const meta = {
    format,
    pan: '—',
    taxYear: '2026-27',
    taxpayerName: 'Taxpayer',
  };

  const prefill = {
    grossSalary: 0,
    businessProfit: 0,
    savingsInterest: 0,
    otherIncome: 0,
    stcg111A: 0,
    ltcg112A: 0,
    employerNps80CCD2: 0,
    hraExemption: 0,
    sec80C: 0,
    sec80D: 0,
    tdsPaid: 0,
    isPresumptive: false,
  };

  let equityTurnoverValue = 0;
  let foTurnoverValue = 0;
  let totalIncomeCredits = 0;
  let totalTdsCredited = 0;

  if (format === 'json') {
    let data;
    try {
      data = JSON.parse(rawText);
    } catch (err) {
      throw new Error(`Invalid JSON syntax: ${err.message}`);
    }

    if (Array.isArray(data)) {
      data = { tdsTcsDetails: data };
    }

    const aisMeta = data.aisMeta || data.profile || data.header || {};
    meta.pan = aisMeta.maskedPan || aisMeta.pan || data.pan || '—';
    meta.taxYear = aisMeta.taxYear || aisMeta.assessmentYear || '2026-27';
    meta.taxpayerName = aisMeta.taxpayerName || aisMeta.name || 'AIS Taxpayer';

    const tdsRows = data.tdsTcsDetails || data.partB1 || data.tds || [];
    const sftRows = data.sftDetails || data.partB2 || data.sft || [];
    const f16 = data.form16Summary || data.form16 || null;

    let tds192Sum = 0;
    let tds194ASum = 0;
    let tds194AAmount = 0;

    for (const row of tdsRows) {
      const secKey = normalizeSectionCode(row.section || row.tdsSection || row.code);
      const amt = toNum(row.amountPaid ?? row.grossAmount ?? row.amount ?? 0);
      const deducted = toNum(row.tdsDeducted ?? row.taxDeducted ?? row.tds ?? 0);
      const deposited = toNum(row.tdsDeposited ?? row.taxDeposited ?? deducted);
      const source = row.deductorName || row.name || row.tan || 'Reporting Deductor';

      totalTdsCredited += deposited;
      totalIncomeCredits += amt;

      if (secKey === '192') {
        prefill.grossSalary += amt;
        tds192Sum += deposited;
      } else if (secKey === '194J' || secKey === '194C') {
        prefill.businessProfit += Math.round(amt * (secKey === '194J' ? 0.5 : 0.06));
        prefill.isPresumptive = true;
      } else if (secKey === '194A') {
        tds194ASum += deposited;
        tds194AAmount += amt;
      } else if (secKey === '194') {
        prefill.otherIncome += amt;
      } else if (secKey === '194I') {
        // 30% standard deduction on house property rent
        prefill.otherIncome += Math.round(amt * 0.7);
      } else {
        prefill.otherIncome += amt;
      }

      if (deposited < deducted) {
        alerts.push({
          severity: 'warning',
          en: `TDS Short-Deposit in ${secKey} (${source}): Deducted ₹${deducted.toLocaleString('en-IN')} vs Deposited ₹${deposited.toLocaleString('en-IN')}. Follow up with deductor before filing.`,
          hi: `${secKey} (${source}) में कम TDS जमा: ₹${deducted.toLocaleString('en-IN')} काटा गया, पर केवल ₹${deposited.toLocaleString('en-IN')} जमा हुआ। फाइल करने से पहले नियोक्ता/क्लाइंट से ठीक कराएं।`,
        });
      }

      entries.push({
        id: `tds-${entries.length + 1}`,
        sourceType: 'AIS TDS/TCS',
        sectionKey: secKey,
        rawSection: row.section || secKey,
        party: source,
        tan: row.tan || '—',
        amount: amt,
        tds: deposited,
        note: row.quarter ? `Quarter: ${row.quarter}` : '',
      });
    }

    let sftInterestSum = 0;

    for (const row of sftRows) {
      const secKey = normalizeSectionCode(row.section || row.sftCode || row.description);
      const amt = toNum(row.amount ?? row.value ?? 0);
      const entity = row.reportingEntity || row.entity || 'SFT Reporting Entity';

      if (secKey === 'SFT-INT') {
        sftInterestSum += amt;
        const sav = toNum(row.savingsPart || 0);
        const fd = toNum(row.fdPart || 0);
        if (sav > 0) prefill.savingsInterest += sav;
        // Avoid double counting FD interest if already counted via 194A
        if (fd > 0 && tds194AAmount === 0) {
          prefill.otherIncome += fd;
        } else if (sav === 0 && fd === 0 && tds194AAmount === 0) {
          prefill.otherIncome += amt;
        }
        // Always include FD from 194A if not added above
      } else if (secKey === 'SFT-SEC') {
        equityTurnoverValue += amt;
        prefill.stcg111A += toNum(row.computedStcg || 0);
        prefill.ltcg112A += toNum(row.computedLtcg || 0);
        if (!row.computedStcg && !row.computedLtcg && amt > 0) {
          alerts.push({
            severity: 'info',
            en: `SFT Equity Sale of ₹${amt.toLocaleString('en-IN')} (${entity}) detected without gain/loss split. Enter actual STCG/LTCG from broker Tax P&L — do not pay tax on gross sale value.`,
            hi: `${entity} द्वारा ₹${amt.toLocaleString('en-IN')} की शेयर/MF बिक्री दर्ज है। अपने ब्रोकर के Tax P&L से वास्तविक STCG/LTCG लाभ जोड़ें, पूरी बिक्री पर टैक्स नहीं लगता।`,
          });
        }
      } else if (secKey === 'SFT-FNO') {
        foTurnoverValue += amt;
        const netFo = toNum(row.netProfit || 0);
        prefill.businessProfit += netFo;
      }

      entries.push({
        id: `sft-${entries.length + 1}`,
        sourceType: row.sftCode || 'AIS SFT',
        sectionKey: secKey,
        rawSection: row.sftCode || row.section || 'SFT',
        party: entity,
        tan: 'SFT',
        amount: amt,
        tds: 0,
        note: row.description || '',
      });
    }

    // Add 194A interest cleanly without double-counting with SFT-016
    if (tds194AAmount > 0) {
      prefill.otherIncome += tds194AAmount;
      if (sftInterestSum > 0) {
        alerts.push({
          severity: 'warning',
          en: `Potential Interest Overlap Checked: Bank FD interest ₹${tds194AAmount.toLocaleString('en-IN')} (Sec 194A) also appears inside SFT-016 Interest (₹${sftInterestSum.toLocaleString('en-IN')}). TaxEase deduplicated the overlap automatically — verify against your bank interest certificate.`,
          hi: `ब्याज की दोहरी प्रविष्टि जांच: Sec 194A का ₹${tds194AAmount.toLocaleString('en-IN')} FD ब्याज SFT-016 (₹${sftInterestSum.toLocaleString('en-IN')}) में भी शामिल हो सकता है। हमने इसे दो बार जुड़ने से रोका है — अपने बैंक ब्याज प्रमाणपत्र से मिलाएं।`,
        });
      }
    }

    if (f16) {
      const f16Salary = toNum(f16.grossSalary || 0);
      const f16Tds = toNum(f16.tdsDeducted192 || 0);
      prefill.employerNps80CCD2 += toNum(f16.employerNps80CCD2 || 0);
      prefill.hraExemption += toNum(f16.hraExemption || 0);
      prefill.sec80C += toNum(f16.sec80C || 0);
      prefill.sec80D += toNum(f16.sec80D || 0);

      if (f16Salary > 0 && prefill.grossSalary > 0 && Math.abs(f16Salary - prefill.grossSalary) > 500) {
        alerts.push({
          severity: 'warning',
          en: `Form 16 Salary (₹${f16Salary.toLocaleString('en-IN')}) differs from AIS Sec 192 reported salary (₹${prefill.grossSalary.toLocaleString('en-IN')}). Reconcile exempted allowances u/s 10 before filing.`,
          hi: `Form 16 वेतन (₹${f16Salary.toLocaleString('en-IN')}) और AIS धारा 192 वेतन (₹${prefill.grossSalary.toLocaleString('en-IN')}) में अंतर है। टैक्स छूट भत्तों की जांच करें।`,
        });
      }
      if (f16Tds > 0 && tds192Sum > 0 && Math.abs(f16Tds - tds192Sum) > 100) {
        alerts.push({
          severity: 'warning',
          en: `Form 16 TDS (₹${f16Tds.toLocaleString('en-IN')}) does not match AIS Sec 192 TDS deposited (₹${tds192Sum.toLocaleString('en-IN')}).`,
          hi: `Form 16 TDS (₹${f16Tds.toLocaleString('en-IN')}) और AIS धारा 192 जमा TDS (₹${tds192Sum.toLocaleString('en-IN')}) मेल नहीं खा रहे।`,
        });
      }

      entries.push({
        id: `f16-${entries.length + 1}`,
        sourceType: 'Form 16 Part A/B',
        sectionKey: 'FORM16',
        rawSection: 'Form 16',
        party: f16.employerName || 'Employer',
        tan: f16.tan || '—',
        amount: f16Salary,
        tds: f16Tds,
        note: `80CCD(2): ₹${toNum(f16.employerNps80CCD2 || 0).toLocaleString('en-IN')} | Std Ded: ₹${toNum(f16.standardDeductionClaimed || 75000).toLocaleString('en-IN')}`,
      });
    }
  } else if (format === 'csv') {
    const rows = parseCsvRows(rawText);
    if (rows.length < 2) {
      throw new Error('CSV must include a header row and at least one transaction row.');
    }

    const headers = rows[0].map((h) => h.toLowerCase());
    const idx = {
      pan: headers.findIndex((h) => h.includes('pan')),
      taxYear: headers.findIndex((h) => h.includes('year') || h.includes('ay') || h.includes('fy')),
      tan: headers.findIndex((h) => h.includes('tan')),
      name: headers.findIndex((h) => h.includes('deductor') || h.includes('name') || h.includes('party') || h.includes('entity')),
      section: headers.findIndex((h) => h.includes('section') || h.includes('sec') || h.includes('code')),
      date: headers.findIndex((h) => h.includes('date')),
      amount: headers.findIndex((h) => h.includes('paid') || h.includes('credited') || h.includes('amount') || h.includes('gross')),
      deducted: headers.findIndex((h) => h.includes('deducted') || h.includes('tds')),
      deposited: headers.findIndex((h) => h.includes('deposited')),
    };

    let profReceipts194J = 0;
    let bizReceipts194C = 0;

    for (let r = 1; r < rows.length; r++) {
      const cols = rows[r];
      if (!cols || cols.length < 3) continue;

      if (idx.pan >= 0 && cols[idx.pan]) meta.pan = cols[idx.pan];
      if (idx.taxYear >= 0 && cols[idx.taxYear]) meta.taxYear = cols[idx.taxYear];

      const rawSec = idx.section >= 0 ? cols[idx.section] : 'GENERIC';
      const secKey = normalizeSectionCode(rawSec);
      const party = idx.name >= 0 ? cols[idx.name] : `Deductor #${r}`;
      const tan = idx.tan >= 0 ? cols[idx.tan] : '—';
      const amt = idx.amount >= 0 ? toNum(cols[idx.amount]) : 0;
      const deducted = idx.deducted >= 0 ? toNum(cols[idx.deducted]) : 0;
      const deposited = idx.deposited >= 0 ? toNum(cols[idx.deposited]) : deducted;
      const txnDate = idx.date >= 0 ? cols[idx.date] : '';

      totalIncomeCredits += amt;
      totalTdsCredited += deposited;

      if (secKey === '192') {
        prefill.grossSalary += amt;
      } else if (secKey === '194J') {
        profReceipts194J += amt;
        prefill.businessProfit += Math.round(amt * 0.5); // 44ADA 50%
        prefill.isPresumptive = true;
      } else if (secKey === '194C') {
        bizReceipts194C += amt;
        prefill.businessProfit += Math.round(amt * 0.06); // 44AD 6% digital
        prefill.isPresumptive = true;
      } else if (secKey === '194I') {
        prefill.otherIncome += Math.round(amt * 0.7);
      } else {
        prefill.otherIncome += amt;
      }

      if (deposited < deducted) {
        alerts.push({
          severity: 'warning',
          en: `TDS Deposit Shortfall (${rawSec} — ${party}): ₹${deducted.toLocaleString('en-IN')} deducted vs ₹${deposited.toLocaleString('en-IN')} deposited in Form 26AS. Only deposited TDS (₹${deposited.toLocaleString('en-IN')}) is credited by CPC unless deductor files correction.`,
          hi: `कम TDS जमा चेतावनी (${rawSec} — ${party}): ₹${deducted.toLocaleString('en-IN')} TDS काटा गया, पर Form 26AS में केवल ₹${deposited.toLocaleString('en-IN')} जमा दिख रहा है। रिवाइज्ड TDS रिटर्न के लिए क्लाइंट/बैंक से संपर्क करें।`,
        });
      }

      entries.push({
        id: `csv-${r}`,
        sourceType: 'Form 26AS CSV',
        sectionKey: secKey,
        rawSection: rawSec,
        party,
        tan,
        amount: amt,
        tds: deposited,
        note: txnDate ? `Date: ${txnDate}` : '',
      });
    }

    if (profReceipts194J > 0) {
      alerts.push({
        severity: 'info',
        en: `Sec 194J Professional Receipts total ₹${profReceipts194J.toLocaleString('en-IN')} — eligible for Sec 44ADA (Sec 58) 50% presumptive profit (₹${Math.round(profReceipts194J * 0.5).toLocaleString('en-IN')}) up to ₹75L (≤5% cash).`,
        hi: `धारा 194J से कुल पेशेवर आय ₹${profReceipts194J.toLocaleString('en-IN')} है — यह धारा 44ADA (नई धारा 58) के तहत 50% अनुमानित लाभ (₹${Math.round(profReceipts194J * 0.5).toLocaleString('en-IN')}) के लिए पात्र है।`,
      });
    }
    if (bizReceipts194C > 0 && profReceipts194J > 0) {
      alerts.push({
        severity: 'info',
        en: `Mixed 194J (Professional) + 194C (Contractor) receipts detected. Verify whether contractor receipts belong to the same profession or require separate accounting in ITR-3/ITR-4.`,
        hi: `आपके 26AS में 194J (पेशेवर) और 194C (ठेका) दोनों प्रविष्टियाँ हैं — ITR में इन्हें सही व्यवसाय कोड के अंतर्गत वर्गीकृत करें।`,
      });
    }
  } else {
    // Form 16 key-value parser
    const lines = rawText.split('\n');
    const kv = {};
    for (const line of lines) {
      const idx = line.indexOf(':');
      if (idx > -1) {
        const k = line.slice(0, idx).trim().toLowerCase();
        const v = line.slice(idx + 1).trim();
        kv[k] = v;
      }
    }
    meta.pan = kv['employee pan'] || kv['pan'] || '—';
    meta.taxpayerName = kv['employer'] || 'Form 16 Employer';

    const grossSal = toNum(kv['gross salary u/s 17(1)'] || kv['gross salary'] || 0);
    const hra = toNum(kv['hra exemption u/s 10(13a)'] || kv['hra exemption'] || 0);
    const nps = toNum(kv['employer nps u/s 80ccd(2)'] || kv['80ccd(2)'] || 0);
    const s80c = toNum(kv['section 80c'] || kv['80c'] || 0);
    const s80d = toNum(kv['section 80d'] || kv['80d'] || 0);
    const tds = toNum(kv['total tds deducted u/s 192'] || kv['tds deducted'] || 0);

    prefill.grossSalary = grossSal;
    prefill.hraExemption = hra;
    prefill.employerNps80CCD2 = nps;
    prefill.sec80C = s80c;
    prefill.sec80D = s80d;
    prefill.tdsPaid = tds;

    totalIncomeCredits = grossSal;
    totalTdsCredited = tds;

    entries.push({
      id: 'f16-1',
      sourceType: 'Form 16 Summary',
      sectionKey: 'FORM16',
      rawSection: 'Form 16 Part A/B',
      party: kv['employer'] || 'Employer',
      tan: kv['tan'] || '—',
      amount: grossSal,
      tds,
      note: `HRA: ₹${hra.toLocaleString('en-IN')} | 80C: ₹${s80c.toLocaleString('en-IN')} | 80D: ₹${s80d.toLocaleString('en-IN')}`,
    });
  }

  prefill.tdsPaid = Math.round(totalTdsCredited);

  const enrichedEntries = entries.map((entry) => {
    const explainer = SECTION_EXPLANATIONS[entry.sectionKey] || SECTION_EXPLANATIONS.GENERIC;
    return {
      ...entry,
      explainer,
    };
  });

  return {
    meta,
    summary: {
      totalEntries: enrichedEntries.length,
      totalIncomeCredits: Math.round(totalIncomeCredits),
      totalTdsCredited: Math.round(totalTdsCredited),
      equityAndFoTurnover: Math.round(equityTurnoverValue + foTurnoverValue),
      alertCount: alerts.length,
    },
    entries: enrichedEntries,
    alerts,
    prefill,
    labels: UI_LABELS,
  };
}
