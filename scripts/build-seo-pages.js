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
const FIVERR_PAYOUT_REVISION_DATE = "2026-12-20";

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
    title: "Etsy Fee Calculator UK: 6.5% + 4% + 20p, Regulatory Fee & Profit (2026) — FeeClear",
    description: "Etsy Fee Calculator UK: on a £100 order (no ads/VAT), total Etsy fees are about £11.33 and you keep £88.67. Includes $0.20 USD listing, 6.5% tx, 4% + £0.20 Etsy Payments, 0.48% UK Regulatory Fee, and optional 20% VAT on fees.",
    h1: "Etsy Fee Calculator UK: Fees, Regulatory Fee & Profit (GBP)",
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
    anchorText: "At 1 USD = 0.76 GBP ($0.20 listing ≈ £0.15), a £100 UK Etsy order with no Offsite Ads or VAT incurs £11.33 in Etsy fees (£88.67 payout before costs). With 20% VAT on fees it rises to £13.60 (£86.40 payout); with 15% Offsite Ads (no VAT) it reaches £26.33 (£73.67 payout).",
    exampleContext: "Default £30 item + £5 delivery example (£35 order total, no ads/VAT): Etsy fees total £4.20, leaving a £30.80 bank payout and £17.30 net order profit after £10.00 item cost and £3.50 postage.",
    quickTable: {
      title: "Etsy UK fees for common order totals (no ads, no VAT)",
      headers: ["Order total", "Est. Etsy fees", "Est. payout (before COGS)"],
      rows: [
        ["£10", "£1.45", "£8.55"],
        ["£20", "£2.55", "£17.45"],
        ["£30", "£3.64", "£26.36"],
        ["£50", "£5.84", "£44.16"],
        ["£100", "£11.33", "£88.67"],
        ["£200", "£22.31", "£177.69"]
      ],
      note: "Assumes 1 listing ($0.20 USD converted at 0.76 GBP = £0.15), 6.5% transaction fee, 4.0% + £0.20 Etsy Payments, and 0.48% UK Regulatory Operating Fee. Excludes optional 20% VAT on fees, Offsite Ads (12%/15%, capped at $100 USD per order), and Stage-1 2.5% currency conversion. Schedule verified 2026-11-27."
    },
    extraFaqItems: [
      {
        q: "How much does Etsy charge UK sellers per sale?",
        a: "UK Etsy sellers pay a $0.20 USD listing fee (converted to GBP), a 6.5% transaction fee on item plus delivery, 4.0% + £0.20 GBP Etsy Payments processing, and a 0.48% UK Regulatory Operating Fee. Offsite Ads (12% or 15%, capped at $100 USD) and 20% VAT on seller fees apply when relevant."
      },
      {
        q: "What are the Etsy fees on a £100 order in the UK?",
        a: "Without Offsite Ads or VAT (using £0.15 for the $0.20 USD listing fee), fees total £11.33 (£0.15 + £6.50 + £4.20 + £0.48) and you receive £88.67 before product and postage costs. Adding 20% VAT on fees raises total fees to £13.60 (£86.40 payout)."
      },
      {
        q: "What is the 0.48% UK Regulatory Operating Fee on Etsy?",
        a: "It is an additional percentage fee Etsy applies to UK sellers on top of the 6.5% transaction fee and 4.0% + £0.20 payment processing fee to cover local regulatory and compliance costs. This calculator includes it automatically when Seller Country is set to UK."
      },
      {
        q: "How much should I charge on Etsy UK to keep £100 before costs?",
        a: "With one listing, no delivery charged separately, no Offsite Ads, and no VAT on fees (at 1 USD = 0.76 GBP), charge about £112.73 to receive £100.00 after Etsy fees. Use the reverse solver above to include your exact item cost, postage, ads tier, or VAT."
      },
      {
        q: "Does Etsy UK charge Offsite Ads fees on UK orders?",
        a: "Yes. If an order is attributed to an Etsy Offsite Ad, the fee is 15% for shops under $10,000 USD/year (optional) or 12% for shops at or above $10,000 USD/year (mandatory), capped at $100 USD per attributed order. On a £100 order without VAT, 15% Offsite Ads adds £15.00 in fees."
      },
      {
        q: "When does Etsy UK's 2.5% currency conversion fee apply?",
        a: "It applies when your listing currency differs from your Etsy Payments account currency (for example listing in USD or EUR while settling into a GBP bank account). In FeeClear, set Sale Currency and Settlement Currency separately to model that Stage-1 2.5% fee."
      }
    ],
    verifiedDateOverride: "2026-11-27",
    lastmod: "2026-12-27",
    extraRevisionLogs: [
      {
        date: "2026-12-27",
        text: "Strengthened Etsy UK page copy, added £100 and £35 worked anchors, common-price quick-reference table, and 6 UK-specific FAQs. No fee values or calculation changes."
      }
    ],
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
    title: "Stripe Fee Calculator (US): 2.9% + 30¢, Reverse Invoice & Net Payout (2027) — FeeClear",
    description: "Stripe Fee Calculator (US): on a $100 domestic card charge, the fee is $3.20 and you keep $96.80 (2.9% + $0.30). Charge $103.30 to net $100 (excl. Stripe Invoicing/Billing). Covers +1.5% intl cards and +1.0% FX when conversion is required.",
    h1: "Stripe Fee Calculator (US): 2.9% + 30¢ & Reverse Invoice",
    subtitle: "Calculate Stripe US standard online card fees (2.9% + $0.30), +1.5% international card surcharges, +1.0% currency conversion when conversion is required, and the exact charge amount to net your target (excluding Stripe Invoicing/Billing).",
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
    anchorText: "On a $100 US domestic card payment, Stripe takes 2.9% + $0.30 — a $3.20 fee, leaving you $96.80. Charge $103.30 to net $100 after standard US domestic card processing (excluding Stripe Invoicing and Billing). Non-US international cards add 1.5% ($4.70 fee, $95.30 kept), and currency conversion adds another 1.0% only when conversion is actually required (5.4% + $0.30 combined).",
    exampleContext: "Worked profit vs. payout example: on a $120.00 domestic US card charge with $20.00 in separate operating costs, Stripe deducts $3.78 (leaving $116.22 bank payout and $96.22 order profit). On a $100.00 charge with zero operating costs, the domestic fee is $3.20 and you keep $96.80.",
    quickTable: {
      title: "Stripe US card fees for common amounts (Domestic vs. International)",
      headers: ["Charge amount", "US domestic (2.9% + $0.30) fee / keep", "Intl card (4.4% + $0.30) fee / keep"],
      rows: [
        ["$10", "$0.59 / $9.41", "$0.74 / $9.26"],
        ["$20", "$0.88 / $19.12", "$1.18 / $18.82"],
        ["$50", "$1.75 / $48.25", "$2.50 / $47.50"],
        ["$100", "$3.20 / $96.80", "$4.70 / $95.30"],
        ["$200", "$6.10 / $193.90", "$9.10 / $190.90"],
        ["$500", "$14.80 / $485.20", "$22.30 / $477.70"],
        ["$1,000", "$29.30 / $970.70", "$44.30 / $955.70"]
      ],
      note: "Standard US online card rate: 2.9% + $0.30 domestic; non-US international cards add +1.5% (4.4% + $0.30). If currency conversion is also required, Stripe adds another +1.0% (5.4% + $0.30 total). Schedule verified 2026-11-27 against stripe.com/pricing."
    },
    extraFaqItems: [
      {
        q: "How much does Stripe charge in the US?",
        a: "Stripe US charges 2.9% + $0.30 per successful domestic online card transaction (excluding add-ons like Stripe Invoicing or Billing). International cards issued outside the US add 1.5% (4.4% + $0.30), and the 1.0% currency conversion fee applies only when currency conversion is actually required (5.4% + $0.30 combined)."
      },
      {
        q: "What is the Stripe fee on $100?",
        a: "On a $100.00 US domestic card payment, Stripe deducts $3.20 (2.9% + $0.30) and you receive $96.80. On a $100.00 non-US international card billed in USD, the fee is $4.70 (4.4% + $0.30) and you receive $95.30."
      },
      {
        q: "How much should I charge to receive $100 after Stripe fees?",
        a: "Charge $103.30 to net $100.00 after standard US domestic card processing (2.9% + $0.30 = $3.30 fee), excluding Stripe Invoicing (which adds 0.4% or 0.5%) and Stripe Billing. For a non-US international card billed in USD (4.4% + $0.30), charge $104.92 to net $100.00. Use the reverse solver on this page to include item costs or currency conversion when required."
      },
      {
        q: "Why does Stripe charge 4.4% or 5.4% on some US payments?",
        a: "Stripe stacks two cross-border add-ons on top of the 2.9% + $0.30 base rate: +1.5% when the customer pays with a card issued outside the US (making 4.4% + $0.30), and an extra +1.0% only when currency conversion is required (converting a non-USD charge currency into your USD settlement balance, making 5.4% + $0.30)."
      },
      {
        q: "What is the minimum charge amount on Stripe US?",
        a: "Stripe enforces a $0.50 USD minimum settlement charge. Even though the fee-only break-even for $0.30 fixed fees is $0.31, Stripe rejects non-zero USD card charges below $0.50, and this calculator enforces that $0.50 floor automatically."
      },
      {
        q: "Does this calculator include Stripe Invoicing, Billing, or custom Enterprise IC+ fees?",
        a: "No. It models Stripe US standard published online card rates (2.9% + $0.30, plus +1.5% for international cards and +1.0% only when currency conversion is required). Optional add-ons such as Stripe Invoicing (0.4% or 0.5%), Stripe Billing percentages, or custom Interchange++ contracts are excluded and can be modeled by switching to Custom mode."
      }
    ],
    verifiedDateOverride: "2026-11-27",
    lastmod: "2027-01-02",
    extraRevisionLogs: [
      {
        date: "2027-01-02",
        text: "Updated page title to target Stripe Fee Calculator (US), added $100 domestic vs. international anchor summary (clarifying $103.30 applies to standard card processing excluding Stripe Invoicing/Billing and +1.0% FX applies only when conversion is required), common-amount fee table, and 6 US-specific FAQs. No fee values or calculation logic changed."
      }
    ],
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
    title: "Stripe Fee Calculator UK: 1.5% + 20p, Card Tiers & Net Payout (2026) — FeeClear",
    description: "Stripe Fee Calculator UK: on a £100 standard UK card sale, the fee is £1.70 and you receive £98.30. Compare 1.5% standard UK, 2.8% premium UK, 2.5% EEA, and 3.15% international card tiers plus £0.20.",
    h1: "Stripe Fee Calculator UK: Fees & Net Payout (GBP)",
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
    anchorText: "Standard UK consumer cards cost 1.5% + £0.20 — on a £100 sale the fee is £1.70 and you receive £98.30. Premium/commercial UK cards are 2.8% + £0.20 (£3.00 fee, £97.00 net), EEA cards are 2.5% + £0.20 (£2.70 fee, £97.30 net), and non-EEA international cards are 3.15% + £0.20 (£3.35 fee, £96.65 net).",
    exampleContext: "Non-EEA international card example: a £100.00 charge incurs a £3.35 fee (3.15% + £0.20) for a £96.65 payout before operating costs. On a standard UK card, the fee is £1.70 and the payout is £98.30.",
    quickTable: {
      title: "Stripe UK standard domestic card fees for common amounts",
      headers: ["Sale amount", "Fee (1.5% + £0.20)", "You receive"],
      rows: [
        ["£10", "£0.35", "£9.65"],
        ["£20", "£0.50", "£19.50"],
        ["£50", "£0.95", "£49.05"],
        ["£100", "£1.70", "£98.30"],
        ["£200", "£3.20", "£196.80"],
        ["£500", "£7.70", "£492.30"]
      ],
      note: "UK standard consumer card rate: 1.5% + £0.20. Premium/commercial UK (2.8%), EEA (2.5%), non-EEA international (3.15%), and currency conversion (+2.0%) are higher. Schedule verified 2026-11-27 against stripe.com/gb/pricing."
    },
    extraFaqItems: [
      {
        q: "How much does Stripe charge UK sellers?",
        a: "Stripe UK charges 1.5% + £0.20 for standard UK consumer cards, 2.8% + £0.20 for premium/commercial UK cards, 2.5% + £0.20 for EEA cards, and 3.15% + £0.20 for non-EEA international cards. Currency conversion adds +2.0% when charging in a non-GBP currency."
      },
      {
        q: "What is the Stripe UK fee on a £100 payment?",
        a: "Standard UK card: £1.70 fee, £98.30 received. EEA card: £2.70 fee, £97.30 received. Premium/commercial UK card: £3.00 fee, £97.00 received. Non-EEA international card: £3.35 fee, £96.65 received."
      },
      {
        q: "How much should I charge to receive £100 after Stripe UK fees?",
        a: "At the standard UK rate (1.5% + £0.20), charge £101.73 to net £100.00. For EEA cards charge £102.77, for premium UK cards charge £103.09, and for non-EEA international cards charge £103.46. The reverse solver handles exact rounding for any currency or cost setting."
      },
      {
        q: "What is Stripe UK's currency conversion fee?",
        a: "When you charge a customer in a currency different from your GBP settlement balance (for example USD or EUR), Stripe UK adds a 2.0% currency conversion fee on top of the applicable card processing tier."
      },
      {
        q: "What is the minimum charge amount for Stripe UK in GBP?",
        a: "Stripe enforces an official £0.30 GBP minimum settlement charge. Even though the fee-only mathematical break-even on zero-cost GBP payments is £0.20, any executable non-zero Stripe UK card charge must be at least £0.30."
      },
      {
        q: "Does this calculator include Stripe Billing or Enterprise IC+ pricing?",
        a: "No. It models Stripe UK standard published online card rates from stripe.com/gb/pricing. Add-on products such as Stripe Billing/Invoicing percentages or custom Interchange++ enterprise agreements should be modeled using Custom mode."
      }
    ],
    verifiedDateOverride: "2026-11-27",
    lastmod: "2026-12-27",
    extraRevisionLogs: [
      {
        date: "2026-12-27",
        text: "Strengthened Stripe UK page copy, added £100 tier anchor, standard domestic quick-reference table, and 6 UK-specific FAQs. No fee values or calculation changes."
      }
    ],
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
    title: "PayPal Fees Calculator UK: 2.9% + 30p, Net Payout & Cross-Border Fees (2026) — FeeClear",
    description: "PayPal Fees Calculator UK: on a £100 domestic sale, the fee is £3.20 and you receive £96.80. Rates: 2.90% + £0.30 domestic commercial rate, 1.20% domestic guest card rate, +1.29% EEA cross-border fee, and +1.99% Rest-of-World surcharge.",
    h1: "PayPal Fees Calculator UK: Fees & Net Payout (GBP)",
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
    anchorText: "UK domestic standard rate is 2.9% + £0.30 — on a £100 sale the fee is £3.20 and you receive £96.80. EEA buyers add 1.29% (fee £4.49, receive £95.51); rest-of-world buyers add 1.99% (fee £5.19, receive £94.81).",
    exampleContext: "Rest-of-World cross-border example: the £100 sale incurs a £5.19 fee and pays out £94.81. By contrast, the UK domestic standard fee is £3.20 and the payout is £96.80.",
    quickTable: {
      title: "PayPal UK domestic fees for common amounts",
      headers: ["Sale amount", "Fee", "You receive"],
      rows: [
        ["£10", "£0.59", "£9.41"],
        ["£20", "£0.88", "£19.12"],
        ["£50", "£1.75", "£48.25"],
        ["£100", "£3.20", "£96.80"],
        ["£200", "£6.10", "£193.90"],
        ["£500", "£14.80", "£485.20"]
      ],
      note: "UK domestic standard rate: 2.9% + £0.30. Cross-border surcharges are additional."
    },
    extraFaqItems: [
      { q: "How much does PayPal charge UK sellers?", a: "The UK domestic standard rate is 2.9% + £0.30. On £100, the fee is £3.20 and you receive £96.80." },
      { q: "What is the PayPal fee on £100 in the UK?", a: "Domestic: £3.20 fee, £96.80 received. EEA: £4.49 fee, £95.51 received. Rest of world: £5.19 fee, £94.81 received." },
      { q: "How much do I need to charge to receive £100 after PayPal fees?", a: "Charge about £103.30 at the UK domestic standard rate of 2.9% + £0.30." },
      { q: "Does PayPal charge extra for international payments to the UK?", a: "Yes. EEA buyers add 1.29%; other markets add 1.99%. The fixed fee depends on the received currency: £0.30, €0.35 or $0.30." },
      { q: "Is guest card checkout cheaper than PayPal checkout in the UK?", a: "Yes. Guest card checkout is 1.2% + £0.30. Buy Now Pay Later / Pay in 3 is 3.9% + £0.30; the buyer chooses it and the seller pays the fee." },
      { q: "Can UK sellers get a lower PayPal rate?", a: "Apply for the tiered rate plan. Previous-month qualifying volume above £4,000 up to £8,000 is 2.4% + £0.30; above £8,000 is 2.1% + £0.30. Until approved, the standard 2.9% applies." }
    ],
    verifiedDateOverride: "2026-12-26",
    lastmod: "2026-12-26",
    extraRevisionLogs: [{ date: "2026-12-26", text: "Strengthened PayPal UK guidance with domestic and cross-border examples, a quick reference table, and seller FAQs." }],

    reverseExampleTarget: 100
  },
  {
    slug: "en/fiverr-fee-calculator",
    htmlLang: "en",
    hreflang: "en",
    altSlug: null,
    altHreflang: null,
    hubTitle: "Fiverr Fee Calculator — 20% Commission & Net Payout",
    hubDesc: "20% commission, batch withdrawal amortization & quote solver",
    title: "Fiverr Fee Calculator: 20% Commission, Net Earnings & Payout (2026) — FeeClear",
    description: "Fiverr Fee Calculator: what you keep after the 20% commission — $80 on a $100 gig — plus buyer fees, payout fees and the quote to net your target.",
    h1: "Fiverr Fee Calculator — Net Earnings After the 20% Commission",
    subtitle: "Fiverr keeps 20% of every order — on a $100 gig you keep $80.00, and the buyer pays $109.00 including their service fee. This calculator shows your exact net earnings after the 20% commission, batch withdrawal fees ($0 PayPal / $1–$3 bank transfer via Payoneer / $3 Payoneer account), and currency conversion to your bank account.",
    config: {
      lang: "en", platform: "fiverr", sellerCountry: "US",
      saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      defaults: { salePrice: 100, itemCost: 0, fiverrWithdrawMethod: "none", fiverrOrdersPerBatch: 1, reverseTarget: 100 }
    },
    scopeItems: [
      "Applies to Fiverr freelancer orders, gig extras, custom offers, and tips (all subject to Fiverr's flat 20% seller commission; seller retains 80% in USD earnings balance).",
      "Amortizes withdrawal fees ($0 PayPal / $1–$3 Payoneer Bank Transfer / $3 Payoneer Account) across the number of orders withdrawn in a single payout batch rather than over-deducting per order.",
      "Supports Stage-2 payout currency conversion (spread % + fixed wire/FX fee) for freelancers withdrawing USD earnings into EUR, GBP, CNY, INR, or BRL bank accounts.",
      "Note: Buyer-side service fees (5.5% + small-order fee paid by the client at checkout) do not reduce your quoted gig price and are excluded from seller deductions."
    ],
    formulaText: "Fiverr Withdrawable USD = 80% × Order Price − (Batch Withdrawal Fee / Orders per Payout)  |  Quote to Net $100 (at $0 withdrawal) = $125.00 USD",
    quickTable: {
      title: "Fiverr Fees at Common Order Prices",
      headers: ["Order price", "You keep (80%)", "Buyer service fee", "Buyer pays"],
      rows: [
        ["$20", "$16.00", "$4.60", "$24.60"],
        ["$50", "$40.00", "$6.25", "$56.25"],
        ["$100", "$80.00", "$9.00", "$109.00"],
        ["$200", "$160.00", "$11.00", "$211.00"],
        ["$500", "$400.00", "$27.50", "$527.50"],
        ["$1000", "$800.00", "$55.00", "$1055.00"]
      ],
      note: "Buyer service fee = 5.5% of the order price, plus $3.50 on orders under $200; taxes excluded. Table assumes one payment — extras or tips paid separately carry their own service fee. Rates verified 2026-12-18 against the Fiverr Help Center."
    },
    extraFaqItems: [
      {
        q: "How much does Fiverr take from sellers?",
        a: "Fiverr keeps a flat 20% of every order, Gig Extra, custom offer and tip; you earn 80% of the purchase amount in your USD earnings balance. Withdrawal fees are separate and depend on the payout method."
      },
      {
        q: "What do I keep on a $100 Fiverr gig?",
        a: "You keep $80.00 and Fiverr keeps $20.00. The buyer pays $109.00 in total: the $100 gig price plus a $9.00 service fee ($5.50 + $3.50)."
      },
      {
        q: "How do I price a gig to net $100 after Fiverr fees?",
        a: "Divide your target by 0.8. To net $100 you quote $125.00 before withdrawal fees; with a $1 USD-wire bank-transfer fee spread over 5 orders, quote $125.25. The reverse solver on this page does this with your exact settings."
      },
      {
        q: "Does Fiverr take a cut of tips and Gig Extras?",
        a: "Yes. The 80% earnings rule covers the full purchase amount including Gig Extras and tips, so a $10 tip credits you $8.00."
      },
      {
        q: "What service fee does the buyer pay on Fiverr?",
        a: "Buyers pay a standard service fee of 5.5% of the purchase amount, plus $3.50 on orders under $200, added at checkout. Each payment carries its own service fee, and none of it reduces your 80% share."
      },
      {
        q: "When can I withdraw my Fiverr earnings?",
        a: "Completed-order earnings go through a clearing period before they become withdrawable; eligible sellers can skip clearing with Early Payout for a 1% fee on the clearing amount. Withdrawal fees are per withdrawal, not per order: $0 PayPal, $3 to a Payoneer account, and bank transfer via Payoneer is $1 for a USD wire or $3 in local currency. This calculator spreads whichever fee you select across one payout batch."
      }
    ],
    verifiedDateOverride: "2026-12-18",
    extraOfficialSources: [
      {
        label: "Fiverr Help Center: Paying for orders, extras, or custom offers",
        url: "https://help.fiverr.com/hc/en-us/articles/360050216133-Paying-for-orders-extras-or-custom-offers"
      },
      {
        label: "Fiverr Help Center: Setting up Payoneer as a payout method",
        verifiedDate: FIVERR_PAYOUT_REVISION_DATE,
        url: "https://help.fiverr.com/hc/en-us/articles/14257019400465-Setting-up-Payoneer-as-a-payout-method"
      }
    ],
    extraRevisionLogs: [
      {
        date: FIVERR_PAYOUT_REVISION_DATE,
        text: "Added local-currency bank transfers via Payoneer at $3 per withdrawal batch. Verified the $3 local-currency fee and $1 USD wire fee against the Fiverr Help Center. No other rates changed."
      },
      {
        date: "2026-12-18",
        text: "Retitled to Fiverr Fee Calculator, added $100 worked anchor, common-price table and Fiverr-specific FAQ; corrected the $3 withdrawal label from Revenue Card to Payoneer account (Revenue Card discontinued Dec 2022, existing cardholders only) and re-verified Fiverr rates against the Help Center on 2026-12-18. No fee values or calculation changes."
      }
    ],
    lastmod: FIVERR_PAYOUT_REVISION_DATE,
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
    title: "Gumroad Fee Calculator: 10% + 50¢ vs 30% Discover, Net Payout (2026) — FeeClear",
    description: "Gumroad Fee Calculator: on a $100 direct-link card sale, total fees are $13.70 and you keep $86.30 (10% + $0.50 plus 2.9% + $0.30). Discover sales cost a flat 30% ($30.00 fee, $70.00 kept); high-volume direct sales (≥$20k/mo) drop to $8.70 ($91.30 kept).",
    h1: "Gumroad Fee Calculator — Direct Link vs. 30% Discover",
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
    anchorText: "On a $100 direct-link card sale, Gumroad takes 10% + $0.50 and card processing adds 2.9% + $0.30 — total fees $13.70, you keep $86.30. A Discover sale costs a flat 30% ($30.00, you keep $70.00). After $20,000 in paid sales in a calendar month, new direct sales drop to 5% + $0.50 (total $8.70 on $100, you keep $91.30).",
    exampleContext: "Direct-link card vs. Discover comparison on $50: the direct-link card example below deducts $7.25 and leaves $42.75 (reverse price to net $50 via direct-link card is $58.32). On a 30% Discover sale of $50, the flat fee is $15.00 and you keep $35.00.",
    quickTable: {
      title: "Gumroad fees for common sale prices (Direct card vs. Discover)",
      headers: ["Sale price", "Direct card fee / keep (12.9% + $0.80)", "Discover fee / keep (30% all-in)"],
      rows: [
        ["$10", "$2.09 / $7.91", "$3.00 / $7.00"],
        ["$20", "$3.38 / $16.62", "$6.00 / $14.00"],
        ["$50", "$7.25 / $42.75", "$15.00 / $35.00"],
        ["$100", "$13.70 / $86.30", "$30.00 / $70.00"],
        ["$200", "$26.60 / $173.40", "$60.00 / $140.00"],
        ["$500", "$65.30 / $434.70", "$150.00 / $350.00"]
      ],
      note: "Direct-link figures assume standard card processing (2.9% + $0.30); PayPal checkout, payout, and currency conversion fees are separate. Discover's flat 30% fee includes payment processing. Verified 2026-12-29 against Gumroad pricing and help center documentation."
    },
    extraFaqItems: [
      {
        q: "How much does Gumroad take from a $100 sale?",
        a: "On a $100 direct-link card sale, total fees are $13.70 ($10.50 Gumroad fee + $3.20 card processing) and you keep $86.30. On a $100 Discover sale, the flat 30% fee is $30.00 and you keep $70.00."
      },
      {
        q: "Is Gumroad's fee just 10%?",
        a: "No. Direct-link sales charge 10% + $0.50 for Gumroad plus payment processing fees separately. With standard card processing (2.9% + $0.30), the combined direct-link card fee is 12.9% + $0.80 per sale."
      },
      {
        q: "How much do I need to charge to keep $100 after Gumroad fees?",
        a: "On a direct-link card sale, charge about $115.73 to keep $100.00 after fees (before payout or FX costs). On a 30% Discover sale, charge about $142.86 to keep $100.00."
      },
      {
        q: "When is Discover cheaper than a direct sale?",
        a: "Discover's 30% flat rate is cheaper only below about $4.68 because direct-link sales carry $0.80 in fixed fees; at $5.00, the direct-link card fee ($1.45) is already lower than Discover ($1.50). Note that Discover applies only to new customers who discover your product via Gumroad Discover — it is not a rate you can freely toggle for existing traffic."
      },
      {
        q: "How does the 5% high-volume rate work?",
        a: "Once your paid sales reach $20,000 in a calendar month, new direct-link sales automatically drop to a 5% + $0.50 Gumroad fee, with payment processing still charged separately. The counter resets on the 1st of the next month. On a $100 direct-link card sale at this tier, total fees are $8.70 and you keep $91.30."
      },
      {
        q: "Does Gumroad charge a monthly fee or handle sales tax?",
        a: "No monthly fee is charged. Gumroad acts as Merchant of Record, collecting and remitting global sales tax and VAT on eligible transactions; payout and currency conversion fees are separate from the headline fee examples above."
      },
      {
        q: "Does Gumroad deduct VAT from my earnings? What changes on February 1, 2027?",
        a: "Starting February 1, 2027 (2027-02-01), for new orders from buyers outside the US and Canada, any VAT or GST collected by Gumroad is included in your listed price and deducted from your earnings, and Gumroad calculates its fee on the amount remaining after tax. For buyers in the US and Canada, sales tax continues to be paid by the buyer on top of your listed price; orders placed before February 1, 2027 (including memberships that continue to renew) also remain under the previous rule where the buyer pays tax on top of the listed price. In Gumroad's official example of a $10 direct-link card sale to a UK buyer, you keep $7.91 at 0% VAT (when eligible for the reduced e-publication VAT setting) versus $6.46 at 20% VAT. This calculator and the quick-reference table on this page currently compute under the existing rule (tax paid on top of the listed price); a tax-inclusive listed-price option will be added in a future update.",
        links: [
          { label: "Gumroad's fees (Help Center)", url: "https://gumroad.com/help/article/66-gumroads-fees" },
          { label: "Dealing with VAT on Gumroad (Help Center)", url: "https://gumroad.com/help/article/10-dealing-with-vat" }
        ]
      }
    ],
    verifiedDateOverride: "2026-12-29",
    lastmod: "2026-12-30",
    extraRevisionLogs: [
      {
        date: "2026-12-30",
        text: "Added FAQ documenting Gumroad's VAT/GST rule change effective 2027-02-01 (including the official $10 UK $7.91 vs. $6.46 example and Help Center sources). No fee values or calculation logic changed."
      },
      {
        date: "2026-12-29",
        text: "Updated page title to target Gumroad Fee Calculator, added $100 anchor summary, Direct card vs. Discover quick-reference table, $50 Discover comparison note (and labeled $58.32 reverse check as direct-link card), and 6 Gumroad-specific FAQs. Re-verified rates on 2026-12-29; no fee values or calculation changes."
      }
    ],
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

  const sourceVerifiedDate = page.verifiedDateOverride || VERIFIED_DATE;
  const allSrcLinks = srcMeta.links.concat(page.extraOfficialSources || []);
  const srcLinks = allSrcLinks.map((l) =>
    `<li><a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a> (Verified ${esc(l.verifiedDate || sourceVerifiedDate)})</li>`
  ).join("");

  const quickTableHtml = page.quickTable ? `
        <h3>${esc(page.quickTable.title)}</h3>
        <div class="table-scroll-wrap">
          <table class="data-table">
            <thead>
              <tr>
                ${page.quickTable.headers.map((h) => `<th>${esc(h)}</th>`).join("\n                ")}
              </tr>
            </thead>
            <tbody>
              ${page.quickTable.rows.map((r) => `<tr>${r.map((cell, idx) => idx === 0 ? `<td><strong>${esc(cell)}</strong></td>` : `<td>${esc(cell)}</td>`).join("")}</tr>`).join("\n              ")}
            </tbody>
          </table>
        </div>
        <p style="font-size:0.85rem;color:var(--text-muted);margin-top:8px;">${esc(page.quickTable.note)}</p>` : "";

  const extraRevHtml = (page.extraRevisionLogs || []).map((entry) =>
    `<li><strong>${esc(entry.date)}:</strong> ${esc(entry.text)}</li>`
  ).join("\n          ");

  return `
    <article class="seo-article" id="methodology">
      <div class="seo-prose-card">
        <h2>1. Applicable Scope &amp; Coverage Boundaries</h2>
        <ul>
          ${page.scopeItems.map((item) => `<li>${esc(item)}</li>`).join("\n          ")}
        </ul>
        <h3>Verified Calculation Formula</h3>
        <div class="formula-box">${esc(page.formulaText)}</div>${quickTableHtml}
      </div>

      <div class="seo-prose-card">
        <h2>2. Step-by-Step Worked Example (Engine v${esc(Engine.RULE_VERSION)})</h2>${page.exampleContext ? `\n      <p>${esc(page.exampleContext)}</p>` : ""}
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
          ${extraRevHtml ? extraRevHtml + "\n          " : ""}<li><strong>2026-12-15 (v2.3):</strong> Added Payhip per-order fee calculator and interactive Free ($0 + 5%) vs. Plus ($29 + 2%) vs. Pro ($99 + 0%) monthly plan break-even solver ($966.67/mo and $3,500/mo thresholds).</li>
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

  // Pre-set static H1 & subtitle in the HTML core (+ page-specific extra FAQ items if configured)
  let customizedCore = calculatorCoreInner
    .replace(/<h1 id="page-heading">[\s\S]*?<\/h1>/, `<h1 id="page-heading">${esc(page.h1)}</h1>`)
    .replace(/<p id="page-subtitle">[\s\S]*?<\/p>/, `<p id="page-subtitle">${esc(page.subtitle)}</p>`);

  if (page.anchorText) {
    customizedCore = customizedCore.replace(/(<p id="page-subtitle">[\s\S]*?<\/p>)/, (_, subtitle) => `${subtitle}\n<p>${esc(page.anchorText)}</p>`);
  }
  if (page.extraFaqItems && page.extraFaqItems.length > 0) {
    const extraFaqHtml = page.extraFaqItems.map((item) => {
      const linksHtml = (item.links && item.links.length > 0)
        ? ` Official sources: ${item.links.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} ↗</a>`).join(" · ")}.`
        : "";
      return `        <div class="faq-item">
          <h3>${esc(item.q)}</h3>
          <p>${esc(item.a)}${linksHtml}</p>
        </div>`;
    }).join("\n");
    customizedCore = customizedCore.replace(
      /(<div class="seo-card" id="faq">[\s\S]*?)(      <\/div>\s*<\/section>)/,
      (_, p1, p2) => `${p1}${extraFaqHtml}\n${p2}`
    );
  }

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
const sitemapEntries = [
  { url: `${SITE_ORIGIN}/`, lastmod: "2026-12-15" },
  ...PAGES.map((p) => ({ url: `${SITE_ORIGIN}/${p.slug}/`, lastmod: p.lastmod || "2026-12-15" })),
  { url: `${SITE_ORIGIN}/privacy`, lastmod: "2026-12-15" }
];
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries.map((entry) => `  <url>\n    <loc>${esc(entry.url)}</loc>\n    <lastmod>${esc(entry.lastmod)}</lastmod>\n  </url>`).join("\n")}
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
