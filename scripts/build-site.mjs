import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { renderLayout, SITE_ORIGIN } from '../src/templates/layout.mjs';
import { INDEX_BODY_HTML, INDEX_JSON_LD } from '../src/templates/index.mjs';
import { ABOUT_BODY_HTML } from '../src/templates/about.mjs';
import { PRIVACY_BODY_HTML } from '../src/templates/privacy.mjs';
import { CONTACT_BODY_HTML } from '../src/templates/contact.mjs';
import { DEPT_API_BODY_HTML } from '../src/templates/dept-api.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dest) {
  ensureDir(dest);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

// Clean & rebuild dist/
fs.rmSync(DIST, { recursive: true, force: true });
ensureDir(DIST);

// Copy CSS, JS, and Data modules preserving relative import structure
ensureDir(path.join(DIST, 'assets'));
fs.copyFileSync(
  path.join(ROOT, 'src', 'css', 'main.css'),
  path.join(DIST, 'assets', 'main.css')
);
copyDir(path.join(ROOT, 'src', 'js'), path.join(DIST, 'assets', 'js'));
copyDir(path.join(ROOT, 'src', 'data'), path.join(DIST, 'assets', 'data'));
if (fs.existsSync(path.join(ROOT, 'src', 'vendor'))) {
  copyDir(path.join(ROOT, 'src', 'vendor'), path.join(DIST, 'assets', 'vendor'));
}

// Render Pages
const pages = [
  {
    outPath: 'index.html',
    canonicalPath: '/',
    prefix: './',
    activeNav: 'home',
    title: 'TaxEase India — TY 2026-27 Regime Comparator, AIS/26AS Reader (EN/HI) & F&O Audit',
    description:
      'Compare New vs Old Indian Income Tax Regimes for Tax Year 2026-27 (Income-tax Act, 2025 & Budget 2026), parse AIS JSON / Form 26AS CSV in English & Hindi, calculate ICAI F&O turnover & 44ADA limits, and export CA-ready tax summaries.',
    bodyHtml: INDEX_BODY_HTML,
    jsonLd: INDEX_JSON_LD,
    includeAppScript: true,
  },
  {
    outPath: 'about/index.html',
    canonicalPath: '/about/',
    prefix: '../',
    activeNav: 'about',
    title: 'Methodology & TY 2026-27 Tax Rules — TaxEase India',
    description:
      'Verified Indian Income Tax slabs, Sec 156/87A ₹12.75L rebate, STCG 20% / LTCG 12.5%, Sec 44ADA/58 presumptive rules, and ICAI 10th edition F&O turnover methodology.',
    bodyHtml: ABOUT_BODY_HTML,
    jsonLd: [],
    includeAppScript: false,
  },
  {
    outPath: 'privacy/index.html',
    canonicalPath: '/privacy/',
    prefix: '../',
    activeNav: 'privacy',
    title: 'Privacy & Local-First Data Guarantees — TaxEase India',
    description:
      'How TaxEase India parses AIS JSON, Form 26AS CSV, and Form 16 files 100% locally in browser memory with zero remote tracking or PII uploads.',
    bodyHtml: PRIVACY_BODY_HTML,
    jsonLd: [],
    includeAppScript: false,
  },
  {
    outPath: 'contact/index.html',
    canonicalPath: '/contact/',
    prefix: '../',
    activeNav: 'contact',
    title: 'Contact & Issue Reporting — TaxEase India',
    description:
      'Maintainer channels, GitHub repository, automated test verification, and self-hosting guide for TaxEase India.',
    bodyHtml: CONTACT_BODY_HTML,
    jsonLd: [],
    includeAppScript: false,
  },
  {
    outPath: 'dept-api/index.html',
    canonicalPath: '/dept-api/',
    prefix: '../',
    activeNav: 'dept-api',
    title: 'Income Tax Department ERI Integration Blueprint — TaxEase India',
    description:
      'Technical architecture for future authorized CBDT e-Return Intermediary (ERI Type 2/3) integration, mTLS security, Prefill/AIS API flows, and DPDP Act 2023 compliance.',
    bodyHtml: DEPT_API_BODY_HTML,
    jsonLd: [],
    includeAppScript: false,
  },
];

for (const page of pages) {
  const fullOut = path.join(DIST, page.outPath);
  ensureDir(path.dirname(fullOut));
  const html = renderLayout(page);
  fs.writeFileSync(fullOut, html, 'utf8');
}

// Generate sitemap.xml
const today = new Date().toISOString().slice(0, 10);
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (p) => `  <url>
    <loc>${SITE_ORIGIN}${p.canonicalPath === '/' ? '/' : p.canonicalPath}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${p.canonicalPath === '/' ? '1.0' : '0.7'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), sitemapXml, 'utf8');

// Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
fs.writeFileSync(path.join(DIST, 'robots.txt'), robotsTxt, 'utf8');

// Ensure GitHub Pages serves directories cleanly without Jekyll stripping
fs.writeFileSync(path.join(DIST, '.nojekyll'), '', 'utf8');

console.log(`Built ${pages.length} pages + assets + sitemap.xml + robots.txt into ${DIST}`);
