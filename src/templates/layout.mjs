/**
 * Shared HTML Page Shell for TaxEase India Static Site Generator
 */

export const SITE_ORIGIN = 'https://tiwarivinita1990-web.github.io/taxease-india';

export function renderLayout({
  title,
  description,
  canonicalPath = '/',
  prefix = './',
  activeNav = 'home',
  jsonLd = [],
  bodyHtml = '',
  includeAppScript = false,
}) {
  const canonicalUrl = `${SITE_ORIGIN}${canonicalPath === '/' ? '/' : canonicalPath}`;
  const jsonLdScripts = jsonLd
    .map(
      (obj) =>
        `<script type="application/ld+json">\n${JSON.stringify(obj, null, 2)}\n  </script>`
    )
    .join('\n  ');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}" />
  <link rel="canonical" href="${canonicalUrl}" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="${description}" />
  <meta property="og:url" content="${canonicalUrl}" />
  <meta property="og:site_name" content="TaxEase India" />
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="theme-color" content="#163A5F" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600&family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="${prefix}assets/main.css" />
  ${jsonLdScripts}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-mark" href="${prefix}" aria-label="TaxEase India Home">
        <div class="brand-emblem">₹</div>
        <div class="brand-text">
          <strong>TaxEase India</strong>
          <span>TY 2026-27 · Income-tax Act, 2025</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Primary navigation">
        <a href="${prefix}" class="${activeNav === 'home' ? 'is-current' : ''}">Tax Workbench</a>
        <a href="${prefix}#ais-reader">AIS / 26AS Reader</a>
        <a href="${prefix}#fo-audit">F&amp;O &amp; 44ADA</a>
        <a href="${prefix}#vault">Report Vault</a>
        <span class="nav-divider" aria-hidden="true"></span>
        <a href="${prefix}dept-api/" class="${activeNav === 'dept-api' ? 'is-current' : ''}">Dept ERI API</a>
        <a href="${prefix}about/" class="${activeNav === 'about' ? 'is-current' : ''}">About</a>
        <a href="${prefix}privacy/" class="${activeNav === 'privacy' ? 'is-current' : ''}">Privacy</a>
        <a href="${prefix}contact/" class="${activeNav === 'contact' ? 'is-current' : ''}">Contact</a>
      </nav>
    </div>
  </header>

  ${bodyHtml}

  <section id="customer-feedback-section" class="cpfb-section container" data-repo="taxease-india" data-project="TaxEase India" data-api-port="8001" data-lang="en" data-theme="light"></section>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div>
        <strong>TaxEase India — Open Taxpayer Workbench (Tax Year 2026-27)</strong>
        <p style="margin:6px 0 0; max-width:62ch;">
          Verified against Income-tax Act, 2025 (effective 1 Apr 2026), Finance Act 2026, and ICAI 10th Edition Tax Audit Guidance Note.
          Informational &amp; pre-filing reconciliation tool — not an official Income Tax Department portal or legal tax advice.
        </p>
      </div>
      <div class="footer-links">
        <a href="${prefix}">Workbench</a>
        <a href="${prefix}dept-api/">Dept ERI Blueprint</a>
        <a href="${prefix}about/">Methodology</a>
        <a href="${prefix}privacy/">Privacy</a>
        <a href="${prefix}contact/">Contact</a>
      </div>
    </div>
  </footer>

  <div id="app-toast" class="toast" role="status" aria-live="polite"></div>
  ${includeAppScript ? `<script type="module" src="${prefix}assets/js/app.js"></script>` : ''}
  <script src="${prefix}assets/js/feedback-widget.js" defer></script>
</body>
</html>
`;
}
