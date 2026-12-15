# FeeClear — Multi-Currency Seller Fee, Two-Stage FX & Reverse Profit Calculator

**Live Web App:** [https://feeclear.pages.dev/](https://feeclear.pages.dev/)

FeeClear is a zero-dependency, client-side calculator that separates **Buyer Payment Currency**, **Platform Settlement Currency**, **Estimated Bank Payout**, and **Net Order Profit** across **Etsy, Stripe, PayPal, Fiverr, and Gumroad** using verified **United States (US)** and **United Kingdom (GB)** fee schedules plus a transparent **Custom Schedule** mode.

All calculations, saved pricing scenarios, and reverse target-profit solvers execute locally in the browser with zero backend servers and zero ad or marketing cookies (the live site uses cookie-free Cloudflare Web Analytics solely for aggregate page-visit and performance metrics).

---

## Dedicated Regional & Platform Calculators

| Calculator | Scope Highlights | Live URL |
|---|---|---|
| **All-in-One Hub** | Multi-platform comparison in 7 languages (`en`, `zh`, `de`, `es`, `fr`, `ja`, `pt`) | [feeclear.pages.dev](https://feeclear.pages.dev/) |
| **US Etsy Calculator** | `$0.20` listing + `6.5%` tx + `3.0% + $0.25` Etsy Payments + `12%`/`15%` Offsite Ads (`$100` cap) | [/en-us/etsy-fee-calculator/](https://feeclear.pages.dev/en-us/etsy-fee-calculator/) |
| **UK Etsy Calculator** | `$0.20 USD` listing converted to GBP + `6.5%` tx + `4.0% + £0.20` UK payment + `0.48%` UK Regulatory Fee + optional `20%` VAT on fees | [/en-gb/etsy-fee-calculator/](https://feeclear.pages.dev/en-gb/etsy-fee-calculator/) |
| **US Stripe Calculator** | `2.9% + $0.30` card, `+1.5%` international card, `+1.0%` FX, `$0.50 USD` minimum charge floor & reverse invoice solver | [/en-us/stripe-fee-calculator/](https://feeclear.pages.dev/en-us/stripe-fee-calculator/) |
| **UK Stripe Calculator** | `1.5%` Standard UK, `2.8%` Premium/Commercial UK, `2.5%` EEA, `3.15%` non-EEA International + `£0.20` (`£0.30` min charge) | [/en-gb/stripe-fee-calculator/](https://feeclear.pages.dev/en-gb/stripe-fee-calculator/) |
| **US PayPal Calculator** | `3.49%` Checkout / `2.99%` Card + official per-currency fixed fee table (`$0.49 USD`, `€0.39 EUR`, `£0.39 GBP`, `¥49 JPY`) | [/en-us/paypal-fee-calculator/](https://feeclear.pages.dev/en-us/paypal-fee-calculator/) |
| **UK PayPal Calculator** | `2.90%` Commercial + `£0.30` (`1.20%` guest card) + `+1.29%` EEA / `+1.99%` Rest-of-World cross-border surcharges | [/en-gb/paypal-fee-calculator/](https://feeclear.pages.dev/en-gb/paypal-fee-calculator/) |
| **Fiverr Calculator** | `20%` flat commission, batch withdrawal fee amortization (`$0` / `$1` / `$3`), and reverse client quote solver | [/en/fiverr-fee-calculator/](https://feeclear.pages.dev/en/fiverr-fee-calculator/) |
| **Gumroad Calculator** | `10% + $0.50` Direct (`5% + $0.50` at `≥ $20k/mo`) + processor fees vs. `30%` all-in Gumroad Discover | [/en/gumroad-fee-calculator/](https://feeclear.pages.dev/en/gumroad-fee-calculator/) |
| **Payhip Fee & Plan Calculator** | Free (`$0 + 5%`) vs. Plus (`$29 + 2%`) vs. Pro (`$99 + 0%`) + Stripe/PayPal processing & `$966.67` / `$3,500` upgrade break-evens | [/en/payhip-fee-calculator/](https://feeclear.pages.dev/en/payhip-fee-calculator/) |

---

## Key Engineering Highlights

1. **Three-Stage Payout Accounting**: Clearly separates:
   - **Stage 1 — Balance After Platform Fees** (in the platform's settlement currency, after Stage-1 listing-to-settlement conversion such as Etsy's `2.5%` FX or Stripe's `+1.0%` / `+2.0%` FX);
   - **Stage 2 — Estimated Bank Payout** (after withdrawal fees and Stage-2 settlement-to-bank FX spread + fixed wire fee);
   - **Stage 3 — Estimated Order Profit** (after COGS, seller-paid shipping, packaging, and ad spend).
2. **Unified Monotonic Reverse Pricing Solver**: Uses binary search + forward verification (`solveTargetPrice`) so non-linear rules — such as Etsy's `$100 USD` Offsite Ads cap and Stripe's settlement-currency minimum charge floor (`$0.50 USD`, `£0.30 GBP`, `¥50 JPY`, `HK$4.00 HKD`) — match forward order evaluation to the cent.
3. **Hardened Client-Side Security & Privacy**:
   - Zero `.innerHTML` usage across `app.js` (strict DOM node construction);
   - Schema-validated `#s=` URL hash snapshots (`validateSharePayload`) with rule-version compatibility checks and isolated read-only snapshot viewing that never overwrites saved local workspace state until edited;
   - Per-landing-page isolated `localStorage` persistence.
4. **7 Complete Interface Languages**: 100% key parity across English, Simplified Chinese, German, Spanish, French, Japanese, and Portuguese.

---

## Repository Structure

```text
├── fees-engine.js             # Unified forward/reverse fee, FX & min-charge engine (Node + Browser UMD)
├── i18n.js                    # 7-language UI dictionary with 100% key parity
├── app.js                     # Safe DOM UI controller, scenario storage, URL snapshot & FX sync
├── styles.css                 # Responsive layout (verified 320px–1280px)
├── index.html                 # Main multi-platform calculator hub
├── privacy.html               # Data handling & local-calculation policy
├── en-us/ en-gb/ en/          # Pre-rendered static regional landing pages with worked examples
├── scripts/
│   └── build-seo-pages.js     # Static page generator, canonical/sitemap builder & clean dist/ packager
└── tests/
    └── run-verification.js    # 13 official/boundary test cases, 200 roundtrips, XSS & i18n audit suite
```

---

## Local Build & Verification

Requires Node.js (v18+ recommended; zero `npm install` dependencies required):

```bash
# 1. Rebuild static SEO landing pages, sitemap.xml, robots.txt, and clean dist/ folder
node scripts/build-seo-pages.js

# Optional: build for a custom deployment domain
node scripts/build-seo-pages.js --site-origin=https://yourdomain.com

# 2. Run the full verification & regression suite
node tests/run-verification.js
```

---

## Reporting Fee Schedule Updates

Platform pricing schedules evolve over time. If you spot a fee change or edge case, please [open an issue](https://github.com/fangrenyu634-cell/feeclear/issues) with a link to the official pricing documentation.

---

## License

Released under the [MIT License](./LICENSE).
