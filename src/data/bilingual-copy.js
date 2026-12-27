/**
 * Bilingual Dictionary (English & आसान हिंदी) for AIS / Form 26AS / Form 16 Reader
 * Includes Income-tax Act, 1961 -> Income-tax Act, 2025 section mapping.
 */

export const SECTION_EXPLANATIONS = {
  '192': {
    code: '192',
    act2025: 'Sec 392',
    category: 'Salary TDS',
    en: {
      title: 'Salary Income & Employer TDS (Sec 192 → Sec 392)',
      meaning: 'Tax deducted by your employer each month based on your projected slab and investment declarations.',
      itrMapping: 'Report gross salary and allowances under "Income from Salary" (ITR-1/2/3). Claim this TDS in Schedule TDS-1.',
      action: 'Match gross salary and TDS here with your Form 16 Part A & Part B. Standard deduction (₹75,000 New / ₹50,000 Old) applies automatically.',
    },
    hi: {
      title: 'वेतन आय और नियोक्ता द्वारा काटा गया TDS (धारा 192 → नई धारा 392)',
      meaning: 'आपकी कंपनी/नियोक्ता द्वारा हर महीने आपके अनुमानित टैक्स स्लैब के आधार पर काटा गया टैक्स।',
      itrMapping: 'ITR-1/2/3 में "Income from Salary" के तहत कुल वेतन दिखाएं और इस TDS का क्रेडिट Schedule TDS-1 में लें।',
      action: 'इस राशि को अपने Form 16 Part A और Part B से मिलाएं। ₹75,000 (नई व्यवस्था) या ₹50,000 (पुरानी व्यवस्था) की स्टैंडर्ड डिडक्शन अपने-आप मिलेगी।',
    },
  },
  '194J': {
    code: '194J',
    act2025: 'Sec 393(1) Sl. 6(iii)',
    category: 'Professional Fees',
    en: {
      title: 'Professional / Technical Fees (Sec 194J → Sec 393(1))',
      meaning: 'Clients deduct 10% TDS (or 2% for technical services/call centres) when paying freelancers, IT consultants, doctors, or CAs above ₹30,000/yr.',
      itrMapping: 'Report gross receipts under Business/Profession (ITR-4 Sec 44ADA/Sec 58 up to ₹75L, or ITR-3). Claim TDS in Schedule TDS-2.',
      action: 'Check if 50% presumptive taxation u/s 44ADA (Sec 58) saves tax without maintaining full books. Ensure all client invoices match Form 26AS.',
    },
    hi: {
      title: 'पेशेवर / तकनीकी सेवा शुल्क (धारा 194J → नई धारा 393(1))',
      meaning: 'फ्रीलांसर, आईटी सलाहकार, डॉक्टर या CA को ₹30,000 से अधिक भुगतान पर क्लाइंट 10% (या तकनीकी सेवाओं पर 2%) TDS काटते हैं।',
      itrMapping: 'ITR-4 (₹75 लाख तक धारा 44ADA/58 के तहत 50% अनुमानित लाभ) या ITR-3 में व्यवसाय आय दिखाएं और Schedule TDS-2 में TDS क्लेम करें।',
      action: 'यदि नकद प्राप्तियां ≤ 5% हैं, तो ₹75 लाख तक 44ADA में केवल 50% आय पर टैक्स देकर आप बड़ी बचत कर सकते हैं।',
    },
  },
  '194C': {
    code: '194C',
    act2025: 'Sec 393(1) Sl. 6(i)',
    category: 'Contractor Receipts',
    en: {
      title: 'Contractor / Work Receipts (Sec 194C → Sec 393(1))',
      meaning: 'TDS deducted at 1% (individuals/HUF) or 2% (companies) on contractual deliverables, design retainers, or vendor work.',
      itrMapping: 'Report under Business Income (ITR-4 Sec 44AD/Sec 58 @ 6% digital / 8% cash, or ITR-3).',
      action: 'Verify whether your engagement is contractual (44AD) or specified technical profession (44ADA) before selecting ITR-4.',
    },
    hi: {
      title: 'ठेका / कॉन्ट्रैक्ट भुगतान (धारा 194C → नई धारा 393(1))',
      meaning: 'कॉन्ट्रैक्ट कार्य या वेंडर सेवाओं पर व्यक्तिगत/HUF के लिए 1% और कंपनियों के लिए 2% की दर से काटा गया TDS।',
      itrMapping: 'ITR-4 (धारा 44AD/58 में डिजिटल प्राप्तियों पर 6% लाभ) या ITR-3 में व्यापार आय के रूप में दर्ज करें।',
      action: 'पुष्टि करें कि आपका काम व्यवसाय (44AD) में आता है या पेशेवर सेवा (44ADA) में, ताकि सही ITR फॉर्म चुना जा सके।',
    },
  },
  '194A': {
    code: '194A',
    act2025: 'Sec 393(1) Sl. 5(ii)',
    category: 'Interest Income',
    en: {
      title: 'Bank / FD / Non-Security Interest (Sec 194A → Sec 393(1))',
      meaning: 'Banks deduct 10% TDS when FD/RD interest crosses ₹40,000/yr (₹50,000 for senior citizens; note Budget updates thresholds periodically).',
      itrMapping: 'Report gross interest (NOT just net credited) under "Income from Other Sources" in ITR.',
      action: 'Watch for duplicate entries! Banks report interest both in TDS (194A) and SFT Interest lines in AIS—report the higher/true accrued interest once.',
    },
    hi: {
      title: 'बैंक / FD ब्याज आय (धारा 194A → नई धारा 393(1))',
      meaning: 'जब बैंक FD/RD ब्याज सीमा पार करता है, तो बैंक 10% TDS काटता है।',
      itrMapping: 'ITR में "Income from Other Sources" के अंतर्गत पूरा सकल ब्याज (TDS काटने से पहले की राशि) दर्ज करें।',
      action: 'दोहरी गिनती से बचें! अक्सर बैंक एक ही ब्याज को TDS और SFT दोनों में दिखाते हैं—AIS में जांच कर सही ब्याज केवल एक बार जोड़ें।',
    },
  },
  '194': {
    code: '194',
    act2025: 'Sec 393(1) Sl. 7',
    category: 'Dividend Income',
    en: {
      title: 'Equity & Mutual Fund Dividends (Sec 194 → Sec 393(1))',
      meaning: 'Companies deduct 10% TDS if annual dividend paid to a resident shareholder exceeds ₹5,000 (updated limits apply per Finance Act).',
      itrMapping: 'Report total dividend under "Income from Other Sources" (taxed at slab rates; surcharge capped at 15%).',
      action: 'Ensure quarterly dividend breakup is shown in ITR Schedule OS so Advance Tax interest (234C/425) is not wrongly charged.',
    },
    hi: {
      title: 'शेयर व म्यूचुअल फंड लाभांश / डिविडेंड (धारा 194 → नई धारा 393(1))',
      meaning: 'कंपनियों द्वारा शेयरधारकों को दिए गए डिविडेंड पर काटा गया 10% TDS।',
      itrMapping: '"Income from Other Sources" में पूरा डिविडेंड दिखाएं (यह आपके सामान्य टैक्स स्लैब से करयोग्य है, सरचार्ज अधिकतम 15%)।',
      action: 'ITR में डिविडेंड का तिमाही (Quarterly) विवरण भरें ताकि एडवांस टैक्स ब्याज (234C/425) गलत न लगे।',
    },
  },
  '194I': {
    code: '194I',
    act2025: 'Sec 393(1) Sl. 2(ii)',
    category: 'Rental Income',
    en: {
      title: 'Rent Received with TDS (Sec 194I / 194IB → Sec 393(1))',
      meaning: 'Tenants (businesses u/s 194I or individuals paying > ₹50k/mo u/s 194IB) deduct TDS before paying you rent.',
      itrMapping: 'Report under "Income from House Property" (30% standard deduction on net annual value + municipal taxes).',
      action: 'Note: 30% flat repair deduction on let-out rent is allowed in BOTH New and Old Regimes!',
    },
    hi: {
      title: 'किराया आय पर TDS (धारा 194I / 194IB → नई धारा 393(1))',
      meaning: 'किरायेदार द्वारा आपको किराया देते समय काटा गया TDS।',
      itrMapping: '"Income from House Property" में दर्ज करें (नगर निगम टैक्स घटाने के बाद 30% मानक कटौती स्वतः मिलती है)।',
      action: 'ध्यान दें: किराए की संपत्ति पर 30% मानक कटौती नई और पुरानी दोनों कर व्यवस्थाओं में उपलब्ध है।',
    },
  },
  'SFT-SEC': {
    code: 'SFT-17 / Equity',
    act2025: 'Sec 508 / 510 (AIS)',
    category: 'Capital Gains / Broker SFT',
    en: {
      title: 'Sale of Securities & Mutual Funds (AIS SFT Reporting)',
      meaning: 'Depositories (CDSL/NSDL), AMCs, and brokers report gross sale consideration of shares and mutual funds to the IT Dept.',
      itrMapping: 'Compute actual profit (Sale − Cost − Brokerage/STT disallowance) under Schedule CG: STCG @ 20% (111A/196), LTCG @ 12.5% above ₹1.25L (112A/198).',
      action: 'AIS often shows GROSS sale value, not profit. Download your broker Tax P&L report; NEVER treat gross sale value as taxable profit!',
    },
    hi: {
      title: 'शेयर और म्यूचुअल फंड बिक्री विवरण (AIS SFT रिपोर्टिंग)',
      meaning: 'ब्रोकर और डिपॉजिटरी (CDSL/NSDL) द्वारा आयकर विभाग को भेजी गई कुल बिक्री (Sale Value) की जानकारी।',
      itrMapping: 'Schedule CG में वास्तविक लाभ भरें: STCG पर 20% (111A/196) और ₹1.25 लाख से ऊपर LTCG पर 12.5% (112A/198) टैक्स लगता है।',
      action: 'सावधान! AIS अक्सर कुल बिक्री राशि दिखाता है, मुनाफा नहीं। ब्रोकर से Tax P&L डाउनलोड करें और केवल वास्तविक लाभ पर टैक्स गिनें।',
    },
  },
  'SFT-FNO': {
    code: 'SFT-FNO',
    act2025: 'Sec 510 / Sec 63',
    category: 'F&O Derivatives',
    en: {
      title: 'Futures & Options (F&O) Activity Reported in AIS',
      meaning: 'Exchanges/clearing corporations report derivative contract turnover and net settlement figures in AIS.',
      itrMapping: 'F&O is Non-Speculative Business Income → file ITR-3! Taxed at slab rates (not STCG/LTCG).',
      action: 'Compute turnover via ICAI 10th Edition formula (|Profit| + |Loss| + Option Sale Premium) in Module 3 to check the ₹1 Cr / ₹10 Cr audit limit.',
    },
    hi: {
      title: 'फ्यूचर्स एंड ऑप्शंस (F&O) ट्रेडिंग विवरण (AIS)',
      meaning: 'एक्सचेंज और क्लियरिंग कॉर्पोरेशन द्वारा AIS में रिपोर्ट की गई डेरिवेटिव ट्रेडिंग की जानकारी।',
      itrMapping: 'F&O व्यापार आय (Non-Speculative Business) मानी जाती है — इसके लिए ITR-3 भरना अनिवार्य है। इस पर सामान्य स्लैब रेट लागू होता है।',
      action: 'मॉड्यूल 3 में ICAI 10वें संस्करण (|लाभ| + |हानि| + ऑप्शन सेल प्रीमियम) से टर्नओवर निकालकर ₹1 करोड़ / ₹10 करोड़ ऑडिट सीमा जांचें।',
    },
  },
  'SFT-INT': {
    code: 'SFT-016',
    act2025: 'Sec 508 (285BA)',
    category: 'Savings / FD Interest SFT',
    en: {
      title: 'Bank Interest Reported under SFT (Sec 508 / 285BA)',
      meaning: 'Banks report savings & FD interest credited/accrued during the year even if no TDS was deducted.',
      itrMapping: 'Include under "Income from Other Sources". In Old Regime only, claim up to ₹10,000 savings interest deduction u/s 80TTA (₹50,000 u/s 80TTB for 60+).',
      action: 'Cross-check against Form 26AS Sec 194A entries so the same FD interest is not counted twice.',
    },
    hi: {
      title: 'बचत खाता और FD ब्याज विवरण (SFT धारा 508 / 285BA)',
      meaning: 'बैंक बिना TDS कटे हुए बचत और FD ब्याज की भी पूरी जानकारी AIS में भेजते हैं।',
      itrMapping: '"Income from Other Sources" में जोड़ें। केवल पुरानी व्यवस्था में बचत ब्याज पर ₹10,000 (80TTA) या वरिष्ठ नागरिकों को ₹50,000 (80TTB) की छूट मिलती है।',
      action: 'Form 26AS (194A) से मिलान करें ताकि एक ही ब्याज दो बार न जुड़ जाए।',
    },
  },
  'FORM16': {
    code: 'Form 16',
    act2025: 'Sec 395(4) / 203',
    category: 'Employer Certificate',
    en: {
      title: 'Form 16 Part A & Part B Summary Certificate',
      meaning: 'Annual salary & TDS certificate issued by employer summarizing gross salary, Sec 10 exemptions, standard deduction, Chapter VI-A claims, and tax deducted.',
      itrMapping: 'Use Part B figures to pre-verify ITR Salary schedule and Part A quarterly TAN totals against Form 26AS.',
      action: 'If you switched jobs or missed submitting HRA/80C proofs to HR, you can still claim eligible Old Regime deductions directly in ITR (or switch to New Regime).',
    },
    hi: {
      title: 'फार्म 16 (भाग A व भाग B) — वेतन और TDS प्रमाणपत्र',
      meaning: 'नियोक्ता द्वारा जारी वार्षिक प्रमाणपत्र जिसमें सकल वेतन, छूट, डिडक्शन और कुल काटा गया TDS दर्ज होता है।',
      itrMapping: 'ITR में वेतन विवरण भरने के लिए Part B का उपयोग करें और Part A के TDS का मिलान Form 26AS से करें।',
      action: 'यदि आप HR को निवेश प्रमाण देना भूल गए थे, तो ITR भरते समय भी पुरानी या नई कर व्यवस्था चुनकर सही लाभ ले सकते हैं।',
    },
  },
  'GENERIC': {
    code: 'TDS / AIS',
    act2025: 'Sec 393 / 510',
    category: 'Tax Information',
    en: {
      title: 'Reported TDS / SFT Financial Entry',
      meaning: 'Financial receipt or tax deduction/collection reported by a deductor or reporting entity against your PAN.',
      itrMapping: 'Include corresponding gross income in the relevant ITR head and claim TDS/TCS credit in Schedule TDS/TCS.',
      action: 'If an entry is duplicated, belongs to another PAN, or is factually wrong, submit AIS Feedback ("Information is denied / partially correct") on the portal.',
    },
    hi: {
      title: 'अन्य TDS / SFT वित्तीय प्रविष्टि',
      meaning: 'आपके PAN पर किसी संस्था या बैंक द्वारा दर्ज की गई आय या काटे गए टैक्स का विवरण।',
      itrMapping: 'संबंधित आय शीर्षक में सकल राशि जोड़ें और Schedule TDS/TCS में टैक्स क्रेडिट लें।',
      action: 'यदि कोई प्रविष्टि गलत या डुप्लिकेट है, तो इनकम टैक्स पोर्टल पर जाकर AIS Feedback दर्ज करें।',
    },
  },
};

export const UI_LABELS = {
  en: {
    summaryIncome: 'Extracted Gross Credits / Income',
    summaryTds: 'Total TDS / TCS Credited',
    summaryTurnover: 'Reported Equity / F&O Value',
    summaryAlerts: 'Reconciliation Alerts',
    whatIsIt: 'Plain-Language Meaning',
    whereInItr: 'Where to Report in ITR',
    actionStep: 'Recommended Action',
    noAlerts: 'No obvious mismatches or duplicate flags detected in the uploaded data.',
  },
  hi: {
    summaryIncome: 'निकाली गई कुल आय / प्राप्तियां',
    summaryTds: 'कुल जमा TDS / TCS क्रेडिट',
    summaryTurnover: 'शेयर / F&O रिपोर्ट की गई राशि',
    summaryAlerts: 'मिलान और त्रुटि चेतावनी',
    whatIsIt: 'सरल शब्दों में अर्थ',
    whereInItr: 'ITR में कहाँ दर्ज करें',
    actionStep: 'सुझावित अगला कदम',
    noAlerts: 'अपलोड किए गए डेटा में कोई स्पष्ट गड़बड़ी या दोहरी प्रविष्टि नहीं मिली।',
  },
};
