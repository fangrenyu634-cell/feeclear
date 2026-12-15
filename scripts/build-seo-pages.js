/**
 * FeeClear Static SEO Landing Page & Deployment Asset Builder (v2.2)
 * Run with: node scripts/build-seo-pages.js
 * Optional env: SITE_ORIGIN=https://yourdomain.com (defaults to https://feeclear.pages.dev)
 *
 * Keeps 100% pure static output (zero runtime server) and reuses the verified shared
 * calculation engine (/fees-engine.js, /i18n.js, /app.js, /styles.css).
 */
"use strict";

const fs = require("fs");
const path = require("path");
const Engine = require("../fees-engine.js");

const ROOT_DIR = path.resolve(__dirname, "..");
const cliOriginArg = process.argv.find((a) => a.indexOf("--site-origin=") === 0);
const rawOrigin = cliOriginArg ? cliOriginArg.slice("--site-origin=".length) : (process.env.SITE_ORIGIN || "https://feeclear.pages.dev");
const SITE_ORIGIN = rawOrigin.trim().replace(/\/+$/, "");
const VERIFIED_DATE = "2026-11-27";

const buildRates = {
  USD: 1, GBP: 0.76, EUR: 0.91, CNY: 6.66, JPY: 159,
  CAD: 1.39, AUD: 1.52, SGD: 1.34, HKD: 7.78, MXN: 20.3, BRL: 5.75, INR: 84.5
};

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function fmtCurr(val, code) {
  const info = Engine.CURRENCIES[code] || Engine.CURRENCIES.USD;
  const sign = val < 0 ? "-" : "";
  return `${sign}${info.symbol}${Math.abs(val).toFixed(info.decimals)} ${code}`;
}

const PAGES = [
  {
    slug: "en-us/etsy-fee-calculator",
    htmlLang: "en-US",
    hreflang: "en-US",
    altSlug: "en-gb/etsy-fee-calculator",
    altHreflang: "en-GB",
    hubTitle: "US Etsy Fee Calculator",
    hubDesc: "6.5% tx + 3%+$0.25 Etsy Payments + Offsite Ads $100 cap",
    title: "US Etsy Fee & Offsite Ads Profit Calculator (2026 Verified) — FeeClear",
    description: "Calculate exact US Etsy seller fees ($0.20 listing, 6.5% transaction, 3% + $0.25 Etsy Payments, and 12%/15% Offsite Ads with $100 cap), bank payout, and order profit.",
    h1: "US Etsy Seller Fee & Offsite Ads Profit Calculator",
    subtitle: "Verified for US Etsy Payments accounts (USD settlement): separate Etsy balance, bank deposit, and net order profit after COGS and shipping.",
    config: {
      lang: "en", platform: "etsy", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 45, shippingCharged: 5, buyerTaxCollected: 0, itemCost: 12, shippingCost: 4.50, etsyOffsiteTier: "none", reverseTarget: 50 }
    },
    scopeItems: [
      "Applies to Etsy shops registered in the United States using Etsy Payments with a USD bank account.",
      "Distinguishes order revenue ($0.20 listing + 6.5% transaction fee base) from buyer sales tax collected by Etsy (included in the 3.0% + $0.25 payment processing base).",
      "Models optional (15% under $10k/yr) and mandatory (12% at or above $10k/yr) Offsite Ads attribution, enforcing Etsy's $100 USD per-order fee cap in both forward and reverse pricing.",
      "Excludes monthly Etsy Plus subscriptions, Etsy Ads CPC click budgets, and personal/corporate income taxes."
    ],
    formulaText: "Total US Etsy Fees = ($0.20 × Listing Qty) + 6.5% × (Item + Shipping) + [3.0% × (Item + Shipping + Buyer Tax) + $0.25] + min($100, Offsite Ads % × Order Subtotal)",
    exampleParams: { platform: "etsy", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 45, shippingCharged: 5, buyerTaxCollected: 3.50, itemCost: 12, shippingCost: 4.50, etsyOffsiteTier: "15", usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en-gb/etsy-fee-calculator",
    htmlLang: "en-GB",
    hreflang: "en-GB",
    altSlug: "en-us/etsy-fee-calculator",
    altHreflang: "en-US",
    hubTitle: "UK Etsy Fee Calculator",
    hubDesc: "4% + £0.20 payment + 0.48% UK Regulatory Fee + VAT option",
    title: "UK Etsy Fee, Regulatory Fee & Profit Calculator (2026 Verified) — FeeClear",
    description: "Calculate UK Etsy seller fees in GBP including 6.5% transaction fee, 4% + £0.20 Etsy Payments, 0.48% UK Regulatory Operating Fee, USD-to-GBP listing fee conversion, and net profit.",
    h1: "UK Etsy Seller Fee & Profit Calculator (GBP)",
    subtitle: "Built specifically for United Kingdom Etsy sellers: includes 4% + £0.20 UK payment processing, 0.48% UK Regulatory Operating Fee, and optional 20% VAT on seller fees.",
    config: {
      lang: "en", platform: "etsy", sellerCountry: "GB",
      saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP",
      defaults: { salePrice: 30, shippingCharged: 5, buyerTaxCollected: 0, itemCost: 10, shippingCost: 3.50, etsyOffsiteTier: "none", reverseTarget: 25 }
    },
    scopeItems: [
      "Applies to United Kingdom Etsy shops settling into a GBP bank account via Etsy Payments.",
      "Includes the $0.20 USD listing fee converted to GBP, 6.5% transaction fee on item + delivery, 4.0% + £0.20 GBP payment processing fee, and the 0.48% UK Regulatory Operating Fee.",
      "Provides an explicit toggle for 20% UK VAT on seller service fees where applicable.",
      "When listing in USD/EUR while settling in GBP, applies Etsy's 2.5% currency conversion fee on Stage 1."
    ],
    formulaText: "Total UK Etsy Fees = ($0.20 USD in GBP) + 6.5% × Order + (4.0% × Order + £0.20) + 0.48% × Order [+ 20% VAT on fees if applicable]",
    exampleParams: { platform: "etsy", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP", salePrice: 30, shippingCharged: 5, itemCost: 10, shippingCost: 3.50, etsyOffsiteTier: "none", usdRates: buildRates },
    reverseExampleTarget: 50
  },
  {
    slug: "en-us/stripe-fee-calculator",
    htmlLang: "en-US",
    hreflang: "en-US",
    altSlug: "en-gb/stripe-fee-calculator",
    altHreflang: "en-GB",
    hubTitle: "US Stripe Fee Calculator",
    hubDesc: "2.9% + $0.30 card, +1.5% Intl, $0.50 USD min charge & reverse invoice",
    title: "US Stripe Fee & Reverse Invoice Calculator (2026 Verified) — FeeClear",
    description: "Calculate Stripe US 2.9% + $0.30 card processing fees, +1.5% international card surcharges, +1.0% currency conversion, $0.50 minimum charge floor, and exact reverse client invoice amounts.",
    h1: "US Stripe Processing Fee & Reverse Invoice Calculator",
    subtitle: "Verified against Stripe US standard online card pricing (2.9% + $0.30) and official $0.50 USD minimum settlement charge constraint.",
    config: {
      lang: "en", platform: "stripe", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 120, itemCost: 20, stripeUsIntlCard: false, reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to US Stripe accounts accepting standard online credit and debit cards (2.9% + $0.30 USD).",
      "Supports +1.5% non-US international card surcharge and +1.0% Stripe currency conversion when charge currency differs from settlement currency.",
      "Enforces Stripe's official $0.50 USD minimum charge constraint in forward warnings, executable minimum sale price ($0.50 vs. $0.31 math break-even), and max safe discount calculations.",
      "Excludes Stripe Billing/Invoicing SaaS add-on percentages (e.g., 0.4%–0.7%) and custom Enterprise IC+ agreements."
    ],
    formulaText: "Stripe US Fee = (2.9% [+ 1.5% Intl] [+ 1.0% FX]) × Charge + $0.30 USD  |  Reverse Invoice to Net N = (N + $0.30) / (1 - Rate), subject to Charge ≥ $0.50 USD",
    exampleParams: { platform: "stripe", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 120, itemCost: 20, stripeUsIntlCard: false, usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en-gb/stripe-fee-calculator",
    htmlLang: "en-GB",
    hreflang: "en-GB",
    altSlug: "en-us/stripe-fee-calculator",
    altHreflang: "en-US",
    hubTitle: "UK Stripe Fee Calculator",
    hubDesc: "1.5% Std / 2.8% Prem UK / 2.5% EEA / 3.15% Intl + £0.20",
    title: "UK Stripe Fee Calculator: Domestic, Premium, EEA & International Cards (2026) — FeeClear",
    description: "Calculate Stripe UK card processing fees across 1.5% + £0.20 standard UK cards, 2.8% + £0.20 UK Premium/Commercial cards, 2.5% + £0.20 EEA cards, and 3.15% + £0.20 international cards.",
    h1: "UK Stripe Card Fee & Reverse Payout Calculator (GBP)",
    subtitle: "Verified against Stripe UK official pricing: 1.5% Standard UK, 2.8% Premium UK, 2.5% EEA, and 3.15% non-EEA International cards + £0.20 (with £0.30 minimum charge).",
    config: {
      lang: "en", platform: "stripe", sellerCountry: "GB",
      saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP",
      defaults: { salePrice: 100, itemCost: 0, stripeUkCardTier: "domestic_std", reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to United Kingdom Stripe accounts settling in GBP.",
      "Covers all four online card tiers published on stripe.com/gb/pricing: UK Standard Consumer (1.5% + £0.20), UK Premium/Commercial (2.8% + £0.20), EEA Cross-Border (2.5% + £0.20), and Non-EEA International (3.15% + £0.20).",
      "Includes +2.0% Stripe UK currency conversion fee when charging in non-GBP currencies and enforces Stripe's £0.30 GBP minimum charge floor."
    ],
    formulaText: "Stripe UK Fee = Tier% × Charge + £0.20 GBP (+ 2.0% FX if non-GBP charge)  |  Minimum Executable Charge = £0.30 GBP",
    exampleParams: { platform: "stripe", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP", salePrice: 100, itemCost: 15, stripeUkCardTier: "intl", usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en-us/paypal-fee-calculator",
    htmlLang: "en-US",
    hreflang: "en-US",
    altSlug: "en-gb/paypal-fee-calculator",
    altHreflang: "en-GB",
    hubTitle: "US PayPal Fee Calculator",
    hubDesc: "3.49% Checkout / 2.99% Card + currency fixed fee table",
    title: "US PayPal Business Fee & Reverse Invoice Calculator (2026 Verified) — FeeClear",
    description: "Calculate US PayPal Checkout (3.49%) and Standard Card (2.99%) fees using official currency-specific fixed fees ($0.49 USD, €0.39 EUR, £0.39 GBP), +1.50% international surcharge, and reverse invoice totals.",
    h1: "US PayPal Merchant Fee & Reverse Calculator",
    subtitle: "Uses PayPal US official per-currency fixed fee schedules ($0.49 USD, €0.39 EUR, £0.39 GBP, ¥49 JPY) and selectable 3.0% / 4.0% / quoted FX conversion rules.",
    config: {
      lang: "en", platform: "paypal", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 100, itemCost: 0, paypalUsMethod: "checkout", paypalUsIntl: false, reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to US PayPal Business / Commercial accounts receiving Goods & Services payments.",
      "Uses PayPal's official fixed-fee lookup table by received currency (e.g., €0.39 for EUR, $0.49 for USD) rather than approximating via market exchange rates.",
      "Separates official PayPal currency conversion tiers (3.00% balance conversion vs. 4.00% transaction conversion vs. custom disclosed spread) instead of assuming a single fixed FX rate."
    ],
    formulaText: "US PayPal Fee = (3.49% Checkout or 2.99% Card [+ 1.50% Intl]) × Amount + Official Currency Fixed Fee ($0.49 USD / €0.39 EUR / £0.39 GBP)",
    exampleParams: { platform: "paypal", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 100, itemCost: 0, paypalUsMethod: "checkout", paypalUsIntl: false, usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en-gb/paypal-fee-calculator",
    htmlLang: "en-GB",
    hreflang: "en-GB",
    altSlug: "en-us/paypal-fee-calculator",
    altHreflang: "en-US",
    hubTitle: "UK PayPal Fee Calculator",
    hubDesc: "2.90% Commercial + £0.30 + EEA (1.29%) / ROW (1.99%) surcharges",
    title: "UK PayPal Business Fee & Cross-Border Surcharge Calculator (2026) — FeeClear",
    description: "Calculate UK PayPal merchant fees: 2.90% + £0.30 domestic commercial rate, 1.20% domestic guest card rate, +1.29% EEA cross-border fee, and +1.99% Rest-of-World surcharge.",
    h1: "UK PayPal Business Fee & Payout Calculator (GBP)",
    subtitle: "Verified against PayPal UK merchant schedules: 2.90% standard commercial, +1.29% EEA, +1.99% Rest-of-World cross-border surcharges, and currency-specific fixed fees.",
    config: {
      lang: "en", platform: "paypal", sellerCountry: "GB",
      saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP",
      defaults: { salePrice: 100, itemCost: 0, paypalUkMethod: "commercial", paypalUkCrossBorder: "domestic", reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to United Kingdom PayPal Business accounts.",
      "Models UK domestic commercial rate (2.90% + £0.30 GBP), domestic card-funded guest checkout (1.20% + £0.30 GBP), EEA buyer surcharge (+1.29%), and Rest-of-World surcharge (+1.99%).",
      "Uses PayPal UK's currency-specific fixed fee table (£0.30 GBP, $0.30 USD, €0.35 EUR)."
    ],
    formulaText: "UK PayPal Fee = (2.90% [+ 1.29% EEA or 1.99% ROW]) × Amount + Currency Fixed Fee (£0.30 GBP / €0.35 EUR / $0.30 USD)",
    exampleParams: { platform: "paypal", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP", salePrice: 100, itemCost: 0, paypalUkMethod: "commercial", paypalUkCrossBorder: "row", usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en/fiverr-fee-calculator",
    htmlLang: "en",
    hreflang: "en",
    altSlug: null,
    altHreflang: null,
    hubTitle: "Fiverr Commission Calculator",
    hubDesc: "20% commission, batch withdrawal amortization & quote solver",
    title: "Fiverr Seller Commission, Batch Payout & Custom Quote Calculator (2026) — FeeClear",
    description: "Calculate Fiverr's flat 20% seller commission, amortize $1/$3 withdrawal fees across combined payout batches, model USD-to-local bank FX, and reverse-calculate what to quote to net $100.",
    h1: "Fiverr Seller 20% Commission & Reverse Quote Calculator",
    subtitle: "See your exact net earnings after Fiverr's 20% cut, batch-amortized withdrawal fees ($0 PayPal / $1 Bank Transfer / $3 Revenue Card), and local currency payout conversion.",
    config: {
      lang: "en", platform: "fiverr", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 100, itemCost: 0, fiverrWithdrawMethod: "none", fiverrOrdersPerBatch: 1, reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to Fiverr freelancer orders, gig extras, custom offers, and tips (all subject to Fiverr's flat 20% seller commission; seller retains 80% in USD earnings balance).",
      "Amortizes withdrawal fees ($0 PayPal / $1 Payoneer Bank Transfer / $3 Fiverr Revenue Card) across the number of orders withdrawn in a single payout batch rather than over-deducting per order.",
      "Supports Stage-2 payout currency conversion (spread % + fixed wire/FX fee) for freelancers withdrawing USD earnings into EUR, GBP, CNY, INR, or BRL bank accounts.",
      "Note: Buyer-side service fees (5.5% + small-order fee paid by the client at checkout) do not reduce your quoted gig price and are excluded from seller deductions."
    ],
    formulaText: "Fiverr Withdrawable USD = 80% × Order Price − (Batch Withdrawal Fee / Orders per Payout)  |  Quote to Net $100 (at $0 withdrawal) = $125.00 USD",
    exampleParams: { platform: "fiverr", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 125, itemCost: 0, fiverrWithdrawMethod: "bank_payoneer", fiverrOrdersPerBatch: 5, usdRates: buildRates },
    reverseExampleTarget: 100
  },
  {
    slug: "en/gumroad-fee-calculator",
    htmlLang: "en",
    hreflang: "en",
    altSlug: null,
    altHreflang: null,
    hubTitle: "Gumroad Fee Calculator",
    hubDesc: "10%+$0.50 Direct vs 5% High-Volume vs 30% Discover marketplace",
    title: "Gumroad Creator Fee Calculator: Direct Link vs. 30% Discover (2026) — FeeClear",
    description: "Compare Gumroad direct sales fees (10% + $0.50 or 5% + $0.50 over $20k/mo plus 2.9% + $0.30 card processing) against 30% all-in Gumroad Discover marketplace sales.",
    h1: "Gumroad Creator Fee & Net Payout Calculator",
    subtitle: "Compare Direct Link sales (10% + $0.50 or 5% ≥$20k/mo + card/PayPal processor fees) vs. 30% all-in Gumroad Discover sales.",
    config: {
      lang: "en", platform: "gumroad", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 29, itemCost: 0, gumroadMode: "direct_stripe", gumroadHighVolume: false, reverseTarget: 50 }
    },
    scopeItems: [
      "Applies to digital creators selling on Gumroad (Merchant of Record handling global VAT/GST collection).",
      "Models Direct Link sales: 10% + $0.50 USD Gumroad fee (or 5% + $0.50 USD once monthly paid sales reach $20,000) PLUS third-party processor fees (2.9% + $0.30 Card or 3.49% + $0.49 PayPal).",
      "Models Gumroad Discover marketplace sales at 30% flat all-in (which includes payment processing)."
    ],
    formulaText: "Direct Card Sale Fee = (10% or 5% × Price + $0.50) + (2.9% × Price + $0.30)  |  Discover Marketplace Fee = 30% × Price (all-in)",
    exampleParams: { platform: "gumroad", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 50, itemCost: 0, gumroadMode: "direct_stripe", gumroadHighVolume: false, usdRates: buildRates },
    reverseExampleTarget: 50
  },
  {
    slug: "en/payhip-fee-calculator",
    htmlLang: "en",
    hreflang: "en",
    altSlug: null,
    altHreflang: null,
    hubTitle: "Payhip Fee & Plan Break-Even Calculator",
    hubDesc: "Free (5%) vs Plus ($29 + 2%) vs Pro ($99 + 0%): $966.67 & $3,500 break-evens",
    title: "Payhip Fee & Plan Break-Even Calculator: Free vs. Plus vs. Pro (2026) — FeeClear",
    description: "Calculate Payhip Free (5%), Plus ($29/mo + 2%), and Pro ($99/mo + 0%) fees plus Stripe/PayPal processing, and check exact monthly upgrade break-even points ($966.67 for Plus, $3,500 for Pro).",
    h1: "Payhip Fee & Monthly Plan Break-Even Calculator",
    subtitle: "Compare Payhip Free ($0/mo + 5%), Plus ($29/mo + 2%), and Pro ($99/mo + 0%) alongside Stripe or PayPal processing fees to see exactly when upgrading saves money.",
    config: {
      lang: "en", platform: "payhip", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 39, itemCost: 0, payhipPlan: "free", payhipProcessor: "stripe_us", payhipMonthlySales: 1200, reverseTarget: 50 }
    },
    scopeItems: [
      "Applies to digital downloads, courses, coaching, memberships, and physical products sold on Payhip across Free ($0/mo + 5%), Plus ($29/mo + 2%), and Pro ($99/mo + 0%) plans (all plans share the same core features).",
      "Models third-party payment processor fees separately (Stripe US 2.9% + $0.30, PayPal US 3.49% + $0.49, Stripe UK 1.5% + £0.20, PayPal UK 2.90% + £0.30, or Payhip-only mode).",
      "Assuming identical payment processor and tax rates across plans, monthly Payhip platform cost breaks even between Free and Plus at $966.67/month in gross sales (29 / 0.03), and between Plus and Pro at $3,500.00/month ((99 - 29) / 0.02).",
      "Excludes international card surcharges beyond the selected processor preset, optional Payhip EU/UK VAT handling adjustments, and personal/corporate income taxes."
    ],
    formulaText: "Per-Order Fee = Payhip Plan % (5% / 2% / 0%) × Price + Processor Fee  |  Monthly Plan Cost: Free = 0.05×R, Plus = $29 + 0.02×R (Break-Even $966.67/mo), Pro = $99 (Break-Even $3,500/mo)",
    exampleParams: { platform: "payhip", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 50, itemCost: 0, payhipPlan: "free", payhipProcessor: "stripe_us", payhipMonthlySales: 1200, usdRates: buildRates },
    reverseExampleTarget: 50
  }
];

function renderHubSection(relativePrefix) {
  const cards = PAGES.map((p) => `
      <a class="hub-link-card" href="${relativePrefix}${p.slug}/">
        <strong>${esc(p.hubTitle)}</strong>
        <span>${esc(p.hubDesc)}</span>
      </a>`).join("");

  return `
    <section class="calc-hub-section" id="all-calculators" aria-label="Dedicated Platform &amp; Regional Calculators">
      <h2>Verified Platform &amp; Regional Fee Calculators</h2>
      <div class="calc-hub-grid">
        <a class="hub-link-card" href="${relativePrefix === "/" ? "./" : relativePrefix || "./"}">
          <strong>All-in-One Multi-Currency Hub</strong>
          <span>Compare Etsy, Fiverr, Stripe, PayPal &amp; Gumroad in 7 languages</span>
        </a>${cards}
      </div>
    </section>`;
}

function renderWorkedExampleAndMethodology(page) {
  const ex = Engine.evaluateOrder(page.exampleParams);
  const rev = Engine.solveTargetPrice(page.exampleParams, page.reverseExampleTarget, "profit_payout");
  const srcMeta = Engine.OFFICIAL_SOURCES[page.config.platform][page.config.sellerCountry];

  const feeRows = ex.feeLines.map((f) =>
    `<li><strong>${esc(f.detail)}:</strong> -${esc(fmtCurr(f.amount, ex.saleCurrency))}</li>`
  ).join("");

  const srcLinks = srcMeta.links.map((l) =>
    `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a> (Verified ${VERIFIED_DATE})</li>`
  ).join("");

  return `
    <article class="seo-article" id="methodology">
      <div class="seo-prose-card">
        <h2>1. Applicable Scope &amp; Coverage Boundaries</h2>
        <ul>
          ${page.scopeItems.map((item) => `<li>${esc(item)}</li>`).join("\n          ")}
        </ul>
        <h3>Verified Calculation Formula</h3>
        <div class="formula-box">${esc(page.formulaText)}</div>
      </div>

      <div class="seo-prose-card">
        <h2>2. Step-by-Step Worked Example (Engine v${esc(Engine.RULE_VERSION)})</h2>
        <p>
          Suppose you process an order with item price <strong>${esc(fmtCurr(page.exampleParams.salePrice, ex.saleCurrency))}</strong>
          ${page.exampleParams.shippingCharged ? ` plus shipping charged <strong>${esc(fmtCurr(page.exampleParams.shippingCharged, ex.saleCurrency))}</strong>` : ""}
          ${page.exampleParams.buyerTaxCollected ? ` (and buyer sales tax pass-through of <strong>${esc(fmtCurr(page.exampleParams.buyerTaxCollected, ex.saleCurrency))}</strong>)` : ""},
           giving an order subtotal of <strong>${esc(fmtCurr(ex.orderRevenue, ex.saleCurrency))}</strong>:
        </p>
        <ul>
          ${feeRows}
          ${ex.withdrawalFeeInSettle > 0 ? `<li><strong>Amortized Batch Withdrawal Fee:</strong> -${esc(fmtCurr(ex.withdrawalFeeInSettle, ex.settlementCurrency))}</li>` : ""}
          <li><strong>Stage 1 — Balance After Platform Fees:</strong> ${esc(fmtCurr(ex.balanceAfterPlatformFees, ex.settlementCurrency))}</li>
          <li><strong>Stage 2 — Estimated Bank Payout:</strong> ${esc(fmtCurr(ex.estimatedBankPayout, ex.payoutCurrency))}</li>
          <li><strong>Stage 3 — Estimated Order Profit (after ${esc(fmtCurr(ex.operatingCostsInPayout, ex.payoutCurrency))} separately paid operating costs):</strong> <strong>${esc(fmtCurr(ex.estimatedOrderProfitPayout, ex.payoutCurrency))}</strong> (${ex.profitMarginPct.toFixed(1)}% margin)</li>
        </ul>
        <p style="margin-top:10px;">
          <strong>Reverse Pricing Check:</strong> Using the unified solver with the exact same cost and fee settings, to achieve a net order profit of
          <strong>${esc(fmtCurr(page.reverseExampleTarget, ex.payoutCurrency))}</strong>, you must price your item at
          <strong>${esc(fmtCurr(rev.recommendedSalePrice, ex.saleCurrency))}</strong> (verified net profit: ${esc(fmtCurr(rev.verifiedResult.estimatedOrderProfitPayout, ex.payoutCurrency))}).
        </p>
      </div>

      <div class="seo-prose-card">
        <h2>3. Official Sources, Verification Date &amp; Revision Log</h2>
        <ul>
          ${srcLinks}
          ${page.config.platform === "stripe" ? `<li><a href="https://docs.stripe.com/currencies#minimum-and-maximum-charge-amounts" target="_blank" rel="noopener noreferrer">Stripe Official Minimum &amp; Maximum Charge Amounts ↗</a> (Verified ${VERIFIED_DATE})</li>` : ""}
        </ul>
        <h3>Revision Log</h3>
        <ul>
          <li><strong>2026-12-15 (v2.3):</strong> Added Payhip per-order fee calculator and interactive Free ($0 + 5%) vs. Plus ($29 + 2%) vs. Pro ($99 + 0%) monthly plan break-even solver ($966.67/mo and $3,500/mo thresholds).</li>
          <li><strong>${VERIFIED_DATE} (v2.2):</strong> Added Stripe settlement-currency minimum charge floor ($0.50 USD / £0.30 GBP), verified UK Stripe card tiers (2.8% Premium UK, 3.15% Intl), two-stage settlement FX, and 3-stage bank payout vs. order profit split.</li>
        </ul>
      </div>
    </article>`;
}

// Read root index.html as base calculator shell
let rootHtml = fs.readFileSync(path.join(ROOT_DIR, "index.html"), "utf8");

// Ensure root index.html also includes the crawlable Calculator Hub before </main>
const rootHubMarkerStart = "<!-- SEO_HUB_START -->";
const rootHubMarkerEnd = "<!-- SEO_HUB_END -->";
const rootHubBlock = `${rootHubMarkerStart}${renderHubSection("")}\n  ${rootHubMarkerEnd}`;
if (rootHtml.includes(rootHubMarkerStart) && rootHtml.includes(rootHubMarkerEnd)) {
  rootHtml = rootHtml.replace(new RegExp(`${rootHubMarkerStart}[\\s\\S]*?${rootHubMarkerEnd}`), rootHubBlock);
} else {
  rootHtml = rootHtml.replace("</main>", `  ${rootHubBlock}\n  </main>`);
}

// Always update root index.html self-referencing canonical & og:url on every build
const rootCanonicalTag = `<link rel="canonical" href="${esc(SITE_ORIGIN)}/" />`;
if (/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i.test(rootHtml)) {
  rootHtml = rootHtml.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, rootCanonicalTag);
} else {
  rootHtml = rootHtml.replace('<link rel="stylesheet" href="styles.css" />', `${rootCanonicalTag}\n  <link rel="stylesheet" href="styles.css" />`);
}

const rootOgUrlTag = `<meta property="og:url" content="${esc(SITE_ORIGIN)}/" />`;
if (/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i.test(rootHtml)) {
  rootHtml = rootHtml.replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, rootOgUrlTag);
} else {
  rootHtml = rootHtml.replace('<meta property="og:type" content="website" />', `${rootOgUrlTag}\n  <meta property="og:type" content="website" />`);
}
fs.writeFileSync(path.join(ROOT_DIR, "index.html"), rootHtml, "utf8");

// Extract <main>...</main> inner structure from rootHtml (excluding hub marker) for clean reuse
const mainMatch = rootHtml.match(/<main id="calculator">([\s\S]*?)<!-- SEO_HUB_START -->/);
if (!mainMatch) {
  throw new Error("Could not locate <main id=\"calculator\"> in root index.html");
}
const calculatorCoreInner = mainMatch[1];

// Generate each curated landing page
PAGES.forEach((page) => {
  const depth = page.slug.split("/").length; // e.g. "en-us/etsy-fee-calculator" -> 2 -> "../../"
  const relPrefix = "../".repeat(depth);
  const canonicalUrl = `${SITE_ORIGIN}/${page.slug}/`;

  let hreflangTags = `  <link rel="canonical" href="${esc(canonicalUrl)}" />\n  <link rel="alternate" hreflang="${esc(page.hreflang)}" href="${esc(canonicalUrl)}" />`;
  if (page.altSlug && page.altHreflang) {
    hreflangTags += `\n  <link rel="alternate" hreflang="${esc(page.altHreflang)}" href="${SITE_ORIGIN}/${esc(page.altSlug)}/" />`;
    const defaultUrl = page.hreflang === "en-US" ? canonicalUrl : `${SITE_ORIGIN}/${page.altSlug}/`;
    hreflangTags += `\n  <link rel="alternate" hreflang="x-default" href="${esc(defaultUrl)}" />`;
  } else {
    hreflangTags += `\n  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />`;
  }

  // Pre-set static H1 & subtitle in the HTML core
  const customizedCore = calculatorCoreInner
    .replace(/<h1 id="page-heading">[\s\S]*?<\/h1>/, `<h1 id="page-heading">${esc(page.h1)}</h1>`)
    .replace(/<p id="page-subtitle">[\s\S]*?<\/p>/, `<p id="page-subtitle">${esc(page.subtitle)}</p>`);

  const pageConfigJson = JSON.stringify(Object.assign({}, page.config, {
    pageSlug: page.slug,
    lockInitialHeading: true,
    heading: page.h1,
    subtitle: page.subtitle
  }));

  const html = `<!DOCTYPE html>
<html lang="${esc(page.htmlLang)}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}" />
${hreflangTags}
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:type" content="website" />
  <link rel="stylesheet" href="${relPrefix}styles.css" />
</head>
<body>

  <header>
    <div class="nav-wrap">
      <a href="${relPrefix}" class="brand">
        <span class="brand-badge">$</span>
        <span>FeeClear</span>
      </a>

      <div class="nav-right">
        <nav class="nav-links" aria-label="Primary Navigation">
          <a href="#calculator" data-i18n="navCalc">Calculator</a>
          <a href="#methodology">Formula &amp; Example</a>
          <a href="#all-calculators">All Calculators</a>
          <a href="#faq" data-i18n="navFaq">FAQ</a>
        </nav>

        <div class="lang-wrap">
          <label for="langSelect" class="sr-only">Language</label>
          <select id="langSelect" class="lang-select">
            <option value="en" selected>English</option>
            <option value="zh">简体中文</option>
            <option value="de">Deutsch</option>
            <option value="es">Español</option>
            <option value="fr">Français</option>
            <option value="ja">日本語</option>
            <option value="pt">Português</option>
          </select>
        </div>
      </div>

      <nav class="mobile-quick-nav" aria-label="Mobile Quick Links">
        <a href="#results-panel" data-i18n="navCalc">Calculator</a>
        <a href="#methodology">Formula</a>
        <a href="#all-calculators">Calculators</a>
        <a href="#faq" data-i18n="navFaq">FAQ</a>
      </nav>
    </div>
  </header>

  <main id="calculator">
${customizedCore}
${renderWorkedExampleAndMethodology(page)}
${renderHubSection(relPrefix)}
  </main>

  <footer>
    <p>
      <span data-i18n="footerText">© 2026 FeeClear Calculator · Local Calculation Engine · </span>
      <a href="${relPrefix}privacy" data-i18n="privacyLinkText">Privacy &amp; Data Policy</a>
      <span aria-hidden="true"> · </span>
      <a href="https://github.com/fangrenyu634-cell/feeclear/issues" target="_blank" rel="noopener noreferrer" data-i18n="feedbackLinkText">Report Fee Update / Feedback</a>
      <span aria-hidden="true"> · </span>
      <a href="https://github.com/fangrenyu634-cell/feeclear" target="_blank" rel="noopener noreferrer" data-i18n="githubLinkText">Open Source (GitHub)</a>
    </p>
  </footer>

  <script>window.FEECLEAR_PAGE_CONFIG = ${pageConfigJson};</script>
  <script src="${relPrefix}fees-engine.js"></script>
  <script src="${relPrefix}i18n.js"></script>
  <script src="${relPrefix}app.js"></script>
</body>
</html>
`;

  const outDir = path.join(ROOT_DIR, ...page.slug.split("/"));
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
});

// Generate 404.html (Cloudflare Pages automatic static 404 handler)
const html404 = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <base href="/" />
  <title>404 Page Not Found — FeeClear Seller Calculators</title>
  <meta name="robots" content="noindex" />
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <header>
    <div class="nav-wrap">
      <a href="/" class="brand">
        <span class="brand-badge">$</span>
        <span>FeeClear</span>
      </a>
    </div>
  </header>
  <main style="max-width:860px;">
    <div class="card" style="text-align:center;padding:36px 24px;">
      <div class="pill">404 · Page Not Found</div>
      <h1 style="font-size:1.75rem;margin-bottom:10px;">We couldn't find that calculator URL</h1>
      <p style="color:var(--text-muted);margin-bottom:20px;">Choose one of our verified 2026 seller fee &amp; profit calculators below:</p>
      <a href="/" class="btn-action primary" style="display:inline-block;text-decoration:none;padding:10px 20px;">Go to Main Calculator →</a>
    </div>
    ${renderHubSection("/")}
  </main>
</body>
</html>
`;
fs.writeFileSync(path.join(ROOT_DIR, "404.html"), html404, "utf8");

// Generate sitemap.xml
const sitemapUrls = [
  `${SITE_ORIGIN}/`,
  ...PAGES.map((p) => `${SITE_ORIGIN}/${p.slug}/`),
  `${SITE_ORIGIN}/privacy`
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls.map((u) => `  <url>\n    <loc>${esc(u)}</loc>\n    <lastmod>2026-12-15</lastmod>\n  </url>`).join("\n")}
</urlset>
`;
fs.writeFileSync(path.join(ROOT_DIR, "sitemap.xml"), sitemapXml, "utf8");

// Generate robots.txt
const robotsTxt = `User-agent: *
Allow: /

Sitemap: ${SITE_ORIGIN}/sitemap.xml
`;
fs.writeFileSync(path.join(ROOT_DIR, "robots.txt"), robotsTxt, "utf8");

// Generate Cloudflare Pages _headers
const cfHeaders = `/*
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
`;
fs.writeFileSync(path.join(ROOT_DIR, "_headers"), cfHeaders, "utf8");

// Assemble clean production upload directory dist/ (excludes internal scripts, tests, and Chinese owner notes)
const distDir = path.join(ROOT_DIR, "dist");
fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const publicFiles = [
  "index.html",
  "404.html",
  "privacy.html",
  "styles.css",
  "fees-engine.js",
  "i18n.js",
  "app.js",
  "sitemap.xml",
  "robots.txt",
  "_headers"
];
publicFiles.forEach((f) => {
  fs.copyFileSync(path.join(ROOT_DIR, f), path.join(distDir, f));
});
["en-us", "en-gb", "en"].forEach((dir) => {
  fs.cpSync(path.join(ROOT_DIR, dir), path.join(distDir, dir), { recursive: true });
});

console.log(`Built ${PAGES.length} static SEO pages, updated root hub, generated deployment files, and packaged clean dist/ bundle for ${SITE_ORIGIN}.`);
