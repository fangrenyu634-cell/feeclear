/**
 * FeeClear UI Controller, Safe DOM Renderer, State Persistence & Share Snapshot Manager (v2.1.0)
 * Security: Strict per-field schema validation + DOM node construction (zero untrusted innerHTML interpolation).
 * Privacy: Zero analytics/telemetry; user inputs never leave the browser.
 */
(function () {
  "use strict";

  const Engine = window.FeeClearEngine;
  const I18N = window.FeeClearI18n;

  const STORAGE_KEYS = {
    SCENARIOS: "feeclear_scenarios_v21",
    WORKSPACE: "feeclear_workspace_v21",
    FX_CACHE: "feeclear_fx_cache_v21"
  };

  const PLATFORM_LIST = ["etsy", "fiverr", "stripe", "paypal", "gumroad", "payhip"];

  function createDefaultPlatformState(platform) {
    const map = {
      etsy: {
        salePrice: 45, shippingCharged: 5, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 12, shippingCost: 4.5, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        etsyOffsiteTier: "none", etsyAutoRenewQty: 1, etsyUkVatOnFees: false,
        reverseMode: "profit_payout", reverseTarget: 50
      },
      fiverr: {
        salePrice: 100, shippingCharged: 0, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 0, shippingCost: 0, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        fiverrWithdrawMethod: "bank_payoneer", fiverrOrdersPerBatch: 1,
        reverseMode: "profit_payout", reverseTarget: 100
      },
      stripe: {
        salePrice: 120, shippingCharged: 0, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 20, shippingCost: 0, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        stripeUsIntlCard: false, stripeUkCardTier: "domestic_std",
        reverseMode: "profit_payout", reverseTarget: 100
      },
      paypal: {
        salePrice: 100, shippingCharged: 0, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 15, shippingCost: 0, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        paypalUsMethod: "checkout", paypalUsIntl: false, paypalUsFxRule: "balance_3",
        paypalUkMethod: "commercial", paypalUkCrossBorder: "domestic", paypalUkFxRule: "official_3",
        paypalCustomFxPct: 3.5, paypalCustomFixed: "",
        reverseMode: "profit_payout", reverseTarget: 100
      },
      gumroad: {
        salePrice: 29, shippingCharged: 0, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 0, shippingCost: 0, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        gumroadMode: "direct_stripe", gumroadHighVolume: false,
        reverseMode: "profit_payout", reverseTarget: 50
      },
      payhip: {
        salePrice: 39, shippingCharged: 0, buyerTaxCollected: 0, discountPct: 0,
        itemCost: 0, shippingCost: 0, adAcquisitionCost: 0, costInPayoutCurrency: false,
        stage1CustomSpreadPct: 2.0,
        payhipPlan: "free", payhipProcessor: "stripe_us", payhipMonthlySales: 1200,
        reverseMode: "profit_payout", reverseTarget: 50
      }
    };
    return Object.assign({
      customPlatformPct: 10,
      customPlatformFixed: 0.30,
      customPaymentPct: 2.9,
      customPaymentFixed: 0.30,
      customRegulatoryPct: 0,
      customFeeCap: 0
    }, map[platform] || map.etsy);
  }

  const state = {
    lang: "zh",
    currentPlatform: "etsy",
    sellerCountry: "US",
    saleCurrency: "USD",
    settlementCurrency: "USD",
    payoutCurrency: "CNY",
    payoutFxMode: "spread_fee", // "spread_fee" | "custom_rate"
    externalFxSpreadPct: 1.5,
    externalFxFixedFeePayout: 0,
    customExecutedRate: 6.66,
    altSimSpreadPct: 0.8,
    altSimFixedFeePayout: 0,
    isViewingSharedSnapshot: false,
    versionBannerInfo: null, // { type: "legacy" | "bad", oldV: string }
    platforms: {
      etsy: createDefaultPlatformState("etsy"),
      fiverr: createDefaultPlatformState("fiverr"),
      stripe: createDefaultPlatformState("stripe"),
      paypal: createDefaultPlatformState("paypal"),
      gumroad: createDefaultPlatformState("gumroad"),
      payhip: createDefaultPlatformState("payhip")
    },
    fx: {
      usdRates: {},
      status: "fallback", // "live" | "cached" | "fallback" | "shared"
      source: "Built-in Reference",
      requiresAttribution: false,
      rateDate: "2026-11-27",
      fetchedAt: ""
    },
    lastEvalResult: null,
    lastReverseResult: null
  };

  Object.keys(Engine.CURRENCIES).forEach(function (code) {
    state.fx.usdRates[code] = Engine.CURRENCIES[code].fallbackUsdRate;
  });

  let fxRequestInFlight = null;
  let ariaDebounceTimer = null;

  function $(id) { return document.getElementById(id); }
  function dict() { return I18N[state.lang] || I18N.en; }

  function mkEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function safeStorageGet(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {}
  }

  function formatMoney(amount, currCode) {
    const info = Engine.CURRENCIES[currCode] || Engine.CURRENCIES.USD;
    const d = dict();
    const num = Number(amount) || 0;
    const sign = num < 0 ? "-" : "";
    let formattedNum;
    try {
      formattedNum = new Intl.NumberFormat(d.locale || "en-US", {
        minimumFractionDigits: info.decimals,
        maximumFractionDigits: info.decimals
      }).format(Math.abs(num));
    } catch (e) {
      formattedNum = Math.abs(num).toFixed(info.decimals);
    }
    return `${sign}${info.symbol}${formattedNum} ${currCode}`;
  }

  function formatShortMoney(amount, currCode) {
    const info = Engine.CURRENCIES[currCode] || Engine.CURRENCIES.USD;
    const d = dict();
    const num = Number(amount) || 0;
    const sign = num < 0 ? "-" : "";
    const formattedNum = new Intl.NumberFormat(d.locale || "en-US", {
      minimumFractionDigits: info.decimals,
      maximumFractionDigits: info.decimals
    }).format(Math.abs(num));
    return `${sign}${info.symbol}${formattedNum}`;
  }

  function detectBrowserLang() {
    const nav = (navigator.language || "en").toLowerCase();
    const supported = Engine.ALLOWED_ENUMS.lang;
    for (let i = 0; i < supported.length; i++) {
      if (nav.startsWith(supported[i])) return supported[i];
    }
    return "en";
  }

  function encodeSharePayload(obj) {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let bin = "";
    bytes.forEach(function (b) { bin += String.fromCharCode(b); });
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeSharePayload(str) {
    try {
      if (typeof str !== "string" || str.length > 12000) return null;
      let b64 = str.replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return JSON.parse(new TextDecoder().decode(bytes));
    } catch (e) {
      return null;
    }
  }

  function validateCompleteUsdRates(candidateMap) {
    if (!candidateMap || typeof candidateMap !== "object") return null;
    const clean = { USD: 1 };
    const codes = Object.keys(Engine.CURRENCIES);
    for (let i = 0; i < codes.length; i++) {
      const code = codes[i];
      if (code === "USD") continue;
      const raw = candidateMap[code] !== undefined ? candidateMap[code] : candidateMap[code.toLowerCase()];
      const val = parseFloat(raw);
      if (!Number.isFinite(val) || val <= 0 || val > 1e7) return null;
      clean[code] = val;
    }
    return clean;
  }

  async function fetchWithTimeout(url, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(function () { ctrl.abort(); }, timeoutMs);
    try {
      const res = await fetch(url, { signal: ctrl.signal, cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async function syncExchangeRates(forceNetwork) {
    if (state.fx.status === "shared" && !forceNetwork) {
      renderFxStatusBar();
      recalculateAndRender();
      return;
    }
    if (fxRequestInFlight) return fxRequestInFlight;

    if (!forceNetwork) {
      const cached = safeStorageGet(STORAGE_KEYS.FX_CACHE);
      if (cached && cached.usdRates && cached.timestampMs && (Date.now() - cached.timestampMs < 5 * 60 * 1000)) {
        const validCached = validateCompleteUsdRates(cached.usdRates);
        if (validCached) {
          state.fx.usdRates = validCached;
          state.fx.status = "cached";
          state.fx.source = String(cached.source || "Cached").slice(0, 40);
          state.fx.requiresAttribution = Boolean(cached.requiresAttribution);
          state.fx.rateDate = String(cached.rateDate || "").slice(0, 16);
          state.fx.fetchedAt = String(cached.fetchedAt || "").slice(0, 12);
          renderFxStatusBar();
          recalculateAndRender();
          return;
        }
      }
    }

    fxRequestInFlight = (async function () {
      const nowIsoDate = new Date().toISOString().slice(0, 10);
      const nowTimeStr = new Date().toTimeString().slice(0, 8);
      let resolved = null;

      try {
        const j1 = await fetchWithTimeout("https://api.coinbase.com/v2/exchange-rates?currency=USD", 5000);
        const valid1 = j1 && j1.data && validateCompleteUsdRates(j1.data.rates);
        if (valid1) {
          resolved = { usdRates: valid1, source: "Coinbase Spot", requiresAttribution: false, rateDate: nowIsoDate, fetchedAt: nowTimeStr };
        }
      } catch (e1) {}

      if (!resolved) {
        try {
          const j2 = await fetchWithTimeout("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json", 5000);
          const valid2 = j2 && validateCompleteUsdRates(j2.usd);
          if (valid2) {
            resolved = { usdRates: valid2, source: "Currency-API (Daily)", requiresAttribution: false, rateDate: String(j2.date || nowIsoDate).slice(0, 10), fetchedAt: nowTimeStr };
          }
        } catch (e2) {}
      }

      if (!resolved) {
        try {
          const j3 = await fetchWithTimeout("https://open.er-api.com/v6/latest/USD", 5000);
          const valid3 = j3 && validateCompleteUsdRates(j3.rates);
          if (valid3) {
            const apiDate = j3.time_last_update_utc ? new Date(j3.time_last_update_utc).toISOString().slice(0, 10) : nowIsoDate;
            resolved = { usdRates: valid3, source: "ExchangeRate-API", requiresAttribution: true, rateDate: apiDate, fetchedAt: nowTimeStr };
          }
        } catch (e3) {}
      }

      if (resolved) {
        state.fx.usdRates = resolved.usdRates;
        state.fx.status = "live";
        state.fx.source = resolved.source;
        state.fx.requiresAttribution = resolved.requiresAttribution;
        state.fx.rateDate = resolved.rateDate;
        state.fx.fetchedAt = resolved.fetchedAt;
        safeStorageSet(STORAGE_KEYS.FX_CACHE, Object.assign({ timestampMs: Date.now() }, resolved));
      } else {
        const oldCache = safeStorageGet(STORAGE_KEYS.FX_CACHE);
        const validOld = oldCache && validateCompleteUsdRates(oldCache.usdRates);
        if (validOld) {
          state.fx.usdRates = validOld;
          state.fx.status = "cached";
          state.fx.source = String(oldCache.source || "Cached").slice(0, 40);
          state.fx.requiresAttribution = Boolean(oldCache.requiresAttribution);
          state.fx.rateDate = String(oldCache.rateDate || "").slice(0, 16);
          state.fx.fetchedAt = String(oldCache.fetchedAt || "").slice(0, 12);
        } else {
          state.fx.status = "fallback";
          state.fx.source = "Built-in Reference";
          state.fx.requiresAttribution = false;
          state.fx.rateDate = "2026-11-27";
          state.fx.fetchedAt = "";
        }
      }

      fxRequestInFlight = null;
      renderFxStatusBar();
      recalculateAndRender();
    })();

    return fxRequestInFlight;
  }

  /**
   * Exits shared snapshot hash state as soon as the user modifies any parameter,
   * preventing F5 reload from reverting new edits back to an older #s= share hash!
   */
  function clearShareHashOnUserEdit() {
    if (state.isViewingSharedSnapshot || (window.location.hash && window.location.hash.indexOf("#s=") === 0)) {
      state.isViewingSharedSnapshot = false;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      renderBanners();
    }
  }

  function saveCurrentInputsToPlatformState(fromUserEdit) {
    if (fromUserEdit) clearShareHashOnUserEdit();
    const pState = state.platforms[state.currentPlatform];
    if (!pState) return;

    pState.salePrice = Engine.clampNum($("salePrice").value, 0, 1e9, 0);
    pState.shippingCharged = Engine.clampNum($("shippingCharged").value, 0, 1e8, 0);
    pState.buyerTaxCollected = Engine.clampNum($("buyerTaxCollected").value, 0, 1e8, 0);
    pState.discountPct = Engine.clampNum($("discountPct").value, 0, 99.99, 0);
    pState.itemCost = Engine.clampNum($("itemCost").value, 0, 1e9, 0);
    pState.shippingCost = Engine.clampNum($("shippingCost").value, 0, 1e8, 0);
    pState.adAcquisitionCost = Engine.clampNum($("adAcquisitionCost").value, 0, 1e8, 0);
    pState.costInPayoutCurrency = $("costCurrMode").value === "payout";
    pState.stage1CustomSpreadPct = Engine.clampNum($("stage1SpreadInput").value, 0, 30, 2.0);
    pState.reverseMode = Engine.validEnum($("reverseModeSelect").value, Engine.ALLOWED_ENUMS.reverseMode, "profit_payout");
    pState.reverseTarget = Engine.clampNum($("targetNetInput").value, 0, 1e9, 0);

    if (state.sellerCountry === "CUSTOM") {
      pState.customPlatformPct = Engine.clampNum($("custPlatPct").value, 0, 95, 0);
      pState.customPlatformFixed = Engine.clampNum($("custPlatFix").value, 0, 1e6, 0);
      pState.customPaymentPct = Engine.clampNum($("custPayPct").value, 0, 95, 0);
      pState.customPaymentFixed = Engine.clampNum($("custPayFix").value, 0, 1e6, 0);
      pState.customRegulatoryPct = Engine.clampNum($("custRegPct").value, 0, 50, 0);
      pState.customFeeCap = Engine.clampNum($("custCap").value, 0, 1e9, 0);
    }

    const elOffsite = $("opt_etsyOffsiteTier");
    if (elOffsite) pState.etsyOffsiteTier = Engine.validEnum(elOffsite.value, Engine.ALLOWED_ENUMS.etsyOffsiteTier, "none");
    const elQty = $("opt_etsyAutoRenewQty");
    if (elQty) pState.etsyAutoRenewQty = Engine.clampInt(elQty.value, 1, 9999, 1);
    const elUkVat = $("opt_etsyUkVatOnFees");
    if (elUkVat) pState.etsyUkVatOnFees = Boolean(elUkVat.checked);

    const elFivW = $("opt_fiverrWithdrawMethod");
    if (elFivW) pState.fiverrWithdrawMethod = Engine.validEnum(elFivW.value, Engine.ALLOWED_ENUMS.fiverrWithdrawMethod, "none");
    const elFivB = $("opt_fiverrOrdersPerBatch");
    if (elFivB) pState.fiverrOrdersPerBatch = Engine.clampInt(elFivB.value, 1, 9999, 1);

    const elStrUsIntl = $("opt_stripeUsIntlCard");
    if (elStrUsIntl) pState.stripeUsIntlCard = Boolean(elStrUsIntl.checked);
    const elStrUkTier = $("opt_stripeUkCardTier");
    if (elStrUkTier) pState.stripeUkCardTier = Engine.validEnum(elStrUkTier.value, Engine.ALLOWED_ENUMS.stripeUkCardTier, "domestic_std");

    const elPpUsM = $("opt_paypalUsMethod");
    if (elPpUsM) pState.paypalUsMethod = Engine.validEnum(elPpUsM.value, Engine.ALLOWED_ENUMS.paypalUsMethod, "checkout");
    const elPpUsI = $("opt_paypalUsIntl");
    if (elPpUsI) pState.paypalUsIntl = Boolean(elPpUsI.checked);
    const elPpUsFx = $("opt_paypalUsFxRule");
    if (elPpUsFx) pState.paypalUsFxRule = Engine.validEnum(elPpUsFx.value, Engine.ALLOWED_ENUMS.paypalUsFxRule, "balance_3");

    const elPpUkM = $("opt_paypalUkMethod");
    if (elPpUkM) pState.paypalUkMethod = Engine.validEnum(elPpUkM.value, Engine.ALLOWED_ENUMS.paypalUkMethod, "commercial");
    const elPpUkX = $("opt_paypalUkCrossBorder");
    if (elPpUkX) pState.paypalUkCrossBorder = Engine.validEnum(elPpUkX.value, Engine.ALLOWED_ENUMS.paypalUkCrossBorder, "domestic");
    const elPpUkFx = $("opt_paypalUkFxRule");
    if (elPpUkFx) pState.paypalUkFxRule = Engine.validEnum(elPpUkFx.value, Engine.ALLOWED_ENUMS.paypalUkFxRule, "official_3");

    const elPpCustFx = $("opt_paypalCustomFxPct");
    if (elPpCustFx) pState.paypalCustomFxPct = Engine.clampNum(elPpCustFx.value, 0, 25, 3.5);
    const elPpCustFix = $("opt_paypalCustomFixed");
    if (elPpCustFix) pState.paypalCustomFixed = elPpCustFix.value === "" ? "" : Engine.clampNum(elPpCustFix.value, 0, 1e6, 0);

    const elGumM = $("opt_gumroadMode");
    if (elGumM) pState.gumroadMode = Engine.validEnum(elGumM.value, Engine.ALLOWED_ENUMS.gumroadMode, "direct_stripe");
    const elGumHv = $("opt_gumroadHighVolume");
    if (elGumHv) pState.gumroadHighVolume = Boolean(elGumHv.checked);

    const elPhPlan = $("opt_payhipPlan");
    if (elPhPlan) pState.payhipPlan = Engine.validEnum(elPhPlan.value, Engine.ALLOWED_ENUMS.payhipPlan, "free");
    const elPhProc = $("opt_payhipProcessor");
    if (elPhProc) pState.payhipProcessor = Engine.validEnum(elPhProc.value, Engine.ALLOWED_ENUMS.payhipProcessor, "stripe_us");
    const elPhMonthly = $("opt_payhipMonthlySales");
    if (elPhMonthly) pState.payhipMonthlySales = Engine.clampNum(elPhMonthly.value, 0, 1e9, 1200);

    persistWorkspace();
  }

  function getWorkspaceStorageKey() {
    const pageCfg = window.FEECLEAR_PAGE_CONFIG;
    if (pageCfg && typeof pageCfg.pageSlug === "string" && pageCfg.pageSlug.length > 0) {
      return STORAGE_KEYS.WORKSPACE + "::" + pageCfg.pageSlug;
    }
    return STORAGE_KEYS.WORKSPACE + "::root";
  }

  function persistWorkspace() {
    safeStorageSet(getWorkspaceStorageKey(), {
      lang: state.lang,
      currentPlatform: state.currentPlatform,
      sellerCountry: state.sellerCountry,
      saleCurrency: state.saleCurrency,
      settlementCurrency: state.settlementCurrency,
      payoutCurrency: state.payoutCurrency,
      payoutFxMode: state.payoutFxMode,
      externalFxSpreadPct: state.externalFxSpreadPct,
      externalFxFixedFeePayout: state.externalFxFixedFeePayout,
      customExecutedRate: state.customExecutedRate,
      platforms: state.platforms
    });
  }

  function buildEngineParams(platformOverride, pStateOverride) {
    const plat = platformOverride || state.currentPlatform;
    const pState = pStateOverride || state.platforms[plat];
    return Object.assign({}, pState, {
      platform: plat,
      sellerCountry: state.sellerCountry,
      saleCurrency: state.saleCurrency,
      settlementCurrency: state.settlementCurrency,
      payoutCurrency: state.payoutCurrency,
      payoutFxMode: state.payoutFxMode,
      externalFxSpreadPct: state.externalFxSpreadPct,
      externalFxFixedFeePayout: state.externalFxFixedFeePayout,
      customExecutedRate: state.customExecutedRate,
      usdRates: state.fx.usdRates
    });
  }

  function populateStaticSelectors() {
    ["saleCurrency", "settlementCurrency", "payoutCurrency"].forEach(function (id) {
      const sel = $(id);
      sel.textContent = "";
      Object.keys(Engine.CURRENCIES).forEach(function (code) {
        const opt = mkEl("option", null, `${code} (${Engine.CURRENCIES[code].symbol})`);
        opt.value = code;
        sel.appendChild(opt);
      });
    });
    $("saleCurrency").value = state.saleCurrency;
    $("settlementCurrency").value = state.settlementCurrency;
    $("payoutCurrency").value = state.payoutCurrency;
  }

  function syncCurrencyStepsAndChips() {
    const saleInfo = Engine.CURRENCIES[state.saleCurrency] || Engine.CURRENCIES.USD;
    const payoutInfo = Engine.CURRENCIES[state.payoutCurrency] || Engine.CURRENCIES.USD;
    const costInPayout = state.platforms[state.currentPlatform].costInPayoutCurrency;
    const costInfo = costInPayout ? payoutInfo : saleInfo;

    ["salePrice", "shippingCharged", "buyerTaxCollected", "custPlatFix", "custPayFix", "custCap"].forEach(function (id) {
      const el = $(id);
      if (el) el.step = String(saleInfo.step);
    });
    ["itemCost", "shippingCost", "adAcquisitionCost"].forEach(function (id) {
      const el = $(id);
      if (el) el.step = String(costInfo.step);
    });
    $("extFixedInput").step = String(payoutInfo.step);
    $("altSimFixedInput").step = String(payoutInfo.step);

    const revMode = state.platforms[state.currentPlatform].reverseMode;
    $("targetNetInput").step = revMode === "margin_pct" ? "0.5" : String(payoutInfo.step);

    document.querySelectorAll(".curr-sym").forEach(function (el) { el.textContent = saleInfo.symbol; });
    document.querySelectorAll(".sale-curr-code").forEach(function (el) { el.textContent = state.saleCurrency; });
    document.querySelectorAll(".payout-sym").forEach(function (el) { el.textContent = payoutInfo.symbol; });
    document.querySelectorAll(".cost-sym").forEach(function (el) { el.textContent = costInfo.symbol; });
    $("revPrefix").textContent = revMode === "margin_pct" ? "%" : payoutInfo.symbol;

    const wrap = $("quickChipsWrap");
    wrap.textContent = "";
    saleInfo.quick.forEach(function (val) {
      const btn = mkEl("button", "chip", formatShortMoney(val, state.saleCurrency));
      btn.type = "button";
      btn.addEventListener("click", function () {
        $("salePrice").value = String(val);
        saveCurrentInputsToPlatformState(true);
        recalculateAndRender();
      });
      wrap.appendChild(btn);
    });
  }

  function renderBanners() {
    const d = dict();
    const snapEl = $("snapshotBanner");
    $("snapshotBannerText").textContent = d.sharedSnapBanner;
    snapEl.classList.toggle("visible", state.isViewingSharedSnapshot || state.fx.status === "shared");

    const verEl = $("versionWarnBanner");
    if (state.versionBannerInfo) {
      verEl.classList.add("visible");
      if (state.versionBannerInfo.type === "legacy") {
        verEl.textContent = d.legacyVerBannerTpl
          .replace("{oldV}", state.versionBannerInfo.oldV)
          .replace("{newV}", Engine.RULE_VERSION);
      } else {
        verEl.textContent = d.badVerBannerTpl.replace("{oldV}", state.versionBannerInfo.oldV || "unknown");
      }
    } else {
      verEl.classList.remove("visible");
    }
  }

  function renderFxStatusBar() {
    const d = dict();
    const s1Diff = state.saleCurrency !== state.settlementCurrency;
    const s2Diff = state.settlementCurrency !== state.payoutCurrency;
    const anyDiff = state.saleCurrency !== state.payoutCurrency || s1Diff || s2Diff;

    const needsAssumedStage1 = s1Diff && (state.sellerCountry === "CUSTOM" || state.currentPlatform === "fiverr" || state.currentPlatform === "gumroad");
    $("stage1CustomWrap").style.display = needsAssumedStage1 ? "flex" : "none";
    $("stage2FxRow").style.display = s2Diff ? "flex" : "none";
    $("fxExtSpreadWrap").style.display = (s2Diff && state.payoutFxMode === "spread_fee") ? "flex" : "none";
    $("fxCustomRateWrap").style.display = (s2Diff && state.payoutFxMode === "custom_rate") ? "flex" : "none";
    $("fxExtFixedWrap").style.display = s2Diff ? "flex" : "none";

    $("convertAmountsBtn").style.display = anyDiff ? "inline-block" : "none";
    $("fxSimSection").style.display = s2Diff ? "block" : "none";

    const displayFrom = s2Diff ? state.settlementCurrency : state.saleCurrency;
    const displayTo = state.payoutCurrency;
    const mid = Engine.getMidRate(displayFrom, displayTo, state.fx.usdRates);
    const dec = mid >= 10 ? 2 : 4;
    const statusMap = { live: d.fxLive, cached: d.fxCached, fallback: d.fxFallback, shared: d.fxSharedSnap };
    const dotColorMap = { live: "var(--green)", cached: "var(--amber)", fallback: "var(--slate-bar)", shared: "var(--primary)" };
    $("fxDot").style.background = dotColorMap[state.fx.status] || "var(--green)";

    const parts = [
      `${statusMap[state.fx.status] || d.fxLive}: 1 ${displayFrom} = ${mid.toFixed(dec)} ${displayTo}`,
      `${d.fxSourceWord}: ${state.fx.source}`,
      `${d.fxDateWord}: ${state.fx.rateDate}`
    ];
    if (state.fx.fetchedAt) parts.push(`${d.fxFetchedWord}: ${state.fx.fetchedAt}`);
    $("fxMetaText").textContent = parts.join(" · ");
    $("fxAttributionLink").style.display = state.fx.requiresAttribution ? "inline" : "none";

    renderBanners();
  }

  // Safe DOM Helpers for Platform Option Controls (Zero innerHTML string concatenation!)
  function buildSelectGroup(id, labelText, optionsList, currentVal) {
    const group = mkEl("div", "field-group");
    const lbl = mkEl("label", "field-label", labelText);
    lbl.setAttribute("for", id);
    const sel = mkEl("select");
    sel.id = id;
    optionsList.forEach(function (pair) {
      const opt = mkEl("option", null, pair[1]);
      opt.value = pair[0];
      sel.appendChild(opt);
    });
    sel.value = currentVal;
    group.appendChild(lbl);
    group.appendChild(sel);
    return group;
  }

  function buildNumberGroup(id, labelText, minVal, stepVal, currentVal, placeholderText) {
    const group = mkEl("div", "field-group");
    const lbl = mkEl("label", "field-label", labelText);
    lbl.setAttribute("for", id);
    const inp = mkEl("input");
    inp.type = "number";
    inp.id = id;
    inp.min = String(minVal);
    inp.step = String(stepVal);
    if (placeholderText) inp.placeholder = placeholderText;
    inp.value = currentVal === "" || currentVal === null || currentVal === undefined ? "" : String(currentVal);
    group.appendChild(lbl);
    group.appendChild(inp);
    return group;
  }

  function buildCheckboxToggle(id, titleText, subText, isChecked) {
    const lbl = mkEl("label", "toggle-box");
    lbl.setAttribute("for", id);
    const textWrap = mkEl("div");
    textWrap.appendChild(mkEl("span", null, titleText));
    textWrap.appendChild(mkEl("small", null, subText));
    const chk = mkEl("input");
    chk.type = "checkbox";
    chk.id = id;
    chk.checked = Boolean(isChecked);
    lbl.appendChild(textWrap);
    lbl.appendChild(chk);
    return lbl;
  }

  function renderPlatformOptionsUI() {
    const d = dict();
    const o = d.opts;
    const plat = state.currentPlatform;
    const pState = state.platforms[plat];
    const isCustom = state.sellerCountry === "CUSTOM";
    const isUK = state.sellerCountry === "GB";
    const s1Diff = state.saleCurrency !== state.settlementCurrency;

    $("shippingGroupWrap").style.display = plat === "etsy" ? "grid" : "none";
    $("customRulesFold").style.display = isCustom ? "block" : "none";
    if (isCustom) $("customRulesFold").open = true;

    const container = $("platformOptionsContainer");
    container.textContent = "";

    if (!isCustom) {
      if (plat === "etsy") {
        const row = mkEl("div", "field-row");
        row.appendChild(buildSelectGroup("opt_etsyOffsiteTier", o.etsyOffsiteLabel, [
          ["none", o.etsyOffsiteNone],
          ["15", o.etsyOffsite15],
          ["12", o.etsyOffsite12]
        ], pState.etsyOffsiteTier));
        row.appendChild(buildNumberGroup("opt_etsyAutoRenewQty", o.etsyQtyLabel, 1, 1, pState.etsyAutoRenewQty));
        container.appendChild(row);
        if (isUK) {
          container.appendChild(buildCheckboxToggle("opt_etsyUkVatOnFees", o.etsyUkVatLabel, o.etsyUkVatSub, pState.etsyUkVatOnFees));
        }
      } else if (plat === "fiverr") {
        const row = mkEl("div", "field-row");
        row.appendChild(buildSelectGroup("opt_fiverrWithdrawMethod", o.fiverrWithdrawLabel, [
          ["none", o.fiverrWNone],
          ["bank_payoneer", o.fiverrWBank],
          ["revenue_card", o.fiverrWCard]
        ], pState.fiverrWithdrawMethod));
        row.appendChild(buildNumberGroup("opt_fiverrOrdersPerBatch", o.fiverrBatchLabel, 1, 1, pState.fiverrOrdersPerBatch));
        container.appendChild(row);
      } else if (plat === "stripe") {
        if (isUK) {
          container.appendChild(buildSelectGroup("opt_stripeUkCardTier", o.stripeUkTierLabel, [
            ["domestic_std", o.stripeUkStd],
            ["domestic_prem", o.stripeUkPrem],
            ["eea", o.stripeUkEea],
            ["intl", o.stripeUkIntl]
          ], pState.stripeUkCardTier));
        } else {
          container.appendChild(buildCheckboxToggle("opt_stripeUsIntlCard", o.stripeUsIntlLabel, o.stripeUsIntlSub, pState.stripeUsIntlCard));
        }
      } else if (plat === "paypal") {
        if (isUK) {
          const row = mkEl("div", "field-row");
          row.appendChild(buildSelectGroup("opt_paypalUkMethod", o.paypalUkMethodLabel, [
            ["commercial", o.paypalUkComm],
            ["guest_card", o.paypalUkGuest]
          ], pState.paypalUkMethod));
          row.appendChild(buildSelectGroup("opt_paypalUkCrossBorder", o.paypalUkXbLabel, [
            ["domestic", o.paypalUkDom],
            ["eea", o.paypalUkEea],
            ["row", o.paypalUkRow]
          ], pState.paypalUkCrossBorder));
          container.appendChild(row);
          if (s1Diff) {
            container.appendChild(buildSelectGroup("opt_paypalUkFxRule", o.paypalUkFxRuleLabel, [
              ["official_3", o.paypalUkFx3],
              ["custom", o.paypalFxCustomOpt]
            ], pState.paypalUkFxRule));
            if (pState.paypalUkFxRule === "custom") {
              container.appendChild(buildNumberGroup("opt_paypalCustomFxPct", o.paypalCustomFxPctLabel, 0, 0.1, pState.paypalCustomFxPct));
            }
          }
        } else {
          container.appendChild(buildSelectGroup("opt_paypalUsMethod", o.paypalUsMethodLabel, [
            ["checkout", o.paypalUsCheckout],
            ["standard_card", o.paypalUsCard]
          ], pState.paypalUsMethod));
          container.appendChild(buildCheckboxToggle("opt_paypalUsIntl", o.paypalUsIntlLabel, o.paypalUsIntlSub, pState.paypalUsIntl));
          if (s1Diff) {
            container.appendChild(buildSelectGroup("opt_paypalUsFxRule", o.paypalUsFxRuleLabel, [
              ["balance_3", o.paypalUsFx3],
              ["tx_4", o.paypalUsFx4],
              ["custom", o.paypalFxCustomOpt]
            ], pState.paypalUsFxRule));
            if (pState.paypalUsFxRule === "custom") {
              container.appendChild(buildNumberGroup("opt_paypalCustomFxPct", o.paypalCustomFxPctLabel, 0, 0.1, pState.paypalCustomFxPct));
            }
          }
        }
        const ppTable = Engine.PAYPAL_FIXED_BY_CURRENCY[isUK ? "GB" : "US"];
        if (!Object.prototype.hasOwnProperty.call(ppTable, state.saleCurrency)) {
          container.appendChild(buildNumberGroup("opt_paypalCustomFixed", `${o.paypalCustomFixedLabel} (${state.saleCurrency})`, 0, Engine.CURRENCIES[state.saleCurrency].step, pState.paypalCustomFixed));
        }
      } else if (plat === "gumroad") {
        container.appendChild(buildSelectGroup("opt_gumroadMode", o.gumroadModeLabel, [
          ["direct_stripe", o.gumDirectStripe],
          ["direct_paypal", o.gumDirectPaypal],
          ["discover", o.gumDiscover]
        ], pState.gumroadMode));
        if (pState.gumroadMode !== "discover") {
          container.appendChild(buildCheckboxToggle("opt_gumroadHighVolume", o.gumHighVolLabel, o.gumHighVolSub, pState.gumroadHighVolume));
        }
      } else if (plat === "payhip") {
        const row = mkEl("div", "field-row");
        row.appendChild(buildSelectGroup("opt_payhipPlan", o.payhipPlanLabel, [
          ["free", o.payhipPlanFree],
          ["plus", o.payhipPlanPlus],
          ["pro", o.payhipPlanPro]
        ], pState.payhipPlan));
        row.appendChild(buildSelectGroup("opt_payhipProcessor", o.payhipProcLabel, [
          ["stripe_us", o.payhipProcStripeUs],
          ["paypal_us", o.payhipProcPaypalUs],
          ["stripe_uk", o.payhipProcStripeUk],
          ["paypal_uk", o.payhipProcPaypalUk],
          ["none", o.payhipProcNone]
        ], pState.payhipProcessor));
        container.appendChild(row);
        container.appendChild(buildNumberGroup("opt_payhipMonthlySales", o.payhipMonthlyLabel, 0, 50, pState.payhipMonthlySales));
      }
    }

    container.querySelectorAll("input, select").forEach(function (el) {
      el.addEventListener("change", function () {
        saveCurrentInputsToPlatformState(true);
        if (plat === "paypal" || plat === "gumroad") {
          renderPlatformOptionsUI();
        }
        recalculateAndRender();
      });
      el.addEventListener("input", function () {
        saveCurrentInputsToPlatformState(true);
        recalculateAndRender();
      });
    });

    // Safe DOM construction for Official Source Citations
    const srcNote = $("ruleSourceNote");
    srcNote.textContent = "";
    if (isCustom) {
      srcNote.appendChild(mkEl("span", null, d.customScopeNote));
    } else {
      const meta = Engine.OFFICIAL_SOURCES[plat] && Engine.OFFICIAL_SOURCES[plat][state.sellerCountry];
      if (meta) {
        const line1 = mkEl("div");
        const b1 = mkEl("strong", null, d.scopeLabel + ": ");
        const s1 = mkEl("span", null, meta.scope + " · ");
        const b2 = mkEl("strong", null, d.verifiedLabel + ": ");
        const s2 = mkEl("span", null, meta.verifiedDate);
        line1.appendChild(b1); line1.appendChild(s1); line1.appendChild(b2); line1.appendChild(s2);
        srcNote.appendChild(line1);

        const line2 = mkEl("div");
        line2.style.marginTop = "4px";
        meta.links.forEach(function (l) {
          const a = mkEl("a", null, l.label + " ↗");
          a.href = l.url;
          a.target = "_blank";
          a.rel = "noopener noreferrer";
          line2.appendChild(a);
        });
        srcNote.appendChild(line2);
      }
    }
  }

  function loadPlatformStateIntoInputs() {
    const pState = state.platforms[state.currentPlatform];
    $("salePrice").value = String(pState.salePrice);
    $("shippingCharged").value = String(pState.shippingCharged);
    $("buyerTaxCollected").value = String(pState.buyerTaxCollected);
    $("discountPct").value = String(pState.discountPct);
    $("itemCost").value = String(pState.itemCost);
    $("shippingCost").value = String(pState.shippingCost);
    $("adAcquisitionCost").value = String(pState.adAcquisitionCost);
    $("costCurrMode").value = pState.costInPayoutCurrency ? "payout" : "sale";
    $("stage1SpreadInput").value = String(pState.stage1CustomSpreadPct ?? 2.0);
    $("reverseModeSelect").value = pState.reverseMode || "profit_payout";
    $("targetNetInput").value = String(pState.reverseTarget);

    $("custPlatPct").value = String(pState.customPlatformPct);
    $("custPlatFix").value = String(pState.customPlatformFixed);
    $("custPayPct").value = String(pState.customPaymentPct);
    $("custPayFix").value = String(pState.customPaymentFixed);
    $("custRegPct").value = String(pState.customRegulatoryPct);
    $("custCap").value = String(pState.customFeeCap);

    syncCurrencyStepsAndChips();
    renderPlatformOptionsUI();
  }

  function applyTranslations() {
    const d = dict();
    document.documentElement.lang = state.lang;

    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      const key = el.getAttribute("data-i18n");
      if (d[key] !== undefined) el.textContent = d[key];
    });
    $("scenarioNameInput").placeholder = d.scenarioNamePlaceholder;

    const pageCfg = window.FEECLEAR_PAGE_CONFIG;
    if (pageCfg && pageCfg.lockInitialHeading && state.currentPlatform === pageCfg.platform && state.lang === pageCfg.lang) {
      $("page-heading").textContent = pageCfg.heading;
      $("page-subtitle").textContent = pageCfg.subtitle;
    } else {
      const pTitleMap = { etsy: "Etsy", fiverr: "Fiverr", stripe: "Stripe", paypal: "PayPal", gumroad: "Gumroad", payhip: "Payhip" };
      const pName = pTitleMap[state.currentPlatform] || "Etsy";
      $("page-heading").textContent = d.titleTpl.replace("{p}", pName);
      $("page-subtitle").textContent = d.subTpl;
    }

    syncCurrencyStepsAndChips();
    renderPlatformOptionsUI();
    renderFxStatusBar();
    recalculateAndRender();
    renderSavedScenariosTable();
  }

  function makeBreakdownRow(className, leftText, rightText, useStrongRight) {
    const row = mkEl("div", className);
    row.appendChild(mkEl("span", null, leftText));
    row.appendChild(mkEl(useStrongRight ? "strong" : "span", null, rightText));
    return row;
  }

  function recalculateAndRender() {
    const d = dict();
    const params = buildEngineParams();
    const res = Engine.evaluateOrder(params);
    state.lastEvalResult = res;

    $("rate-badge").textContent = Engine.getDynamicBadge(params);
    $("effective-fee-tag").textContent = `${d.effFee}: ${res.effectiveFeePct.toFixed(1)}%`;

    // Contextual Warnings (including Stripe official minimum charge check)
    const warnMsgs = [];
    if (res.warnings.indexOf("below_stripe_min_charge") !== -1) {
      warnMsgs.push(d.minChargeWarnTpl.replace("{min}", formatMoney(res.minExecutableChargeInSale, res.saleCurrency)));
    }
    if (res.warnings.indexOf("paypal_currency_not_in_standard_table") !== -1) warnMsgs.push(d.paypalWarnText);
    if (res.warnings.indexOf("two_stage_fx_active") !== -1) warnMsgs.push(d.twoStageWarnText);
    if (res.warnings.indexOf("unverified_stage1_buyer_fx") !== -1) warnMsgs.push(d.unverifiedStage1WarnText);
    const warnEl = $("paypalWarningBox");
    if (warnMsgs.length > 0) {
      warnEl.textContent = warnMsgs.join(" ");
      warnEl.classList.add("visible");
    } else {
      warnEl.classList.remove("visible");
    }

    // 3-Tier Output Cards
    $("tier1Value").textContent = formatMoney(res.balanceAfterPlatformFees, res.settlementCurrency);
    $("tier2Value").textContent = formatMoney(res.estimatedBankPayout, res.payoutCurrency);

    const isLoss = res.estimatedOrderProfitPayout < 0;
    $("net-box").classList.toggle("negative", isLoss);
    $("netProfitDisplay").textContent = formatMoney(res.estimatedOrderProfitPayout, res.payoutCurrency);
    $("marginDisplay").textContent = `${res.profitMarginPct.toFixed(1)}% ${d.marginWord}`;

    if (res.saleCurrency !== res.payoutCurrency) {
      $("netSecondaryEquiv").style.display = "block";
      $("netSecondaryEquiv").textContent = `${d.inSaleEquiv} ${formatMoney(res.estimatedOrderProfitSale, res.saleCurrency)}`;
    } else {
      $("netSecondaryEquiv").style.display = "none";
    }

    $("mobileQuickProfit").textContent = `${d.legProfit}: ${formatMoney(res.estimatedOrderProfitPayout, res.payoutCurrency)}`;

    // Verified Executable Min Sale Price, Math Break-Even & Forward-Verified Max Safe Discount
    const decMetrics = Engine.computeDecisionMetrics(params);
    $("breakEvenDisplay").textContent = decMetrics.breakEvenPrice !== null
      ? formatMoney(decMetrics.breakEvenPrice, res.saleCurrency)
      : "—";
    const beSubEl = $("breakEvenSubNote");
    if (beSubEl) {
      if (decMetrics.minChargeFloorApplied && decMetrics.mathBreakEvenPrice !== null) {
        beSubEl.style.display = "block";
        beSubEl.textContent = d.mathBreakEvenSubTpl
          .replace("{math}", formatShortMoney(decMetrics.mathBreakEvenPrice, res.saleCurrency))
          .replace("{min}", formatShortMoney(decMetrics.breakEvenPrice, res.saleCurrency));
      } else {
        beSubEl.style.display = "none";
      }
    }
    $("maxDiscountDisplay").textContent = decMetrics.maxDiscountPct !== null
      ? `${decMetrics.maxDiscountPct.toFixed(2)}%`
      : d.naInLoss;

    // Stacked Bar vs Zero Revenue vs Loss State
    const lossAlert = $("lossAlertBox");
    const barWrap = $("barWrap");
    if (res.orderRevenue <= 0) {
      lossAlert.classList.remove("visible");
      barWrap.style.display = "block";
      $("bar-profit").style.width = "0%";
      $("bar-fees").style.width = "0%";
      $("bar-costs").style.width = "0%";
      $("leg-profit").textContent = "0%";
      $("leg-fees").textContent = "0%";
      $("leg-costs").textContent = "0%";
    } else if (isLoss) {
      const deficitAmt = formatMoney(Math.abs(res.estimatedOrderProfitPayout), res.payoutCurrency);
      lossAlert.textContent = d.lossAlertTpl.replace("{amt}", deficitAmt);
      lossAlert.classList.add("visible");
      barWrap.style.display = "none";
    } else {
      lossAlert.classList.remove("visible");
      barWrap.style.display = "block";
      const totalRevInPayout = res.orderRevenue * res.midRate;
      const pPct = totalRevInPayout > 0 ? Math.max(0, (res.estimatedOrderProfitPayout / totalRevInPayout) * 100) : 0;
      const cPct = totalRevInPayout > 0 ? Math.max(0, (res.operatingCostsInPayout / totalRevInPayout) * 100) : 0;
      const fPct = Math.max(0, 100 - pPct - cPct);
      $("bar-profit").style.width = `${pPct.toFixed(2)}%`;
      $("bar-fees").style.width = `${fPct.toFixed(2)}%`;
      $("bar-costs").style.width = `${cPct.toFixed(2)}%`;
      $("leg-profit").textContent = `${pPct.toFixed(1)}%`;
      $("leg-fees").textContent = `${fPct.toFixed(1)}%`;
      $("leg-costs").textContent = `${cPct.toFixed(1)}%`;
    }

    // Safe DOM Breakdown Rows
    const bList = $("breakdown-list");
    bList.textContent = "";
    bList.appendChild(makeBreakdownRow("b-row", d.grossPay, formatMoney(res.orderRevenue, res.saleCurrency), true));
    res.feeLines.forEach(function (line) {
      const name = d[line.labelKey] || line.labelKey;
      bList.appendChild(makeBreakdownRow("b-row muted", `— ${name} (${line.detail})`, `-${formatMoney(line.amount, res.saleCurrency)}`, false));
    });
    bList.appendChild(makeBreakdownRow("b-row subtotal-row", d.tier1Label, formatMoney(res.balanceAfterPlatformFees, res.settlementCurrency), false));

    if (res.withdrawalFeeInSettle > 0) {
      bList.appendChild(makeBreakdownRow("b-row muted", `— ${d.withdrawBatchFee}`, `-${formatMoney(res.withdrawalFeeInSettle, res.settlementCurrency)}`, false));
    }
    if (res.externalFxSpreadLossInSettle > 0) {
      bList.appendChild(makeBreakdownRow("b-row muted", `— ${d.extFxLoss} (${state.externalFxSpreadPct}%)`, `-${formatMoney(res.externalFxSpreadLossInSettle, res.settlementCurrency)}`, false));
    }
    if (res.externalFxFixedInPayout > 0) {
      bList.appendChild(makeBreakdownRow("b-row muted", `— ${d.extFxFixedRow}`, `-${formatMoney(res.externalFxFixedInPayout, res.payoutCurrency)}`, false));
    }
    bList.appendChild(makeBreakdownRow("b-row payout-row", d.tier2Label, formatMoney(res.estimatedBankPayout, res.payoutCurrency), false));

    if (res.operatingCostsInPayout > 0) {
      bList.appendChild(makeBreakdownRow("b-row muted", `— ${d.opCostsRow}`, `-${formatMoney(res.operatingCostsInPayout, res.payoutCurrency)}`, false));
    }

    // Reverse Solver
    const pState = state.platforms[state.currentPlatform];
    const revSolve = Engine.solveTargetPrice(params, pState.reverseTarget, pState.reverseMode);
    state.lastReverseResult = revSolve;

    if (revSolve.feasible && revSolve.recommendedSalePrice !== null) {
      $("recommendedPrice").textContent = formatMoney(revSolve.recommendedSalePrice, res.saleCurrency);
      $("applyReverseBtn").style.display = "inline-block";
    } else {
      $("recommendedPrice").textContent = d.unreachableMsg;
      $("applyReverseBtn").style.display = "none";
    }

    // Hypothetical Stage-2 FX Simulator
    if (res.settlementCurrency !== res.payoutCurrency) {
      const altParams = Object.assign({}, params, {
        payoutFxMode: "spread_fee",
        externalFxSpreadPct: state.altSimSpreadPct,
        externalFxFixedFeePayout: state.altSimFixedFeePayout
      });
      const altRes = Engine.evaluateOrder(altParams);
      const diffPayout = Engine.roundMoney(altRes.estimatedBankPayout - res.estimatedBankPayout, res.payoutCurrency);
      const sign = diffPayout > 0 ? "+" : "";
      $("fxSimDiffOutput").textContent = `${sign}${formatMoney(diffPayout, res.payoutCurrency)} (${formatMoney(altRes.estimatedBankPayout, res.payoutCurrency)})`;
      $("fxSimDiffOutput").style.color = diffPayout > 0 ? "var(--green)" : (diffPayout < 0 ? "var(--rose)" : "var(--text)");
    }

    // Payhip Monthly Plan Upgrade & Break-Even Comparison Card (Safe DOM)
    const phBox = $("payhipPlanBox");
    if (phBox) {
      if (state.currentPlatform === "payhip" && state.sellerCountry !== "CUSTOM") {
        const pState = state.platforms.payhip;
        const cmp = Engine.comparePayhipPlans(pState.payhipMonthlySales);
        const o = d.opts;
        phBox.style.display = "block";
        phBox.textContent = "";
        phBox.appendChild(mkEl("div", "payhip-plan-title", o.payhipBreakEvenTitle));
        phBox.appendChild(mkEl("div", "payhip-plan-sub", o.payhipBreakEvenSub));

        const grid = mkEl("div", "payhip-plan-grid");
        const plans = [
          { key: "free", name: "Free ($0 + 5%)", cost: cmp.freeCostUsd, meta: "Best < $966.67/mo" },
          { key: "plus", name: "Plus ($29 + 2%)", cost: cmp.plusCostUsd, meta: "Break-even: $966.67/mo" },
          { key: "pro", name: "Pro ($99 + 0%)", cost: cmp.proCostUsd, meta: "Break-even: $3,500/mo" }
        ];
        plans.forEach(function (pl) {
          const card = mkEl("div", "payhip-tier-card" + (cmp.recommendedPlan === pl.key ? " recommended" : ""));
          card.appendChild(mkEl("div", "payhip-tier-name", pl.name));
          card.appendChild(mkEl("div", "payhip-tier-cost", formatMoney(pl.cost, "USD") + "/mo"));
          card.appendChild(mkEl("div", "payhip-tier-meta", pl.meta));
          grid.appendChild(card);
        });
        phBox.appendChild(grid);

        const recLabelMap = { free: "Free ($0/mo + 5%)", plus: "Plus ($29/mo + 2%)", pro: "Pro ($99/mo + 0%)" };
        const recText = `${o.payhipRecPrefix} ${recLabelMap[cmp.recommendedPlan]}${cmp.savingsVsFreeUsd > 0 ? ` · ${o.payhipSaveVsFree} ${formatMoney(cmp.savingsVsFreeUsd, "USD")}/mo` : ""}`;
        phBox.appendChild(mkEl("div", "payhip-plan-rec", recText));
      } else {
        phBox.style.display = "none";
      }
    }

    clearTimeout(ariaDebounceTimer);
    ariaDebounceTimer = setTimeout(function () {
      $("srLiveSummary").textContent = `${d.tier2Label}: ${formatMoney(res.estimatedBankPayout, res.payoutCurrency)}. ${d.tier3Label}: ${formatMoney(res.estimatedOrderProfitPayout, res.payoutCurrency)}.`;
    }, 500);
  }

  async function copyTextWithFallback(text, triggerBtn) {
    const d = dict();
    $("copyFallbackBox").classList.remove("visible");
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      const original = triggerBtn.textContent;
      triggerBtn.textContent = d.copiedMsg;
      setTimeout(function () { triggerBtn.textContent = original; }, 1600);
    } catch (err) {
      $("copyFallbackTextarea").value = text;
      $("copyFallbackBox").classList.add("visible");
      $("copyFallbackTextarea").focus();
      $("copyFallbackTextarea").select();
    }
  }

  function buildFullTextSummary() {
    const res = state.lastEvalResult;
    if (!res) return "";
    const pState = state.platforms[state.currentPlatform];
    return [
      `=== FeeClear Calculation Breakdown (${res.ruleVersion}) ===`,
      `Platform: ${state.currentPlatform.toUpperCase()} (${state.sellerCountry})`,
      `Currencies: Sale ${res.saleCurrency} -> Settlement ${res.settlementCurrency} -> Bank ${res.payoutCurrency}`,
      `Sale Price: ${formatMoney(pState.salePrice, res.saleCurrency)}${pState.discountPct > 0 ? ` (-${pState.discountPct}% discount)` : ""}`,
      `Order Revenue: ${formatMoney(res.orderRevenue, res.saleCurrency)}`,
      `Total Platform & Payment Fees: -${formatMoney(res.totalPlatformFeesInSale, res.saleCurrency)}`,
      `1) Balance After Platform Fees: ${formatMoney(res.balanceAfterPlatformFees, res.settlementCurrency)}`,
      `2) Estimated Bank Payout: ${formatMoney(res.estimatedBankPayout, res.payoutCurrency)} (Source: ${state.fx.source} ${state.fx.rateDate})`,
      `Separately Paid Operating Costs: -${formatMoney(res.operatingCostsInPayout, res.payoutCurrency)}`,
      `3) Estimated Order Profit: ${formatMoney(res.estimatedOrderProfitPayout, res.payoutCurrency)} (${res.profitMarginPct.toFixed(1)}%)`
    ].join("\n");
  }

  function buildShareableLink() {
    saveCurrentInputsToPlatformState(false);
    const pState = state.platforms[state.currentPlatform];
    const payload = {
      v: Engine.RULE_VERSION,
      l: state.lang,
      p: state.currentPlatform,
      c: state.sellerCountry,
      sc: state.saleCurrency,
      stc: state.settlementCurrency,
      pc: state.payoutCurrency,
      pfm: state.payoutFxMode,
      es: state.externalFxSpreadPct,
      ef: state.externalFxFixedFeePayout,
      cr: state.customExecutedRate,
      d: pState,
      fx: {
        r: state.fx.usdRates,
        src: state.fx.source,
        dt: state.fx.rateDate
      }
    };
    const encoded = encodeSharePayload(payload);
    const baseUrl = window.location.href.split("#")[0];
    return `${baseUrl}#s=${encoded}`;
  }

  function restoreFromShareHashIfPresent() {
    const hash = window.location.hash || "";
    if (hash.indexOf("#s=") !== 0) return false;
    const rawDecoded = decodeSharePayload(hash.slice(3));
    const validated = Engine.validateSharePayload(rawDecoded, createDefaultPlatformState);

    if (!validated.ok) {
      state.versionBannerInfo = {
        type: "bad",
        oldV: validated.incomingVersion || validated.reason || "invalid"
      };
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      return false;
    }

    if (validated.versionStatus === "legacy_warning") {
      state.versionBannerInfo = { type: "legacy", oldV: validated.incomingVersion };
    } else {
      state.versionBannerInfo = null;
    }

    if (validated.lang && I18N[validated.lang]) state.lang = validated.lang;
    state.currentPlatform = validated.platform;
    state.sellerCountry = validated.sellerCountry;
    state.saleCurrency = validated.saleCurrency;
    state.settlementCurrency = validated.settlementCurrency;
    state.payoutCurrency = validated.payoutCurrency;
    state.payoutFxMode = validated.payoutFxMode;
    state.externalFxSpreadPct = validated.externalFxSpreadPct;
    state.externalFxFixedFeePayout = validated.externalFxFixedFeePayout;
    state.customExecutedRate = validated.customExecutedRate;
    state.platforms[validated.platform] = validated.platformState;
    state.isViewingSharedSnapshot = true;

    if (validated.fxSnapshot) {
      state.fx.usdRates = validated.fxSnapshot.usdRates;
      state.fx.status = "shared";
      state.fx.source = validated.fxSnapshot.source;
      state.fx.rateDate = validated.fxSnapshot.rateDate;
      state.fx.fetchedAt = "";
    }
    return true;
  }

  function restoreWorkspaceFromStorage() {
    const saved = safeStorageGet(getWorkspaceStorageKey());
    if (!saved || typeof saved !== "object") return false;
    state.lang = Engine.validEnum(saved.lang, Engine.ALLOWED_ENUMS.lang, state.lang);
    state.currentPlatform = Engine.validEnum(saved.currentPlatform, Engine.ALLOWED_ENUMS.platform, state.currentPlatform);
    state.sellerCountry = Engine.validEnum(saved.sellerCountry, Engine.ALLOWED_ENUMS.sellerCountry, state.sellerCountry);
    state.saleCurrency = Engine.validEnum(saved.saleCurrency, Engine.ALLOWED_ENUMS.currency, state.saleCurrency);
    state.settlementCurrency = Engine.validEnum(saved.settlementCurrency, Engine.ALLOWED_ENUMS.currency, Engine.getDefaultSettlementCurrency(state.currentPlatform, state.sellerCountry, state.saleCurrency));
    state.payoutCurrency = Engine.validEnum(saved.payoutCurrency, Engine.ALLOWED_ENUMS.currency, state.payoutCurrency);
    state.payoutFxMode = Engine.validEnum(saved.payoutFxMode, Engine.ALLOWED_ENUMS.payoutFxMode, state.payoutFxMode);
    state.externalFxSpreadPct = Engine.clampNum(saved.externalFxSpreadPct, 0, 30, 1.5);
    state.externalFxFixedFeePayout = Engine.clampNum(saved.externalFxFixedFeePayout, 0, 1e6, 0);
    state.customExecutedRate = Engine.clampNum(saved.customExecutedRate, 0.000001, 1e7, 1);

    if (saved.platforms && typeof saved.platforms === "object") {
      PLATFORM_LIST.forEach(function (p) {
        if (saved.platforms[p]) {
          state.platforms[p] = Engine.sanitizePlatformState(p, saved.platforms[p], createDefaultPlatformState(p));
        }
      });
    }
    return true;
  }

  function getSavedScenarios() {
    const arr = safeStorageGet(STORAGE_KEYS.SCENARIOS);
    return Array.isArray(arr) ? arr : [];
  }

  // Safe DOM Table Renderer for Saved Scenarios (Zero innerHTML interpolation!)
  function renderSavedScenariosTable() {
    const d = dict();
    const list = getSavedScenarios();
    const wrap = $("savedTableContainer");
    wrap.textContent = "";

    if (list.length === 0) {
      const p = mkEl("p", null, d.savedEmpty);
      p.style.fontSize = "0.86rem";
      p.style.color = "var(--text-muted)";
      wrap.appendChild(p);
      return;
    }

    const scrollDiv = mkEl("div", "table-scroll-wrap");
    const table = mkEl("table", "data-table");
    const thead = mkEl("thead");
    const hr = mkEl("tr");
    [d.colName, d.colPlat, d.colPrice, d.colPayout, d.colProfit, d.colAct].forEach(function (h) {
      hr.appendChild(mkEl("th", null, h));
    });
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = mkEl("tbody");
    list.forEach(function (item) {
      const tr = mkEl("tr");
      const tdName = mkEl("td");
      tdName.appendChild(mkEl("strong", null, String(item.name || "").slice(0, 80)));
      tr.appendChild(tdName);

      tr.appendChild(mkEl("td", null, `${String(item.platform || "").toUpperCase()} (${item.sellerCountry || "US"})`));
      tr.appendChild(mkEl("td", null, formatMoney(item.salePrice, item.saleCurrency || "USD")));
      tr.appendChild(mkEl("td", null, formatMoney(item.estimatedBankPayout, item.payoutCurrency || "USD")));

      const tdProfit = mkEl("td", null, formatMoney(item.estimatedOrderProfitPayout, item.payoutCurrency || "USD"));
      tdProfit.style.fontWeight = "700";
      tdProfit.style.color = item.estimatedOrderProfitPayout < 0 ? "var(--rose)" : "var(--green)";
      tr.appendChild(tdProfit);

      const tdAct = mkEl("td");
      const btnLoad = mkEl("button", "btn-reset", d.loadBtn);
      btnLoad.type = "button";
      btnLoad.addEventListener("click", function () {
        clearShareHashOnUserEdit();
        const plat = Engine.validEnum(item.platform, Engine.ALLOWED_ENUMS.platform, "etsy");
        state.currentPlatform = plat;
        state.sellerCountry = Engine.validEnum(item.sellerCountry, Engine.ALLOWED_ENUMS.sellerCountry, "US");
        state.saleCurrency = Engine.validEnum(item.saleCurrency, Engine.ALLOWED_ENUMS.currency, "USD");
        state.settlementCurrency = Engine.validEnum(item.settlementCurrency, Engine.ALLOWED_ENUMS.currency, Engine.getDefaultSettlementCurrency(plat, state.sellerCountry, state.saleCurrency));
        state.payoutCurrency = Engine.validEnum(item.payoutCurrency, Engine.ALLOWED_ENUMS.currency, "USD");
        state.payoutFxMode = Engine.validEnum(item.payoutFxMode, Engine.ALLOWED_ENUMS.payoutFxMode, "spread_fee");
        state.externalFxSpreadPct = Engine.clampNum(item.externalFxSpreadPct, 0, 30, 1.5);
        state.externalFxFixedFeePayout = Engine.clampNum(item.externalFxFixedFeePayout, 0, 1e6, 0);
        state.customExecutedRate = Engine.clampNum(item.customExecutedRate, 0.000001, 1e7, 1);
        state.platforms[plat] = Engine.sanitizePlatformState(plat, item.pState, createDefaultPlatformState(plat));
        syncTopBarSelectorsFromState();
        switchPlatformTab(plat, true);
      });

      const btnDel = mkEl("button", "btn-reset", d.delBtn);
      btnDel.type = "button";
      btnDel.style.marginLeft = "4px";
      btnDel.addEventListener("click", function () {
        const next = getSavedScenarios().filter(function (x) { return x.id !== item.id; });
        safeStorageSet(STORAGE_KEYS.SCENARIOS, next);
        renderSavedScenariosTable();
      });

      tdAct.appendChild(btnLoad);
      tdAct.appendChild(btnDel);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    scrollDiv.appendChild(table);
    wrap.appendChild(scrollDiv);
  }

  function switchPlatformTab(targetPlatform, skipSaveCurrent) {
    if (!skipSaveCurrent) {
      saveCurrentInputsToPlatformState(true);
    }
    state.currentPlatform = targetPlatform;

    document.querySelectorAll(".tab-btn").forEach(function (btn) {
      const selected = btn.getAttribute("data-platform") === targetPlatform;
      btn.setAttribute("aria-selected", selected ? "true" : "false");
      btn.tabIndex = selected ? 0 : -1;
    });

    loadPlatformStateIntoInputs();
    applyTranslations();
    if (!state.isViewingSharedSnapshot) {
      persistWorkspace();
    }
  }

  function syncTopBarSelectorsFromState() {
    $("langSelect").value = state.lang;
    $("sellerCountry").value = state.sellerCountry;
    $("saleCurrency").value = state.saleCurrency;
    $("settlementCurrency").value = state.settlementCurrency;
    $("payoutCurrency").value = state.payoutCurrency;
    $("payoutFxModeSelect").value = state.payoutFxMode;
    $("extSpreadInput").value = String(state.externalFxSpreadPct);
    $("extFixedInput").value = String(state.externalFxFixedFeePayout);
    $("customRateInput").value = String(state.customExecutedRate);
    $("altSimSpreadInput").value = String(state.altSimSpreadPct);
    $("altSimFixedInput").value = String(state.altSimFixedFeePayout);
  }

  function bindEvents() {
    const tabBtns = Array.from(document.querySelectorAll(".tab-btn"));
    tabBtns.forEach(function (btn, idx) {
      btn.addEventListener("click", function () {
        const nextPlat = btn.getAttribute("data-platform");
        saveCurrentInputsToPlatformState(true);
        state.settlementCurrency = Engine.getDefaultSettlementCurrency(nextPlat, state.sellerCountry, state.saleCurrency);
        $("settlementCurrency").value = state.settlementCurrency;
        switchPlatformTab(nextPlat, true);
      });
      btn.addEventListener("keydown", function (ev) {
        if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
          ev.preventDefault();
          const dir = ev.key === "ArrowRight" ? 1 : -1;
          const nextIdx = (idx + dir + tabBtns.length) % tabBtns.length;
          tabBtns[nextIdx].focus();
          tabBtns[nextIdx].click();
        }
      });
    });

    $("langSelect").addEventListener("change", function () {
      state.lang = Engine.validEnum($("langSelect").value, Engine.ALLOWED_ENUMS.lang, "en");
      applyTranslations();
      persistWorkspace();
    });

    $("sellerCountry").addEventListener("change", function () {
      saveCurrentInputsToPlatformState(true);
      state.sellerCountry = Engine.validEnum($("sellerCountry").value, Engine.ALLOWED_ENUMS.sellerCountry, "US");
      state.settlementCurrency = Engine.getDefaultSettlementCurrency(state.currentPlatform, state.sellerCountry, state.saleCurrency);
      $("settlementCurrency").value = state.settlementCurrency;
      renderPlatformOptionsUI();
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("saleCurrency").addEventListener("change", function () {
      clearShareHashOnUserEdit();
      const prevCurr = state.saleCurrency;
      state.saleCurrency = Engine.validEnum($("saleCurrency").value, Engine.ALLOWED_ENUMS.currency, "USD");
      $("convertAmountsBtn").setAttribute("data-prev-curr", prevCurr);
      if (state.sellerCountry === "CUSTOM") {
        state.settlementCurrency = state.saleCurrency;
        $("settlementCurrency").value = state.settlementCurrency;
      }
      syncCurrencyStepsAndChips();
      renderPlatformOptionsUI();
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("settlementCurrency").addEventListener("change", function () {
      clearShareHashOnUserEdit();
      state.settlementCurrency = Engine.validEnum($("settlementCurrency").value, Engine.ALLOWED_ENUMS.currency, "USD");
      state.customExecutedRate = Number(Engine.getMidRate(state.settlementCurrency, state.payoutCurrency, state.fx.usdRates).toFixed(4));
      $("customRateInput").value = String(state.customExecutedRate);
      renderPlatformOptionsUI();
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("payoutCurrency").addEventListener("change", function () {
      clearShareHashOnUserEdit();
      state.payoutCurrency = Engine.validEnum($("payoutCurrency").value, Engine.ALLOWED_ENUMS.currency, "USD");
      state.customExecutedRate = Number(Engine.getMidRate(state.settlementCurrency, state.payoutCurrency, state.fx.usdRates).toFixed(4));
      $("customRateInput").value = String(state.customExecutedRate);
      syncCurrencyStepsAndChips();
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("swapCurrenciesBtn").addEventListener("click", function () {
      clearShareHashOnUserEdit();
      const prevSale = state.saleCurrency;
      state.saleCurrency = state.payoutCurrency;
      state.payoutCurrency = prevSale;
      $("saleCurrency").value = state.saleCurrency;
      $("payoutCurrency").value = state.payoutCurrency;
      $("convertAmountsBtn").setAttribute("data-prev-curr", prevSale);
      state.customExecutedRate = Number(Engine.getMidRate(state.settlementCurrency, state.payoutCurrency, state.fx.usdRates).toFixed(4));
      $("customRateInput").value = String(state.customExecutedRate);
      syncCurrencyStepsAndChips();
      renderPlatformOptionsUI();
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("convertAmountsBtn").addEventListener("click", function () {
      clearShareHashOnUserEdit();
      const fromCurr = $("convertAmountsBtn").getAttribute("data-prev-curr") || state.payoutCurrency;
      if (!fromCurr || fromCurr === state.saleCurrency) return;
      const r = Engine.getMidRate(fromCurr, state.saleCurrency, state.fx.usdRates);
      ["salePrice", "shippingCharged", "buyerTaxCollected"].forEach(function (id) {
        const val = parseFloat($(id).value) || 0;
        $(id).value = String(Engine.roundMoney(val * r, state.saleCurrency));
      });
      if ($("costCurrMode").value === "sale") {
        ["itemCost", "shippingCost", "adAcquisitionCost"].forEach(function (id) {
          const val = parseFloat($(id).value) || 0;
          $(id).value = String(Engine.roundMoney(val * r, state.saleCurrency));
        });
      }
      $("convertAmountsBtn").setAttribute("data-prev-curr", state.saleCurrency);
      saveCurrentInputsToPlatformState(true);
      recalculateAndRender();
    });

    $("payoutFxModeSelect").addEventListener("change", function () {
      clearShareHashOnUserEdit();
      state.payoutFxMode = Engine.validEnum($("payoutFxModeSelect").value, Engine.ALLOWED_ENUMS.payoutFxMode, "spread_fee");
      if (state.payoutFxMode === "custom_rate") {
        state.customExecutedRate = Number(Engine.getMidRate(state.settlementCurrency, state.payoutCurrency, state.fx.usdRates).toFixed(4));
        $("customRateInput").value = String(state.customExecutedRate);
      }
      renderFxStatusBar();
      recalculateAndRender();
      persistWorkspace();
    });

    $("stage1SpreadInput").addEventListener("input", function () {
      saveCurrentInputsToPlatformState(true);
      recalculateAndRender();
    });

    $("extSpreadInput").addEventListener("input", function () {
      clearShareHashOnUserEdit();
      state.externalFxSpreadPct = Engine.clampNum($("extSpreadInput").value, 0, 30, 0);
      recalculateAndRender();
      persistWorkspace();
    });

    $("extFixedInput").addEventListener("input", function () {
      clearShareHashOnUserEdit();
      state.externalFxFixedFeePayout = Engine.clampNum($("extFixedInput").value, 0, 1e6, 0);
      recalculateAndRender();
      persistWorkspace();
    });

    $("customRateInput").addEventListener("input", function () {
      clearShareHashOnUserEdit();
      const v = parseFloat($("customRateInput").value);
      if (Number.isFinite(v) && v > 0) state.customExecutedRate = v;
      recalculateAndRender();
      persistWorkspace();
    });

    $("refreshFxBtn").addEventListener("click", function () {
      state.fx.status = "fallback";
      syncExchangeRates(true);
    });

    $("useLiveFxBtn").addEventListener("click", function () {
      state.isViewingSharedSnapshot = false;
      state.fx.status = "fallback";
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
      }
      syncExchangeRates(true);
    });

    $("resetTabBtn").addEventListener("click", function () {
      clearShareHashOnUserEdit();
      const pageCfg = window.FEECLEAR_PAGE_CONFIG;
      if (pageCfg && pageCfg.defaults && state.currentPlatform === pageCfg.platform) {
        state.platforms[state.currentPlatform] = Engine.sanitizePlatformState(pageCfg.platform, pageCfg.defaults, createDefaultPlatformState(pageCfg.platform));
      } else {
        state.platforms[state.currentPlatform] = createDefaultPlatformState(state.currentPlatform);
      }
      loadPlatformStateIntoInputs();
      recalculateAndRender();
      persistWorkspace();
    });

    [
      "salePrice", "shippingCharged", "buyerTaxCollected", "discountPct",
      "itemCost", "shippingCost", "adAcquisitionCost",
      "custPlatPct", "custPlatFix", "custPayPct", "custPayFix", "custRegPct", "custCap",
      "targetNetInput"
    ].forEach(function (id) {
      $(id).addEventListener("input", function () {
        saveCurrentInputsToPlatformState(true);
        recalculateAndRender();
      });
    });

    $("costCurrMode").addEventListener("change", function () {
      saveCurrentInputsToPlatformState(true);
      syncCurrencyStepsAndChips();
      recalculateAndRender();
    });

    $("reverseModeSelect").addEventListener("change", function () {
      saveCurrentInputsToPlatformState(true);
      syncCurrencyStepsAndChips();
      recalculateAndRender();
    });

    $("applyReverseBtn").addEventListener("click", function () {
      if (state.lastReverseResult && state.lastReverseResult.feasible && state.lastReverseResult.recommendedSalePrice !== null) {
        $("salePrice").value = String(state.lastReverseResult.recommendedSalePrice);
        saveCurrentInputsToPlatformState(true);
        recalculateAndRender();
      }
    });

    $("altSimSpreadInput").addEventListener("input", function () {
      state.altSimSpreadPct = Engine.clampNum($("altSimSpreadInput").value, 0, 30, 0);
      recalculateAndRender();
    });

    $("altSimFixedInput").addEventListener("input", function () {
      state.altSimFixedFeePayout = Engine.clampNum($("altSimFixedInput").value, 0, 1e6, 0);
      recalculateAndRender();
    });

    $("copyBtn").addEventListener("click", function () {
      copyTextWithFallback(buildFullTextSummary(), $("copyBtn"));
    });

    // Does NOT stick #s=... into window.location.hash, preventing edit-then-reload overwrite!
    $("shareBtn").addEventListener("click", function () {
      const url = buildShareableLink();
      copyTextWithFallback(url, $("shareBtn"));
    });

    // Inline Scenario Save (No blocking window.prompt!)
    $("saveScenarioBtn").addEventListener("click", function () {
      saveCurrentInputsToPlatformState(false);
      const d = dict();
      const res = state.lastEvalResult;
      if (!res) return;
      const list = getSavedScenarios();
      const rawTyped = $("scenarioNameInput").value.trim();
      const defaultName = `${state.currentPlatform.toUpperCase()} (${state.sellerCountry}) ${formatShortMoney(state.platforms[state.currentPlatform].salePrice, state.saleCurrency)}`;
      const cleanName = (rawTyped || defaultName).slice(0, 80);

      list.unshift({
        id: "sc_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        name: cleanName,
        platform: state.currentPlatform,
        sellerCountry: state.sellerCountry,
        saleCurrency: state.saleCurrency,
        settlementCurrency: state.settlementCurrency,
        payoutCurrency: state.payoutCurrency,
        payoutFxMode: state.payoutFxMode,
        externalFxSpreadPct: state.externalFxSpreadPct,
        externalFxFixedFeePayout: state.externalFxFixedFeePayout,
        customExecutedRate: state.customExecutedRate,
        salePrice: state.platforms[state.currentPlatform].salePrice,
        estimatedBankPayout: res.estimatedBankPayout,
        estimatedOrderProfitPayout: res.estimatedOrderProfitPayout,
        pState: JSON.parse(JSON.stringify(state.platforms[state.currentPlatform]))
      });
      safeStorageSet(STORAGE_KEYS.SCENARIOS, list.slice(0, 30));
      $("scenarioNameInput").value = "";
      renderSavedScenariosTable();

      const btn = $("saveScenarioBtn");
      const orig = btn.textContent;
      btn.textContent = d.savedToastMsg;
      setTimeout(function () { btn.textContent = orig; }, 1400);
    });
  }

  function init() {
    const pageCfg = window.FEECLEAR_PAGE_CONFIG || null;
    if (pageCfg) {
      state.lang = Engine.validEnum(pageCfg.lang, Engine.ALLOWED_ENUMS.lang, "en");
      state.currentPlatform = Engine.validEnum(pageCfg.platform, Engine.ALLOWED_ENUMS.platform, "etsy");
      state.sellerCountry = Engine.validEnum(pageCfg.sellerCountry, Engine.ALLOWED_ENUMS.sellerCountry, "US");
      state.saleCurrency = Engine.validEnum(pageCfg.saleCurrency, Engine.ALLOWED_ENUMS.currency, "USD");
      state.settlementCurrency = Engine.validEnum(pageCfg.settlementCurrency, Engine.ALLOWED_ENUMS.currency, Engine.getDefaultSettlementCurrency(state.currentPlatform, state.sellerCountry, state.saleCurrency));
      state.payoutCurrency = Engine.validEnum(pageCfg.payoutCurrency, Engine.ALLOWED_ENUMS.currency, state.settlementCurrency);
      if (pageCfg.defaults && typeof pageCfg.defaults === "object") {
        state.platforms[state.currentPlatform] = Engine.sanitizePlatformState(state.currentPlatform, pageCfg.defaults, createDefaultPlatformState(state.currentPlatform));
      }
    } else {
      state.lang = detectBrowserLang();
      const defaultPayoutMap = { zh: "CNY", en: "USD", es: "EUR", de: "EUR", fr: "EUR", ja: "JPY", pt: "BRL" };
      state.payoutCurrency = defaultPayoutMap[state.lang] || "USD";
      state.settlementCurrency = Engine.getDefaultSettlementCurrency(state.currentPlatform, state.sellerCountry, state.saleCurrency);
    }

    populateStaticSelectors();

    const restoredFromHash = restoreFromShareHashIfPresent();
    if (!restoredFromHash) {
      restoreWorkspaceFromStorage();
    }

    syncTopBarSelectorsFromState();
    bindEvents();
    switchPlatformTab(state.currentPlatform, true);

    if (!restoredFromHash || state.fx.status !== "shared") {
      syncExchangeRates(false);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
