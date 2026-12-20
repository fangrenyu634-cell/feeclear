/**
 * FeeClear Calculation, Two-Stage FX & Schema Validation Engine (v2.1.0)
 * Official Rule Verification Date: 2026-11-27
 * Pure static client-side / Node-compatible UMD module.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.FeeClearEngine = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const RULE_VERSION = "2026.12.15-v2.3";
  const LEGACY_COMPAT_VERSIONS = ["2026.11.27-v2", "2026.11.27-v2.1", "2026.11.27-v2.2"];

  // Official Payhip Plans (https://payhip.com/pricing — Verified 2026-12-15)
  const PAYHIP_PLANS = {
    free: { monthlyUsd: 0, txRate: 0.05 },
    plus: { monthlyUsd: 29, txRate: 0.02 },
    pro: { monthlyUsd: 99, txRate: 0.00 }
  };

  // Official Stripe Minimum Charge Amounts by Settlement Currency (https://docs.stripe.com/currencies#minimum-and-maximum-charge-amounts)
  const STRIPE_MIN_CHARGE_BY_SETTLEMENT = {
    USD: 0.50,
    GBP: 0.30,
    EUR: 0.50,
    CAD: 0.50,
    AUD: 0.50,
    JPY: 50,
    HKD: 4.00,
    SGD: 0.50,
    MXN: 10.00,
    BRL: 0.50,
    INR: 0.50
  };

  const CURRENCIES = {
    USD: { symbol: "$", decimals: 2, step: 0.01, quick: [15, 35, 75, 150, 500], fallbackUsdRate: 1 },
    GBP: { symbol: "£", decimals: 2, step: 0.01, quick: [15, 35, 75, 150, 500], fallbackUsdRate: 0.762 },
    EUR: { symbol: "€", decimals: 2, step: 0.01, quick: [15, 35, 75, 150, 500], fallbackUsdRate: 0.912 },
    CNY: { symbol: "¥", decimals: 2, step: 0.01, quick: [99, 199, 499, 999, 2999], fallbackUsdRate: 6.66 },
    CAD: { symbol: "C$", decimals: 2, step: 0.01, quick: [20, 50, 100, 200, 500], fallbackUsdRate: 1.39 },
    AUD: { symbol: "A$", decimals: 2, step: 0.01, quick: [20, 50, 100, 200, 500], fallbackUsdRate: 1.52 },
    JPY: { symbol: "¥", decimals: 0, step: 1, quick: [2000, 5000, 10000, 25000, 50000], fallbackUsdRate: 159.4 },
    SGD: { symbol: "S$", decimals: 2, step: 0.01, quick: [20, 50, 100, 200, 500], fallbackUsdRate: 1.34 },
    HKD: { symbol: "HK$", decimals: 2, step: 0.01, quick: [100, 250, 500, 1000, 3000], fallbackUsdRate: 7.78 },
    MXN: { symbol: "Mex$", decimals: 2, step: 0.01, quick: [300, 700, 1500, 3000, 8000], fallbackUsdRate: 20.3 },
    BRL: { symbol: "R$", decimals: 2, step: 0.01, quick: [80, 200, 400, 800, 2500], fallbackUsdRate: 5.75 },
    INR: { symbol: "₹", decimals: 2, step: 0.01, quick: [1000, 2500, 5000, 12000, 40000], fallbackUsdRate: 84.5 }
  };

  const ALLOWED_ENUMS = {
    platform: ["etsy", "fiverr", "stripe", "paypal", "gumroad", "payhip"],
    sellerCountry: ["US", "GB", "CUSTOM"],
    currency: Object.keys(CURRENCIES),
    payoutFxMode: ["spread_fee", "custom_rate"],
    etsyOffsiteTier: ["none", "15", "12"],
    fiverrWithdrawMethod: ["none", "bank_payoneer", "bank_payoneer_local", "revenue_card"],
    stripeUkCardTier: ["domestic_std", "domestic_prem", "eea", "intl"],
    paypalUsMethod: ["checkout", "standard_card"],
    paypalUsFxRule: ["balance_3", "tx_4", "custom"],
    paypalUkMethod: ["commercial", "guest_card"],
    paypalUkCrossBorder: ["domestic", "eea", "row"],
    paypalUkFxRule: ["official_3", "custom"],
    gumroadMode: ["direct_stripe", "direct_paypal", "discover"],
    payhipPlan: ["free", "plus", "pro"],
    payhipProcessor: ["stripe_us", "paypal_us", "stripe_uk", "paypal_uk", "none"],
    reverseMode: ["profit_payout", "bank_payout", "margin_pct"],
    lang: ["zh", "en", "de", "es", "fr", "ja", "pt"]
  };

  // Official PayPal Commercial Transaction Fixed Fees by Received Currency (Verified 2026-11-27)
  const PAYPAL_FIXED_BY_CURRENCY = {
    US: { USD: 0.49, EUR: 0.39, GBP: 0.39, CAD: 0.59, AUD: 0.59, JPY: 49, SGD: 0.69, HKD: 3.79, MXN: 9.00, BRL: 2.90 },
    GB: { GBP: 0.30, USD: 0.30, EUR: 0.35, CAD: 0.30, AUD: 0.30, JPY: 40, SGD: 0.50, HKD: 2.35, MXN: 4.00, BRL: 0.60 }
  };

  const OFFICIAL_SOURCES = {
    etsy: {
      US: {
        verifiedDate: "2026-11-27",
        scope: "US Etsy Payments shop (USD payment account)",
        links: [
          { label: "Etsy Fees Policy", url: "https://www.etsy.com/legal/fees/" },
          { label: "Etsy Payments Policy", url: "https://www.etsy.com/legal/etsy-payments/" }
        ]
      },
      GB: {
        verifiedDate: "2026-11-27",
        scope: "UK Etsy Payments shop (GBP payment account, 4% + £0.20, 0.48% UK Regulatory Fee)",
        links: [
          { label: "Etsy UK Fees Policy", url: "https://www.etsy.com/uk/legal/fees/" },
          { label: "Etsy UK Payments Policy", url: "https://www.etsy.com/uk/legal/etsy-payments/" }
        ]
      }
    },
    fiverr: {
      US: {
        verifiedDate: "2026-11-27",
        scope: "Fiverr Marketplace Seller (20% commission, USD earnings balance)",
        links: [
          { label: "Fiverr Earnings Policy", url: "https://help.fiverr.com/hc/en-us/articles/9234443621137-Your-earnings-page" },
          { label: "Fiverr Withdrawal Methods", url: "https://help.fiverr.com/hc/en-us/articles/360010530058-Withdrawing-your-earnings-managing-payout-methods" }
        ]
      },
      GB: {
        verifiedDate: "2026-11-27",
        scope: "Fiverr Marketplace Seller (20% commission, USD earnings balance)",
        links: [
          { label: "Fiverr Earnings Policy", url: "https://help.fiverr.com/hc/en-us/articles/9234443621137-Your-earnings-page" },
          { label: "Fiverr Withdrawal Methods", url: "https://help.fiverr.com/hc/en-us/articles/360010530058-Withdrawing-your-earnings-managing-payout-methods" }
        ]
      }
    },
    stripe: {
      US: {
        verifiedDate: "2026-11-27",
        scope: "Stripe US Standard Online Cards (2.9% + $0.30, +1.5% Intl, +1.0% FX)",
        links: [{ label: "Stripe US Pricing", url: "https://stripe.com/pricing?locale=en-US" }]
      },
      GB: {
        verifiedDate: "2026-11-27",
        scope: "Stripe UK Cards: 1.5% Std, 2.8% Premium UK, 2.5% EEA, 3.15% Intl + £0.20 (+2.0% FX)",
        links: [{ label: "Stripe UK Pricing", url: "https://stripe.com/gb/pricing" }]
      }
    },
    paypal: {
      US: {
        verifiedDate: "2026-11-27",
        scope: "PayPal US Commercial Fees (3.49% Checkout / 2.99% Card + currency fixed; 3.0% / 4.0% / quoted FX)",
        links: [{ label: "PayPal US Business Fees", url: "https://www.paypal.com/us/business/paypal-business-fees" }]
      },
      GB: {
        verifiedDate: "2026-11-27",
        scope: "PayPal UK Business Fees (2.90% Commercial / 1.20% Guest + fixed; +1.29% EEA / +1.99% ROW)",
        links: [{ label: "PayPal UK Merchant Fees", url: "https://www.paypal.com/uk/webapps/mpp/merchant-fees" }]
      }
    },
    gumroad: {
      US: {
        verifiedDate: "2026-11-27",
        scope: "Gumroad Direct (10% + $0.50 or 5% ≥$20k/mo + processor) & Discover (30%)",
        links: [{ label: "Gumroad Official Fees", url: "https://gumroad.com/help/article/66-gumroads-fees" }]
      },
      GB: {
        verifiedDate: "2026-11-27",
        scope: "Gumroad Direct & Discover (USD account settlement)",
        links: [{ label: "Gumroad Official Fees", url: "https://gumroad.com/help/article/66-gumroads-fees" }]
      }
    },
    payhip: {
      US: {
        verifiedDate: "2026-12-15",
        scope: "Payhip Free ($0/mo + 5%), Plus ($29/mo + 2%), Pro ($99/mo + 0%); Stripe/PayPal fees charged separately",
        links: [{ label: "Payhip Official Pricing", url: "https://payhip.com/pricing" }]
      },
      GB: {
        verifiedDate: "2026-12-15",
        scope: "Payhip Free ($0/mo + 5%), Plus ($29/mo + 2%), Pro ($99/mo + 0%); Stripe UK / PayPal UK fees charged separately",
        links: [{ label: "Payhip Official Pricing", url: "https://payhip.com/pricing" }]
      }
    }
  };

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function clampInt(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, Math.floor(n)));
  }

  function validEnum(val, list, fallback) {
    return list.indexOf(val) !== -1 ? val : fallback;
  }

  function getDecimals(curr) {
    return (CURRENCIES[curr] && typeof CURRENCIES[curr].decimals === "number")
      ? CURRENCIES[curr].decimals
      : 2;
  }

  function roundMoney(amount, curr) {
    const dec = getDecimals(curr);
    const factor = Math.pow(10, dec);
    return Math.round((amount + Number.EPSILON) * factor) / factor;
  }

  function ceilMoney(amount, curr) {
    const dec = getDecimals(curr);
    const factor = Math.pow(10, dec);
    return Math.ceil((amount - 1e-9) * factor) / factor;
  }

  function convertByUsdMap(amount, fromCurr, toCurr, usdRates) {
    if (fromCurr === toCurr) return amount;
    const rFrom = (usdRates && usdRates[fromCurr]) || (CURRENCIES[fromCurr] && CURRENCIES[fromCurr].fallbackUsdRate) || 1;
    const rTo = (usdRates && usdRates[toCurr]) || (CURRENCIES[toCurr] && CURRENCIES[toCurr].fallbackUsdRate) || 1;
    return amount * (rTo / rFrom);
  }

  function getMidRate(fromCurr, toCurr, usdRates) {
    if (fromCurr === toCurr) return 1;
    return convertByUsdMap(1, fromCurr, toCurr, usdRates);
  }

  /**
   * Default platform settlement currency for a given platform & sellerCountry.
   */
  function getDefaultSettlementCurrency(platform, sellerCountry, saleCurrency) {
    if (platform === "fiverr" || platform === "gumroad") return "USD";
    if (sellerCountry === "GB") return "GBP";
    if (sellerCountry === "US") return "USD";
    return saleCurrency || "USD";
  }

  /**
   * Strict per-field schema sanitizer for platform state (blocks injection & arbitrary property pollution).
   */
  function sanitizePlatformState(platform, raw, defaults) {
    const base = Object.assign({}, defaults);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;

    base.salePrice = clampNum(raw.salePrice, 0, 1e9, base.salePrice);
    base.shippingCharged = clampNum(raw.shippingCharged, 0, 1e8, base.shippingCharged);
    base.buyerTaxCollected = clampNum(raw.buyerTaxCollected, 0, 1e8, base.buyerTaxCollected);
    base.discountPct = clampNum(raw.discountPct, 0, 99.99, base.discountPct);
    base.itemCost = clampNum(raw.itemCost, 0, 1e9, base.itemCost);
    base.shippingCost = clampNum(raw.shippingCost, 0, 1e8, base.shippingCost);
    base.adAcquisitionCost = clampNum(raw.adAcquisitionCost, 0, 1e8, base.adAcquisitionCost);
    base.costInPayoutCurrency = Boolean(raw.costInPayoutCurrency);
    base.stage1CustomSpreadPct = clampNum(raw.stage1CustomSpreadPct, 0, 30, base.stage1CustomSpreadPct ?? 2.0);

    base.etsyOffsiteTier = validEnum(raw.etsyOffsiteTier, ALLOWED_ENUMS.etsyOffsiteTier, base.etsyOffsiteTier || "none");
    base.etsyAutoRenewQty = clampInt(raw.etsyAutoRenewQty, 1, 9999, base.etsyAutoRenewQty || 1);
    base.etsyUkVatOnFees = Boolean(raw.etsyUkVatOnFees);

    base.fiverrWithdrawMethod = validEnum(raw.fiverrWithdrawMethod, ALLOWED_ENUMS.fiverrWithdrawMethod, base.fiverrWithdrawMethod || "none");
    base.fiverrOrdersPerBatch = clampInt(raw.fiverrOrdersPerBatch, 1, 9999, base.fiverrOrdersPerBatch || 1);

    base.stripeUsIntlCard = Boolean(raw.stripeUsIntlCard);
    base.stripeUkCardTier = validEnum(raw.stripeUkCardTier, ALLOWED_ENUMS.stripeUkCardTier, base.stripeUkCardTier || "domestic_std");

    base.paypalUsMethod = validEnum(raw.paypalUsMethod, ALLOWED_ENUMS.paypalUsMethod, base.paypalUsMethod || "checkout");
    base.paypalUsIntl = Boolean(raw.paypalUsIntl);
    base.paypalUsFxRule = validEnum(raw.paypalUsFxRule, ALLOWED_ENUMS.paypalUsFxRule, base.paypalUsFxRule || "balance_3");
    base.paypalUkMethod = validEnum(raw.paypalUkMethod, ALLOWED_ENUMS.paypalUkMethod, base.paypalUkMethod || "commercial");
    base.paypalUkCrossBorder = validEnum(raw.paypalUkCrossBorder, ALLOWED_ENUMS.paypalUkCrossBorder, base.paypalUkCrossBorder || "domestic");
    base.paypalUkFxRule = validEnum(raw.paypalUkFxRule, ALLOWED_ENUMS.paypalUkFxRule, base.paypalUkFxRule || "official_3");
    base.paypalCustomFxPct = clampNum(raw.paypalCustomFxPct, 0, 25, base.paypalCustomFxPct ?? 3.5);
    base.paypalCustomFixed = (raw.paypalCustomFixed !== "" && raw.paypalCustomFixed !== null && raw.paypalCustomFixed !== undefined && Number.isFinite(Number(raw.paypalCustomFixed)))
      ? clampNum(raw.paypalCustomFixed, 0, 1e6, 0)
      : "";

    base.gumroadMode = validEnum(raw.gumroadMode, ALLOWED_ENUMS.gumroadMode, base.gumroadMode || "direct_stripe");
    base.gumroadHighVolume = Boolean(raw.gumroadHighVolume);

    base.payhipPlan = validEnum(raw.payhipPlan, ALLOWED_ENUMS.payhipPlan, base.payhipPlan || "free");
    base.payhipProcessor = validEnum(raw.payhipProcessor, ALLOWED_ENUMS.payhipProcessor, base.payhipProcessor || "stripe_us");
    base.payhipMonthlySales = clampNum(raw.payhipMonthlySales, 0, 1e9, base.payhipMonthlySales ?? 1200);

    base.customPlatformPct = clampNum(raw.customPlatformPct, 0, 95, base.customPlatformPct ?? 10);
    base.customPlatformFixed = clampNum(raw.customPlatformFixed, 0, 1e6, base.customPlatformFixed ?? 0.30);
    base.customPaymentPct = clampNum(raw.customPaymentPct, 0, 95, base.customPaymentPct ?? 2.9);
    base.customPaymentFixed = clampNum(raw.customPaymentFixed, 0, 1e6, base.customPaymentFixed ?? 0.30);
    base.customRegulatoryPct = clampNum(raw.customRegulatoryPct, 0, 50, base.customRegulatoryPct ?? 0);
    base.customFeeCap = clampNum(raw.customFeeCap, 0, 1e9, base.customFeeCap ?? 0);

    base.reverseMode = validEnum(raw.reverseMode, ALLOWED_ENUMS.reverseMode, base.reverseMode || "profit_payout");
    base.reverseTarget = clampNum(raw.reverseTarget, 0, 1e9, base.reverseTarget ?? 100);

    return base;
  }

  /**
   * Validates incoming decoded share link object, checking ruleVersion compatibility & sanitizing every field.
   */
  function validateSharePayload(decoded, defaultFactory) {
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded)) {
      return { ok: false, reason: "malformed_payload" };
    }
    if (typeof decoded.v !== "string") {
      return { ok: false, reason: "missing_version" };
    }
    let versionStatus = "exact";
    if (decoded.v !== RULE_VERSION) {
      if (LEGACY_COMPAT_VERSIONS.indexOf(decoded.v) !== -1) {
        versionStatus = "legacy_warning";
      } else {
        return { ok: false, reason: "unsupported_version", incomingVersion: String(decoded.v).slice(0, 32) };
      }
    }

    const platform = validEnum(decoded.p, ALLOWED_ENUMS.platform, null);
    if (!platform) {
      return { ok: false, reason: "invalid_platform" };
    }

    const sellerCountry = validEnum(decoded.c, ALLOWED_ENUMS.sellerCountry, "US");
    const saleCurrency = validEnum(decoded.sc, ALLOWED_ENUMS.currency, "USD");
    const payoutCurrency = validEnum(decoded.pc, ALLOWED_ENUMS.currency, "USD");
    const defaultSettle = getDefaultSettlementCurrency(platform, sellerCountry, saleCurrency);
    const settlementCurrency = validEnum(decoded.stc, ALLOWED_ENUMS.currency, defaultSettle);
    const payoutFxMode = validEnum(decoded.pfm || (decoded.fm === "custom_rate" ? "custom_rate" : "spread_fee"), ALLOWED_ENUMS.payoutFxMode, "spread_fee");
    const lang = validEnum(decoded.l, ALLOWED_ENUMS.lang, null);

    const sanitizedPlatformState = sanitizePlatformState(
      platform,
      decoded.d,
      defaultFactory ? defaultFactory(platform) : {}
    );

    // Validate complete FX rate map if embedded
    let validRates = null;
    if (decoded.fx && decoded.fx.r && typeof decoded.fx.r === "object" && !Array.isArray(decoded.fx.r)) {
      const candidate = { USD: 1 };
      let allOk = true;
      const codes = ALLOWED_ENUMS.currency;
      for (let i = 0; i < codes.length; i++) {
        const c = codes[i];
        if (c === "USD") continue;
        const v = Number(decoded.fx.r[c]);
        if (!Number.isFinite(v) || v <= 0 || v > 1e7) {
          allOk = false;
          break;
        }
        candidate[c] = v;
      }
      if (allOk) validRates = candidate;
    }

    return {
      ok: true,
      versionStatus,
      incomingVersion: decoded.v,
      lang,
      platform,
      sellerCountry,
      saleCurrency,
      settlementCurrency,
      payoutCurrency,
      payoutFxMode,
      externalFxSpreadPct: clampNum(decoded.es, 0, 30, 1.5),
      externalFxFixedFeePayout: clampNum(decoded.ef, 0, 1e6, 0),
      customExecutedRate: clampNum(decoded.cr, 0.000001, 1e7, 1),
      platformState: sanitizedPlatformState,
      fxSnapshot: validRates ? {
        usdRates: validRates,
        source: typeof decoded.fx.src === "string" ? decoded.fx.src.slice(0, 40) : "Shared Snapshot",
        rateDate: typeof decoded.fx.dt === "string" ? decoded.fx.dt.slice(0, 16) : ""
      } : null
    };
  }

  function getDynamicBadge(params) {
    const p = params.platform;
    const c = params.sellerCountry;
    if (c === "CUSTOM") {
      const cp = clampNum(params.customPlatformPct, 0, 95, 0);
      const pp = clampNum(params.customPaymentPct, 0, 95, 0);
      const cf = clampNum(params.customPlatformFixed, 0, 1e6, 0) + clampNum(params.customPaymentFixed, 0, 1e6, 0);
      return `Custom: ${(cp + pp).toFixed(2)}% + ${cf}`;
    }
    if (p === "etsy") {
      const base = c === "GB" ? "UK: 6.5% + 4% + £0.20 + 0.48% Reg" : "US: 6.5% + 3% + $0.25 + $0.20";
      if (params.etsyOffsiteTier === "15") return base + " + 15% Ads";
      if (params.etsyOffsiteTier === "12") return base + " + 12% Ads";
      return base;
    }
    if (p === "fiverr") return "20% Commission";
    if (p === "stripe") {
      if (c === "GB") {
        // Verified against stripe.com/gb/pricing (2026-11-27): 1.5% Std, 2.8% Premium UK, 2.5% EEA, 3.15% Non-EEA Intl
        const tierMap = { domestic_std: "1.5%", domestic_prem: "2.8%", eea: "2.5%", intl: "3.15%" };
        const pct = tierMap[params.stripeUkCardTier || "domestic_std"] || "1.5%";
        return `UK: ${pct} + £0.20`;
      }
      const intl = params.stripeUsIntlCard ? 1.5 : 0;
      return `US: ${(2.9 + intl).toFixed(1)}% + $0.30`;
    }
    if (p === "paypal") {
      if (c === "GB") {
        const base = params.paypalUkMethod === "guest_card" ? 1.2 : 2.9;
        const xb = params.paypalUkCrossBorder === "eea" ? 1.29 : (params.paypalUkCrossBorder === "row" ? 1.99 : 0);
        return `UK: ${(base + xb).toFixed(2)}% + Fixed`;
      }
      const base = params.paypalUsMethod === "standard_card" ? 2.99 : 3.49;
      const xb = params.paypalUsIntl ? 1.50 : 0;
      return `US: ${(base + xb).toFixed(2)}% + Fixed`;
    }
    if (p === "gumroad") {
      if (params.gumroadMode === "discover") return "Discover: 30% All-In";
      const gPct = params.gumroadHighVolume ? "5%" : "10%";
      return `Direct: ${gPct} + $0.50 + Proc`;
    }
    if (p === "payhip") {
      const planMap = { free: "Free (5%)", plus: "Plus ($29/mo + 2%)", pro: "Pro ($99/mo + 0%)" };
      const procMap = { stripe_us: "+ Stripe US", paypal_us: "+ PayPal US", stripe_uk: "+ Stripe UK", paypal_uk: "+ PayPal UK", none: "(Payhip Only)" };
      return `${planMap[params.payhipPlan || "free"] || "Free (5%)"} ${procMap[params.payhipProcessor || "stripe_us"] || ""}`.trim();
    }
    return "";
  }

  /**
   * Unified Forward Evaluator supporting Two-Stage Currency Settlement:
   *   Sale Currency (buyer pays)
   *     --> [Stage 1: Platform Fees & Platform Settlement FX] -->
   *   Settlement Currency (platform balance currency: balanceAfterPlatformFees)
   *     --> [Stage 2: Withdrawal Fee & Payout FX (spread+fixed OR custom_rate)] -->
   *   Payout Currency (bank deposit: estimatedBankPayout)
   *     --> [Stage 3: Deduct Separately Paid Operating Costs] -->
   *   Estimated Order Profit (estimatedOrderProfitPayout)
   */
  function evaluateOrder(rawParams) {
    const platform = validEnum(rawParams && rawParams.platform, ALLOWED_ENUMS.platform, "etsy");
    const sellerCountry = validEnum(rawParams && rawParams.sellerCountry, ALLOWED_ENUMS.sellerCountry, "US");
    const saleCurr = validEnum(rawParams && rawParams.saleCurrency, ALLOWED_ENUMS.currency, "USD");
    const payoutCurr = validEnum(rawParams && rawParams.payoutCurrency, ALLOWED_ENUMS.currency, "USD");

    // Backwards-compatible mapping if legacy caller passes fxMode without settlementCurrency
    let defaultSettle = getDefaultSettlementCurrency(platform, sellerCountry, saleCurr);
    if (rawParams && !rawParams.settlementCurrency && rawParams.fxMode) {
      if (rawParams.fxMode === "external_fx" || rawParams.fxMode === "custom_rate") {
        defaultSettle = saleCurr;
      } else if (rawParams.fxMode === "platform_fx" && saleCurr !== payoutCurr) {
        defaultSettle = (platform === "fiverr" || platform === "gumroad") ? saleCurr : payoutCurr;
      }
    }
    const settleCurr = validEnum(rawParams && rawParams.settlementCurrency, ALLOWED_ENUMS.currency, defaultSettle);

    let payoutFxMode = validEnum(rawParams && rawParams.payoutFxMode, ALLOWED_ENUMS.payoutFxMode, "spread_fee");
    if (rawParams && rawParams.fxMode === "custom_rate") payoutFxMode = "custom_rate";

    const params = Object.assign({
      salePrice: 0,
      discountPct: 0,
      shippingCharged: 0,
      buyerTaxCollected: 0,
      itemCost: 0,
      shippingCost: 0,
      adAcquisitionCost: 0,
      costInPayoutCurrency: false,

      etsyOffsiteTier: "none",
      etsyAutoRenewQty: 1,
      etsyUkVatOnFees: false,

      fiverrWithdrawMethod: "none",
      fiverrOrdersPerBatch: 1,

      stripeUsIntlCard: false,
      stripeUkCardTier: "domestic_std",

      paypalUsMethod: "checkout",
      paypalUsIntl: false,
      paypalUsFxRule: "balance_3", // "balance_3" (3.0%) | "tx_4" (4.0%) | "custom"
      paypalUkMethod: "commercial",
      paypalUkCrossBorder: "domestic",
      paypalUkFxRule: "official_3", // "official_3" (3.0%) | "custom"
      paypalCustomFxPct: 3.5,
      paypalCustomFixed: "",

      gumroadMode: "direct_stripe",
      gumroadHighVolume: false,

      payhipPlan: "free",
      payhipProcessor: "stripe_us",
      payhipMonthlySales: 1200,

      stage1CustomSpreadPct: 2.0, // Used when saleCurr != settleCurr on Custom / unverified platform conversion
      externalFxSpreadPct: 1.5,
      externalFxFixedFeePayout: 0,
      customExecutedRate: null,

      customPlatformPct: 10,
      customPlatformFixed: 0.30,
      customPaymentPct: 2.9,
      customPaymentFixed: 0.30,
      customRegulatoryPct: 0,
      customFeeCap: 0,
      usdRates: null
    }, rawParams, {
      platform,
      sellerCountry,
      saleCurrency: saleCurr,
      settlementCurrency: settleCurr,
      payoutCurrency: payoutCurr,
      payoutFxMode
    });

    const usdRates = params.usdRates || {};
    const warnings = [];

    const rawSalePrice = clampNum(params.salePrice, 0, 1e12, 0);
    const discountPct = clampNum(params.discountPct, 0, 99.99, 0);
    const discountedItemTotal = rawSalePrice * (1 - discountPct / 100);
    const shipCharged = clampNum(params.shippingCharged, 0, 1e12, 0);
    const buyerTax = clampNum(params.buyerTaxCollected, 0, 1e12, 0);

    const orderRevenue = roundMoney(discountedItemTotal + shipCharged, saleCurr);

    const feeLines = [];
    const stage1NeedsFx = saleCurr !== settleCurr;
    const stage2NeedsFx = settleCurr !== payoutCurr;
    if (stage1NeedsFx && stage2NeedsFx) {
      warnings.push("two_stage_fx_active");
    }

    // --- STAGE 1: PLATFORM & PAYMENT FEES (Computed in saleCurr, then settled into settleCurr) ---
    if (orderRevenue > 0) {
      if (sellerCountry === "CUSTOM") {
        const pPct = clampNum(params.customPlatformPct, 0, 95, 0) / 100;
        const pFix = clampNum(params.customPlatformFixed, 0, 1e9, 0);
        const payPct = clampNum(params.customPaymentPct, 0, 95, 0) / 100;
        const payFix = clampNum(params.customPaymentFixed, 0, 1e9, 0);
        const regPct = clampNum(params.customRegulatoryPct, 0, 50, 0) / 100;
        const cap = clampNum(params.customFeeCap, 0, 1e12, 0);

        let platFee = orderRevenue * pPct + pFix;
        if (cap > 0) platFee = Math.min(cap, platFee);
        const payFee = (orderRevenue + buyerTax) * payPct + payFix;
        const regFee = orderRevenue * regPct;

        if (platFee > 0) feeLines.push({ code: "custom_platform", labelKey: "customPlatFee", detail: `${(pPct * 100).toFixed(2)}% + ${pFix}${cap > 0 ? " (capped)" : ""}`, amount: roundMoney(platFee, saleCurr) });
        if (payFee > 0) feeLines.push({ code: "custom_payment", labelKey: "payProcFee", detail: `${(payPct * 100).toFixed(2)}% + ${payFix}`, amount: roundMoney(payFee, saleCurr) });
        if (regFee > 0) feeLines.push({ code: "custom_reg", labelKey: "regOpFee", detail: `${(regPct * 100).toFixed(2)}%`, amount: roundMoney(regFee, saleCurr) });

        if (stage1NeedsFx) {
          const s1Pct = clampNum(params.stage1CustomSpreadPct, 0, 30, 0) / 100;
          if (s1Pct > 0) {
            feeLines.push({ code: "custom_s1_fx", labelKey: "platformFxFee", detail: `${saleCurr}→${settleCurr} ${(s1Pct * 100).toFixed(2)}%`, amount: roundMoney(orderRevenue * s1Pct, saleCurr) });
          }
        }
      } else if (platform === "etsy") {
        const isUK = sellerCountry === "GB";
        const listingCount = clampInt(params.etsyAutoRenewQty, 1, 9999, 1);
        const listingInSale = convertByUsdMap(0.20 * listingCount, "USD", saleCurr, usdRates);
        const txFee = orderRevenue * 0.065;

        const payBase = orderRevenue + buyerTax;
        const payPct = isUK ? 0.04 : 0.03;
        const payFixedNative = isUK
          ? convertByUsdMap(0.20, "GBP", saleCurr, usdRates)
          : convertByUsdMap(0.25, "USD", saleCurr, usdRates);
        const payFee = payBase * payPct + payFixedNative;

        feeLines.push({ code: "etsy_listing", labelKey: "listingFee", detail: `${listingCount} × $0.20 USD`, amount: roundMoney(listingInSale, saleCurr) });
        feeLines.push({ code: "etsy_tx", labelKey: "txFee", detail: "6.5%", amount: roundMoney(txFee, saleCurr) });
        feeLines.push({ code: "etsy_payment", labelKey: "payProcFee", detail: isUK ? "4.0% + £0.20" : "3.0% + $0.25", amount: roundMoney(payFee, saleCurr) });

        if (isUK) {
          const regFee = orderRevenue * 0.0048;
          feeLines.push({ code: "etsy_uk_reg", labelKey: "regOpFee", detail: "UK 0.48%", amount: roundMoney(regFee, saleCurr) });
        }

        if (params.etsyOffsiteTier === "15" || params.etsyOffsiteTier === "12") {
          const adsPct = params.etsyOffsiteTier === "15" ? 0.15 : 0.12;
          const capInSale = convertByUsdMap(100, "USD", saleCurr, usdRates);
          const rawAds = orderRevenue * adsPct;
          const cappedAds = Math.min(capInSale, rawAds);
          const isCapped = rawAds > capInSale + 1e-6;
          feeLines.push({ code: "etsy_offsite_ads", labelKey: "offsiteAds", detail: `${Math.round(adsPct * 100)}%${isCapped ? " ($100 cap)" : ""}`, amount: roundMoney(cappedAds, saleCurr) });
        }

        // Etsy 2.5% listing-to-payment-account conversion when saleCurr != settleCurr
        if (stage1NeedsFx) {
          const etsyFx = orderRevenue * 0.025;
          feeLines.push({ code: "etsy_fx", labelKey: "platformFxFee", detail: `Etsy 2.5% (${saleCurr}→${settleCurr})`, amount: roundMoney(etsyFx, saleCurr) });
        }

        if (isUK && params.etsyUkVatOnFees) {
          const subtotalFees = feeLines.reduce(function (s, f) { return s + f.amount; }, 0);
          feeLines.push({ code: "etsy_uk_vat_fees", labelKey: "vatOnFees", detail: "UK 20% VAT on fees", amount: roundMoney(subtotalFees * 0.20, saleCurr) });
        }
      } else if (platform === "fiverr") {
        const comm = orderRevenue * 0.20;
        feeLines.push({ code: "fiverr_comm", labelKey: "txFee", detail: "20%", amount: roundMoney(comm, saleCurr) });
        if (stage1NeedsFx) {
          warnings.push("unverified_stage1_buyer_fx");
          const s1Pct = clampNum(params.stage1CustomSpreadPct, 0, 30, 0) / 100;
          if (s1Pct > 0) {
            feeLines.push({ code: "fiverr_s1_fx", labelKey: "platformFxFee", detail: `${saleCurr}→${settleCurr} ${(s1Pct * 100).toFixed(2)}% (Assumed)`, amount: roundMoney((orderRevenue - roundMoney(comm, saleCurr)) * s1Pct, saleCurr) });
          }
        }
      } else if (platform === "stripe") {
        const isUK = sellerCountry === "GB";
        let pct = 0.029;
        let fixedInSale = convertByUsdMap(0.30, "USD", saleCurr, usdRates);
        let detail = "2.9% + $0.30";

        if (isUK) {
          // Verified against stripe.com/gb/pricing (2026-11-27):
          // Standard UK: 1.5% + £0.20 | Premium UK: 2.8% + £0.20 | EEA: 2.5% + £0.20 | Non-EEA Intl: 3.15% + £0.20
          const tierRates = { domestic_std: 0.015, domestic_prem: 0.028, eea: 0.025, intl: 0.0315 };
          pct = tierRates[params.stripeUkCardTier] || 0.015;
          fixedInSale = convertByUsdMap(0.20, "GBP", saleCurr, usdRates);
          detail = `${(pct * 100).toFixed(2)}% + £0.20`;
        } else if (params.stripeUsIntlCard) {
          pct += 0.015;
          detail = "4.4% + $0.30 (Intl Card)";
        }

        const baseStripeFee = (orderRevenue + buyerTax) * pct + fixedInSale;
        feeLines.push({ code: "stripe_card", labelKey: "payProcFee", detail: detail, amount: roundMoney(baseStripeFee, saleCurr) });

        if (stage1NeedsFx) {
          const sFxPct = isUK ? 0.02 : 0.01;
          const sFxFee = (orderRevenue + buyerTax) * sFxPct;
          feeLines.push({ code: "stripe_fx", labelKey: "platformFxFee", detail: `Stripe +${(sFxPct * 100).toFixed(1)}% (${saleCurr}→${settleCurr})`, amount: roundMoney(sFxFee, saleCurr) });
        }
      } else if (platform === "paypal") {
        const countryKey = sellerCountry === "GB" ? "GB" : "US";
        const table = PAYPAL_FIXED_BY_CURRENCY[countryKey] || PAYPAL_FIXED_BY_CURRENCY.US;
        let fixedFeeInSale = 0;

        if (Object.prototype.hasOwnProperty.call(table, saleCurr)) {
          fixedFeeInSale = table[saleCurr];
        } else if (params.paypalCustomFixed !== "" && params.paypalCustomFixed !== null && Number.isFinite(Number(params.paypalCustomFixed))) {
          fixedFeeInSale = Math.max(0, Number(params.paypalCustomFixed));
        } else {
          const fallbackBaseCurr = countryKey === "GB" ? "GBP" : "USD";
          const fallbackBaseAmt = countryKey === "GB" ? 0.30 : 0.49;
          fixedFeeInSale = convertByUsdMap(fallbackBaseAmt, fallbackBaseCurr, saleCurr, usdRates);
          warnings.push("paypal_currency_not_in_standard_table");
        }

        let pct = 0;
        if (countryKey === "GB") {
          pct = params.paypalUkMethod === "guest_card" ? 0.012 : 0.029;
          if (params.paypalUkCrossBorder === "eea") pct += 0.0129;
          if (params.paypalUkCrossBorder === "row") pct += 0.0199;
        } else {
          pct = params.paypalUsMethod === "standard_card" ? 0.0299 : 0.0349;
          if (params.paypalUsIntl) pct += 0.015;
        }

        const ppFee = (orderRevenue + buyerTax) * pct + fixedFeeInSale;
        const roundedPpFee = roundMoney(ppFee, saleCurr);
        feeLines.push({ code: "paypal_tx", labelKey: "payProcFee", detail: `${(pct * 100).toFixed(2)}% + ${roundMoney(fixedFeeInSale, saleCurr)} ${saleCurr}`, amount: roundedPpFee });

        if (stage1NeedsFx) {
          // Explicit PayPal FX rule selection — NO hardcoded universal 3.5% assumption!
          let ppFxPct = 0.03;
          let fxTag = "3.0% Official Tier";
          if (countryKey === "US") {
            if (params.paypalUsFxRule === "tx_4") {
              ppFxPct = 0.04;
              fxTag = "4.0% Official Tier";
            } else if (params.paypalUsFxRule === "custom") {
              ppFxPct = clampNum(params.paypalCustomFxPct, 0, 25, 3.5) / 100;
              fxTag = `${(ppFxPct * 100).toFixed(2)}% User Assumed`;
            } else {
              ppFxPct = 0.03;
              fxTag = "3.0% Balance Conversion";
            }
          } else {
            if (params.paypalUkFxRule === "custom") {
              ppFxPct = clampNum(params.paypalCustomFxPct, 0, 25, 3.0) / 100;
              fxTag = `${(ppFxPct * 100).toFixed(2)}% User Assumed`;
            } else {
              ppFxPct = 0.03;
              fxTag = "3.0% UK Conversion";
            }
          }
          const afterTx = Math.max(0, orderRevenue - roundedPpFee);
          feeLines.push({ code: "paypal_fx", labelKey: "platformFxFee", detail: `PayPal ${fxTag} (${saleCurr}→${settleCurr})`, amount: roundMoney(afterTx * ppFxPct, saleCurr) });
        }
      } else if (platform === "gumroad") {
        if (params.gumroadMode === "discover") {
          feeLines.push({ code: "gumroad_discover", labelKey: "txFee", detail: "Discover 30% (incl. processing)", amount: roundMoney(orderRevenue * 0.30, saleCurr) });
        } else {
          const gPct = params.gumroadHighVolume ? 0.05 : 0.10;
          const gFixed = convertByUsdMap(0.50, "USD", saleCurr, usdRates);
          const isPayPalProc = params.gumroadMode === "direct_paypal";
          const procPct = isPayPalProc ? 0.0349 : 0.029;
          const procFixed = convertByUsdMap(isPayPalProc ? 0.49 : 0.30, "USD", saleCurr, usdRates);

          feeLines.push({ code: "gumroad_platform", labelKey: "txFee", detail: `${Math.round(gPct * 100)}% + $0.50 USD`, amount: roundMoney(orderRevenue * gPct + gFixed, saleCurr) });
          feeLines.push({ code: "gumroad_processor", labelKey: "payProcFee", detail: isPayPalProc ? "PayPal 3.49% + $0.49" : "Card 2.9% + $0.30", amount: roundMoney(orderRevenue * procPct + procFixed, saleCurr) });
        }
        if (stage1NeedsFx) {
          warnings.push("unverified_stage1_buyer_fx");
          const s1Pct = clampNum(params.stage1CustomSpreadPct, 0, 30, 0) / 100;
          if (s1Pct > 0) {
            const curFees = feeLines.reduce(function (s, i) { return s + i.amount; }, 0);
            feeLines.push({ code: "gumroad_s1_fx", labelKey: "platformFxFee", detail: `${saleCurr}→${settleCurr} ${(s1Pct * 100).toFixed(2)}% (Assumed)`, amount: roundMoney(Math.max(0, orderRevenue - curFees) * s1Pct, saleCurr) });
          }
        }
      } else if (platform === "payhip") {
        const planKey = validEnum(params.payhipPlan, ALLOWED_ENUMS.payhipPlan, "free");
        const planSpec = PAYHIP_PLANS[planKey] || PAYHIP_PLANS.free;
        const planLabelMap = { free: "Free 5%", plus: "Plus 2%", pro: "Pro 0%" };
        if (planSpec.txRate > 0) {
          feeLines.push({
            code: "payhip_tx",
            labelKey: "txFee",
            detail: `Payhip ${planLabelMap[planKey]}`,
            amount: roundMoney(orderRevenue * planSpec.txRate, saleCurr)
          });
        }
        const procKey = validEnum(params.payhipProcessor, ALLOWED_ENUMS.payhipProcessor, "stripe_us");
        if (procKey !== "none") {
          const procSpecs = {
            stripe_us: { pct: 0.029, fixed: 0.30, fixedCurr: "USD", label: "Stripe US 2.9% + $0.30" },
            paypal_us: { pct: 0.0349, fixed: 0.49, fixedCurr: "USD", label: "PayPal US 3.49% + $0.49" },
            stripe_uk: { pct: 0.015, fixed: 0.20, fixedCurr: "GBP", label: "Stripe UK 1.5% + £0.20" },
            paypal_uk: { pct: 0.029, fixed: 0.30, fixedCurr: "GBP", label: "PayPal UK 2.90% + £0.30" }
          };
          const ps = procSpecs[procKey] || procSpecs.stripe_us;
          const procFixedInSale = convertByUsdMap(ps.fixed, ps.fixedCurr, saleCurr, usdRates);
          const procAmt = (orderRevenue + buyerTax) * ps.pct + procFixedInSale;
          feeLines.push({
            code: "payhip_processor",
            labelKey: "payProcFee",
            detail: ps.label,
            amount: roundMoney(procAmt, saleCurr)
          });
        }
        if (stage1NeedsFx) {
          warnings.push("unverified_stage1_buyer_fx");
          const s1Pct = clampNum(params.stage1CustomSpreadPct, 0, 30, 0) / 100;
          if (s1Pct > 0) {
            const curFees = feeLines.reduce(function (s, i) { return s + i.amount; }, 0);
            feeLines.push({ code: "payhip_s1_fx", labelKey: "platformFxFee", detail: `${saleCurr}→${settleCurr} ${(s1Pct * 100).toFixed(2)}% (Assumed)`, amount: roundMoney(Math.max(0, orderRevenue - curFees) * s1Pct, saleCurr) });
          }
        }
      }
    }

    const totalPlatformFeesInSale = roundMoney(feeLines.reduce(function (s, i) { return s + i.amount; }, 0), saleCurr);
    const balanceAfterPlatformFeesInSale = roundMoney(orderRevenue - totalPlatformFeesInSale, saleCurr);

    const stage1MidRate = getMidRate(saleCurr, settleCurr, usdRates);
    const balanceAfterPlatformFees = stage1NeedsFx
      ? roundMoney(balanceAfterPlatformFeesInSale * stage1MidRate, settleCurr)
      : balanceAfterPlatformFeesInSale;

    // --- STAGE 2: WITHDRAWAL BATCH FEE & PAYOUT FX (settleCurr -> payoutCurr) ---
    let withdrawalFeeInSettle = 0;
    if (orderRevenue > 0 && platform === "fiverr" && sellerCountry !== "CUSTOM") {
      const batchSize = clampInt(params.fiverrOrdersPerBatch, 1, 9999, 1);
      let batchFeeUsd = 0;
      if (params.fiverrWithdrawMethod === "bank_payoneer") batchFeeUsd = 1.00;
      if (params.fiverrWithdrawMethod === "bank_payoneer_local") batchFeeUsd = 3.00;
      if (params.fiverrWithdrawMethod === "revenue_card") batchFeeUsd = 3.00;
      if (batchFeeUsd > 0) {
        withdrawalFeeInSettle = roundMoney(convertByUsdMap(batchFeeUsd / batchSize, "USD", settleCurr, usdRates), settleCurr);
      }
    }

    const withdrawableInSettle = roundMoney(balanceAfterPlatformFees - withdrawalFeeInSettle, settleCurr);
    const stage2MidRate = getMidRate(settleCurr, payoutCurr, usdRates);
    const saleToPayoutMidRate = getMidRate(saleCurr, payoutCurr, usdRates);

    let externalFxSpreadLossInSettle = 0;
    let externalFxFixedInPayout = 0;
    let appliedStage2Rate = stage2MidRate;
    let rawBankPayout = withdrawableInSettle;

    if (stage2NeedsFx) {
      // Fixed FX / wire fee in payoutCurrency ALWAYS participates whenever stage2NeedsFx is active and orderRevenue > 0!
      externalFxFixedInPayout = orderRevenue > 0 ? roundMoney(clampNum(params.externalFxFixedFeePayout, 0, 1e9, 0), payoutCurr) : 0;

      if (payoutFxMode === "custom_rate") {
        const cr = Number(params.customExecutedRate);
        appliedStage2Rate = (Number.isFinite(cr) && cr > 0) ? cr : stage2MidRate;
        rawBankPayout = withdrawableInSettle * appliedStage2Rate - externalFxFixedInPayout;
      } else {
        const spread = clampNum(params.externalFxSpreadPct, 0, 30, 0) / 100;
        if (withdrawableInSettle > 0) {
          externalFxSpreadLossInSettle = roundMoney(withdrawableInSettle * spread, settleCurr);
        }
        appliedStage2Rate = stage2MidRate * (1 - spread);
        rawBankPayout = (withdrawableInSettle - externalFxSpreadLossInSettle) * stage2MidRate - externalFxFixedInPayout;
      }
    }

    const estimatedBankPayout = roundMoney(rawBankPayout, payoutCurr);

    // --- STAGE 3: SEPARATELY PAID OPERATING COSTS & ESTIMATED ORDER PROFIT ---
    const totalRawCost = clampNum(params.itemCost, 0, 1e12, 0)
      + clampNum(params.shippingCost, 0, 1e12, 0)
      + clampNum(params.adAcquisitionCost, 0, 1e12, 0);

    let operatingCostsInPayout = 0;
    let operatingCostsInSale = 0;
    if (params.costInPayoutCurrency) {
      operatingCostsInPayout = roundMoney(totalRawCost, payoutCurr);
      operatingCostsInSale = saleToPayoutMidRate > 0 ? roundMoney(totalRawCost / saleToPayoutMidRate, saleCurr) : 0;
    } else {
      operatingCostsInSale = roundMoney(totalRawCost, saleCurr);
      operatingCostsInPayout = roundMoney(totalRawCost * saleToPayoutMidRate, payoutCurr);
    }

    const estimatedOrderProfitPayout = roundMoney(estimatedBankPayout - operatingCostsInPayout, payoutCurr);
    const estimatedOrderProfitSale = saleToPayoutMidRate > 0
      ? roundMoney(estimatedOrderProfitPayout / saleToPayoutMidRate, saleCurr)
      : estimatedOrderProfitPayout;

    // Total fees & FX expressed in saleCurr for effectiveFeePct
    const stage2LossesInSale = stage1MidRate > 0
      ? (withdrawalFeeInSettle + externalFxSpreadLossInSettle) / stage1MidRate
      : 0;
    const fixedFxInSale = saleToPayoutMidRate > 0 ? externalFxFixedInPayout / saleToPayoutMidRate : 0;
    const totalAllFeesAndFxInSale = roundMoney(totalPlatformFeesInSale + stage2LossesInSale + fixedFxInSale, saleCurr);

    // Processor Minimum Charge Validation (Stripe official minimum charge by settlement currency)
    const grossChargeInSale = roundMoney(orderRevenue + buyerTax, saleCurr);
    let minExecutableChargeInSale = 0;
    let processorMinSettleAmount = 0;
    if (sellerCountry === "CUSTOM") {
      minExecutableChargeInSale = roundMoney(clampNum(params.customMinCharge, 0, 1e9, 0), saleCurr);
    } else if (platform === "stripe") {
      processorMinSettleAmount = Object.prototype.hasOwnProperty.call(STRIPE_MIN_CHARGE_BY_SETTLEMENT, settleCurr)
        ? STRIPE_MIN_CHARGE_BY_SETTLEMENT[settleCurr]
        : roundMoney(convertByUsdMap(0.50, "USD", settleCurr, usdRates), settleCurr);
      const rawMinInSale = convertByUsdMap(processorMinSettleAmount, settleCurr, saleCurr, usdRates);
      const unitSale = Math.pow(10, -getDecimals(saleCurr));
      minExecutableChargeInSale = ceilMoney(rawMinInSale, saleCurr);
      if (roundMoney(convertByUsdMap(minExecutableChargeInSale, saleCurr, settleCurr, usdRates), settleCurr) + 1e-9 < processorMinSettleAmount) {
        minExecutableChargeInSale = roundMoney(minExecutableChargeInSale + unitSale, saleCurr);
      }
    }

    const belowProcessorMinCharge = (
      grossChargeInSale > 0 &&
      minExecutableChargeInSale > 0 &&
      grossChargeInSale + 1e-9 < minExecutableChargeInSale
    );
    if (belowProcessorMinCharge) {
      warnings.push("below_stripe_min_charge");
    }

    const effectiveFeePct = orderRevenue > 0 ? (totalAllFeesAndFxInSale / orderRevenue) * 100 : 0;
    const profitMarginPct = (orderRevenue > 0 && saleToPayoutMidRate > 0)
      ? (estimatedOrderProfitPayout / (orderRevenue * saleToPayoutMidRate)) * 100
      : 0;

    return {
      ruleVersion: RULE_VERSION,
      saleCurrency: saleCurr,
      settlementCurrency: settleCurr,
      payoutCurrency: payoutCurr,
      stage1NeedsFx,
      stage2NeedsFx,
      payoutFxMode,
      orderRevenue,
      grossChargeInSale,
      minExecutableChargeInSale,
      processorMinSettleAmount,
      belowProcessorMinCharge,
      feeLines,
      totalPlatformFees: totalPlatformFeesInSale,
      totalPlatformFeesInSale,
      balanceAfterPlatformFeesInSale,
      balanceAfterPlatformFees, // in settlementCurrency
      withdrawalFeeInSettle,
      externalFxSpreadLossInSettle,
      externalFxFixedInPayout,
      totalAllFeesAndFxInSale,
      estimatedBankPayout,
      operatingCostsInSale,
      operatingCostsInPayout,
      estimatedOrderProfitPayout,
      estimatedOrderProfitSale,
      effectiveFeePct,
      profitMarginPct,
      stage1MidRate,
      stage2MidRate,
      midRate: saleToPayoutMidRate,
      appliedStage2Rate,
      warnings
    };
  }

  /**
   * Unified Reverse Target Solver.
   * Enforces both positive paid orders (`orderRevenue > 0`) AND processor minimum charge amounts
   * (such as Stripe's $0.50 USD / £0.30 GBP / ¥50 JPY minimum settlement charge) unless `ignoreProcessorMin: true`
   * is explicitly passed to inspect the pure fee-only mathematical break-even point.
   */
  function solveTargetPrice(baseParams, targetValue, targetType, options) {
    const mode = targetType || "profit_payout";
    const target = Number(targetValue) || 0;
    const saleCurr = (baseParams && baseParams.saleCurrency) || "USD";
    const unit = Math.pow(10, -getDecimals(saleCurr));
    const requirePaidOrder = !(options && options.allowZeroOrder === true);
    const enforceProcessorMin = !(options && options.ignoreProcessorMin === true);

    const probe = evaluateOrder(Object.assign({}, baseParams, { salePrice: unit }));
    let minPositivePrice = requirePaidOrder ? unit : 0;

    if (requirePaidOrder && enforceProcessorMin && probe.minExecutableChargeInSale > 0) {
      const shipCharged = clampNum(baseParams && baseParams.shippingCharged, 0, 1e12, 0);
      const buyerTax = clampNum(baseParams && baseParams.buyerTaxCollected, 0, 1e12, 0);
      const discPct = clampNum(baseParams && baseParams.discountPct, 0, 99.99, 0);
      const neededDiscountedItem = Math.max(0, probe.minExecutableChargeInSale - shipCharged - buyerTax);
      const discFactor = 1 - discPct / 100;
      if (neededDiscountedItem > 0 && discFactor > 0) {
        minPositivePrice = Math.max(unit, ceilMoney(neededDiscountedItem / discFactor, saleCurr));
      }
    }

    function metricAt(price) {
      const res = evaluateOrder(Object.assign({}, baseParams, { salePrice: price }));
      if (requirePaidOrder && res.orderRevenue <= 0) return -Infinity;
      if (requirePaidOrder && enforceProcessorMin && res.belowProcessorMinCharge) return -Infinity;
      if (mode === "bank_payout") return res.estimatedBankPayout;
      if (mode === "margin_pct") return res.orderRevenue > 0 ? res.profitMarginPct : -Infinity;
      return res.estimatedOrderProfitPayout;
    }

    if (metricAt(minPositivePrice) >= target - 1e-9) {
      const verifiedMin = evaluateOrder(Object.assign({}, baseParams, { salePrice: minPositivePrice }));
      return {
        feasible: true,
        recommendedSalePrice: minPositivePrice,
        verifiedResult: verifiedMin
      };
    }

    let low = minPositivePrice;
    let high = Math.max(100, minPositivePrice * 2, (Math.abs(target) || 100) * 4);
    if (saleCurr === "JPY") high = Math.max(20000, high * 150);

    let iterGuard = 0;
    while (metricAt(high) < target && high < 1e9 && iterGuard < 40) {
      high *= 2.5;
      iterGuard++;
    }

    if (metricAt(high) < target) {
      return {
        feasible: false,
        reason: "target_unreachable",
        recommendedSalePrice: null,
        verifiedResult: null
      };
    }

    for (let i = 0; i < 64; i++) {
      const mid = (low + high) / 2;
      if (metricAt(mid) >= target) {
        high = mid;
      } else {
        low = mid;
      }
    }

    let candidate = Math.max(minPositivePrice, ceilMoney(high, saleCurr));
    while (candidate - unit >= minPositivePrice - 1e-12 && metricAt(roundMoney(candidate - unit, saleCurr)) >= target - 1e-9) {
      candidate = roundMoney(candidate - unit, saleCurr);
    }
    let stepUp = 0;
    while (metricAt(candidate) < target - 1e-9 && stepUp < 15) {
      candidate = roundMoney(candidate + unit, saleCurr);
      stepUp++;
    }

    const verified = evaluateOrder(Object.assign({}, baseParams, { salePrice: candidate }));
    const finalMetric = mode === "bank_payout"
      ? verified.estimatedBankPayout
      : (mode === "margin_pct" ? verified.profitMarginPct : verified.estimatedOrderProfitPayout);

    if (
      (requirePaidOrder && verified.orderRevenue <= 0) ||
      (requirePaidOrder && enforceProcessorMin && verified.belowProcessorMinCharge) ||
      finalMetric < target - 1e-6
    ) {
      return {
        feasible: false,
        reason: "verification_failed",
        recommendedSalePrice: null,
        verifiedResult: null
      };
    }

    return {
      feasible: true,
      recommendedSalePrice: candidate,
      verifiedResult: verified
    };
  }

  /**
   * Computes BOTH:
   *  - `mathBreakEvenPrice`: Pure fee-only mathematical break-even point (ignoring processor min charge floor)
   *  - `breakEvenPrice` (`executableMinPrice`): Executable minimum sale price satisfying BOTH non-loss AND processor minimum charge
   *  - `maxDiscountPct`: Forward-verified maximum discount % keeping `orderRevenue > 0`, `!belowProcessorMinCharge`, and `profit >= 0`.
   */
  function computeDecisionMetrics(baseParams) {
    const mathBreakEven = solveTargetPrice(
      Object.assign({}, baseParams, { discountPct: 0 }),
      0,
      "profit_payout",
      { allowZeroOrder: false, ignoreProcessorMin: true }
    );

    const execBreakEven = solveTargetPrice(
      Object.assign({}, baseParams, { discountPct: 0 }),
      0,
      "profit_payout",
      { allowZeroOrder: false, ignoreProcessorMin: false }
    );

    const mathPrice = mathBreakEven.feasible ? mathBreakEven.recommendedSalePrice : null;
    const execPrice = execBreakEven.feasible ? execBreakEven.recommendedSalePrice : null;

    const rawPrice = clampNum(baseParams && baseParams.salePrice, 0, 1e12, 0);
    const shipCharged = clampNum(baseParams && baseParams.shippingCharged, 0, 1e12, 0);

    const atZeroDisc = evaluateOrder(Object.assign({}, baseParams, { discountPct: 0 }));
    if (
      (rawPrice <= 0 && shipCharged <= 0) ||
      atZeroDisc.orderRevenue <= 0 ||
      atZeroDisc.belowProcessorMinCharge ||
      atZeroDisc.estimatedOrderProfitPayout < 0
    ) {
      return {
        mathBreakEvenPrice: mathPrice,
        executableMinPrice: execPrice,
        breakEvenPrice: execPrice,
        minChargeFloorApplied: (mathPrice !== null && execPrice !== null && execPrice > mathPrice + 1e-9),
        maxDiscountPct: null,
        currentlyProfitableAtZeroDiscount: false
      };
    }

    let lo = 0;
    let hi = 99.99;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      const check = evaluateOrder(Object.assign({}, baseParams, { discountPct: mid }));
      if (check.orderRevenue > 0 && !check.belowProcessorMinCharge && check.estimatedOrderProfitPayout >= 0) {
        lo = mid;
      } else {
        hi = mid;
      }
    }

    let candidateDisc = Math.floor((lo + 1e-9) * 100) / 100;
    while (candidateDisc > 0) {
      const verifyDisc = evaluateOrder(Object.assign({}, baseParams, { discountPct: candidateDisc }));
      if (verifyDisc.orderRevenue > 0 && !verifyDisc.belowProcessorMinCharge && verifyDisc.estimatedOrderProfitPayout >= 0) {
        break;
      }
      candidateDisc = Math.max(0, Math.round((candidateDisc - 0.01) * 100) / 100);
    }

    const finalCheck = evaluateOrder(Object.assign({}, baseParams, { discountPct: candidateDisc }));
    const validDisc = (finalCheck.orderRevenue > 0 && !finalCheck.belowProcessorMinCharge && finalCheck.estimatedOrderProfitPayout >= 0)
      ? candidateDisc
      : null;

    return {
      mathBreakEvenPrice: mathPrice,
      executableMinPrice: execPrice,
      breakEvenPrice: execPrice,
      minChargeFloorApplied: (mathPrice !== null && execPrice !== null && execPrice > mathPrice + 1e-9),
      maxDiscountPct: validDisc,
      currentlyProfitableAtZeroDiscount: true
    };
  }

  /**
   * Compares Payhip monthly platform costs across Free ($0 + 5%), Plus ($29 + 2%), and Pro ($99 + 0%),
   * assuming identical payment processor and tax rates across plans.
   * Exact break-even thresholds: Free vs Plus = $966.67/mo; Plus vs Pro = $3,500.00/mo.
   */
  function comparePayhipPlans(monthlyRevenueUsd) {
    const rev = clampNum(monthlyRevenueUsd, 0, 1e9, 0);
    const freeCost = roundMoney(rev * PAYHIP_PLANS.free.txRate, "USD");
    const plusCost = roundMoney(PAYHIP_PLANS.plus.monthlyUsd + rev * PAYHIP_PLANS.plus.txRate, "USD");
    const proCost = roundMoney(PAYHIP_PLANS.pro.monthlyUsd + rev * PAYHIP_PLANS.pro.txRate, "USD");

    const freeToPlusBreakEvenUsd = roundMoney(PAYHIP_PLANS.plus.monthlyUsd / (PAYHIP_PLANS.free.txRate - PAYHIP_PLANS.plus.txRate), "USD");
    const plusToProBreakEvenUsd = roundMoney((PAYHIP_PLANS.pro.monthlyUsd - PAYHIP_PLANS.plus.monthlyUsd) / (PAYHIP_PLANS.plus.txRate - PAYHIP_PLANS.pro.txRate), "USD");

    let recommendedPlan = "free";
    let minCost = freeCost;
    if (plusCost <= minCost) {
      recommendedPlan = "plus";
      minCost = plusCost;
    }
    if (proCost <= minCost) {
      recommendedPlan = "pro";
      minCost = proCost;
    }

    return {
      monthlyRevenueUsd: rev,
      freeCostUsd: freeCost,
      plusCostUsd: plusCost,
      proCostUsd: proCost,
      recommendedPlan,
      minCostUsd: minCost,
      savingsVsFreeUsd: roundMoney(Math.max(0, freeCost - minCost), "USD"),
      freeToPlusBreakEvenUsd,
      plusToProBreakEvenUsd
    };
  }

  return {
    RULE_VERSION,
    LEGACY_COMPAT_VERSIONS,
    PAYHIP_PLANS,
    STRIPE_MIN_CHARGE_BY_SETTLEMENT,
    CURRENCIES,
    ALLOWED_ENUMS,
    PAYPAL_FIXED_BY_CURRENCY,
    OFFICIAL_SOURCES,
    clampNum,
    clampInt,
    validEnum,
    getDecimals,
    roundMoney,
    ceilMoney,
    convertByUsdMap,
    getMidRate,
    getDefaultSettlementCurrency,
    sanitizePlatformState,
    validateSharePayload,
    getDynamicBadge,
    evaluateOrder,
    solveTargetPrice,
    computeDecisionMetrics,
    comparePayhipPlans
  };
});
