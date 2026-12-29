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

function extractTrailingAmount(line) {
  // Strip Indian Income-Tax section tags and dates so numbers like 17(1), 10(13A), 192, 80CCD(2), 2026 are not misread as INR amounts
  const cleaned = String(line || '')
    .replace(/\b(?:u\/s|sec(?:tion)?\.?)\s*\d+[A-Za-z]*(?:\([^)]*\))?/gi, ' ')
    .replace(/\b(?:17\(1\)|17\(2\)|17\(3\)|10\(13A\)|10\(14\)|16\(ia\)|16\(ii\)|80CCD\([^)]*\)|80C|80D|80TTA|192|194[A-Z]{0,2}|SFT-\d+)\b/gi, ' ')
    .replace(/\b\d{1,2}[-/][A-Za-z0-9]{2,3}[-/]\d{2,4}\b/g, ' ');
  const matches = cleaned.match(/(?:₹|Rs\.?|INR)?\s*-?\d[\d,]*(?:\.\d{1,2})?/gi);
  if (!matches || matches.length === 0) return 0;
  // Prefer the rightmost column value on the horizontal line
  for (let i = matches.length - 1; i >= 0; i--) {
    const val = toNum(matches[i]);
    if (Math.abs(val) >= 1) return Math.abs(val);
  }
  return 0;
}

function findLineAmount(lines, patternList) {
  for (const pat of patternList) {
    for (const line of lines) {
      if (pat.test(line)) {
        const amt = extractTrailingAmount(line);
        if (amt > 0) return amt;
      }
    }
  }
  return 0;
}

function detectFormat(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return 'empty';
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';

  const hasMonthlySlipCue =
    /(?:pay\s*slip|salary\s*slip|wage\s*slip|earnings?\s+.*deductions?|gross\s*earnings?|net\s*pay|take\s*home|basic\s*(?:pay|salary)|for\s+the\s+month)/i.test(trimmed) &&
    !/certificate\s+under\s+section\s*203|form\s*(?:no\.?)?\s*16\b/i.test(trimmed);
  if (hasMonthlySlipCue) return 'salary-pdf';

  const hasForm16PdfCue =
    /(?:form\s*(?:no\.?)?\s*16\b|certificate\s+under\s+section\s*203|salary\s+as\s+per\s+provisions\s+contained\s+in\s+sec|income\s+chargeable\s+under\s+the\s+head\s*['"]?salaries)/i.test(trimmed);
  if (hasForm16PdfCue) {
    const colonLines = trimmed.split('\n').filter((l) => l.includes(':')).length;
    if (colonLines >= 3 && !/certificate\s+under\s+section\s*203/i.test(trimmed)) {
      return 'form16';
    }
    return 'form16-pdf';
  }

  const hasAisPdfCue =
    /(?:annual\s+information\s+statement|taxpayer\s+information\s+summary|form\s*26as|annual\s+tax\s+statement)/i.test(trimmed) ||
    (/(?:192|194A|194J|194C|194I|SFT-016|SFT-017)/i.test(trimmed) && !trimmed.includes(','));
  if (hasAisPdfCue && !trimmed.includes(',')) return 'ais-pdf';

  if (/form\s*16/i.test(trimmed) && trimmed.includes(':') && !trimmed.includes(',')) return 'form16';
  if (trimmed.includes(',') && trimmed.split('\n').length >= 2) return 'csv';
  if (trimmed.includes(':')) return 'form16';
  return 'csv';
}

/**
 * Parses AIS JSON, Form 26AS CSV, Form 16 PDF/Text, Salary Slip PDF, or AIS/26AS PDF
 * into unified entries, comparator prefill metrics, and mismatch/reconciliation alerts.
 */
export function parseTaxDocument(rawText, options = {}) {
  const format = detectFormat(rawText);
  if (format === 'empty') {
    throw new Error('Upload a Salary Slip PDF, Form 16 PDF, AIS JSON/PDF, or Form 26AS CSV first.');
  }

  const annualizePayslip = options.annualizePayslip !== false;
  const entries = [];
  const alerts = [];
  const meta = {
    format,
    pan: '—',
    taxYear: '2026-27',
    taxpayerName: 'Taxpayer',
    isMonthlyPayslip: false,
    annualMultiplier: 1,
  };

  const prefill = {
    grossSalary: 0,
    basicPlusDa: 0,
    businessProfit: 0,
    savingsInterest: 0,
    otherIncome: 0,
    stcg111A: 0,
    ltcg112A: 0,
    employerNps80CCD2: 0,
    hraExemption: 0,
    sec80C: 0,
    sec80D: 0,
    otherOldDeductions: 0,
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
  } else if (format === 'salary-pdf') {
    const panMatch = rawText.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
    meta.pan = panMatch ? panMatch[1] : '—';
    const empMatch = rawText.split('\n').map((l) => l.trim()).find((l) => /(?:pvt\.?\s*ltd|limited|llp|technologies|systems|solutions|services|corp|inc\.?)/i.test(l));
    meta.taxpayerName = empMatch ? empMatch.slice(0, 60) : 'Salary Slip Employer';

    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const basic = findLineAmount(lines, [/\bbasic\s*(?:pay|salary)\b/i, /^\s*basic\b/i]);
    const da = findLineAmount(lines, [/\bdearness\s*allowance|\bda\b/i]);
    const hra = findLineAmount(lines, [/\b(?:house\s*rent\s*allowance|hra)\b/i]);
    const specialAllow = findLineAmount(lines, [/\b(?:special\s*allowance|conveyance|medical|lta|bonus|variable)\b/i]);
    let grossSal = findLineAmount(lines, [
      /\bgross\s*(?:earnings?|salary|pay|emoluments?)\b/i,
      /\btotal\s*earnings?\b/i,
      /\bmonthly\s*ctc\b/i,
    ]);
    if (grossSal === 0 && (basic > 0 || hra > 0)) {
      grossSal = basic + da + hra + specialAllow;
    }

    const epf = findLineAmount(lines, [/\b(?:epf|pf\s*employee|provident\s*fund|employee\s*pf)\b/i]);
    const ptax = findLineAmount(lines, [/\b(?:prof\.?\s*tax|professional\s*tax|p\.?\s*tax)\b/i]);
    const tdsLine = findLineAmount(lines, [/\b(?:income\s*tax|tds\s*deducted|tds\b|tax\s*deducted)\b/i]);
    const netPay = findLineAmount(lines, [/\b(?:net\s*pay|net\s*salary|take\s*home)\b/i]);

    const looksMonthly =
      /(?:for\s+the\s+month|pay\s*period|monthly\s*salary|payslip|pay\s*slip|salary\s*slip)/i.test(rawText) ||
      (grossSal > 0 && grossSal < 350000);
    meta.isMonthlyPayslip = looksMonthly;
    const mult = looksMonthly && annualizePayslip ? 12 : 1;
    meta.annualMultiplier = mult;

    prefill.grossSalary = Math.round(grossSal * mult);
    prefill.basicPlusDa = Math.round((basic + da) * mult);
    prefill.hraExemption = Math.round(hra * 0.6 * mult); // conservative starting estimate
    prefill.sec80C = Math.round(Math.min(150000, epf * mult));
    prefill.otherOldDeductions = Math.round(ptax * mult);
    totalIncomeCredits = prefill.grossSalary;
    totalTdsCredited = Math.round(tdsLine * mult);

    if (looksMonthly) {
      alerts.push({
        severity: 'info',
        en: `Monthly Salary Slip detected (Gross ₹${grossSal.toLocaleString('en-IN')}/mo, TDS ₹${tdsLine.toLocaleString('en-IN')}/mo). ${annualizePayslip ? 'Multiplied by 12×' : 'Using 1× raw month'} -> Annual Salary ₹${prefill.grossSalary.toLocaleString('en-IN')}.`,
        hi: `मासिक सैलरी स्लिप पहचानी गई (मासिक ग्रॉस ₹${grossSal.toLocaleString('en-IN')}, TDS ₹${tdsLine.toLocaleString('en-IN')})। ${annualizePayslip ? '12× से वार्षिक आय ₹' + prefill.grossSalary.toLocaleString('en-IN') + ' भरी गई।' : '1× मान उपयोग किया गया।'}`,
      });
    }

    entries.push({
      id: 'payslip-1',
      sourceType: looksMonthly ? `Salary Slip PDF (${mult}×)` : 'Annual Salary PDF',
      sectionKey: 'FORM16',
      rawSection: 'Sec 192 / Salary',
      party: meta.taxpayerName,
      tan: meta.pan,
      amount: prefill.grossSalary,
      tds: totalTdsCredited,
      note: `Basic+DA: ₹${prefill.basicPlusDa.toLocaleString('en-IN')} | PF (80C): ₹${prefill.sec80C.toLocaleString('en-IN')}${netPay ? ` | Slip Net Pay: ₹${netPay.toLocaleString('en-IN')}` : ''}`,
    });
  } else if (format === 'form16-pdf') {
    const panMatch = rawText.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
    const tanMatch = rawText.match(/\b([A-Z]{4}[0-9]{5}[A-Z])\b/);
    meta.pan = panMatch ? panMatch[1] : '—';

    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);
    const grossSal = findLineAmount(lines, [
      /\bgross\s*salary\b.*?\btotal\b/i,
      /\bsalary\s+as\s+per\s+provisions\s+contained\s+in\s+sec(?:tion)?\.?\s*17\(1\)/i,
      /\b17\(1\)\b/i,
      /\bgross\s*salary\b/i,
      /\bincome\s+chargeable\s+under\s+the\s+head\s*['"]?salaries/i,
    ]);
    const hraExempt = findLineAmount(lines, [
      /\bhouse\s*rent\s*allowance\b/i,
      /\b10\(13A\)\b/i,
      /\ballowance[s]?\s+to\s+the\s+extent\s+exempt.*10\(13A\)/i,
    ]);
    const basicPay = findLineAmount(lines, [/\bbasic\s*(?:salary|pay)\b/i]);
    const nps80ccd2 = findLineAmount(lines, [/80CCD\s*\(2\)/i]);
    const s80c = findLineAmount(lines, [/\b(?:deductions?\s+under\s+)?section\s*80C\b/i, /\b80C\b/i]);
    const s80d = findLineAmount(lines, [/\b80D\b/i, /\bhealth\s+insurance\s+premium\b/i]);
    const tdsPaid = findLineAmount(lines, [
      /\btotal\s+(?:amount\s+of\s+)?tax\s+deducted/i,
      /\btotal\s+tds\s+deducted/i,
      /\btax\s+deposited\s*\/?\s*remitted/i,
      /\bnet\s+tax\s+payable\b/i,
    ]);

    prefill.grossSalary = Math.round(grossSal);
    prefill.basicPlusDa = Math.round(basicPay);
    prefill.hraExemption = Math.round(hraExempt);
    prefill.employerNps80CCD2 = Math.round(nps80ccd2);
    prefill.sec80C = Math.round(s80c);
    prefill.sec80D = Math.round(s80d);

    totalIncomeCredits = Math.round(grossSal);
    totalTdsCredited = Math.round(tdsPaid);

    entries.push({
      id: 'f16-pdf-1',
      sourceType: 'Form 16 PDF',
      sectionKey: 'FORM16',
      rawSection: 'Form 16 Part A/B',
      party: 'Employer (Form 16 PDF)',
      tan: tanMatch ? tanMatch[1] : '—',
      amount: Math.round(grossSal),
      tds: Math.round(tdsPaid),
      note: `HRA: ₹${Math.round(hraExempt).toLocaleString('en-IN')} | 80C: ₹${Math.round(s80c).toLocaleString('en-IN')} | 80D: ₹${Math.round(s80d).toLocaleString('en-IN')}`,
    });
  } else if (format === 'ais-pdf') {
    const panMatch = rawText.match(/\b([A-Z]{5}[0-9]{4}[A-Z])\b/);
    meta.pan = panMatch ? panMatch[1] : '—';
    const lines = rawText.split('\n').map((l) => l.trim()).filter(Boolean);

    const salAmt = findLineAmount(lines, [/\b192\b.*\bsalar/i, /\bsalary\s+credited\b/i, /\bemployer.*salar/i]);
    const salTds = findLineAmount(lines, [/\btotal\s+tds.*192\b/i, /\b192\b.*tds/i]) || 0;
    const intAmt = findLineAmount(lines, [/\b194A\b/i, /\binterest\s+from\s+savings\b/i, /\binterest\s+from\s+deposit\b/i, /\bSFT-?016\b/i]);
    const profAmt = findLineAmount(lines, [/\b194J\b/i, /\bprofessional\s+fees\b/i]);
    const divAmt = findLineAmount(lines, [/\bdividend\s+income\b/i, /\bsec\.?\s*194\b.*dividend/i]);
    const totalTaxAmt = findLineAmount(lines, [/\btotal\s+tax\s+(?:deducted|deposited)/i, /\btotal\s+tds/i]);

    prefill.grossSalary = Math.round(salAmt);
    prefill.otherIncome = Math.round(intAmt + divAmt);
    if (profAmt > 0) {
      prefill.businessProfit = Math.round(profAmt * 0.5);
      prefill.isPresumptive = true;
    }

    totalIncomeCredits = Math.round(salAmt + intAmt + profAmt + divAmt);
    totalTdsCredited = Math.round(totalTaxAmt || salTds);

    if (salAmt > 0) {
      entries.push({ id: 'ais-pdf-192', sourceType: 'AIS/26AS PDF', sectionKey: '192', rawSection: '192 Salary', party: 'Employer', tan: '—', amount: salAmt, tds: salTds, note: 'Extracted from PDF' });
    }
    if (intAmt > 0) {
      entries.push({ id: 'ais-pdf-194A', sourceType: 'AIS/26AS PDF', sectionKey: '194A', rawSection: '194A / SFT Interest', party: 'Banks / Deposits', tan: '—', amount: intAmt, tds: 0, note: 'Bank Interest' });
    }
    if (divAmt > 0) {
      entries.push({ id: 'ais-pdf-194', sourceType: 'AIS/26AS PDF', sectionKey: '194', rawSection: '194 Dividend', party: 'Listed Equities', tan: '—', amount: divAmt, tds: 0, note: 'Dividends' });
    }
    if (profAmt > 0) {
      entries.push({ id: 'ais-pdf-194J', sourceType: 'AIS/26AS PDF', sectionKey: '194J', rawSection: '194J Professional', party: 'Clients', tan: '—', amount: profAmt, tds: 0, note: 'Eligible 44ADA 50%' });
    }
    if (entries.length === 0 && totalIncomeCredits === 0) {
      const fallbackAmt = findLineAmount(lines, [/\btotal\b/i, /\bamount\b/i]);
      totalIncomeCredits = fallbackAmt;
      entries.push({ id: 'ais-pdf-gen', sourceType: 'PDF Summary', sectionKey: 'GENERIC', rawSection: 'PDF Extracted', party: 'Uploaded PDF', tan: '—', amount: fallbackAmt, tds: totalTdsCredited, note: 'Review & adjust below' });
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
