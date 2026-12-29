/**
 * Offline Client-Side PDF Line & Text Extractor using vendored pdfjs-dist.
 * Runs 100% inside the browser (or Node tests with disableWorker: true) — zero upload.
 */

let cachedPdfjs = null;

/**
 * Reconstructs cleanly aligned lines from pdf.js TextContent items
 * by grouping items sharing approximately the same Y baseline and sorting left-to-right.
 */
export function reconstructPdfLinesFromItems(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const rows = [];

  for (const item of items) {
    const str = String(item?.str || '').replace(/\s+/g, ' ');
    if (!str.trim()) continue;
    const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 1, 0, 0];
    const x = Number(transform[4]) || 0;
    const y = Number(transform[5]) || 0;

    // Group items within +/- 3.5pt on the same horizontal row
    let targetRow = rows.find((r) => Math.abs(r.y - y) <= 3.5);
    if (!targetRow) {
      targetRow = { y, cells: [] };
      rows.push(targetRow);
    }
    targetRow.cells.push({ x, str: str.trim() });
  }

  rows.sort((a, b) => b.y - a.y);

  return rows
    .map((r) => {
      r.cells.sort((a, b) => a.x - b.x);
      return r.cells.map((c) => c.str).join('  ').trim();
    })
    .filter(Boolean);
}

function resolveVendorUrl(relPath, vendorBaseUrl) {
  if (vendorBaseUrl && /^(https?:|file:|\/)/.test(vendorBaseUrl)) {
    return `${String(vendorBaseUrl).replace(/\/$/, '')}/${relPath}`;
  }
  return new URL(`../vendor/${relPath}`, import.meta.url).href;
}

async function loadPdfJs(vendorBaseUrl) {
  if (cachedPdfjs) return cachedPdfjs;
  const modUrl = resolveVendorUrl('pdf.min.mjs', vendorBaseUrl);
  const mod = await import(modUrl);
  if (mod.GlobalWorkerOptions) {
    mod.GlobalWorkerOptions.workerSrc = resolveVendorUrl('pdf.worker.min.mjs', vendorBaseUrl);
  }
  cachedPdfjs = mod;
  return mod;
}

/**
 * Extracts readable line-aligned text across all pages of a PDF ArrayBuffer / Uint8Array.
 * Supports password-protected PDFs (e.g. Form 16 / AIS / Bank Statements).
 */
export async function extractPdfTextFromBytes(bytes, { password = '', vendorBaseUrl = '', disableWorker = false, pdfjsModule = null } = {}) {
  const pdfjs = pdfjsModule || (await loadPdfJs(vendorBaseUrl));

  const loadingTask = pdfjs.getDocument({
    data: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    password: password || undefined,
    disableWorker,
    standardFontDataUrl: resolveVendorUrl('standard_fonts/', vendorBaseUrl),
  });

  let pdf;
  try {
    pdf = await loadingTask.promise;
  } catch (err) {
    const msg = String(err?.name || err?.message || err);
    if (msg.toLowerCase().includes('password')) {
      throw new Error('This PDF is password-protected (e.g., PAN + DDMMYYYY). Enter the PDF Password and re-upload.');
    }
    throw new Error(`Unable to read PDF locally: ${err?.message || msg}`);
  }

  const pageTexts = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const textContent = await page.getTextContent();
    const lines = reconstructPdfLinesFromItems(textContent.items || []);
    if (lines.length) {
      pageTexts.push(lines.join('\n'));
    }
  }

  const fullText = pageTexts.join('\n\n').trim();
  if (!fullText) {
    throw new Error('No selectable text found in this PDF (it may be an image-only scan without embedded text).');
  }

  return {
    pageCount: pdf.numPages,
    text: fullText,
  };
}
