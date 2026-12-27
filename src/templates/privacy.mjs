export const PRIVACY_BODY_HTML = `
  <section class="page-hero">
    <div class="container">
      <h1>Privacy Architecture &amp; Local-First Data Guarantees</h1>
      <p>Your PAN, Form 16 salary details, AIS JSON, Form 26AS CSV, and F&amp;O broker numbers never leave your browser when using the static workbench.</p>
    </div>
  </section>

  <main class="container prose-section">
    <article class="prose-card">
      <h2>1. 100% Client-Side Parsing &amp; Computation</h2>
      <p>
        All tax calculations, AIS JSON parsing, Form 26AS CSV parsing, and F&amp;O turnover audits execute purely in browser JavaScript (<code>tax-engine.js</code>, <code>ais-parser.js</code>, <code>fo-audit.js</code>). When you upload or paste an AIS JSON or 26AS CSV file, the browser reads it locally via the <code>FileReader</code> API—zero financial payloads are uploaded to any third-party cloud server.
      </p>

      <h2>2. Dual-Mode Report Vault Storage</h2>
      <ul>
        <li><strong>GitHub Pages / Static Mode:</strong> Saved calculation snapshots are stored exclusively in your browser's own <code>localStorage</code> under the key <code>taxease_india_vault_v1</code>. You can delete individual snapshots or clear site data at any time.</li>
        <li><strong>Local FastAPI + SQLite Mode:</strong> When running the optional self-hosted backend on <code>127.0.0.1:8001</code>, snapshots are persisted solely to a local SQLite database file (<code>backend/taxease_vault.db</code>) on your own machine, protected by strict CORS allowlisting.</li>
      </ul>

      <h2>3. Zero Trackers, Zero Ad-Tech, Zero Credentials</h2>
      <p>
        TaxEase India includes no advertising pixels, no behavioral telemetry cookies, and never asks for your Income Tax e-Filing password, Aadhaar OTP, or bank credentials.
      </p>
    </article>
  </main>
`;
