export const CONTACT_BODY_HTML = `
  <section class="page-hero">
    <div class="container">
      <h1>Contact, Verification Feedback &amp; Contributions</h1>
      <p>Report a statutory rule update, suggest additional AIS/26AS CSV broker formats, or review open-source computation tests.</p>
    </div>
  </section>

  <main class="container prose-section">
    <article class="prose-card">
      <h2>Repository &amp; Maintainer Channels</h2>
      <p>
        TaxEase India is maintained as an open, auditable codebase on GitHub. Every slab formula, 87A marginal relief curve, capital gain exemption, and ICAI F&amp;O turnover check is backed by automated unit tests inside <code>src/tests/verify-tax-engine.mjs</code>.
      </p>
      <ul>
        <li><strong>Source Repository:</strong> <a href="https://github.com/tiwarivinita1990-web/taxease-india" target="_blank" rel="noopener">github.com/tiwarivinita1990-web/taxease-india</a></li>
        <li><strong>Report Tax Rule / Parser Issues:</strong> <a href="https://github.com/tiwarivinita1990-web/taxease-india/issues" target="_blank" rel="noopener">Open a GitHub Issue</a> (please mask any real PAN/TAN before pasting sample schemas).</li>
        <li><strong>Self-Hosting Local FastAPI Vault:</strong> Run <code>uvicorn backend.server:app --host 127.0.0.1 --port 8001</code> alongside <code>npm run dev</code> on port 4175.</li>
      </ul>
    </article>
  </main>
`;
