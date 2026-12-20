/**
 * Reproducible Verification Suite for FeeClear v2.1
 * Run with: node tests/run-verification.js
 */
"use strict";

const fs = require("fs");
const path = require("path");
const assert = require("assert");

const rootDir = path.resolve(__dirname, "..");
const Engine = require(path.join(rootDir, "fees-engine.js"));

// Load i18n.js in isolated sandbox
const vm = require("vm");
const i18nSandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(rootDir, "i18n.js"), "utf8"), i18nSandbox);
const I18N = i18nSandbox.window.FeeClearI18n;

const fixedRates = {
  USD: 1, GBP: 0.75, EUR: 0.90, CNY: 6.66, JPY: 150,
  CAD: 1.40, AUD: 1.50, SGD: 1.35, HKD: 7.80, MXN: 20, BRL: 5.80, INR: 84
};

const results = [];
function runCase(id, title, inputDesc, officialBasis, expected, fn) {
  const actual = fn();
  Object.keys(expected).forEach((k) => {
    assert.deepStrictEqual(actual[k], expected[k], `[${id}] Mismatch on ${k}: expected ${JSON.stringify(expected[k])}, got ${JSON.stringify(actual[k])}`);
  });
  results.push({ id, title, input: inputDesc, officialBasis, expected, actual, pass: true });
}

// TC-01: Etsy US $100 Offsite Ads Cap Reverse
runCase(
  "TC-01",
  "Etsy US 15% Offsite Ads ($100 Cap) Reverse Target $1,000",
  "US Etsy, USD->USD->USD, Cost $0, Ship $0, 15% Offsite Ads, Target Profit $1,000",
  "etsy.com/legal/fees: $0.20 listing + 6.5% tx + 3%+$0.25 payment + 15% Offsite Ads capped at $100 USD",
  { recommendedSalePrice: 1215.97, totalPlatformFees: 215.97, estimatedOrderProfitPayout: 1000.00 },
  () => {
    const p = { platform: "etsy", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", etsyOffsiteTier: "15", usdRates: fixedRates };
    const r = Engine.solveTargetPrice(p, 1000, "profit_payout");
    return {
      recommendedSalePrice: r.recommendedSalePrice,
      totalPlatformFees: r.verifiedResult.totalPlatformFees,
      estimatedOrderProfitPayout: r.verifiedResult.estimatedOrderProfitPayout
    };
  }
);

// TC-02: Stripe US 3-Stage Split
runCase(
  "TC-02",
  "Stripe US 3-Stage Split (Balance vs. Bank Payout vs. Order Profit)",
  "US Stripe, $100 USD sale -> USD balance -> EUR bank (1 USD=0.90 EUR), 2.5% Stage-2 FX spread, $20 USD COGS",
  "stripe.com/pricing (US): 2.9%+$0.30 = $3.20 -> $96.80 USD balance; Stage-2 -2.5% (-$2.42) * 0.90 = €84.94 bank payout; -€18 COGS = €66.94 profit",
  { balanceAfterPlatformFees: 96.80, estimatedBankPayout: 84.94, estimatedOrderProfitPayout: 66.94 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "stripe", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "EUR",
      salePrice: 100, itemCost: 20, payoutFxMode: "spread_fee", externalFxSpreadPct: 2.5, usdRates: fixedRates
    });
    return {
      balanceAfterPlatformFees: r.balanceAfterPlatformFees,
      estimatedBankPayout: r.estimatedBankPayout,
      estimatedOrderProfitPayout: r.estimatedOrderProfitPayout
    };
  }
);

// TC-03: Stripe US Stage-1 Platform FX (+1.0%) Without Stage-2 Double Counting
runCase(
  "TC-03",
  "Stripe US Stage-1 Platform FX (EUR Sale -> USD Settlement & Payout)",
  "US Stripe, €100 EUR sale -> USD settlement -> USD bank (1 USD=0.90 EUR), externalFxSpreadPct=2.5% ignored since settle==payout",
  "stripe.com/pricing (US): 2.9% (€2.90) + $0.30 (€0.27) = €3.17 + 1.0% Stripe FX (€1.00) = €4.17; €95.83 / 0.90 = $106.48 USD bank payout, 0 external FX",
  { totalPlatformFeesInSale: 4.17, externalFxSpreadLossInSettle: 0, estimatedBankPayout: 106.48 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "stripe", sellerCountry: "US", saleCurrency: "EUR", settlementCurrency: "USD", payoutCurrency: "USD",
      salePrice: 100, itemCost: 0, externalFxSpreadPct: 2.5, usdRates: fixedRates
    });
    return {
      totalPlatformFeesInSale: r.totalPlatformFeesInSale,
      externalFxSpreadLossInSettle: r.externalFxSpreadLossInSettle,
      estimatedBankPayout: r.estimatedBankPayout
    };
  }
);

// TC-04: Etsy UK Official Schedule
runCase(
  "TC-04",
  "Etsy UK Official Schedule (£30 Item + £5 Shipping)",
  "UK Etsy, £30 + £5 ship = £35 GBP, Cost £13.50, 1 USD=0.75 GBP",
  "etsy.com/uk/legal/fees & etsy-payments: $0.20 (£0.15) + 6.5% (£2.28) + 4%+£0.20 (£1.60) + 0.48% UK Reg (£0.17) = £4.20",
  { totalPlatformFees: 4.20, balanceAfterPlatformFees: 30.80, estimatedBankPayout: 30.80, estimatedOrderProfitPayout: 17.30 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "etsy", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP",
      salePrice: 30, shippingCharged: 5, itemCost: 10, shippingCost: 3.50, usdRates: fixedRates
    });
    return {
      totalPlatformFees: r.totalPlatformFees,
      balanceAfterPlatformFees: r.balanceAfterPlatformFees,
      estimatedBankPayout: r.estimatedBankPayout,
      estimatedOrderProfitPayout: r.estimatedOrderProfitPayout
    };
  }
);

// TC-05: Etsy US Buyer Sales Tax Base
runCase(
  "TC-05",
  "Etsy US Buyer Sales Tax Base ($55 Subtotal + $4 Buyer Tax)",
  "US Etsy, $50 item + $5 ship + $4 buyer sales tax",
  "etsy.com/legal/fees: $0.20 listing + 6.5% tx on $55 ($3.58) + 3%+$0.25 payment on $59 ($2.02) = $5.80",
  { totalPlatformFees: 5.80, balanceAfterPlatformFees: 49.20 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "etsy", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      salePrice: 50, shippingCharged: 5, buyerTaxCollected: 4, usdRates: fixedRates
    });
    return { totalPlatformFees: r.totalPlatformFees, balanceAfterPlatformFees: r.balanceAfterPlatformFees };
  }
);

// TC-06: PayPal US EUR Official Fixed Fee (€0.39)
runCase(
  "TC-06",
  "PayPal US Commercial Checkout Receiving EUR (€0.39 Fixed Fee)",
  "US PayPal, €100 EUR received & held in EUR",
  "paypal.com/us/business/paypal-business-fees: 3.49% + €0.39 EUR fixed = €3.88",
  { totalPlatformFees: 3.88, balanceAfterPlatformFees: 96.12 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "paypal", sellerCountry: "US", saleCurrency: "EUR", settlementCurrency: "EUR", payoutCurrency: "EUR",
      salePrice: 100, paypalUsMethod: "checkout", usdRates: fixedRates
    });
    return { totalPlatformFees: r.totalPlatformFees, balanceAfterPlatformFees: r.balanceAfterPlatformFees };
  }
);

// TC-07: PayPal UK Cross-Border ROW (+1.99%)
runCase(
  "TC-07",
  "PayPal UK Commercial + Rest-of-World Buyer (+1.99%)",
  "UK PayPal, £100 GBP from ROW buyer",
  "paypal.com/uk/webapps/mpp/merchant-fees: 2.90% + 1.99% + £0.30 = £5.19",
  { totalPlatformFees: 5.19, balanceAfterPlatformFees: 94.81 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "paypal", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP",
      salePrice: 100, paypalUkMethod: "commercial", paypalUkCrossBorder: "row", usdRates: fixedRates
    });
    return { totalPlatformFees: r.totalPlatformFees, balanceAfterPlatformFees: r.balanceAfterPlatformFees };
  }
);

// TC-08: Corrected Stripe UK 4 Official Card Tiers (stripe.com/gb/pricing)
runCase(
  "TC-08",
  "Stripe UK All 4 Official Card Tiers (£100 GBP)",
  "UK Stripe £100 GBP: Std (1.5%), Premium UK (2.8%), EEA (2.5%), Non-EEA Intl (3.15%) + £0.20",
  "stripe.com/gb/pricing (verified 2026-11-27): Std £1.70 (net £98.30); Prem £3.00 (net £97.00); EEA £2.70 (net £97.30); Intl £3.35 (net £96.65)",
  { stdFee: 1.70, stdNet: 98.30, premFee: 3.00, premNet: 97.00, eeaFee: 2.70, eeaNet: 97.30, intlFee: 3.35, intlNet: 96.65 },
  () => {
    const mk = (t) => Engine.evaluateOrder({ platform: "stripe", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP", salePrice: 100, stripeUkCardTier: t, usdRates: fixedRates });
    const s = mk("domestic_std"), p = mk("domestic_prem"), e = mk("eea"), i = mk("intl");
    return {
      stdFee: s.totalPlatformFees, stdNet: s.balanceAfterPlatformFees,
      premFee: p.totalPlatformFees, premNet: p.balanceAfterPlatformFees,
      eeaFee: e.totalPlatformFees, eeaNet: e.balanceAfterPlatformFees,
      intlFee: i.totalPlatformFees, intlNet: i.balanceAfterPlatformFees
    };
  }
);

// TC-09: PayPal US Selectable FX Rules (3.00% vs 4.00% vs Custom — No hardcoded 3.5%)
runCase(
  "TC-09",
  "PayPal US Selectable Currency Conversion Tiers (3.0% / 4.0% / Custom)",
  "US PayPal receiving €100 EUR -> settling into USD (1 USD=0.90 EUR)",
  "paypal.com/us/business/paypal-business-fees: €100 - €3.88 tx = €96.12; 3% FX = €2.88, 4% FX = €3.84, Custom 2.5% = €2.40",
  { fx3Fee: 2.88, fx4Fee: 3.84, fxCustomFee: 2.40 },
  () => {
    const mk = (rule, cust) => Engine.evaluateOrder({
      platform: "paypal", sellerCountry: "US", saleCurrency: "EUR", settlementCurrency: "USD", payoutCurrency: "USD",
      salePrice: 100, paypalUsMethod: "checkout", paypalUsFxRule: rule, paypalCustomFxPct: cust, usdRates: fixedRates
    });
    const r3 = mk("balance_3", 3.5), r4 = mk("tx_4", 3.5), rc = mk("custom", 2.5);
    return {
      fx3Fee: r3.feeLines.find(x => x.code === "paypal_fx").amount,
      fx4Fee: r4.feeLines.find(x => x.code === "paypal_fx").amount,
      fxCustomFee: rc.feeLines.find(x => x.code === "paypal_fx").amount
    };
  }
);

// TC-10: Codex Reproduction — Fiverr Cross-Currency Payout Fixed FX Fee (€5) Applied
runCase(
  "TC-10",
  "Fiverr $100 USD -> EUR Bank Payout with 1.5% Spread + €5 Fixed FX Fee",
  "Fiverr $100 USD sale -> $80 USD Fiverr balance -> EUR bank (1 USD=0.90 EUR), 1.5% spread + €5 fixed FX fee",
  "Codex Audit Case 1-③: ($80 - $1.20) * 0.90 - €5.00 = €70.92 - €5.00 = €65.92",
  { balanceAfterPlatformFees: 80.00, externalFxSpreadLossInSettle: 1.20, externalFxFixedInPayout: 5.00, estimatedBankPayout: 65.92 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "fiverr", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "EUR",
      salePrice: 100, fiverrWithdrawMethod: "none", payoutFxMode: "spread_fee",
      externalFxSpreadPct: 1.5, externalFxFixedFeePayout: 5, usdRates: fixedRates
    });
    return {
      balanceAfterPlatformFees: r.balanceAfterPlatformFees,
      externalFxSpreadLossInSettle: r.externalFxSpreadLossInSettle,
      externalFxFixedInPayout: r.externalFxFixedInPayout,
      estimatedBankPayout: r.estimatedBankPayout
    };
  }
);

// TC-11: Codex Round-2 Patch — Stripe Minimum Charge ($0.50 USD): Math Break-Even ($0.31) vs Executable Min ($0.50) & Max Safe Discount (99.50%)
runCase(
  "TC-11",
  "Stripe US Official $0.50 Minimum Charge: Math Break-Even ($0.31) vs Executable ($0.50) & Max Discount (99.50%)",
  "Stripe US, $100 USD sale, $0 item cost, $0 shipping (USD settlement)",
  "docs.stripe.com/currencies: USD min charge is $0.50; math break-even is $0.31, executable min sale price is $0.50, max executable discount on $100 is 99.50%",
  {
    mathBreakEvenPrice: 0.31,
    executableMinPrice: 0.50,
    breakEvenPrice: 0.50,
    minChargeFloorApplied: true,
    maxDiscountPct: 99.50,
    belowMinAt049: true,
    belowMinAt050: false,
    reverseForZeroTarget: 0.50
  },
  () => {
    const base = { platform: "stripe", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 100, itemCost: 0, usdRates: fixedRates };
    const dm = Engine.computeDecisionMetrics(base);
    const check049 = Engine.evaluateOrder(Object.assign({}, base, { salePrice: 0.49 }));
    const check050 = Engine.evaluateOrder(Object.assign({}, base, { salePrice: 0.50 }));
    const revZero = Engine.solveTargetPrice(base, 0.05, "profit_payout");
    return {
      mathBreakEvenPrice: dm.mathBreakEvenPrice,
      executableMinPrice: dm.executableMinPrice,
      breakEvenPrice: dm.breakEvenPrice,
      minChargeFloorApplied: dm.minChargeFloorApplied,
      maxDiscountPct: dm.maxDiscountPct,
      belowMinAt049: check049.belowProcessorMinCharge,
      belowMinAt050: check050.belowProcessorMinCharge,
      reverseForZeroTarget: revZero.recommendedSalePrice
    };
  }
);

// TC-13: Stripe Settlement-Currency Minimums Across GBP (£0.30), JPY (¥50), HKD (HK$4.00)
runCase(
  "TC-13",
  "Stripe Minimum Charge by Settlement Currency (GBP £0.30, JPY ¥50, HKD HK$4.00)",
  "Stripe zero-cost minimum executable sale price in GBP, JPY, and HKD settlements",
  "docs.stripe.com/currencies#minimum-and-maximum-charge-amounts: GBP £0.30, JPY ¥50, HKD HK$4.00",
  { gbpExecMin: 0.30, jpyExecMin: 50, hkdExecMin: 4.00 },
  () => {
    const gbp = Engine.computeDecisionMetrics({ platform: "stripe", sellerCountry: "GB", saleCurrency: "GBP", settlementCurrency: "GBP", payoutCurrency: "GBP", salePrice: 10, itemCost: 0, usdRates: fixedRates });
    const jpy = Engine.computeDecisionMetrics({ platform: "stripe", sellerCountry: "US", saleCurrency: "JPY", settlementCurrency: "JPY", payoutCurrency: "JPY", salePrice: 1000, itemCost: 0, usdRates: fixedRates });
    const hkd = Engine.computeDecisionMetrics({ platform: "stripe", sellerCountry: "US", saleCurrency: "HKD", settlementCurrency: "HKD", payoutCurrency: "HKD", salePrice: 100, itemCost: 0, usdRates: fixedRates });
    return {
      gbpExecMin: gbp.executableMinPrice,
      jpyExecMin: jpy.executableMinPrice,
      hkdExecMin: hkd.executableMinPrice
    };
  }
);

// TC-12: True Two-Stage FX Pipeline (GBP Sale -> USD Platform Balance -> CNY Bank Payout)
runCase(
  "TC-12",
  "Two-Stage FX Pipeline (GBP Listing -> USD Etsy Account -> CNY Bank)",
  "US Etsy shop listing £75 GBP (=$100 USD) -> USD Etsy account (2.5% Etsy FX) -> CNY bank (1% spread + ¥10 fixed)",
  "£75 rev; fees in GBP: £0.15 list + £4.88 tx + £2.44 pay + £1.88 Etsy 2.5% FX = £9.35 -> £65.65 GBP = $87.53 USD balance; Stage-2 -1% (-$0.88) * 6.66 - ¥10 = ¥567.09 CNY",
  { stage1NeedsFx: true, stage2NeedsFx: true, balanceAfterPlatformFees: 87.53, estimatedBankPayout: 567.09 },
  () => {
    const r = Engine.evaluateOrder({
      platform: "etsy", sellerCountry: "US", saleCurrency: "GBP", settlementCurrency: "USD", payoutCurrency: "CNY",
      salePrice: 75, shippingCharged: 0, itemCost: 0, payoutFxMode: "spread_fee",
      externalFxSpreadPct: 1.0, externalFxFixedFeePayout: 10, usdRates: fixedRates
    });
    return {
      stage1NeedsFx: r.stage1NeedsFx,
      stage2NeedsFx: r.stage2NeedsFx,
      balanceAfterPlatformFees: r.balanceAfterPlatformFees,
      estimatedBankPayout: r.estimatedBankPayout
    };
  }
);

// TC-14: Payhip Per-Order Fees (Free/Plus/Pro + Stripe US) & Monthly Plan Break-Even Thresholds ($966.67 / $3,500)
runCase(
  "TC-14",
  "Payhip Per-Order Fees & Free/Plus/Pro Monthly Break-Even Solver",
  "$50 USD Payhip order (+ US Stripe 2.9% + $0.30) across Free (5%), Plus (2%), Pro (0%) + Plan Break-Even checks",
  "payhip.com/pricing: $50 Free = $2.50+$1.75=$4.25 -> $45.75; Plus = $1.00+$1.75=$2.75 -> $47.25; Pro = $1.75 -> $48.25; Break-even Free/Plus = $966.67/mo, Plus/Pro = $3,500/mo",
  {
    freePayout: 45.75,
    plusPayout: 47.25,
    proPayout: 48.25,
    recAt500: "free",
    recAt96667: "plus",
    recAt1500: "plus",
    savingsAt1500: 16.00,
    recAt3500: "pro",
    savingsAt5000: 151.00
  },
  () => {
    const base = { platform: "payhip", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD", salePrice: 50, itemCost: 0, payhipProcessor: "stripe_us", usdRates: fixedRates };
    const rFree = Engine.evaluateOrder(Object.assign({}, base, { payhipPlan: "free" }));
    const rPlus = Engine.evaluateOrder(Object.assign({}, base, { payhipPlan: "plus" }));
    const rPro = Engine.evaluateOrder(Object.assign({}, base, { payhipPlan: "pro" }));
    const p500 = Engine.comparePayhipPlans(500);
    const p966 = Engine.comparePayhipPlans(966.67);
    const p1500 = Engine.comparePayhipPlans(1500);
    const p3500 = Engine.comparePayhipPlans(3500);
    const p5000 = Engine.comparePayhipPlans(5000);
    return {
      freePayout: rFree.estimatedBankPayout,
      plusPayout: rPlus.estimatedBankPayout,
      proPayout: rPro.estimatedBankPayout,
      recAt500: p500.recommendedPlan,
      recAt96667: p966.recommendedPlan,
      recAt1500: p1500.recommendedPlan,
      savingsAt1500: p1500.savingsVsFreeUsd,
      recAt3500: p3500.recommendedPlan,
      savingsAt5000: p5000.savingsVsFreeUsd
    };
  }
);

// TC-15: Fiverr local-currency bank transfers charge $3 once per withdrawal.
runCase(
  "TC-15",
  "Fiverr local-currency bank transfer via Payoneer",
  "$100 order, 1 or 5 orders per withdrawal, $100 net target with 5 orders",
  "https://help.fiverr.com/hc/en-us/articles/14257019400465 — $3 per local-currency bank transfer, deducted before payout FX",
  {
    singlePayout: 77.00, feePerOrder: 0.60, batchedPayout: 79.40,
    recommendedSalePrice: 125.75, verifiedNet: 100.00, singlePayoutCny: 512.82
  },
  () => {
    const single = {
      platform: "fiverr", sellerCountry: "US", saleCurrency: "USD", settlementCurrency: "USD", payoutCurrency: "USD",
      salePrice: 100, fiverrWithdrawMethod: "bank_payoneer_local", fiverrOrdersPerBatch: 1, usdRates: fixedRates
    };
    const batch = { ...single, fiverrOrdersPerBatch: 5 };
    const batched = Engine.evaluateOrder(batch);
    const reverse = Engine.solveTargetPrice(batch, 100, "profit_payout");
    return {
      singlePayout: Engine.evaluateOrder(single).estimatedBankPayout,
      feePerOrder: batched.withdrawalFeeInSettle,
      batchedPayout: batched.estimatedBankPayout,
      recommendedSalePrice: reverse.recommendedSalePrice,
      verifiedNet: reverse.verifiedResult.estimatedOrderProfitPayout,
      singlePayoutCny: Engine.evaluateOrder({ ...single, payoutCurrency: "CNY", externalFxSpreadPct: 0 }).estimatedBankPayout
    };
  }
);

// Security & Version Validation Checks
{
  const xssAttempt = {
    v: Engine.RULE_VERSION,
    p: "etsy",
    c: "US",
    sc: "USD",
    stc: "USD",
    pc: "USD",
    evilTop: "<script>alert(1)</script>",
    d: {
      salePrice: "45\"><img src=x onerror=alert(1)>",
      etsyAutoRenewQty: "1\"><b id=inj>bad</b>",
      etsyOffsiteTier: "<svg onload=alert(1)>",
      injectedProp: "malicious"
    }
  };
  const vRes = Engine.validateSharePayload(xssAttempt, () => ({ salePrice: 45, etsyAutoRenewQty: 1, etsyOffsiteTier: "none" }));
  assert.strictEqual(vRes.ok, true);
  assert.strictEqual(vRes.platformState.etsyAutoRenewQty, 1, "Inj string in qty must clamp/fallback to integer 1");
  assert.strictEqual(vRes.platformState.etsyOffsiteTier, "none", "Invalid enum must fallback to 'none'");
  assert.strictEqual(Object.prototype.hasOwnProperty.call(vRes.platformState, "injectedProp"), false, "Unknown properties must not be merged");

  const badVer = Engine.validateSharePayload({ v: "99.99-unsupported", p: "etsy" }, () => ({}));
  assert.strictEqual(badVer.ok, false);
  assert.strictEqual(badVer.reason, "unsupported_version");

  const legacyVer = Engine.validateSharePayload({ v: "2026.11.27-v2", p: "stripe" }, () => ({}));
  assert.strictEqual(legacyVer.ok, true);
  assert.strictEqual(legacyVer.versionStatus, "legacy_warning");

  // Old Fiverr share links retain their method and fee, including the legacy Payoneer Account value.
  for (const [method, fee] of [["none", 0], ["bank_payoneer", 1], ["bank_payoneer_local", 3], ["revenue_card", 3]]) {
    const share = Engine.validateSharePayload({
      v: Engine.RULE_VERSION, p: "fiverr", d: { salePrice: 100, fiverrWithdrawMethod: method, fiverrOrdersPerBatch: 1 }
    });
    assert.strictEqual(share.platformState.fiverrWithdrawMethod, method);
    assert.strictEqual(Engine.evaluateOrder({ platform: share.platform, ...share.platformState }).withdrawalFeeInSettle, fee);
  }

  // Static check: app.js must contain zero .innerHTML assignments
  const appJsSrc = fs.readFileSync(path.join(rootDir, "app.js"), "utf8");
  assert.strictEqual(appJsSrc.includes(".innerHTML"), false, "app.js must not use .innerHTML");
}

// Multilingual 100% Key Parity Check (Zero Missing Keys, Zero English Fallback)
const enKeys = Object.keys(I18N.en).sort();
const enOptKeys = Object.keys(I18N.en.opts).sort();
const i18nAudit = {};
Engine.ALLOWED_ENUMS.lang.forEach((lang) => {
  const dict = I18N[lang];
  assert(dict, `Missing language: ${lang}`);
  const keys = Object.keys(dict).sort();
  assert.deepStrictEqual(keys, enKeys, `Top-level keys mismatch in language '${lang}'`);
  const optKeys = Object.keys(dict.opts).sort();
  assert.deepStrictEqual(optKeys, enOptKeys, `opts keys mismatch in language '${lang}'`);
  keys.forEach((k) => {
    if (k !== "opts") assert(typeof dict[k] === "string" && dict[k].length > 0, `Empty key ${lang}.${k}`);
  });
  optKeys.forEach((ok) => {
    assert(typeof dict.opts[ok] === "string" && dict.opts[ok].length > 0, `Empty opt key ${lang}.opts.${ok}`);
  });
  if (lang !== "en") {
    assert.notStrictEqual(dict.shipCharged, I18N.en.shipCharged, `${lang}.shipCharged was not translated`);
    assert.notStrictEqual(dict.faq1A, I18N.en.faq1A, `${lang}.faq1A was not translated`);
    assert.notStrictEqual(dict.savedEmpty, I18N.en.savedEmpty, `${lang}.savedEmpty was not translated`);
  }
  i18nAudit[lang] = { topKeys: keys.length, optKeys: optKeys.length, complete: true };
});

// 200-Case Monotonic Forward-Reverse Roundtrip Check
let roundtripPass = 0;
const plats = Engine.ALLOWED_ENUMS.platform;
const countries = ["US", "GB", "CUSTOM"];
const currs = ["USD", "GBP", "EUR", "JPY", "CNY"];
for (let i = 0; i < 200; i++) {
  const p = plats[i % plats.length];
  const c = countries[i % countries.length];
  const sc = currs[i % currs.length];
  const stc = Engine.getDefaultSettlementCurrency(p, c, sc);
  const pc = currs[(i + 2) % currs.length];
  const target = (sc === "JPY" || pc === "JPY") ? (i + 1) * 500 : (i + 1) * 7.5;
  const params = {
    platform: p, sellerCountry: c, saleCurrency: sc, settlementCurrency: stc, payoutCurrency: pc,
    shippingCharged: p === "etsy" ? (sc === "JPY" ? 500 : 5) : 0,
    itemCost: sc === "JPY" ? 800 : 8,
    etsyOffsiteTier: i % 3 === 0 ? "15" : (i % 3 === 1 ? "12" : "none"),
    externalFxSpreadPct: 1.5,
    externalFxFixedFeePayout: pc === "JPY" ? 200 : 2,
    usdRates: fixedRates
  };
  const solved = Engine.solveTargetPrice(params, target, "profit_payout");
  if (solved.feasible && solved.verifiedResult.orderRevenue > 0 && solved.verifiedResult.estimatedOrderProfitPayout >= target - 1e-6) {
    roundtripPass++;
  }
}
assert.strictEqual(roundtripPass, 200, "All 200 reverse-forward roundtrips must pass");

// Phase 2 SEO Landing Pages & Static Deployment Asset Audit
const expectedSlugs = [
  "en-us/etsy-fee-calculator",
  "en-gb/etsy-fee-calculator",
  "en-us/stripe-fee-calculator",
  "en-gb/stripe-fee-calculator",
  "en-us/paypal-fee-calculator",
  "en-gb/paypal-fee-calculator",
  "en/fiverr-fee-calculator",
  "en/gumroad-fee-calculator",
  "en/payhip-fee-calculator"
];
const seenTitles = new Set();
const seenDescs = new Set();
const seenCanonicals = new Set();
const sitemapContent = fs.readFileSync(path.join(rootDir, "sitemap.xml"), "utf8");
assert(fs.existsSync(path.join(rootDir, "404.html")), "404.html must exist");
assert(fs.existsSync(path.join(rootDir, "robots.txt")), "robots.txt must exist");
assert(fs.existsSync(path.join(rootDir, "_headers")), "_headers must exist");

const seoPagesAudit = expectedSlugs.map((slug) => {
  const filePath = path.join(rootDir, ...slug.split("/"), "index.html");
  assert(fs.existsSync(filePath), `Missing SEO page: ${slug}`);
  const html = fs.readFileSync(filePath, "utf8");
  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
  const canonMatch = html.match(/<link rel="canonical" href="([^"]+)"/);
  assert(titleMatch && titleMatch[1].length > 20, `Invalid title on ${slug}`);
  assert(descMatch && descMatch[1].length > 50, `Invalid meta description on ${slug}`);
  assert(canonMatch && canonMatch[1].endsWith(`/${slug}/`), `Self-referencing canonical mismatch on ${slug}`);
  assert(!seenTitles.has(titleMatch[1]), `Duplicate <title> on ${slug}`);
  assert(!seenDescs.has(descMatch[1]), `Duplicate <meta description> on ${slug}`);
  assert(!seenCanonicals.has(canonMatch[1]), `Duplicate canonical on ${slug}`);
  seenTitles.add(titleMatch[1]);
  seenDescs.add(descMatch[1]);
  seenCanonicals.add(canonMatch[1]);
  assert(html.includes("Step-by-Step Worked Example"), `Missing worked example section on ${slug}`);
  assert(html.includes(`"pageSlug":"${slug}"`), `Missing pageSlug in FEECLEAR_PAGE_CONFIG on ${slug}`);
  assert(sitemapContent.includes(`/${slug}/`), `Sitemap missing ${slug}`);
  return { slug, title: titleMatch[1], canonical: canonMatch[1] };
});

// Regression Check 1: Per-page workspace persistence in app.js (must NOT skip restoreWorkspaceFromStorage when pageCfg exists)
{
  const appJsSrc = fs.readFileSync(path.join(rootDir, "app.js"), "utf8");
  assert(appJsSrc.includes("function getWorkspaceStorageKey()"), "app.js must define getWorkspaceStorageKey()");
  assert(!appJsSrc.includes("!restoredFromHash && !pageCfg"), "app.js must not block workspace restore on SEO landing pages");
}

// Regression Check 2: Isolated Custom Domain Rebuild Consistency (Root canonical + og:url + all 8 pages + hreflang + sitemap + robots)
{
  const os = require("os");
  const childProcess = require("child_process");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "feeclear-domain-test-"));
  const testOrigin = "https://verified-custom-domain.example";
  try {
    fs.cpSync(rootDir, tmpDir, { recursive: true });
    childProcess.execFileSync(
      process.execPath,
      [path.join(tmpDir, "scripts", "build-seo-pages.js"), `--site-origin=${testOrigin}`],
      { cwd: tmpDir, stdio: "pipe" }
    );

    const rebuiltRoot = fs.readFileSync(path.join(tmpDir, "index.html"), "utf8");
    assert(rebuiltRoot.includes(`<link rel="canonical" href="${testOrigin}/" />`), "Root index.html canonical did not update to custom domain");
    assert(rebuiltRoot.includes(`<meta property="og:url" content="${testOrigin}/" />`), "Root index.html og:url did not update to custom domain");
    assert(!rebuiltRoot.includes("feeclear.pages.dev"), "Root index.html still contains old default domain");

    const rebuiltSitemap = fs.readFileSync(path.join(tmpDir, "sitemap.xml"), "utf8");
    const rebuiltRobots = fs.readFileSync(path.join(tmpDir, "robots.txt"), "utf8");
    assert(rebuiltSitemap.includes(`<loc>${testOrigin}/</loc>`), "Rebuilt sitemap missing custom root URL");
    assert(!rebuiltSitemap.includes("feeclear.pages.dev"), "Rebuilt sitemap still contains old default domain");
    assert(rebuiltRobots.includes(`Sitemap: ${testOrigin}/sitemap.xml`), "Rebuilt robots.txt missing custom sitemap URL");
    assert(!rebuiltRobots.includes("feeclear.pages.dev"), "Rebuilt robots.txt still contains old default domain");

    expectedSlugs.forEach((slug) => {
      const pHtml = fs.readFileSync(path.join(tmpDir, ...slug.split("/"), "index.html"), "utf8");
      assert(pHtml.includes(`<link rel="canonical" href="${testOrigin}/${slug}/" />`), `Rebuilt ${slug} canonical mismatch`);
      assert(pHtml.includes(`<meta property="og:url" content="${testOrigin}/${slug}/" />`), `Rebuilt ${slug} og:url mismatch`);
      assert(!pHtml.includes("feeclear.pages.dev"), `Rebuilt ${slug} still contains old default domain`);
    });
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const summary = {
  ruleVersion: Engine.RULE_VERSION,
  executedAt: new Date().toISOString(),
  securityChecksPassed: true,
  zeroInnerHtmlInAppJs: true,
  perPagePersistenceRegressionPassed: true,
  customDomainRebuildRegressionPassed: true,
  i18nLanguagesVerified: i18nAudit,
  seoPagesVerifiedCount: seoPagesAudit.length,
  seoPagesAudit,
  roundtripTotal: 200,
  roundtripPass,
  cases: results
};

const outPath = path.join(rootDir, "verification-evidence.json");
fs.writeFileSync(outPath, JSON.stringify(summary, null, 2));
console.log(`ALL CHECKS PASSED: ${results.length} official/edge cases, ${seoPagesAudit.length} SEO landing pages, security suite, 7 complete languages, and ${roundtripPass}/200 roundtrips.`);
