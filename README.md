# TaxEase India — TY 2026-27 Taxpayer Workbench

An open-source, privacy-first Indian income tax planning and pre-filing workbench built for **Tax Year 2026-27** (`1 April 2026 – 31 March 2027`) under the **Income-tax Act, 2025** and **Finance Act, 2026 (Union Budget 2026)**.

Live Static Deployment: `https://tiwarivinita1990-web.github.io/taxease-india/`

## Core Modules

1. **TY 2026-27 Tax Regime Comparator (`New Sec 202 / 115BAC` vs `Old Regime`)**
   - Verified slabs (`₹0–4L–8L–12L–16L–20L–24L+`), Standard Deduction (`₹75,000` New / `₹50,000` Old), Employer NPS `80CCD(2) / Sec 124` (`14%` New), `80C`/`80D`/HRA/`24(b)`, Section `87A / 156` rebate (`₹12L` / `₹12.75L` salaried) + Marginal Relief, STCG (`20%`) & LTCG (`12.5%` above `₹1.25L`), surcharge caps (`25%` New / `37%` Old; `15%` cap on capital gains), `4%` Health & Education Cess, and Advance Tax quarterly installments (`15 Jun / 15 Sep / 15 Dec / 15 Mar`, plus single `15 Mar` presumptive rule).
2. **AIS / Form 26AS / Form 16 Reader (English & आसान हिंदी)**
   - 100% client-side JSON/CSV/Form 16 parser with 1-click realistic samples, TDS short-deposit alerts, SFT duplicate interest checks, and bilingual section-by-section ITR guidance.
3. **F&O Turnover & Section 44ADA / 44AB Audit Calculator**
   - ICAI 10th Edition Guidance Note (Revised 2025) turnover formula (`|Profit| + |Loss| + Option Sale Premium` with anti-double-count toggle), `₹10 Cr` digital / `₹1 Cr` cash audit thresholds, and Section `44ADA / 44AD` (`Sec 58`) `₹75L` / `₹3 Cr` calculators.
4. **Tax Report Vault & Dept ERI API Blueprint**
   - FastAPI + SQLite persistence (`backend/server.py` on port `8001`, falling back cleanly to browser `localStorage` on GitHub Pages), CA-ready printable HTML summaries, and a dedicated technical blueprint (`/dept-api/`) for authorized CBDT ERI integration.

## Quick Commands

```bash
# Run automated unit tests (tax engine, F&O turnover, 44ADA, AIS/26AS parsers)
npm test

# Build static site into dist/
npm run build

# Preview dist/ locally on port 4175
npm run dev

# Optional: Start FastAPI + SQLite Report Vault on port 8001
python3 -m venv backend/.venv
backend/.venv/bin/pip install -r backend/requirements.txt
backend/.venv/bin/uvicorn backend.server:app --host 127.0.0.1 --port 8001
```
