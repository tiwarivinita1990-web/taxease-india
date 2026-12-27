export const DEPT_API_BODY_HTML = `
  <section class="page-hero">
    <div class="container">
      <h1>Income Tax Department ERI Integration Blueprint</h1>
      <p>An honest technical architecture explaining how authorized e-Return Intermediaries (ERIs) integrate with CBDT APIs—and why TaxEase India never scrapes or impersonates incometax.gov.in.</p>
    </div>
  </section>

  <main class="container prose-section">
    <article class="prose-card">
      <h2>Why Direct Unofficial Scraping Is Rejected</h2>
      <p>
        The official Indian Income Tax e-Filing portal (<code>incometax.gov.in</code>) protects taxpayer PAN/AIS/ITR records via Aadhaar-linked OTPs, Digital Signature Certificates (DSC), session tokens, and strict anti-automation controls. Any unofficial tool asking for a taxpayer's e-Filing password violates portal terms and creates severe credential risk.
      </p>
      <p>
        Accordingly, TaxEase India currently works exclusively with <strong>user-exported AIS JSON, Form 26AS CSV, and Form 16 summaries</strong> processed locally in-browser, while documenting the clean production path toward authorized <strong>CBDT ERI (e-Return Intermediary)</strong> onboarding.
      </p>
    </article>

    <article class="prose-card">
      <h2>Authorized ERI Type 2 / Type 3 Architecture</h2>
      <div class="flow-steps">
        <div class="flow-step">
          <strong>1. Consent &amp; PAN Auth</strong>
          <p>Taxpayer grants time-bound consent via registered ERI ID + OTP / Aadhaar e-Sign without sharing their portal password.</p>
        </div>
        <div class="flow-step">
          <strong>2. Prefill &amp; AIS Pull</strong>
          <p>ERI backend exchanges signed mTLS JWT tokens with ITD Gateway to fetch Prefill JSON &amp; Sec 510 (285BB) AIS feeds.</p>
        </div>
        <div class="flow-step">
          <strong>3. Local Reconciliation</strong>
          <p>TaxEase engine computes New vs Old Regime, flags SFT duplicates, and validates ITR-1/2/3/4 schema rules.</p>
        </div>
        <div class="flow-step">
          <strong>4. Schema Submit &amp; EVC</strong>
          <p>Signed ITR JSON is submitted via ERI API, returning an Ack Number &amp; triggering Aadhaar OTP / NetBanking EVC verification.</p>
        </div>
      </div>

      <h3>Key Production Requirements (CBDT ERI Scheme &amp; DPDP Act 2023)</h3>
      <ul>
        <li><strong>ERI Registration:</strong> Entity must qualify under Type 2 (Tax Professionals/Firms) or Type 3 (Large Platforms/Fintechs) with STQC-compliant security audit, Class-3 Organization DSC, and dedicated static egress IPs registered with CPC Bengaluru.</li>
        <li><strong>Cryptographic Signing:</strong> All ERI requests require RSA-2048/SHA-256 XML/JSON payload signing and mTLS transport certificates.</li>
        <li><strong>Zero-Retention PII Relay:</strong> Under India's Digital Personal Data Protection (DPDP) Act, 2023, fetched AIS/26AS JSON should be encrypted in transit, decrypted only for taxpayer reconciliation, and purged on explicit consent revocation.</li>
        <li><strong>Local Vault Compatibility:</strong> TaxEase India's Module 4 schema (<code>POST /api/reports</code>) already isolates computation payloads from taxpayer credentials so an ERI Prefill connector can plug into the same deterministic <code>tax-engine.js</code> core without rewriting tax math.</li>
      </ul>
    </article>
  </main>
`;
