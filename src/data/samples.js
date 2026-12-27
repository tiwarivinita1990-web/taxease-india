/**
 * Realistic sample payloads for TaxEase India Module 2 (AIS / Form 26AS / Form 16 Reader)
 * All PANs/TANs/Names are fictional demonstration fixtures.
 */

export const SAMPLE_SALARIED_FO_AIS_JSON = JSON.stringify(
  {
    aisMeta: {
      taxYear: '2026-27',
      assessmentYear: '2027-28',
      maskedPan: 'ABCDE1234F',
      taxpayerName: 'Aarav Sharma (Sample Salaried + F&O)',
      generatedOn: '2027-05-14',
    },
    form16Summary: {
      employerName: 'Bengaluru Cloud Systems Pvt Ltd',
      tan: 'BLRB10293C',
      grossSalary: 1840000,
      standardDeductionClaimed: 75000,
      employerNps80CCD2: 84000,
      tdsDeducted192: 198500,
    },
    tdsTcsDetails: [
      {
        section: '192',
        deductorName: 'Bengaluru Cloud Systems Pvt Ltd',
        tan: 'BLRB10293C',
        amountPaid: 1840000,
        tdsDeducted: 198500,
        tdsDeposited: 198500,
        quarter: 'Q1-Q4',
      },
      {
        section: '194A',
        deductorName: 'HDFC Bank Ltd — Fixed Deposits',
        tan: 'MUMH04821D',
        amountPaid: 64000,
        tdsDeducted: 6400,
        tdsDeposited: 6400,
        quarter: 'Q4',
      },
      {
        section: '194',
        deductorName: 'Tata Consultancy Services Ltd — Dividend',
        tan: 'MUMT09112A',
        amountPaid: 28000,
        tdsDeducted: 2800,
        tdsDeposited: 2800,
        quarter: 'Q2',
      },
    ],
    sftDetails: [
      {
        sftCode: 'SFT-016',
        section: 'SFT-INT',
        reportingEntity: 'HDFC Bank Ltd (Savings + FD Interest)',
        description: 'Interest from Savings Account (₹14,200) & Fixed Deposits (₹64,000)',
        amount: 78200,
        savingsPart: 14200,
        fdPart: 64000,
        status: 'Active',
      },
      {
        sftCode: 'SFT-017',
        section: 'SFT-SEC',
        reportingEntity: 'Zerodha Broking Ltd / CDSL',
        description: 'Sale of Listed Equity Shares & Equity Mutual Funds (Gross Sale Value)',
        amount: 740000,
        computedStcg: 92000,
        computedLtcg: 185000,
        status: 'Active',
      },
      {
        sftCode: 'SFT-FNO',
        section: 'SFT-FNO',
        reportingEntity: 'NSE Clearing Ltd via Zerodha Broking',
        description: 'Equity & Index Derivatives (F&O) — Net Profit ₹1,95,000 | ICAI Turnover ₹42,50,000',
        amount: 4250000,
        netProfit: 195000,
        status: 'Active',
      },
    ],
  },
  null,
  2
);

export const SAMPLE_FREELANCER_26AS_CSV = `PAN,TaxYear,Part,TAN,Deductor Name,Section,Transaction Date,Amount Paid / Credited,Tax Deducted,Tax Deposited
FGHIJ5678K,2026-27,Part A,MUMB88210E,FinEdge Fintech Pvt Ltd,194J,2026-06-28,1250000,125000,125000
FGHIJ5678K,2026-27,Part A,BLRN44102G,Nirmaan AI Labs LLP,194J,2026-09-25,1120000,112000,112000
FGHIJ5678K,2026-27,Part A,DELS11982B,Surya Retail Technologies,194J,2026-12-20,680000,68000,68000
FGHIJ5678K,2026-27,Part A,PUNV77412F,Verve Design Collective,194C,2027-02-14,450000,4500,4500
FGHIJ5678K,2026-27,Part A,MUMI00921H,ICICI Bank Ltd - Term Deposit,194A,2027-03-22,72000,7200,5400
FGHIJ5678K,2026-27,Part A,BLRK33019A,Kaveri Co-working Spaces,194I,2027-03-25,240000,24000,24000`;

export const SAMPLE_FORM16_TEXT = `FORM 16 PART A & PART B SUMMARY (TAX YEAR 2026-27)
Employer: Bengaluru Cloud Systems Pvt Ltd
TAN: BLRB10293C
Employee PAN: ABCDE1234F
Gross Salary u/s 17(1): 1840000
HRA Exemption u/s 10(13A): 180000
Standard Deduction: 75000
Employer NPS u/s 80CCD(2): 84000
Section 80C: 150000
Section 80D: 25000
Total TDS Deducted u/s 192: 198500`;
