/* سعر اليوم — يبني الموقع الثابت (site/) من أسعار حقيقية. تشغيل: node build.js  — للمعاينة بدون إنترنت: node build.js --mock */
import fs from "node:fs";
import path from "node:path";
import { CUR, VS_TRY, KARATS, TR_COINS, renderBody, cross, crossOfficial, gram, silverGram, ozUsd, fmt, pct, fmtPct, spark, merge, sypNew, marketMap, mid, boardCards, boardLine, boardPairs, PAIR_NAMES } from "./core.js";
import { GUIDES } from "./guides.js";
import { DEFAULT_FEEDS, EN_FEEDS, RX_EN, fetchNews, mockNews, mockNewsEn, tickerOf } from "./news.js";
import { enPages, EN_ALT, EN_NAV } from "./en.js";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "site");
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8"));
const MOCK = process.argv.includes("--mock");
const BASE = CFG.baseUrl.replace(/\/$/, "");
CFG.nameEn ||= "Sooq Rates";
const TG = (CFG.telegram || "").trim().replace(/^@/, "https://t.me/");
const AR_ALT = Object.fromEntries(Object.entries(EN_ALT).map(([a, e]) => [e, a]));

// ---------------------------------------------------------------- البيانات
const ER = "https://open.er-api.com/v6/latest/USD";
const FZ = (tag) => [`https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${tag}/v1/currencies/usd.min.json`,
  tag === "latest" ? "https://latest.currency-api.pages.dev/v1/currencies/usd.min.json" : `https://${tag}.currency-api.pages.dev/v1/currencies/usd.min.json`];
async function getJson(urls, sb = false) {
  for (const u of [].concat(urls)) {
    try {
      const r = await fetch(u, { headers: sb ? { apikey: "sb_publishable_M94vRMvLxnbjVbSJ5E1Fqw_gvugmIYO" } : { "user-agent": "sa3r-build" } });
      if (r.ok) return await r.json();
    } catch {}
  }
  return null;
}
const iso = (d) => d.toISOString().slice(0, 10);

async function load() {
  if (MOCK) return mock();
  const [er, fz] = await Promise.all([getJson(ER), getJson(FZ("latest"))]);
  const now = merge(er, fz);
  if (!now.TRY || !now.XAU) throw new Error("ما وصلت الأسعار — ما رح ننشر نسخة فاضية");
  const days = [];
  const today = new Date();
  for (let i = 30; i >= 1; i--) { const d = new Date(today); d.setUTCDate(d.getUTCDate() - i); days.push(iso(d)); }
  const hist = [];
  for (let i = 0; i < days.length; i += 6) {
    const chunk = await Promise.all(days.slice(i, i + 6).map(async (d) => ({ d, j: await getJson(FZ(d)) })));
    chunk.forEach(({ d, j }) => { if (j && j.usd) hist.push({ d, r: merge(null, j) }); });
  }
  // المعادن لحظياً (xaus.com) — بتغلب على سعر المصدر اليومي
  const spot = await getJson("https://xaus.com/api/v1/spot?compact=1");
  if (spot && spot.spot_usd_oz > 0) now.XAU = 1 / spot.spot_usd_oz;
  if (spot && spot.silver_usd_oz > 0) now.XAG = 1 / spot.silver_usd_oz;
  // سعر السوق لليرة السورية (بيدخله صاحب الموقع من صفحة الإدارة)
  const marketAll = (await getJson(`${SB}/rest/v1/market_rates?select=*&order=sort.asc`, true)) || [];
  const market = marketAll.filter((x) => !x.quote || x.quote === "SYP");
  now.M = marketMap(market);
  const mh = (await getJson(`${SB}/rest/v1/market_rates_history?select=rate_id,buy,sell,at&order=at.asc&at=gte.${iso(new Date(Date.now() - 32 * 864e5))}`, true)) || [];
  attachMarketHistory(hist, market, mh);
  hist.push({ d: iso(today), r: now });
  const posts = (await getJson(`${SB}/rest/v1/site_posts?select=*&published=eq.true&order=created_at.desc&limit=100`, true)) || [];
  const news = await fetchNews(CFG.newsFeeds && CFG.newsFeeds.length ? CFG.newsFeeds : DEFAULT_FEEDS).catch(() => []);
  const newsEn = await fetchNews(CFG.newsFeedsEn && CFG.newsFeedsEn.length ? CFG.newsFeedsEn : EN_FEEDS, { rx: RX_EN, maxAgeDays: 5 }).catch(() => []);
  return { now, hist, market, marketAll, news, newsEn, posts, ts: Date.now(), src: { er: !!er, fz: !!fz, spot: !!spot } };
}
const SB = "https://skkvhplchwxjdaoxoacw.supabase.co";
const SBKEY = "sb_publishable_M94vRMvLxnbjVbSJ5E1Fqw_gvugmIYO";
/** آخر سعر سوق بكل يوم (لأول مدينة بكل عملة)، والأيام الفاضية بتاخد آخر سعر معروف. */
function attachMarketHistory(hist, market, mh) {
  const primary = {}; [...market].sort((a, b) => a.sort - b.sort).forEach((x) => { if (!primary[x.base]) primary[x.base] = x.id; });
  const byDay = {};
  mh.forEach((h) => { const base = h.rate_id.split("-")[0]; if (primary[base] !== h.rate_id) return; (byDay[h.at.slice(0, 10)] ||= {})[base] = mid(h); });
  let last = {};
  hist.forEach((h) => { last = { ...last, ...(byDay[h.d] || {}) }; if (Object.keys(last).length) h.r.M = { ...last }; });
}
function mockPosts(ts) {
  return [
    { id: "1", slug: "20261201-a1b2c3", title: "تقرير اليوم: الذهب قريب من أعلى مستوياته والدولار مستقر في دمشق", summary: "نظرة سريعة على حركة الذهب والليرة السورية والتركية خلال الأسبوع، وشو منتوقع للأيام الجاية.",
      body: "## الذهب\n\nحافظ الذهب على مستوياته المرتفعة هالأسبوع، وغرام **عيار 21** بإسطنبول صار قريب من 5,000 ليرة.\n\n## الليرة السورية\n\n- دمشق: استقرار بين 117 و118\n- حلب: فرق بسيط عن دمشق\n\nالمصدر: [سعر اليوم](https://amirrafah100-png.github.io)",
      image_url: null, category: "gold", syria: true, turkey: true, published: true, created_at: new Date(ts - 90 * 60e3).toISOString(), updated_at: new Date(ts - 90 * 60e3).toISOString() },
  ];
}
function mock() {
  const base = { TRY: 42.35, EUR: 0.861, GBP: 0.752, SAR: 3.75, AED: 3.6725, KWD: 0.3069, QAR: 3.64, JOD: 0.709, IQD: 1309, EGP: 47.6, CHF: 0.802, LBP: 89500, SYP: 11050, XAU: 1 / 4210 };
  const hist = [];
  for (let i = 30; i >= 0; i--) {
    const d = new Date(Date.UTC(2026, 10, 30) - i * 864e5); const r = {};
    for (const [k, v] of Object.entries(base)) r[k] = v * (1 - i * (k === "TRY" ? 0.0011 : k === "XAU" ? 0.0016 : 0.0004) + Math.sin(i * 1.7 + k.length) * 0.003);
    hist.push({ d: iso(d), r });
  }
  const market = [
    { id: "USD-SYP:damascus", base: "USD", city_ar: "دمشق", buy: 117.0, sell: 117.7, sort: 1, updated_at: "2026-12-01T09:40:00Z" },
    { id: "USD-SYP:aleppo", base: "USD", city_ar: "حلب", buy: 117.3, sell: 118.0, sort: 2, updated_at: "2026-12-01T09:40:00Z" },
    { id: "USD-SYP:idlib", base: "USD", city_ar: "إدلب", buy: 117.5, sell: 118.2, sort: 3, updated_at: "2026-12-01T09:40:00Z" },
    { id: "TRY-SYP:idlib", base: "TRY", city_ar: "إدلب", buy: 2.75, sell: 2.8, sort: 4, updated_at: "2026-12-01T09:40:00Z" },
    { id: "EUR-SYP:damascus", base: "EUR", city_ar: "دمشق", buy: 135.5, sell: 136.6, sort: 5, updated_at: "2026-12-01T09:40:00Z" },
    { id: "USD-TRY:general", base: "USD", quote: "TRY", city_ar: "عام", buy: 42.30, sell: 42.45, sort: 6, updated_at: "2026-12-01T09:40:00Z" },
    { id: "EUR-USD:general", base: "EUR", quote: "USD", city_ar: "عام", buy: 1.157, sell: 1.163, sort: 7, updated_at: "2026-12-01T09:40:00Z" },
  ];
  hist.forEach((h, i) => { h.r.M = { USD: 117.35 * (1 - (30 - i) * 0.0009), TRY: 2.775, EUR: 136 }; h.r.XAG = 1 / 52.4; });
  hist[hist.length - 1].r.M = marketMap(market);
  const ts = Date.UTC(2026, 11, 1, 11, 0);
  return { now: hist[hist.length - 1].r, hist, market: market.filter((x) => !x.quote || x.quote === "SYP"), marketAll: market, news: mockNews(ts), newsEn: mockNewsEn(ts), posts: mockPosts(ts), ts, src: { er: true, fz: true } };
}

// ---------------------------------------------------------------- أدوات
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = (ts) => new Date(ts).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
const dayAr = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "short" });
const curName = (c) => (c === "SYP" ? "الليرة السورية الجديدة" : CUR[c].ar);
const pick = (r) => ({ ...Object.fromEntries([...Object.keys(CUR), "XAU", "XAG"].filter((k) => r[k] != null).map((k) => [k, +Number(r[k]).toPrecision(8)])), ...(r.M ? { M: r.M } : {}) });
const AT = CFG.adsterra && CFG.adsterra.units && Object.keys(CFG.adsterra.units).length ? CFG.adsterra : null;
const ad = (slot) => CFG.ads && CFG.ads[slot] ? `<div class="ad ad-${slot}" aria-label="إعلان">${CFG.ads[slot]}</div>`
  : AT && AT.slots && AT.slots[slot] ? adsterraSlot(slot) : "";
/** كود Adsterra متل ما هو، بس بيختار المقاس حسب عرض الشاشة وقت تحميل الصفحة. */
function adsterraSlot(slot) {
  const S = AT.slots[slot], unit = (ids) => [].concat(ids || []).map((i) => AT.units[i] && { id: i, ...AT.units[i] }).find(Boolean);
  const code = (u) => u.html || `<script>atOptions={'key':'${u.key}','format':'iframe','height':${u.h},'width':${u.w},'params':{}};</script><script data-cfasync="false" src="${AT.base}${u.key}"></script>`;
  const d = unit(S.d), m = unit(S.m);
  if (!d && !m) return "";
  if (d && m && d.id === m.id) return `<div class="ad ad-${slot}">${code(d)}</div>`;
  const js = (u) => (u ? JSON.stringify(code(u)).replace(/<\//g, "<\\/") : '""');
  return `<div class="ad ad-${slot}"><script>document.write(innerWidth>=760?${js(d)}:${js(m)})</script></div>`;
}
const v = (f, val, d) => `<span data-f="${f}"${d != null ? ` data-d="${d}"` : ""}>${fmt(val, d)}</span>`;

const PAIRS = [
  ...VS_TRY.filter((c) => c !== "SYP").map((c) => ({ from: c, to: "TRY" })),
  { from: "USD", to: "SYP" }, { from: "TRY", to: "SYP" }, { from: "EUR", to: "SYP" }, { from: "SAR", to: "SYP" },
];
const slug = (p) => `${p.from.toLowerCase()}-${p.to.toLowerCase()}`;
const pairTitle = (p) => `سعر ${PAIR_NAMES[p.from] || CUR[p.from].short} مقابل ${p.to === "SYP" ? "الليرة السورية" : "الليرة التركية"} اليوم`;

// ---------------------------------------------------------------- القطع
function layout(o) {
  if (o.lang === "en") return layoutEn(o);
  const { title, desc, url, body, schema = [], active = "", noindex = false, image = "" } = o;
  const nav = [["/", "الرئيسية", "home"], ["/usd-try.html", "الدولار والليرة", "usd"], ["/syrian-pound.html", "الليرة السورية", "syp"], ["/gold-turkey.html", "الذهب", "gold"], ["/news.html", "أخبار", "news"], ["/guides/", "أدلة", "guides"]];
  const full = `${BASE}${url}`;
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${full}">`}
${hreflang(url)}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${full}"><meta property="og:image" content="${esc(image || BASE + "/og.png")}"><meta property="og:locale" content="ar_AR"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E4A35" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0B1511" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=${BUILD_V}">
${schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("\n")}
${CFG.adsenseClient ? `<meta name="google-adsense-account" content="${esc(CFG.adsenseClient)}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(CFG.adsenseClient)}" crossorigin="anonymous"></script>` : ""}${CFG.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(CFG.googleSiteVerification)}">` : ""}${CFG.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(CFG.bingSiteVerification)}">` : ""}
${CFG.headHtml || ""}
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header class="top"><div class="wrap top-in">
  <a class="brand" href="/" aria-label="${esc(CFG.name)} — الرئيسية"><span class="seal" aria-hidden="true">${SEAL}</span><span class="bn">${esc(CFG.name)}</span></a>
  <nav class="nav" aria-label="الأقسام">${nav.map(([h, t, k]) => `<a href="${h}"${active === k ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
  <a class="lang" href="${EN_ALT[url] || "/en/"}" hreflang="en" lang="en">EN</a>
</div></header>
<main id="main" class="wrap">
${body}
${TG && url !== "/" && !noindex ? tgCta() : ""}
</main>
<footer class="foot"><div class="wrap">
  <div class="foot-grid">
    <div><a class="brand sm" href="/"><span class="seal" aria-hidden="true">${SEAL}</span><span class="bn">${esc(CFG.name)}</span></a>
      <p class="muted">${esc(CFG.tagline)}</p></div>
    <div><b>العملات</b>${PAIRS.slice(0, 6).map((p) => `<a href="/${slug(p)}.html">${CUR[p.from].short} ← ${p.to === "SYP" ? "سوري" : "تركي"}</a>`).join("")}</div>
    <div><b>الليرة السورية</b>${PAIRS.filter((p) => p.to === "SYP").map((p) => `<a href="/${slug(p)}.html">${CUR[p.from].short} بالسوري</a>`).join("")}<a href="/gold-syria.html">الذهب في سوريا</a></div>
    <div><b>الموقع</b>${TG ? `<a href="${esc(TG)}" rel="noopener">📢 قناة تلغرام</a>` : ""}<a href="/en/" lang="en">English</a><a href="/news.html">الأخبار</a><a href="/guides/">الأدلة</a><a href="/about.html">من نحن</a><a href="/about.html#contact">تواصل معنا</a><a href="/privacy.html">الخصوصية وإخلاء المسؤولية</a></div>
  </div>
  <p class="disc">الأسعار تقريبية للاطلاع فقط وقد تختلف عن أسعار البنوك ومحلات الصرافة والصاغة. مصادر البيانات: <a href="https://www.exchangerate-api.com" rel="noopener">Rates By Exchange Rate API</a> و<a href="https://github.com/fawazahmed0/exchange-api" rel="noopener">Exchange API</a>.</p>
  <p class="muted small">© ${new Date().getFullYear()} ${esc(CFG.name)}</p>
</div></footer>
<script>window.__R=${JSON.stringify({ r: pick(DATA.now), ts: DATA.ts })};window.__SB=${JSON.stringify({ u: SB, k: SBKEY })};window.__P=${JSON.stringify(pick(DATA.hist.length > 1 ? DATA.hist[DATA.hist.length - 2].r : {}))};</script>
<script type="module" src="/live.js?v=${BUILD_V}"></script>
</body></html>`;
}

function tgCta() {
  return `<a class="tgcta" href="${esc(TG)}" rel="noopener"><span class="tg-i" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2 1.4 11.7c-1-.3-1-1 .2-1.5L20.6 2.9c.9-.3 1.6.2 1.3 1.4z"/></svg></span><span><b>الأسعار بتوصلك عالتلغرام</b><small>كل 3 ساعات: شراء ومبيع الدولار والذهب بالتركي والسوري</small></span><span class="tg-go">اشترك</span></a>`;
}
function hreflang(url) {
  const ar = EN_ALT[url] ? url : AR_ALT[url], en = EN_ALT[url] || (AR_ALT[url] ? url : null);
  if (!ar || !en) return "";
  return `<link rel="alternate" hreflang="ar" href="${BASE}${ar}"><link rel="alternate" hreflang="en" href="${BASE}${en}"><link rel="alternate" hreflang="x-default" href="${BASE}${ar}">`;
}
function layoutEn({ title, desc, url, body, schema = [], active = "", noindex = false, image = "" }) {
  const full = `${BASE}${url}`;
  const ar = AR_ALT[url] || "/";
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex,nofollow">' : `<link rel="canonical" href="${full}">`}
${hreflang(url)}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${full}"><meta property="og:image" content="${esc(image || BASE + "/og.png")}"><meta property="og:locale" content="en_GB"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0E4A35" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0B1511" media="(prefers-color-scheme: dark)">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=${BUILD_V}">
${schema.map((s) => `<script type="application/ld+json">${JSON.stringify(s)}</script>`).join("\n")}
${CFG.adsenseClient ? `<meta name="google-adsense-account" content="${esc(CFG.adsenseClient)}"><script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(CFG.adsenseClient)}" crossorigin="anonymous"></script>` : ""}${CFG.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(CFG.googleSiteVerification)}">` : ""}${CFG.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(CFG.bingSiteVerification)}">` : ""}
${CFG.headHtml || ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap top-in">
  <a class="brand" href="/en/" aria-label="${esc(CFG.nameEn)} home"><span class="seal" aria-hidden="true">${SEAL}</span><span class="bn">${esc(CFG.nameEn)}</span></a>
  <nav class="nav" aria-label="Sections">${EN_NAV.map(([h, t, k]) => `<a href="${h}"${active === k ? ' aria-current="page"' : ""}>${t}</a>`).join("")}</nav>
  <a class="lang" href="${ar}" hreflang="ar" lang="ar">عربي</a>
</div></header>
<main id="main" class="wrap">
${body}
</main>
<footer class="foot"><div class="wrap">
  <div class="foot-grid">
    <div><a class="brand sm" href="/en/"><span class="seal" aria-hidden="true">${SEAL}</span><span class="bn">${esc(CFG.nameEn)}</span></a>
      <p class="muted">Live lira, Syrian pound and gold prices for Turkey and Syria.</p></div>
    <div><b>Exchange rates</b><a href="/en/euro-to-turkish-lira.html">Euro to lira</a><a href="/en/pound-to-turkish-lira.html">Pound to lira</a><a href="/en/dollar-to-turkish-lira.html">Dollar to lira</a><a href="/en/syrian-pound-black-market-rate.html">Syrian pound rate</a></div>
    <div><b>Visiting Turkey</b><a href="/en/istanbul-prices.html">Istanbul prices</a><a href="/en/grand-bazaar-gold-price.html">Buying gold</a><a href="/en/tipping-cash-or-card-turkey.html">Tipping, cash or card</a><a href="/en/cost-of-living-turkey.html">Cost of living</a><a href="/en/property-price-converter.html">Property converter</a></div>
    <div><b>Site</b>${TG ? `<a href="${esc(TG)}" rel="noopener">Telegram channel</a>` : ""}<a href="/en/news.html">News</a><a href="/en/about.html">About</a><a href="/en/about.html#contact">Contact</a><a href="/en/old-vs-new-syrian-pound.html">Old vs new Syrian pound</a><a href="/" lang="ar">العربية</a></div>
  </div>
  <p class="disc">Rates are approximate, for information only, and may differ from banks, exchange offices and jewellers. Data: <a href="https://www.exchangerate-api.com" rel="noopener">Rates By Exchange Rate API</a> and <a href="https://github.com/fawazahmed0/exchange-api" rel="noopener">Exchange API</a>.</p>
  <p class="muted small">© ${new Date().getFullYear()} ${esc(CFG.nameEn)}</p>
</div></footer>
<script>window.__R=${JSON.stringify({ r: pick(DATA.now), ts: DATA.ts })};window.__SB=${JSON.stringify({ u: SB, k: SBKEY })};window.__P=${JSON.stringify(pick(DATA.hist.length > 1 ? DATA.hist[DATA.hist.length - 2].r : {}))};</script>
<script type="module" src="/live.js?v=${BUILD_V}"></script>
</body></html>`;
}

const SEAL = `<svg viewBox="0 0 40 40" width="32" height="32"><circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1.4 1.6"/><path d="M13 23.5c2.2 2.6 5 3.4 8 2.6 3-.8 5-3.4 5.2-6.4M20 10.5v19M16.2 15.6l7.6-2.6M16.2 19.6l7.6-2.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

/** نقش البنكنوت (guilloché) — منحنيات متداخلة متل خلفية العملة الورقية. */
function guilloche(w = 900, h = 360) {
  let p = "";
  for (let k = 0; k < 18; k++) {
    let d = "";
    for (let i = 0; i <= 180; i++) {
      const t = (i / 180) * Math.PI * 2;
      const r = 120 + 26 * Math.sin(7 * t + k * 0.35) + 8 * Math.cos(13 * t);
      const x = w * 0.78 + r * Math.cos(t) * (1 + k * 0.035), y = h * 0.5 + r * Math.sin(t) * (0.9 + k * 0.03);
      d += `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    }
    p += `<path d="${d}Z"/>`;
  }
  let waves = "";
  for (let k = 0; k < 14; k++) {
    let d = "";
    for (let x = 0; x <= w; x += 12) d += `${x ? "L" : "M"}${x},${(h - 46 + k * 3.2 + 10 * Math.sin(x / 38 + k * 0.6)).toFixed(1)}`;
    waves += `<path d="${d}"/>`;
  }
  return `<svg class="gl" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".7">${p}${waves}</g></svg>`;
}

function histOf(fn) { return DATA.hist.map((h) => fn(h.r)); }
function changeOf(fn) { const H = DATA.hist; if (H.length < 2) return null; return pct(fn(H[H.length - 1].r), fn(H[H.length - 2].r)); }

/** البطاقة الكبيرة: «ورقة نقدية» فيها السعر. */
function note({ label, sub, f, val, d, series, chg, unit, foot = "" }) {
  const sp = spark(series, 600, 90, 4);
  const lo = Math.min(...series.filter(Number.isFinite)), hi = Math.max(...series.filter(Number.isFinite));
  const dir = chg == null ? "" : chg > 0 ? "up" : chg < 0 ? "down" : "";
  return `<section class="note" aria-labelledby="note-h">
  ${guilloche()}
  <div class="note-in">
    <h1 id="note-h" class="note-h">${esc(label)}</h1>
    ${sub ? `<p class="note-sub">${sub}</p>` : ""}
    <p class="note-v"><span class="num">${v(f, val, d)}</span><span class="unit">${esc(unit)}</span></p>
    <p class="note-chg ${dir}" data-chg="${f}">${chg == null ? "" : `${chg > 0 ? "▲" : chg < 0 ? "▼" : "■"} <span class="num">${fmtPct(chg)}</span> عن أمس`}</p>
    ${sp ? `<figure class="note-spark"><svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="حركة السعر آخر 30 يوم: من ${fmt(lo, d)} إلى ${fmt(hi, d)}"><path d="${sp}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      <figcaption><span>${dayAr(DATA.hist[0].d)}</span><span>أدنى ${fmt(lo, d)} · أعلى ${fmt(hi, d)}</span><span>اليوم</span></figcaption></figure>` : ""}
    <p class="note-time">آخر تحديث: <time data-ts>${when(DATA.ts)}</time> بتوقيت إسطنبول</p>
    ${foot}
  </div>
</section>`;
}

function converter(from = "USD", to = "TRY", amount = 100) {
  const opts = (sel) => Object.keys(CUR).map((c) => `<option value="${c}"${c === sel ? " selected" : ""}>${CUR[c].short}</option>`).join("");
  const res = cross(DATA.now, from, to) * amount;
  return `<section class="conv" id="convert" aria-labelledby="conv-h">
  <h2 id="conv-h">حوّل بين العملات</h2>
  <form class="conv-s" onsubmit="return false">
    <label class="vh" for="ca">المبلغ</label><input id="ca" inputmode="decimal" value="${amount}" autocomplete="off">
    <label class="vh" for="cf">من</label><select id="cf">${opts(from)}</select>
    <span class="eq">تساوي</span>
    <output id="cr" for="ca cf ct">${fmt(res)}</output>
    <label class="vh" for="ct">إلى</label><select id="ct">${opts(to)}</select>
    <button type="button" id="cs" class="swap" aria-label="اقلب العملتين">⇄</button>
  </form>
  <p class="muted small" id="cn">${fmt(1, 0)} ${CUR[from].short} = ${fmt(cross(DATA.now, from, to))} ${CUR[to].short}</p>
</section>`;
}

function board(target = "TRY", list = VS_TRY.filter((c) => c !== target)) {
  const rows = list.map((c) => {
    const fn = (r) => cross(r, c, target); const val = fn(DATA.now); const ch = changeOf(fn);
    const p = PAIRS.find((x) => x.from === c && x.to === target);
    const name = p ? `<a href="/${slug(p)}.html">${esc(curName(c))}</a>` : esc(curName(c));
    return `<tr><th scope="row"><span class="code" lang="en">${c}</span>${name}</th><td class="r">${v(`x ${c} ${target}`, val)}</td><td class="c ${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="x ${c} ${target}">${fmtPct(ch)}</td></tr>`;
  }).join("");
  return `<table class="board"><caption>كم ${target === "TRY" ? "ليرة تركية" : "ليرة سورية جديدة"} بتساوي وحدة وحدة من كل عملة</caption>
  <thead><tr><th scope="col">العملة</th><th scope="col" class="r">${target === "TRY" ? "بالتركي ₺" : "بالسوري ل.س"}</th><th scope="col" class="c">عن أمس</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function goldPanel(cur = "TRY", coins = cur === "TRY") {
  const rows = KARATS.map((k) => `<tr><th scope="row">${k.ar}</th><td class="r">${v(`g ${k.purity} ${cur}`, gram(DATA.now, k.purity, cur))}</td><td class="r muted">${v(`g ${k.purity} USD`, gram(DATA.now, k.purity, "USD"), 2)}</td></tr>`).join("");
  const crow = coins ? TR_COINS.map((c) => `<tr><th scope="row">${esc(c.ar)}<span class="lat">${esc(c.tr)} · ${c.g} g</span></th><td class="r">${v(`c ${c.g} ${c.purity} ${cur}`, gram(DATA.now, c.purity, cur) * c.g)}</td><td class="r muted">${v(`c ${c.g} ${c.purity} USD`, gram(DATA.now, c.purity, "USD") * c.g, 2)}</td></tr>`).join("") : "";
  return `<section class="gold" aria-labelledby="gold-h">
  <div class="gold-hd"><h2 id="gold-h">الذهب ${cur === "TRY" ? "في تركيا" : "في سوريا"}</h2><p class="live" data-live><span class="dot" aria-hidden="true"></span>مباشر · الأونصة <b>${v("oz", ozUsd(DATA.now), 2)}</b> $</p></div>
  <table class="board gold-t"><caption>سعر الغرام الخام (بدون مصنعية)</caption><thead><tr><th scope="col">العيار</th><th scope="col" class="r">${cur === "TRY" ? "₺" : "ل.س"}</th><th scope="col" class="r">$</th></tr></thead><tbody>${rows}</tbody></table>
  ${coins ? `<table class="board gold-t"><caption>القطع الذهبية التركية</caption><thead><tr><th scope="col">القطعة</th><th scope="col" class="r">₺</th><th scope="col" class="r">$</th></tr></thead><tbody>${crow}</tbody></table>` : ""}
  ${DATA.now.XAG ? `<table class="board gold-t silver"><caption>الفضة</caption><tbody><tr><th scope="row">غرام فضة 999</th><td class="r">${v(`s ${cur}`, silverGram(DATA.now, cur))}</td><td class="r muted">${v("s USD", silverGram(DATA.now, "USD"), 3)}</td></tr><tr><th scope="row">أونصة فضة</th><td class="r">${v(`so ${cur}`, cross(DATA.now, "USD", cur) / DATA.now.XAG)}</td><td class="r muted">${v("so USD", 1 / DATA.now.XAG, 2)}</td></tr></tbody></table>` : ""}
  <p class="muted small">أسعار المعادن بتتحدث كل دقيقة. الصاغة بيضيفوا أجرة صياغة وربح فوق هالسعر، فسعر المحل بيكون أعلى. <a href="/guides/gold-price.html">كيف ينحسب سعر الذهب؟</a></p>
</section>`;
}

const cityName = (x) => (String(x.id).endsWith(":general") ? "سعر السوق" : x.city_ar);
/** جدول سعر السوق لليرة السورية حسب المدن (بيدخله صاحب الموقع من صفحة الإدارة). */
function marketTable(base = "USD", heading = true) {
  const rows = (DATA.market || []).filter((x) => x.base === base).sort((a, b) => a.sort - b.sort);
  const off = crossOfficial(DATA.now, base, "SYP");
  if (!rows.length) return `<p class="muted small">السعر المعروض هو الرسمي التقريبي: ${fmt(off)} ل.س.</p>`;
  const t = rows.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), "");
  return `<section class="mktbl" aria-labelledby="mk-${base}">${heading ? `<h2 id="mk-${base}">سعر ${CUR[base].short} بالسوق السوري</h2>` : `<span id="mk-${base}" hidden></span>`}
  <table class="board"><caption>بالليرة السورية الجديدة · آخر تحديث <time data-mkt-ts>${when(t)}</time></caption><thead><tr><th scope="col">المدينة</th><th scope="col" class="r">شراء</th><th scope="col" class="r">مبيع</th></tr></thead>
  <tbody data-mkrows="${base}" data-mkkind="tr">${rows.map((x) => `<tr><th scope="row">${esc(cityName(x))}</th><td class="r num" data-mk="${esc(x.id)}:buy">${fmt(+x.buy, 2)}</td><td class="r num" data-mk="${esc(x.id)}:sell">${fmt(+x.sell, 2)}</td></tr>`).join("")}</tbody></table>
  <p class="muted small">السعر الرسمي (مصرف سوريا المركزي، تقريبي): <b class="num">${v(`o ${base} SYP`, off)}</b> ل.س — بالليرة القديمة ${fmt(off * 100, 0)}.</p></section>`;
}
const hasMarket = (base) => (DATA.market || []).some((x) => x.base === base);

function faq(items) {
  return {
    html: `<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">أسئلة بيسألها الناس</h2>${items.map((q) => `<details><summary>${esc(q.q)}</summary><p>${q.a}</p></details>`).join("")}</section>`,
    schema: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a.replace(/<[^>]+>/g, "") } })) },
  };
}
const crumbs = (list) => ({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: list.map(([n, u], i) => ({ "@type": "ListItem", position: i + 1, name: n, item: BASE + u })) });

function quick() {
  const items = [["USD", "TRY"], ["EUR", "TRY"], ["USD", "SYP"], ["TRY", "SYP"]].map(([a, b]) => {
    const fn = (r) => cross(r, a, b); const ch = changeOf(fn); const p = PAIRS.find((x) => x.from === a && x.to === b);
    return `<a class="q" href="/${slug(p)}.html"><span class="q-l">${CUR[a].short} ← ${b === "SYP" ? "سوري" : "تركي"}</span><span class="q-v num">${v(`x ${a} ${b}`, fn(DATA.now))}</span><span class="q-c ${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="x ${a} ${b}">${fmtPct(ch)}</span></a>`;
  });
  const g = `<a class="q gq" href="/gold-turkey.html"><span class="q-l">غرام 24 بالتركي</span><span class="q-v num">${v("g 0.999 TRY", gram(DATA.now, 0.999, "TRY"))}</span><span class="q-c ${changeOf((r) => gram(r, 0.999, "TRY")) > 0 ? "up" : "down"}" data-chg="g 0.999 TRY">${fmtPct(changeOf((r) => gram(r, 0.999, "TRY")))}</span></a>`;
  return `<nav class="quick" aria-label="أهم الأسعار">${items.join("")}${g}</nav>`;
}


// ---------------------------------------------------------------- الصفحة الرئيسية (تصميم 2)
const cls = (ch) => (ch > 0 ? "up" : ch < 0 ? "down" : "");
function heroPanels() {
  const N = DATA.now, mk = !!(N.M && N.M.USD);
  const P = [
    { k: "usdtry", tab: "دولار ← تركي", label: "الدولار بالليرة التركية", sub: "كم ليرة تركية بتساوي 1 دولار", f: "x USD TRY", fn: (r) => cross(r, "USD", "TRY"), unit: "₺", href: "/usd-try.html", pair: "USD-TRY" },
    { k: "usdsyp", tab: "دولار ← سوري", label: "الدولار بالليرة السورية", sub: mk ? "سعر السوق، بالليرة الجديدة" : "السعر الرسمي التقريبي، بالليرة الجديدة", f: "x USD SYP", fn: (r) => cross(r, "USD", "SYP"), unit: "ل.س", href: "/usd-syp.html", pair: "USD-SYP" },
    { k: "eurtry", tab: "يورو ← تركي", label: "اليورو بالليرة التركية", sub: "كم ليرة تركية بتساوي 1 يورو", f: "x EUR TRY", fn: (r) => cross(r, "EUR", "TRY"), unit: "₺", href: "/eur-try.html", pair: "EUR-TRY" },
    { k: "gold", tab: "ذهب 24", label: "غرام الذهب عيار 24", sub: "سعر الغرام الخام بالليرة التركية", f: "g 0.999 TRY", fn: (r) => gram(r, 0.999, "TRY"), unit: "₺", href: "/gold-turkey.html" },
  ];
  const tabs = P.map((p, i) => `<button type="button" role="tab" id="ht-${p.k}" aria-controls="hp-${p.k}" aria-selected="${i === 0}"${i ? ' tabindex="-1"' : ""}>${p.tab}</button>`).join("");
  const panes = P.map((p, i) => {
    const series = histOf(p.fn), ch = changeOf(p.fn), val = p.fn(N);
    const ok = series.filter(Number.isFinite), lo = Math.min(...ok), hi = Math.max(...ok);
    const line = spark(series, 600, 120, 6);
    return `<div class="hp" role="tabpanel" id="hp-${p.k}" aria-labelledby="ht-${p.k}"${i ? " hidden" : ""}>
  <p class="hp-l">${esc(p.label)} <span>${esc(p.sub)}</span></p>
  <p class="hp-v"><span class="num">${v(p.f, val)}</span><span class="unit">${p.unit}</span></p>
  <p class="note-chg ${cls(ch)}" data-chg="${p.f}">${ch == null ? "" : `${ch > 0 ? "▲" : ch < 0 ? "▼" : "■"} <span class="num">${fmtPct(ch)}</span> عن أمس`}</p>
  ${p.pair ? `<p class="hp-x" data-xline="${p.pair}"${boardLine(DATA.marketAll, p.pair) ? "" : " hidden"}>${boardLine(DATA.marketAll, p.pair)}</p>` : ""}
  ${line ? `<figure class="hp-chart"><svg viewBox="0 0 600 120" preserveAspectRatio="none" role="img" aria-label="آخر 30 يوم: من ${fmt(lo)} إلى ${fmt(hi)}"><defs><linearGradient id="hg-${p.k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D9B25A" stop-opacity=".38"/><stop offset="1" stop-color="#D9B25A" stop-opacity="0"/></linearGradient></defs><path d="${line}L594,120L6,120Z" fill="url(#hg-${p.k})"/><path d="${line}" fill="none" stroke="#D9B25A" stroke-width="2.2" vector-effect="non-scaling-stroke"/></svg>
  <figcaption><span>${dayAr(DATA.hist[0].d)}</span><span>أدنى ${fmt(lo)} · أعلى ${fmt(hi)}</span><span>اليوم</span></figcaption></figure>` : ""}
  <a class="hp-more" href="${p.href}">كل التفاصيل والجدول</a>
</div>`;
  }).join("");
  return { tabs, panes };
}
function homeBody() {
  const N = DATA.now;
  const { tabs, panes } = heroPanels();
  const HAS_X = (DATA.marketAll || []).length > 0;
  const hero = `<section class="hx" aria-labelledby="hx-h">
  <div class="hstage" data-tabgroup>
    ${guilloche()}
    <div class="hs-in">
      <div class="hs-top"><${HAS_X ? "h2" : "h1"} id="hx-h">أسعار السوق اليوم</${HAS_X ? "h2" : "h1"}><p class="live" data-live><span class="dot" aria-hidden="true"></span>مباشر · <time data-ts>${when(DATA.ts)}</time></p></div>
      <div class="hs-tabs" role="tablist" aria-label="اختر السعر">${tabs}</div>
      ${panes}
    </div>
  </div>
  <aside class="hside">
    ${converter()}
    <ul class="hstats">
      <li><span>أونصة الذهب</span><b class="num">$${v("oz", ozUsd(N), 2)}</b></li>
      <li><span>غرام 21 بالسوري</span><b class="num">${v("g 0.875 SYP", gram(N, 0.875, "SYP"))}</b></li>
      <li><span>الليرة التركية بالسوري</span><b class="num">${v("x TRY SYP", cross(N, "TRY", "SYP"))}</b></li>
    </ul>
  </aside>
</section>`;

  // سوريا حسب المدينة
  const rows = (DATA.market || []).filter((x) => x.base === "USD").sort((a, b) => a.sort - b.sort);
  const off = crossOfficial(N, "USD", "SYP");
  const t = rows.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), "");
  const syria = `<section class="hsec" aria-labelledby="sy-h">
  <div class="hsec-h"><h2 id="sy-h">الدولار بالسوق السوري</h2><a href="/usd-syp.html">كل العملات بالسوري</a></div>
  <div class="cities" data-mkrows="USD" data-mkkind="card">${rows.map((x) => `<article class="city"><h3>${esc(cityName(x))}</h3><dl><div><dt>مبيع</dt><dd class="num" data-mk="${esc(x.id)}:sell">${fmt(+x.sell, 2)}</dd></div><div><dt>شراء</dt><dd class="num" data-mk="${esc(x.id)}:buy">${fmt(+x.buy, 2)}</dd></div></dl></article>`).join("")}
    <article class="city off"><h3>السعر الرسمي</h3><dl><div><dt>المصرف المركزي</dt><dd class="num">${v("o USD SYP", off)}</dd></div><div><dt>بالليرة القديمة</dt><dd class="num">${fmt(off * 100, 0)}</dd></div></dl></article>
  </div>
  <p class="muted small">${rows.length ? `بالليرة السورية الجديدة لكل دولار · آخر تحديث <time data-mkt-ts>${when(t)}</time>` : "سعر السوق رح ينضاف هون قريباً."} · الليرة الجديدة = 100 ليرة قديمة.</p>
</section>`;

  // الذهب
  const C0 = "TRY", SY = { TRY: "₺", SYP: "ل.س", USD: "$" };
  const tv = (tpl, d) => `<span data-f="${tpl.replace("{C}", C0)}" data-tpl="${tpl}"${d != null ? ` data-d="${d}"` : ""}>${fmt(tpl.startsWith("g ") ? gram(N, +tpl.split(" ")[1], C0) : gram(N, +tpl.split(" ")[2], C0) * +tpl.split(" ")[1], d)}</span>`;
  const gold = `<section class="hsec hgold" aria-labelledby="hg-h">
  <div class="hsec-h"><h2 id="hg-h">الذهب اليوم</h2><div class="cursw" data-cur role="group" aria-label="العملة">${["TRY", "SYP", "USD"].map((c, i) => `<button type="button" data-c="${c}" aria-pressed="${i === 0}">${{ TRY: "₺ تركي", SYP: "ل.س سوري", USD: "$ دولار" }[c]}</button>`).join("")}</div></div>
  <div class="karats">${KARATS.filter((k) => k.k !== 14).map((k) => `<a class="karat" href="/gold-turkey.html"><span class="kk">عيار ${k.k}</span><b class="num">${tv(`g ${k.purity} {C}`)}<span data-sym>${SY[C0]}</span></b><span class="kg">للغرام الخام</span></a>`).join("")}</div>
  <div class="coins">${TR_COINS.map((c) => `<div class="coin"><span>${esc(c.ar)}</span><b class="num">${tv(`c ${c.g} ${c.purity} {C}`, 0)} <span data-sym>${SY[C0]}</span></b></div>`).join("")}</div>
  <p class="muted small">مباشر كل دقيقة · الأونصة <b class="num">$${v("oz", ozUsd(N), 2)}</b> · سعر المحل أعلى بسبب أجرة الصياغة. <a href="/guides/gold-price.html">كيف ينحسب سعر الذهب؟</a> · <a href="/gold-syria.html">الذهب في سوريا</a></p>
</section>`;

  // العملات
  const fxRow = (c, target) => {
    const fn = (r) => cross(r, c, target), ch = changeOf(fn), p = PAIRS.find((x) => x.from === c && x.to === target);
    const inner = `<span class="code" lang="en">${c}</span><span class="fx-n">${esc(curName(c))}</span><span class="fx-v num">${v(`x ${c} ${target}`, fn(N))}</span><span class="fx-c ${cls(ch)}" data-chg="x ${c} ${target}">${fmtPct(ch)}</span>`;
    return p ? `<a class="fx" href="/${slug(p)}.html">${inner}</a>` : `<div class="fx">${inner}</div>`;
  };
  const fx = `<section class="hsec" aria-labelledby="fx-h" data-tabgroup>
  <div class="hsec-h"><h2 id="fx-h">العملات اليوم</h2><div class="seg" role="tablist" aria-label="مقابل"><button type="button" role="tab" id="ft-try" aria-controls="fp-try" aria-selected="true">بالليرة التركية</button><button type="button" role="tab" id="ft-syp" aria-controls="fp-syp" aria-selected="false" tabindex="-1">بالليرة السورية</button></div></div>
  <div class="fxlist" role="tabpanel" id="fp-try" aria-labelledby="ft-try">${VS_TRY.filter((c) => c !== "TRY" && c !== "SYP").map((c) => fxRow(c, "TRY")).join("")}</div>
  <div class="fxlist" role="tabpanel" id="fp-syp" aria-labelledby="ft-syp" hidden>${["USD", "EUR", "TRY", "SAR", "AED", "JOD", "EGP", "IQD"].map((c) => fxRow(c, "SYP")).join("")}</div>
</section>`;

  const all = DATA.marketAll || [];
  const bt = all.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), "");
  const board = `<section class="hsec xboard" aria-labelledby="xb-h"${all.length ? "" : " hidden"} data-xwrap>
  <div class="hsec-h"><${all.length ? "h1" : "h2"} id="xb-h">أسعار الصرافة اليوم</${all.length ? "h1" : "h2"}><p class="muted small">آخر تحديث <time data-xts>${bt ? when(bt) : ""}</time></p></div>
  <div class="xgrid" data-xboard>${boardCards(all)}</div>
  <p class="muted small">الليرة السورية بالجديدة (100 قديمة = 1 جديدة) · السعر الرسمي للدولار (المصرف المركزي، تقريبي): <b class="num">${v("o USD SYP", off)}</b> ل.س</p>
</section>`;
  const cityRows = rows.filter((x) => !String(x.id).endsWith(":general"));
  const tg = TG ? tgCta() : "";
  return `${board}
${hero}
${tg}
${ad("top")}
${cityRows.length || !all.length ? syria : ""}
${gold}
${newsStrip()}
${fx}
${ad("inline")}
${guidesStrip()}`;
}

// ---------------------------------------------------------------- الصفحات
const pages = [];
function page(file, o) { pages.push({ file, url: "/" + file.replace(/index\.html$/, ""), ...o }); }

let DATA, BUILD_V;
function buildPages() {
  const N = DATA.now;
  // الرئيسية
  {
    const fn = (r) => cross(r, "USD", "TRY");
    const F = faq([
      { q: "كم سعر الدولار اليوم في تركيا؟", a: `سعر الدولار اليوم تقريباً <b>${fmt(fn(N))}</b> ليرة تركية، حسب آخر تحديث بتاريخ ${when(DATA.ts)}.` },
      { q: "كم سعر غرام الذهب عيار 24 في تركيا؟", a: `حوالي <b>${fmt(gram(N, 0.999, "TRY"))}</b> ليرة تركية للغرام الخام، بدون أجرة الصياغة.` },
      { q: "كم سعر الدولار بالليرة السورية الجديدة؟", a: `حوالي <b>${fmt(cross(N, "USD", "SYP"))}</b> ليرة سورية جديدة (${N.M && N.M.USD ? "سعر السوق" : "السعر الرسمي التقريبي"})، يعني ${fmt(cross(N, "USD", "SYP") * 100, 0)} ليرة قديمة.` },
      { q: "كم سعر صرف الليرة التركية اليوم مقابل الدولار؟", a: `الدولار مقابل الليرة التركية اليوم <b>${fmt(fn(N))}</b>، واليورو <b>${fmt(cross(N, "EUR", "TRY"))}</b> ليرة. <a href="/usd-try.html">التفاصيل والجدول</a>.` },
      { q: "كم سعر صرف الليرة السورية اليوم مقابل الدولار؟", a: `الدولار مقابل الليرة السورية <b>${fmt(cross(N, "USD", "SYP"))}</b> ليرة جديدة، والليرة التركية بـ<b>${fmt(cross(N, "TRY", "SYP"))}</b> ليرة سورية. <a href="/usd-syp.html">سعر السوق والرسمي</a>.` },
      { q: "كل قديش بيتحدث الموقع؟", a: "أسعار الذهب والفضة بتتحدث كل دقيقة وإنت فاتح الصفحة، وسعر الليرة السورية بالسوق بيتحدث أول ما يتغيّر، والعملات التانية عدة مرات باليوم." },
    ]);
    page("index.html", {
      title: `سعر صرف الليرة اليوم: الدولار مقابل الليرة التركية والسورية والذهب | ${CFG.name}`, desc: `سعر صرف الليرة اليوم: الدولار مقابل الليرة التركية ${fmt(cross(N, "USD", "TRY"))} والليرة السورية بسعر السوق، واليورو، وسعر غرام الذهب عيار 24 و22 و21 و18. تحديث تلقائي كل دقيقة.`,
      active: "home", schema: [F.schema, { "@context": "https://schema.org", "@type": "WebSite", name: CFG.name, alternateName: [CFG.nameEn, "sooqrates"], url: BASE + "/", inLanguage: "ar" }, { "@context": "https://schema.org", "@type": "Organization", name: CFG.name, url: BASE + "/", logo: BASE + "/icon-512.png" }],
      body: `${homeBody()}
${F.html}
${ad("bottom")}`,
    });
  }
  // صفحة الليرة السورية الشاملة
  {
    const fn = (r) => cross(r, "USD", "SYP"), val = fn(N), ch = changeOf(fn);
    const off = crossOfficial(N, "USD", "SYP"), mk = !!(N.M && N.M.USD);
    const bp = boardPairs(DATA.marketAll);
    const xn = (x) => { const t = (+(+x).toFixed(4)).toString(); return fmt(+x, Math.max(2, (t.split(".")[1] || "").length)); };
    const usdX = bp.find((x) => x.k === "USD-SYP");
    const LIST = ["USD", "EUR", "TRY", "SAR", "AED", "GBP", "JOD", "KWD", "QAR", "EGP", "IQD"];
    const rowsHtml = LIST.map((c) => {
      const x = bp.find((p) => p.k === `${c}-SYP`), m = cross(N, c, "SYP"), chc = changeOf((r) => cross(r, c, "SYP"));
      const pg = PAIRS.find((p) => p.from === c && p.to === "SYP");
      const nm = pg ? `<a href="/${slug(pg)}.html">${esc(PAIR_NAMES[c] || CUR[c].short)}</a>` : esc(PAIR_NAMES[c] || CUR[c].short);
      return `<tr><th scope="row"><span class="code">${c}</span>${nm}</th><td class="r num" data-xb="${c}-SYP:buy">${x ? xn(x.buy) : "—"}</td><td class="r num" data-xb="${c}-SYP:sell">${x ? xn(x.sell) : "—"}</td><td class="r">${v(`x ${c} SYP`, m)}</td><td class="r num muted">${fmt(m * 100, m * 100 >= 100 ? 0 : 2)}</td><td class="c ${chc > 0 ? "up" : chc < 0 ? "down" : ""}" data-chg="x ${c} SYP">${fmtPct(chc)}</td></tr>`;
    }).join("");
    const gap = mk && off ? ((val - off) / off) * 100 : null;
    const F = faq([
      { q: "كم سعر الليرة السورية اليوم مقابل الدولار؟", a: `الدولار اليوم بحوالي <b>${fmt(val)}</b> ليرة سورية جديدة${mk ? " بسعر السوق" : ""}${usdX ? ` (شراء ${xn(usdX.buy)} · مبيع ${xn(usdX.sell)})` : ""}، يعني <b>${fmt(val * 100, 0)}</b> ليرة قديمة.` },
      { q: "كم سعر الليرة السورية الآن مقابل الليرة التركية؟", a: `الليرة التركية بحوالي <b>${fmt(cross(N, "TRY", "SYP"))}</b> ليرة سورية جديدة، و1000 ليرة سورية جديدة = <b>${fmt(cross(N, "SYP", "TRY") * 1000)}</b> ليرة تركية.` },
      { q: "شو الفرق بين سعر السوق والسعر الرسمي لليرة السورية؟", a: `السعر الرسمي بيحدده مصرف سوريا المركزي (حوالي ${fmt(off)} للدولار)، وسعر السوق هو اللي بتشتري وبتبيع فيه بمحلات الصرافة${gap != null ? `، والفرق اليوم حوالي ${Math.abs(gap).toFixed(1)}%` : ""}.` },
      { q: "شو الليرة السورية الجديدة؟", a: `الليرة الجديدة حذفت صفرين: كل 100 ليرة قديمة = 1 ليرة جديدة. القيمة نفسها، بس الأرقام صارت أصغر. <a href="/guides/new-syrian-pound.html">الشرح مع محوّل</a>.` },
    ]);
    page("syrian-pound.html", {
      title: usdX ? `سعر الليرة السورية اليوم: الدولار شراء ${xn(usdX.buy)} · مبيع ${xn(usdX.sell)} وكل العملات | ${CFG.name}` : `سعر الليرة السورية اليوم مقابل الدولار والعملات — ${fmt(val)} | ${CFG.name}`,
      desc: `سعر الليرة السورية اليوم الآن مقابل الدولار واليورو والليرة التركية والريال، بسعر السوق (شراء ومبيع) والسعر الرسمي، بالليرة الجديدة والقديمة. محدّث يومياً مع محوّل.`,
      active: "syp", schema: [F.schema, crumbs([["الرئيسية", "/"], ["سعر الليرة السورية اليوم", "/syrian-pound.html"]])],
      body: `${note({ label: "سعر الليرة السورية اليوم", sub: `${mk ? "سعر السوق" : "السعر الرسمي التقريبي"}: كم ليرة سورية جديدة بتساوي 1 دولار`, f: "x USD SYP", val, series: histOf(fn), chg: ch, unit: "ل.س",
        foot: `<p class="hp-x note-x" data-xline="USD-SYP"${usdX ? "" : " hidden"}>${boardLine(DATA.marketAll, "USD-SYP")}</p><p class="note-old">بالليرة القديمة: <b class="num">${v("m 100 USD SYP", val * 100, 0)}</b> · الرسمي: <b class="num">${v("o USD SYP", off)}</b></p>` })}
${ad("top")}
<section class="hsec" aria-labelledby="sp-h"><div class="hsec-h"><h2 id="sp-h">كل العملات مقابل الليرة السورية</h2></div>
<div class="tbl-wrap"><table class="board sptbl"><caption>بالليرة السورية الجديدة لكل وحدة · الشراء والمبيع من محلات الصرافة</caption>
<thead><tr><th scope="col">العملة</th><th scope="col" class="r">شراء</th><th scope="col" class="r">مبيع</th><th scope="col" class="r">الوسطي</th><th scope="col" class="r">بالقديمة</th><th scope="col" class="c">عن أمس</th></tr></thead>
<tbody>${rowsHtml}</tbody></table></div>
<p class="muted small">«—» يعني ما في سعر صرافة مسجّل لهالعملة اليوم، والوسطي محسوب من سعر الدولار.</p></section>
<section class="hsec" aria-labelledby="cmp-h"><div class="hsec-h"><h2 id="cmp-h">سعر السوق والسعر الرسمي</h2></div>
<div class="cities"><article class="city"><h3>سعر السوق</h3><dl><div><dt>الدولار</dt><dd class="num">${v("x USD SYP", val)}</dd></div><div><dt>بالقديمة</dt><dd class="num">${fmt(val * 100, 0)}</dd></div></dl></article>
<article class="city off"><h3>السعر الرسمي</h3><dl><div><dt>المصرف المركزي</dt><dd class="num">${v("o USD SYP", off)}</dd></div><div><dt>بالقديمة</dt><dd class="num">${fmt(off * 100, 0)}</dd></div></dl></article></div>
${gap != null ? `<p class="muted small">سعر السوق ${gap >= 0 ? "أعلى" : "أقل"} من الرسمي بحوالي <b class="num">${Math.abs(gap).toFixed(1)}%</b>.</p>` : ""}</section>
${ad("inline")}
<div class="cols"><div>${converter("USD", "SYP", 100)}</div>
<aside><section class="art tips"><h2>حوّل بين القديمة والجديدة</h2><div class="oldnew"><label>ليرة قديمة <input id="on-old" inputmode="decimal" value="100000"></label><span aria-hidden="true">=</span><label>ليرة جديدة <input id="on-new" inputmode="decimal" value="1000"></label></div>
<p class="muted small">كل 100 ليرة قديمة = 1 ليرة جديدة.</p></section></aside></div>
${F.html}
${ad("bottom")}`,
    });
  }

  // صفحات الأزواج
  for (const p of PAIRS) {
    const fn = (r) => cross(r, p.from, p.to); const val = fn(N); const ch = changeOf(fn);
    const toName = p.to === "SYP" ? "ليرة سورية جديدة" : "ليرة تركية";
    const isSyp = p.to === "SYP";
    const amounts = [1, 5, 10, 50, 100, 500, 1000];
    const tbl = `<table class="board amt"><caption>جدول التحويل السريع</caption><thead><tr><th scope="col">${CUR[p.from].short}</th><th scope="col" class="r">${toName}</th>${isSyp ? '<th scope="col" class="r">بالليرة القديمة</th>' : ""}</tr></thead><tbody>${amounts.map((a) => `<tr><th scope="row" class="num">${fmt(a, 0)}</th><td class="r">${v(`m ${a} ${p.from} ${p.to}`, val * a)}</td>${isSyp ? `<td class="r muted">${v(`m ${a * 100} ${p.from} ${p.to}`, val * a * 100, 0)}</td>` : ""}</tr>`).join("")}</tbody></table>`;
    const back = cross(N, p.to, p.from);
    // سعر الصرافة (شراء/مبيع) من صفحة الإدارة، إذا موجود، بيطلع بعنوان الصفحة ووصفها بجوجل
    const key = `${p.from}-${p.to}`, xr = boardPairs(DATA.marketAll).find((x) => x.k === key);
    const xn = (x) => { const t = (+(+x).toFixed(4)).toString(); return fmt(+x, Math.max(2, (t.split(".")[1] || "").length)); };
    const nameA = PAIR_NAMES[p.from] || CUR[p.from].short;
    const F = faq([
      ...(p.from === "USD" && !isSyp ? [{ q: "الدولار كم ليرة تركية اليوم؟", a: `الدولار الواحد اليوم = <b>${fmt(val)}</b> ليرة تركية تقريباً (السعر الوسطي)، يعني 100 دولار = <b>${fmt(val * 100, 0)}</b> ليرة تركية.` }] : []),
      { q: `كم سعر ${PAIR_NAMES[p.from] || CUR[p.from].short} اليوم ${isSyp ? "بالليرة السورية" : "في تركيا"}؟`, a: `1 ${CUR[p.from].short} = <b>${fmt(val)}</b> ${toName} تقريباً${isSyp ? ` (${fmt(val * 100, 0)} ليرة قديمة)` : ""}، حسب آخر تحديث ${when(DATA.ts)}.` },
      { q: `كم ${CUR[p.from].short} بيساوي 100 ${p.to === "SYP" ? "ليرة سورية جديدة" : "ليرة تركية"}؟`, a: `100 ${toName} = <b>${fmt(back * 100)}</b> ${CUR[p.from].short} تقريباً.` },
      ...(p.from === "USD" && isSyp ? [{ q: "كم سعر صرف الدولار مقابل الليرة السورية في المصرف المركزي؟", a: `السعر الرسمي (المصرف المركزي) حوالي <b>${fmt(crossOfficial(N, "USD", "SYP"))}</b> ليرة جديدة للدولار، أما بالسوق${xr ? ` فالشراء <b>${xn(xr.buy)}</b> والمبيع <b>${xn(xr.sell)}</b>` : ` فحوالي <b>${fmt(val)}</b>`}. سعر السوق هو اللي بتتعامل فيه محلات الصرافة والحوالات.` }] : []),
      ...(p.from === "TRY" && isSyp ? [{ q: "كم صرف التركي على السوري اليوم؟", a: `الليرة التركية الوحدة اليوم = <b>${xr ? `${xn(xr.buy)} شراء و${xn(xr.sell)} مبيع` : fmt(val)}</b> ليرة سورية جديدة، يعني 100 ليرة تركية = حوالي <b>${fmt(val * 100, 0)}</b> ليرة سورية جديدة.` }] : []),
      ...(p.from === "EUR" && !isSyp ? [{ q: "اليورو كم ليرة تركية اليوم؟", a: `اليورو الواحد اليوم = <b>${fmt(val)}</b> ليرة تركية تقريباً، و100 ليرة تركية = <b>${fmt(back * 100)}</b> يورو. هيك بتعرف سعر الليرة التركية مقابل اليورو بالاتجاهين.` }] : []),
      { q: "ليش السعر هون مختلف عن محل الصرافة؟", a: "الموقع بيعرض سعر وسطي تقريبي. محلات الصرافة والبنوك بيحطوا سعر شراء أقل وسعر مبيع أعلى، والفرق هو ربحهم." },
    ]);
    const xTitle = xr && key === "USD-SYP" ? `سعر الدولار في سوريا اليوم: شراء ${xn(xr.buy)} · مبيع ${xn(xr.sell)} | سعر السوق والمصرف المركزي`
      : xr && key === "TRY-SYP" ? `صرف التركي على السوري اليوم: شراء ${xn(xr.buy)} · مبيع ${xn(xr.sell)} | سعر الليرة التركية في سوريا`
      : xr && key === "EUR-TRY" ? `سعر اليورو اليوم مقابل الليرة التركية: شراء ${xn(xr.buy)} · مبيع ${xn(xr.sell)} | اليورو كم ليرة تركية؟`
      : xr ? (isSyp ? `سعر ${nameA} في سوريا اليوم: شراء ${xn(xr.buy)} · مبيع ${xn(xr.sell)} (سعر السوق) | ${CFG.name}`
      : `سعر ${nameA} مقابل الليرة التركية اليوم: شراء ${xn(xr.buy)} · مبيع ${xn(xr.sell)}${p.from === "USD" ? " | الدولار كم ليرة تركية؟" : ""}`) : "";
    const extraDesc = key === "USD-SYP" ? ` قارن سعر السوق مع سعر صرف الدولار مقابل الليرة السورية في المصرف المركزي.` : key === "TRY-SYP" ? ` صرف التركي على السوري بالليرة الجديدة والقديمة.` : key === "EUR-TRY" ? ` وسعر الليرة التركية مقابل اليورو بالاتجاهين.` : "";
    const xDesc0 = xr ? `${nameA} مقابل ${isSyp ? "الليرة السورية" : "الليرة التركية"} اليوم بسعر الصرافة: شراء ${xn(xr.buy)} ومبيع ${xn(xr.sell)}${isSyp ? `، والسعر الرسمي حوالي ${fmt(crossOfficial(N, p.from, "SYP"))}` : `، والسعر الوسطي ${fmt(val)}`}. محدّث يومياً مع جدول تحويل ومحوّل.` : "";
    const xDesc = xDesc0 ? xDesc0.replace(" محدّث يومياً", extraDesc + " محدّث يومياً") : "";
    page(`${slug(p)}.html`, {
      title: xTitle || (p.from === "USD" && p.to === "TRY" ? `سعر الدولار مقابل الليرة التركية اليوم: الدولار كم ليرة تركية؟ ${fmt(val)} | ${CFG.name}`
        : p.from === "USD" && p.to === "SYP" ? `سعر الدولار مقابل الليرة السورية اليوم بسعر السوق والمصرف المركزي: ${fmt(val)} | ${CFG.name}`
        : key === "EUR-TRY" ? `سعر اليورو اليوم مقابل الليرة التركية: اليورو كم ليرة تركية؟ ${fmt(val)} | ${CFG.name}`
        : key === "TRY-SYP" ? `صرف التركي على السوري اليوم: سعر الليرة التركية مقابل السورية ${fmt(val)} | ${CFG.name}` : `${pairTitle(p)} — ${fmt(val)} | ${CFG.name}`), desc: xDesc || `${pairTitle(p)}: 1 ${CUR[p.from].short} = ${fmt(val)} ${toName}.${extraDesc} سعر محدّث تلقائياً مع حركة آخر 30 يوم ومحوّل وجدول تحويل.`,
      active: isSyp ? "syp" : p.from === "USD" ? "usd" : "", schema: [F.schema, crumbs([["الرئيسية", "/"], [pairTitle(p), `/${slug(p)}.html`]])],
      body: `${note({ label: pairTitle(p), sub: isSyp ? `${DATA.now.M && Object.keys(DATA.now.M).length ? "سعر السوق" : "السعر الرسمي التقريبي"}: كم ${toName} بتساوي 1 ${CUR[p.from].short}` : `كم ${toName} بتساوي 1 ${CUR[p.from].short}`, f: `x ${p.from} ${p.to}`, val, series: histOf(fn), chg: ch, unit: isSyp ? "ل.س" : "₺",
        foot: `<p class="hp-x note-x" data-xline="${key}"${xr ? "" : " hidden"}>${boardLine(DATA.marketAll, key)}</p>` + (isSyp ? `<p class="note-old">بالليرة القديمة: <b class="num">${v(`m 100 ${p.from} ${p.to}`, val * 100, 0)}</b></p>` : "") })}
${isSyp ? marketTable(hasMarket(p.from) ? p.from : "USD") : ""}
${ad("top")}
<div class="cols"><div>${converter(p.from, p.to, 100)}${tbl}</div><aside>${isSyp ? goldPanel("SYP", false) : goldPanel("TRY")}</aside></div>
${ad("inline")}
<section aria-labelledby="b-h"><h2 id="b-h">باقي العملات مقابل ${p.to === "SYP" ? "الليرة السورية" : "الليرة التركية"}</h2>${p.to === "SYP" ? board("SYP", ["USD", "EUR", "TRY", "SAR", "AED", "JOD", "EGP", "IQD"]) : board("TRY")}</section>
${F.html}
${ad("bottom")}`,
    });
  }
  // الذهب
  for (const [file, cur] of [["gold-turkey.html", "TRY"], ["gold-syria.html", "SYP"]]) {
    const fn = (r) => gram(r, cur === "TRY" ? 0.999 : 0.875, cur);
    const k = cur === "TRY" ? "24" : "21";
    const title = `سعر الذهب ${cur === "TRY" ? "في تركيا" : "في سوريا"} اليوم`;
    const F = faq([
      { q: `كم سعر غرام الذهب عيار ${k} ${cur === "TRY" ? "في تركيا" : "في سوريا"} اليوم؟`, a: `حوالي <b>${fmt(fn(N))}</b> ${cur === "TRY" ? "ليرة تركية" : "ليرة سورية جديدة"} للغرام الخام.` },
      ...(cur === "TRY" ? [{ q: "كم سعر ربع الليرة الذهب (Çeyrek) اليوم؟", a: `القيمة الخام لربع الليرة (1.754 غرام عيار 22) حوالي <b>${fmt(gram(N, 0.916, "TRY") * 1.754)}</b> ليرة تركية، وسعرها بالمحل بيكون أعلى شوي.` }] : []),
      { q: "شو الفرق بين السعر هون وسعر الصايغ؟", a: "هون سعر الذهب الخام حسب سعر الأونصة العالمي. الصايغ بيضيف أجرة الصياغة وربحه، فبيطلع سعر المحل أعلى." },
    ]);
    page(file, {
      title: cur === "TRY" ? `أسعار الذهب اليوم في تركيا عيار 21 و22 و24 — غرام 21: ${fmt(gram(N, 0.875, "TRY"))} ₺ | ${CFG.name}` : `أسعار الذهب اليوم في سوريا عيار 21 و18 — غرام 21: ${fmt(fn(N))} ل.س | ${CFG.name}`, desc: `${title}: سعر غرام الذهب عيار 24 و22 و21 و18 و14${cur === "TRY" ? " وربع ونص وليرة الذهب التركية" : " بالليرة السورية الجديدة والدولار"}، محدّث تلقائياً.`,
      active: "gold", schema: [F.schema, crumbs([["الرئيسية", "/"], [title, "/" + file]])],
      body: `${note({ label: title, sub: `غرام عيار ${k} الخام`, f: `g ${cur === "TRY" ? 0.999 : 0.875} ${cur}`, val: fn(N), series: histOf(fn), chg: changeOf(fn), unit: cur === "TRY" ? "₺" : "ل.س" })}
${ad("top")}
<div class="cols"><div>${goldPanel(cur, cur === "TRY")}</div><aside>${converter("USD", cur, 100)}<p class="muted small">${cur === "TRY" ? `<a href="/gold-syria.html">سعر الذهب في سوريا</a>` : `<a href="/gold-turkey.html">سعر الذهب في تركيا</a>`} · <a href="/guides/gold-karats.html">الفرق بين العيارات</a></p></aside></div>
${ad("inline")}
${F.html}
${ad("bottom")}`,
    });
  }
  // الأدلة
  page("guides/index.html", {
    title: `أدلة — ${CFG.name}`, desc: "شروحات بسيطة عن الذهب والعملات والليرة السورية الجديدة.", active: "guides",
    body: `<header class="ph"><h1>أدلة</h1><p class="muted">شروحات قصيرة بتفهم فيها الأرقام اللي بتشوفها.</p></header><div class="glist">${GUIDES.map((g) => `<a class="gitem" href="/guides/${g.slug}.html"><h2>${esc(g.title)}</h2><p>${esc(g.desc)}</p></a>`).join("")}</div>`,
  });
  for (const g of GUIDES) {
    page(`guides/${g.slug}.html`, {
      title: `${g.title} — ${CFG.name}`, desc: g.desc, active: "guides",
      schema: [{ "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.desc, inLanguage: "ar", datePublished: g.date, dateModified: g.date, author: { "@type": "Organization", name: CFG.name } }, crumbs([["الرئيسية", "/"], ["أدلة", "/guides/"], [g.title, `/guides/${g.slug}.html`]])],
      body: `<article class="art"><p class="crumb"><a href="/guides/">أدلة</a></p><h1>${esc(g.title)}</h1><p class="lead">${esc(g.desc)}</p>${ad("inline")}${g.html({ N, fmt, gram, cross, v })}</article>${ad("bottom")}`,
    });
  }

  page("admin-rates.html", {
    title: `الإدارة — ${CFG.name}`, desc: "", noindex: true,
    body: `<section class="adm"><h1>إدارة الموقع</h1>
<div class="key"><label class="vh" for="k">مفتاح الإدارة</label><input id="k" type="password" autocomplete="current-password" placeholder="مفتاح الإدارة (نفس مفتاح لوحة Balanzo)"><label class="muted small"><input id="rem" type="checkbox" checked> احفظه على هالجهاز</label></div>
<div class="ntabs adm-tabs" role="tablist"><button type="button" role="tab" data-pane="rates" aria-pressed="true">💱 سعر السوق</button><button type="button" role="tab" data-pane="posts" aria-pressed="false">📰 الأخبار والمقالات</button></div>
<div id="pane-rates">
<p class="muted">اكتب سعر الشراء والمبيع بالليرة <b>الجديدة</b>. إذا كتبت بالقديمة (رقم أكبر من 2000) بنحوّله لحاله. أول مدينة لكل عملة هي اللي بتنحسب فيها باقي الأسعار بالموقع.</p>
<details class="paste" id="pastebox" open><summary>📋 الصق رسالة الأسعار</summary>
<p class="muted small">انسخ رسالة الأسعار متل ما هي (من واتساب أو تلغرام) والصقها هون. الصفحة بتطلّع الشراء والمبيع لكل عملة وبتعبّي الخانات، وإنت بتراجع وبتضغط حفظ.</p>
<textarea id="paste" rows="7" placeholder="الدولار 🇺🇸 مقابل الليرة السورية 🇸🇾&#10;الشراء 152.00&#10;المبيع 153.00&#10;…"></textarea>
<div class="bar"><button type="button" id="parse" class="pri">اقرأ الرسالة</button><button type="button" id="pclear">مسح</button></div>
<p class="msg" id="pmsg2" role="status"></p></details>
<div class="rows" id="rows"></div>
<div class="bar"><button type="button" id="add">+ أضف سعر</button><button type="button" id="save" class="pri">حفظ ونشر</button></div>
<p class="msg" id="msg" role="status"></p>
</div>
<div id="pane-posts" hidden>
<div class="bar" style="margin-top:0"><button type="button" id="pnew" class="pri">+ خبر جديد</button><button type="button" id="pload">تحديث القائمة</button></div>
<form id="pform" class="pform" hidden onsubmit="return false">
  <input type="hidden" id="pid">
  <label>العنوان<input id="ptitle" maxlength="200" required></label>
  <label>ملخص قصير (بيطلع بقائمة الأخبار وبنتائج البحث)<textarea id="psum" rows="2" maxlength="400"></textarea></label>
  <div class="prow"><label>القسم<select id="pcat"><option value="gold">ذهب</option><option value="fx">عملات</option><option value="econ" selected>اقتصاد</option></select></label>
    <label class="chk"><input type="checkbox" id="psy"> سوريا</label><label class="chk"><input type="checkbox" id="ptr"> تركيا</label></div>
  <label>الصورة (اختياري)<input type="file" id="pimgf" accept="image/jpeg,image/png,image/webp"></label>
  <div class="pimg"><img id="pimg" alt="" hidden><input id="pimgu" type="url" placeholder="أو الصق رابط صورة https://…" dir="ltr"><button type="button" id="pimgx" class="del" hidden>إزالة الصورة</button></div>
  <label>نص الخبر<textarea id="pbody" rows="12" placeholder="سطر فاضي بين الفقرات.\n## عنوان فرعي\n- نقطة\n**نص عريض**\n[اسم المصدر](https://رابط)"></textarea></label>
  <label class="chk"><input type="checkbox" id="ppub" checked> منشور (إذا شلت الصح بيضل مسودة)</label>
  <div class="bar"><button type="button" id="psave" class="pri">حفظ ونشر</button><button type="button" id="pcancel">إلغاء</button><button type="button" id="pdel" class="del" hidden>حذف الخبر</button></div>
</form>
<p class="msg" id="pmsg" role="status"></p>
<div id="plist" class="plist"></div>
</div>
</section>
<script type="module">
const S = window.__SB, $ = (s) => document.querySelector(s);
const keyOf = () => $("#k").value.trim();
const rpc = (fn, body) => fetch(S.u + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: S.k, "Content-Type": "application/json" }, body: JSON.stringify(body) });
const remember = () => { try { $("#rem").checked ? localStorage.setItem("sa3r_admin", keyOf()) : localStorage.removeItem("sa3r_admin"); } catch {} };
document.querySelectorAll(".adm-tabs button").forEach((b) => b.onclick = () => {
  document.querySelectorAll(".adm-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  $("#pane-rates").hidden = b.dataset.pane !== "rates"; $("#pane-posts").hidden = b.dataset.pane !== "posts";
  if (b.dataset.pane === "posts") loadPosts();
});
// ---------------- الأخبار
const CAT = { gold: "ذهب", fx: "عملات", econ: "اقتصاد" };
let posts = [];
const e = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function loadPosts() {
  const m = $("#pmsg"); if (keyOf().length < 20) { m.textContent = "اكتب مفتاح الإدارة فوق، وبعدين «تحديث القائمة»."; return; }
  const r = await rpc("sa3r_admin_posts", { p_key: keyOf() });
  if (!r.ok) { m.textContent = r.status === 403 || r.status === 401 ? "المفتاح غلط." : "ما قدرت جيب الأخبار."; return; }
  remember(); posts = await r.json();
  $("#plist").innerHTML = posts.length ? posts.map((p) => '<button type="button" class="pitem" data-id="' + p.id + '">' + (p.image_url ? '<img src="' + e(p.image_url) + '" alt="">' : '<span class="noimg">📰</span>') +
    '<span><b>' + e(p.title) + '</b><small>' + (p.published ? "منشور" : "مسودة") + " · " + CAT[p.category] + " · " + new Date(p.created_at).toLocaleString("ar-u-nu-latn", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }) + '</small></span></button>').join("") : '<p class="muted">ما في أخبار لسا. اضغط «+ خبر جديد».</p>';
  document.querySelectorAll(".pitem").forEach((b) => b.onclick = () => edit(posts.find((p) => p.id === b.dataset.id)));
}
function setImg(u) { $("#pimgu").value = u || ""; $("#pimg").src = u || ""; $("#pimg").hidden = !u; $("#pimgx").hidden = !u; }
function edit(p) {
  p = p || { category: "econ", published: true };
  $("#pform").hidden = false; $("#pid").value = p.id || ""; $("#ptitle").value = p.title || ""; $("#psum").value = p.summary || ""; $("#pbody").value = p.body || "";
  $("#pcat").value = p.category; $("#psy").checked = !!p.syria; $("#ptr").checked = !!p.turkey; $("#ppub").checked = p.published !== false; setImg(p.image_url);
  $("#pdel").hidden = !p.id; $("#pmsg").textContent = ""; $("#ptitle").focus(); $("#pform").scrollIntoView({ behavior: "smooth", block: "start" });
}
$("#pnew").onclick = () => edit(); $("#pload").onclick = loadPosts; $("#pcancel").onclick = () => { $("#pform").hidden = true; };
$("#pimgu").oninput = () => { const u = $("#pimgu").value.trim(); $("#pimg").src = u; $("#pimg").hidden = !/^https:[/][/]/.test(u); $("#pimgx").hidden = !u; };
$("#pimgx").onclick = () => { setImg(""); $("#pimgf").value = ""; };
// ضغط الصورة على الهاتف قبل الرفع (أعرض 1600px، JPEG)
async function shrink(file) {
  const img = await createImageBitmap(file); const s = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
}
$("#pimgf").onchange = async () => {
  const f = $("#pimgf").files[0]; if (!f) return; const m = $("#pmsg");
  if (keyOf().length < 20) { m.textContent = "اكتب مفتاح الإدارة أول."; return; }
  m.textContent = "عم ارفع الصورة…";
  try {
    const blob = await shrink(f);
    const r = await fetch(S.u + "/functions/v1/sa3r-upload", { method: "POST", headers: { "x-admin-key": keyOf(), "Content-Type": "image/jpeg" }, body: blob });
    const j = await r.json(); if (!r.ok) throw new Error(j.error);
    setImg(j.url); m.textContent = "✓ انرفعت الصورة.";
  } catch (x) { m.textContent = x.message === "key" ? "المفتاح غلط." : "ما انرفعت الصورة — جرّب صورة أصغر (JPG أو PNG)."; }
};
$("#psave").onclick = async () => {
  const m = $("#pmsg"); const title = $("#ptitle").value.trim();
  if (keyOf().length < 20) { m.textContent = "اكتب مفتاح الإدارة أول."; return; }
  if (title.length < 3) { m.textContent = "اكتب عنوان للخبر."; return; }
  const img = $("#pimgu").value.trim();
  if (img && !/^https:[/][/]/.test(img)) { m.textContent = "رابط الصورة لازم يبلش بـ https://"; return; }
  m.textContent = "عم احفظ…";
  const r = await rpc("sa3r_save_post", { p_key: keyOf(), p_post: { id: $("#pid").value, title, summary: $("#psum").value.trim(), body: $("#pbody").value, image_url: img,
    category: $("#pcat").value, syria: $("#psy").checked, turkey: $("#ptr").checked, published: $("#ppub").checked } });
  if (!r.ok) { m.textContent = r.status === 403 || r.status === 401 ? "المفتاح غلط." : "ما انحفظ — تأكد من النص (العنوان لحد 200 حرف والملخص لحد 400)."; return; }
  const p = await r.json(); remember(); $("#pform").hidden = true;
  m.innerHTML = '✓ انحفظ. ' + (p.published ? 'بيظهر بصفحة الأخبار هلق: <a href="/news/p.html#' + p.slug + '" target="_blank">افتح الخبر</a>' : "انحفظ كمسودة.");
  loadPosts();
};
$("#pdel").onclick = async () => {
  if (!confirm("أكيد بدك تحذف هالخبر؟")) return;
  const r = await rpc("sa3r_delete_post", { p_key: keyOf(), p_id: $("#pid").value });
  $("#pmsg").textContent = r.ok ? "✓ انحذف." : "ما انحذف."; if (r.ok) { $("#pform").hidden = true; loadPosts(); }
};
// ---------------- سعر السوق
const CITIES = [["general","عام (بدون مدينة)"],["damascus","دمشق"],["aleppo","حلب"],["idlib","إدلب"],["homs","حمص"],["hama","حماة"],["latakia","اللاذقية"],["tartus","طرطوس"],["daraa","درعا"],["sweida","السويداء"],["deirezzor","دير الزور"],["hasakah","الحسكة"],["qamishli","القامشلي"],["raqqa","الرقة"],["azaz","اعزاز"],["albab","الباب"],["afrin","عفرين"]];
const BASES = [["USD-SYP","دولار ← سوري"],["TRY-SYP","تركي ← سوري"],["EUR-SYP","يورو ← سوري"],["SAR-SYP","ريال سعودي ← سوري"],["AED-SYP","درهم ← سوري"],["GBP-SYP","إسترليني ← سوري"],["JOD-SYP","دينار أردني ← سوري"],["KWD-SYP","دينار كويتي ← سوري"],["USD-TRY","دولار ← تركي"],["EUR-TRY","يورو ← تركي"],["EUR-USD","يورو ← دولار"],["USD-SAR","دولار ← ريال سعودي"]];
const del = new Set();
try { $("#k").value = localStorage.getItem("sa3r_admin") || ""; } catch {}
function row(x = { pair: "USD-SYP", city: "general", buy: "", sell: "" }) {
  const d = document.createElement("div"); d.className = "row";
  d.innerHTML = '<select class="b">' + BASES.map(([c, n]) => '<option value="' + c + '"' + (c === x.pair ? " selected" : "") + '>' + n + '</option>').join("") + '</select>' +
    '<select class="c">' + CITIES.map(([c, n]) => '<option value="' + c + '"' + (c === x.city ? " selected" : "") + '>' + n + '</option>').join("") + '</select>' +
    '<input class="buy" inputmode="decimal" placeholder="شراء" value="' + (x.buy ?? "") + '"><input class="sell" inputmode="decimal" placeholder="مبيع" value="' + (x.sell ?? "") + '">' +
    '<button type="button" class="del" aria-label="حذف">✕</button><p class="hint" hidden></p>';
  d.dataset.orig = x.id || "";
  d.querySelector(".del").onclick = () => { if (d.dataset.orig) del.add(d.dataset.orig); d.remove(); };
  d.addEventListener("input", () => { const h = d.querySelector(".hint"); const big = d.querySelector(".b").value.endsWith("-SYP") && [".buy", ".sell"].some((q) => +d.querySelector(q).value > 2000); h.hidden = !big; h.textContent = big ? "الرقم كبير — رح يتحوّل من الليرة القديمة للجديدة (÷100)" : ""; });
  $("#rows").appendChild(d);
}
async function load() {
  const r = await fetch(S.u + "/rest/v1/market_rates?select=*&order=sort.asc", { headers: { apikey: S.k }, cache: "no-store" }).then((r) => r.json()).catch(() => []);
  $("#rows").innerHTML = "";
  if (!r.length) { ["USD-SYP", "TRY-SYP", "USD-TRY", "EUR-SYP", "EUR-USD", "USD-SAR"].forEach((p) => row({ pair: p, city: "general" })); return; }
  r.forEach((x) => row({ id: x.id, pair: x.id.split(":")[0], city: x.id.split(":")[1], buy: x.buy, sell: x.sell }));
}
$("#add").onclick = () => row();

$("#save").onclick = async () => {
  const key = $("#k").value.trim(); const m = $("#msg");
  if (key.length < 20) { m.textContent = "اكتب مفتاح الإدارة أول."; return; }
  const seen = new Set(), rows = [];
  let i = 0;
  for (const d of document.querySelectorAll("#rows .row")) {
    const pair = d.querySelector(".b").value, city = d.querySelector(".c").value, toSyp = pair.endsWith("-SYP");
    let buy = parseFloat(d.querySelector(".buy").value.replace(/,/g, "")), sell = parseFloat(d.querySelector(".sell").value.replace(/,/g, ""));
    if (!(buy > 0) || !(sell > 0)) { m.textContent = "في سطر ناقص سعر الشراء أو المبيع."; return; }
    if (toSyp && buy > 2000) buy /= 100; if (toSyp && sell > 2000) sell /= 100;
    const id = pair + ":" + city;
    if (seen.has(id)) { m.textContent = "نفس العملة والمدينة مكررة مرتين."; return; }
    seen.add(id); del.delete(id);
    if (d.dataset.orig && d.dataset.orig !== id) del.add(d.dataset.orig);
    rows.push({ id, buy: +buy.toFixed(4), sell: +sell.toFixed(4), city_ar: city === "general" ? "عام" : CITIES.find((c) => c[0] === city)[1], sort: ++i });
  }
  del.forEach((id) => rows.push({ id, delete: true }));
  m.textContent = "عم احفظ…";
  const r = await fetch(S.u + "/rest/v1/rpc/sa3r_set_market_rates", { method: "POST", headers: { apikey: S.k, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: key, p_rows: rows }) });
  if (r.ok) { try { $("#rem").checked ? localStorage.setItem("sa3r_admin", key) : localStorage.removeItem("sa3r_admin"); } catch {} del.clear(); m.textContent = "✓ انحفظ. الأسعار ظهرت بالموقع هلق."; load(); }
  else m.textContent = r.status === 403 || r.status === 401 ? "المفتاح غلط." : "ما انحفظ — تأكد من الأرقام وجرب مرة تانية.";
};
window.__adm = { row, BASES };
load();
</script>
<script type="module" src="/admin-paste.js?v=${BUILD_V}"></script>`,
  });
  page("about.html", {
    title: `من نحن — ${CFG.name}`, desc: `${CFG.name}: موقع عربي لأسعار الدولار والذهب في تركيا وسوريا. كيف منجمع الأسعار، وكيف منحدّثها، وكيف تتواصل معنا.`,
    schema: [{ "@context": "https://schema.org", "@type": "AboutPage", name: `من نحن — ${CFG.name}`, url: BASE + "/about.html", inLanguage: "ar",
      mainEntity: { "@type": "Organization", name: CFG.name, url: BASE + "/", logo: BASE + "/og.png", ...(CFG.email ? { email: CFG.email } : {}), areaServed: ["TR", "SY"] } }],
    body: `<article class="art about">
<h1>من نحن</h1>
<p class="lead">${esc(CFG.name)} موقع عربي بيجاوب على سؤال واحد بيتكرر كل يوم: «قديش صار الدولار والذهب اليوم؟» — بتركيا وبسوريا، بسرعة ووضوح ومن الهاتف.</p>

<h2>ليش عملنا الموقع</h2>
<p>ملايين العرب بتركيا وسوريا بيحتاجوا يعرفوا سعر الصرف وسعر الذهب كل يوم: للتحويل لأهلهم، وللشغل والتجارة، وللادخار وشراء الذهب للأعراس. أغلب المواقع إما أجنبية ما بتعرض الليرة السورية بسعر السوق، أو مليانة إعلانات وصعبة على الهاتف. هون كل شي بصفحة وحدة، بأرقام واضحة وتحديث مستمر.</p>

<h2>شو بتلاقي عنا</h2>
<ul>
<li>سعر الدولار واليورو وعملات الخليج مقابل <b>الليرة التركية</b>.</li>
<li>سعر الدولار والليرة التركية مقابل <b>الليرة السورية الجديدة</b> بسعر <b>السوق</b> بأكتر من مدينة، مع السعر الرسمي كمرجع.</li>
<li>سعر <b>الذهب</b> لكل العيارات، والربع والنص والليرة الذهب التركية، و<b>الفضة</b>.</li>
<li>محوّل عملات، ورسم بياني لحركة آخر 30 يوم، وأدلة بسيطة بتشرح الأرقام.</li>
<li>أخبار اقتصادية بتهمك، منكتبها نحنا، وعناوين من مصادر موثوقة مع رابطها.</li>
</ul>

<h2>من وين منجيب الأسعار</h2>
<ul>
<li><b>الذهب والفضة:</b> من سعر الأونصة العالمي، وبيتحدث كل دقيقة. منحسب سعر الغرام لكل عيار من نقاوته، وهو سعر الذهب الخام بدون أجرة الصياغة.</li>
<li><b>العملات مقابل الليرة التركية:</b> من مزوّدي بيانات أسعار الصرف العالمية، وبتتحدث عدة مرات باليوم.</li>
<li><b>الليرة السورية بالسوق:</b> بيدخلها فريق الموقع بنفسه، بعد ما يتابع أسعار الشراء والمبيع المتداولة بكل مدينة، وكل تحديث بيتسجّل مع وقته حتى تعرف قديش السعر جديد.</li>
<li><b>السعر الرسمي لليرة السورية:</b> من مصادر أسعار الصرف العامة، ومنعرضه كمرجع جنب سعر السوق.</li>
</ul>
<p class="muted">كل الأسعار وسطية وتقريبية للاطلاع. البنوك ومحلات الصرافة والصاغة عندهم سعر شراء وسعر مبيع وعمولة، فتأكد دايماً من السعر عند الجهة اللي رح تتعامل معها. <a href="/privacy.html">إخلاء المسؤولية</a></p>

<h2>كيف منتعامل مع الأخبار</h2>
<p>الأخبار اللي بتنكتب باسم ${esc(CFG.name)} منكتبها نحنا ومنذكر مصادر أرقامها. العناوين من المواقع التانية منعرضها مع اسم المصدر ورابط الخبر الأصلي بس، احتراماً لحقوق أصحابها.</p>

<h2>إذا لقيت غلط</h2>
<p>إذا شفت سعر غلط أو خبر بحاجة تصحيح، راسلنا ومنراجعه ومنصلّحه بأسرع وقت. ملاحظاتك بتساعدنا نخلي الأرقام أدق للكل.</p>

<h2 id="contact">تواصل معنا</h2>
${CFG.email ? `<p>للاقتراحات والتصحيحات والإعلان على الموقع: <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></p>` : `<p>للتواصل والإعلان على الموقع: راسلنا عبر الإيميل اللي رح نضيفه هون قريباً.</p>`}
<p class="muted small">${esc(CFG.name)} موقع مستقل وغير تابع لأي بنك أو جهة حكومية أو شركة صرافة.</p>
</article>`,
  });
  page("privacy.html", {
    title: `الخصوصية وإخلاء المسؤولية — ${CFG.name}`, desc: "سياسة الخصوصية والإعلانات وإخلاء المسؤولية.",
    body: `<article class="art"><h1>الخصوصية وإخلاء المسؤولية</h1>
<h2>إخلاء المسؤولية</h2><p>كل الأسعار تقريبية وللاطلاع فقط، وممكن تختلف عن أسعار البنوك ومحلات الصرافة والصاغة. ما منتحمل مسؤولية أي قرار مالي مبني على هالأرقام. تأكد من السعر من الجهة اللي رح تتعامل معها.</p>
<h2>البيانات اللي منجمعها</h2><p>ما في تسجيل ولا حسابات بالموقع، وما منطلب منك أي معلومات شخصية. المحوّل بيشتغل على جهازك.</p>
<h2>الإعلانات والكوكيز</h2><p>الموقع ممكن يعرض إعلانات من شركات إعلانية خارجية. هالشركات ممكن تستعمل كوكيز أو معرّفات مشابهة لعرض الإعلانات وقياسها، حسب سياساتها الخاصة. فيك تمنع الكوكيز أو تمسحها من إعدادات المتصفح.</p>
<h2>الخطوط ومصادر البيانات</h2><p>الخطوط بتنحمّل من Google Fonts، والأسعار من Exchange Rate API وExchange API. لما تفتح الصفحة، متصفحك بيتصل فيهم مباشرة.</p>
${CFG.email ? `<h2>التواصل</h2><p><a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></p>` : ""}</article>`,
  });
}


// ---------------------------------------------------------------- الأخبار
const CAT_AR = { gold: "ذهب", fx: "عملات", econ: "اقتصاد" };
function ago(iso) {
  if (!iso) return "";
  const m = Math.max(0, Math.round((DATA.ts - Date.parse(iso)) / 60000));
  return m < 1 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : `منذ ${Math.round(m / 1440)} يوم`;
}
function newsChip(n) {
  const t = tickerOf(n);
  if (t === "gold") { const fn = (r) => gram(r, 0.999, "USD"); const ch = changeOf(fn); return `<a class="nchip" href="/gold-turkey.html">الأونصة <b>${v("oz", ozUsd(DATA.now), 2)}</b> <span class="${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="g 0.999 USD">${fmtPct(ch)}</span></a>`; }
  if (t === "try" || t === "syp") { const to = t === "try" ? "TRY" : "SYP"; const fn = (r) => cross(r, "USD", to); const ch = changeOf(fn); return `<a class="nchip" href="/usd-${to.toLowerCase()}.html"><span lang="en">USD/${to}</span> <b>${v(`x USD ${to}`, fn(DATA.now))}</b> <span class="${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="x USD ${to}">${fmtPct(ch)}</span></a>`; }
  return "";
}
function newsItem(n, big = false) {
  const tags = [CAT_AR[n.cat], n.syria ? "سوريا" : "", n.turkey ? "تركيا" : ""].filter(Boolean);
  const keys = [n.cat, n.syria ? "syria" : "", n.turkey ? "turkey" : ""].filter(Boolean).join(" ");
  return `<article class="nitem${big ? " big" : ""} c-${n.cat}" data-cat="${keys}">
  <div class="nmeta"><span class="ntag">${tags.map(esc).join(" · ")}</span>${newsChip(n)}</div>
  <h3><a href="${esc(n.link)}" target="_blank" rel="noopener nofollow ugc">${esc(n.title)}</a></h3>
  ${big && n.desc ? `<p class="ndesc">${esc(n.desc)}</p>` : ""}
  <p class="nsrc"><span>${esc(n.source)}</span>${n.date ? ` <time datetime="${esc(n.date)}" data-ago>${ago(n.date)}</time>` : ""}</p>
</article>`;
}
function newsStrip() {
  const own = (DATA.posts || []).slice(0, 2);
  const list = (DATA.news || []).slice(0, 4 - own.length);
  if (!own.length && !list.length) return "";
  return `<section class="nstrip" aria-labelledby="ns-h"><div class="sec-hd"><h2 id="ns-h">آخر الأخبار</h2><a href="/news.html">كل الأخبار</a></div><div class="ngrid">${own.map((p) => postCard(p)).join("")}${list.map((n) => newsItem(n)).join("")}</div></section>`;
}
function newsPage() {
  const list = DATA.news || [];
  const tabs = [["all", "الكل"], ["ours", "أخبارنا"], ["gold", "الذهب"], ["fx", "العملات"], ["syria", "سوريا"], ["turkey", "تركيا"], ["econ", "اقتصاد"]];
  page("news.html", {
    title: `أخبار الذهب والدولار والليرة — ${CFG.name}`, desc: "آخر أخبار الذهب والعملات والاقتصاد في سوريا وتركيا من مصادر موثوقة، مع السعر الحالي جنب كل خبر.",
    active: "news", schema: [crumbs([["الرئيسية", "/"], ["أخبار", "/news.html"]])],
    body: `<header class="ph"><h1>أخبار الاقتصاد</h1><p class="muted">آخر أخبار الذهب والدولار والليرة السورية والتركية، من مصادرها مباشرة. بتتحدث كل ساعتين.</p></header>
<div class="ntabs" role="toolbar" aria-label="تصفية الأخبار">${tabs.map(([k, t], i) => `<button type="button" data-tab="${k}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>
${ad("top")}
<div class="plist-pub" id="ourposts">${(DATA.posts || []).map((p, i) => postCard(p, i === 0)).join("")}</div>
${list.length ? `<h2 class="sub-h">من مصادر أخرى</h2><div class="nlist">${list.map((n) => newsItem(n, false)).join("")}</div>` : ""}<p class="nempty muted" hidden>ما في أخبار بهالقسم هلق.</p>
<p class="muted small">العناوين والمقتطفات من مصادرها، والضغط على الخبر بيفتحه بموقعه الأصلي. ${CFG.name} مش مسؤول عن محتوى المواقع الخارجية.</p>
${ad("bottom")}`,
  });
}


// ---------------------------------------------------------------- أخبار الموقع (من صفحة الإدارة)
const dateAr = (iso) => new Date(iso).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
function postCard(p, big = false) {
  const tags = [CAT_AR[p.category], p.syria ? "سوريا" : "", p.turkey ? "تركيا" : ""].filter(Boolean);
  const keys = [p.category, p.syria ? "syria" : "", p.turkey ? "turkey" : "", "ours"].filter(Boolean).join(" ");
  return `<article class="pcard${big ? " big" : ""}" data-cat="${keys}">
  <a class="pc-a" href="/news/${esc(p.slug)}.html">${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : `<span class="pc-ph" aria-hidden="true">${SEAL}</span>`}
  <span class="pc-t"><span class="ntag">${tags.map(esc).join(" · ")}</span><h3>${esc(p.title)}</h3>${p.summary ? `<span class="pc-s">${esc(p.summary)}</span>` : ""}
  <span class="nsrc"><span>${esc(CFG.name)}</span><time datetime="${esc(p.created_at)}" data-ago>${ago(p.created_at)}</time></span></span></a>
</article>`;
}
function postPages() {
  for (const p of DATA.posts || []) {
    const chip = newsChip({ cat: p.category, syria: p.syria, turkey: p.turkey });
    const more = (DATA.posts || []).filter((x) => x.slug !== p.slug).slice(0, 4);
    page(`news/${p.slug}.html`, {
      title: `${p.title} — ${CFG.name}`, desc: p.summary || p.title, active: "news", image: p.image_url || "",
      schema: [{ "@context": "https://schema.org", "@type": "NewsArticle", headline: p.title, description: p.summary || "", inLanguage: "ar", datePublished: p.created_at, dateModified: p.updated_at || p.created_at,
        ...(p.image_url ? { image: [p.image_url] } : {}), author: { "@type": "Organization", name: CFG.name, url: BASE + "/" }, publisher: { "@type": "Organization", name: CFG.name, logo: { "@type": "ImageObject", url: BASE + "/og.png" } }, mainEntityOfPage: `${BASE}/news/${p.slug}.html` },
        crumbs([["الرئيسية", "/"], ["أخبار", "/news.html"], [p.title, `/news/${p.slug}.html`]])],
      body: `<div class="cols post-cols"><article class="art post"><p class="crumb"><a href="/news.html">أخبار</a></p>
<h1>${esc(p.title)}</h1>
<p class="post-meta"><span>${esc(CFG.name)}</span> <time datetime="${esc(p.created_at)}">${dateAr(p.created_at)}</time>${chip ? ` ${chip}` : ""}</p>
${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ""}
${p.image_url ? `<figure class="post-img"><img src="${esc(p.image_url)}" alt="${esc(p.title)}"></figure>` : ""}
${ad("inline")}
<div class="post-body">${renderBody(p.body)}</div>
</article>
<aside>${quickBox()}${more.length ? `<section class="more"><h2>أخبار تانية</h2>${more.map((x) => `<a href="/news/${esc(x.slug)}.html">${esc(x.title)}</a>`).join("")}</section>` : ""}</aside></div>
${ad("bottom")}`,
    });
  }
  // عارض فوري للأخبار الجديدة قبل ما ينبنى الموقع من جديد
  page("news/p.html", {
    title: `خبر — ${CFG.name}`, desc: "", noindex: true, active: "news",
    body: `<div class="cols post-cols"><article class="art post" id="livepost"><p class="muted">عم يحمّل الخبر…</p></article><aside>${quickBox()}</aside></div>`,
  });
}
function quickBox() {
  const rows = [["دولار ← تركي", "x USD TRY", cross(DATA.now, "USD", "TRY"), "/usd-try.html"], ["دولار ← سوري", "x USD SYP", cross(DATA.now, "USD", "SYP"), "/usd-syp.html"],
    ["تركي ← سوري", "x TRY SYP", cross(DATA.now, "TRY", "SYP"), "/try-syp.html"], ["غرام 24 بالتركي", "g 0.999 TRY", gram(DATA.now, 0.999, "TRY"), "/gold-turkey.html"], ["غرام 21 بالسوري", "g 0.875 SYP", gram(DATA.now, 0.875, "SYP"), "/gold-syria.html"]];
  return `<section class="qbox"><h2>أسعار هلق</h2>${rows.map(([l, f, val, h]) => `<a href="${h}"><span>${l}</span><b>${v(f, val)}</b></a>`).join("")}</section>`;
}

function guidesStrip() {
  return `<section class="gstrip" aria-labelledby="g-h"><h2 id="g-h">افهم الأرقام</h2><div class="glist">${GUIDES.slice(0, 4).map((g) => `<a class="gitem" href="/guides/${g.slug}.html"><h3>${esc(g.title)}</h3><p>${esc(g.desc)}</p></a>`).join("")}</div></section>`;
}

// ---------------------------------------------------------------- التشغيل
DATA = await load();
BUILD_V = String(DATA.ts).slice(-6);
buildPages();
newsPage();
postPages();
enPages({ page, DATA, v, esc, BASE, CFG, guilloche, histOf, changeOf, crumbs, ad, tickerOf });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const p of pages) { const f = path.join(OUT, p.file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, layout(p)); }
for (const f of ["admin-paste.js", "core.js", "live.js", "style.css", "favicon.svg", "og.png"]) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
for (const f of ["favicon.ico", "icon-192.png", "icon-512.png", "apple-touch-icon.png"]) if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, "site.webmanifest"), JSON.stringify({ name: CFG.name, short_name: CFG.name, lang: "ar", dir: "rtl", start_url: "/", display: "standalone", background_color: "#0E4A35", theme_color: "#0E4A35", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }] }));
// ملفات التحقق من محركات البحث (google….html / BingSiteAuth.xml) إذا انرفعت للمستودع
for (const f of fs.readdirSync(ROOT)) if (/^google[0-9a-f]+\.html$/i.test(f) || f === "BingSiteAuth.xml") fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
fs.writeFileSync(path.join(OUT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => !p.noindex).map((p) => `<url><loc>${BASE}${p.url}</loc><lastmod>${iso(new Date(DATA.ts))}</lastmod><changefreq>${p.file.startsWith("guides") || /about|privacy/.test(p.file) ? "monthly" : "hourly"}</changefreq></url>`).join("\n")}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${BASE}/sitemap.xml\n`);
if (CFG.appAdsTxt) fs.writeFileSync(path.join(OUT, "app-ads.txt"), CFG.appAdsTxt.trim() + "\n");
if (CFG.adsTxt) fs.writeFileSync(path.join(OUT, "ads.txt"), CFG.adsTxt.trim() + "\n");
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
fs.writeFileSync(path.join(OUT, "404.html"), layout({ title: `الصفحة مش موجودة — ${CFG.name}`, desc: "", url: "/404.html", body: `<article class="art"><h1>الصفحة مش موجودة</h1><p>يمكن الرابط تغيّر. ارجع على <a href="/">الرئيسية</a> وشوف أسعار اليوم.</p></article>` }));
// ملخص للبوت تبع تلغرام (برا مجلد الموقع)
{
  const N = DATA.now, ch = (fn) => changeOf(fn);
  const mk = (DATA.market || []).filter((x) => x.base === "USD").sort((a, b) => a.sort - b.sort);
  fs.writeFileSync(path.join(ROOT, ".tg.json"), JSON.stringify({
    ts: DATA.ts, base: BASE, name: CFG.name, hours: CFG.telegramHours || [9, 14, 20], silent: CFG.telegramSilentHours || [],
    usdTry: cross(N, "USD", "TRY"), usdTryChg: ch((r) => cross(r, "USD", "TRY")),
    eurTry: cross(N, "EUR", "TRY"), eurTryChg: ch((r) => cross(r, "EUR", "TRY")),
    usdSyp: cross(N, "USD", "SYP"), sypMarket: !!(N.M && N.M.USD), trySyp: cross(N, "TRY", "SYP"),
    cities: mk.map((x) => ({ city: x.city_ar, buy: +x.buy, sell: +x.sell })),
    syp: ["USD", "EUR", "TRY", "SAR", "AED", "GBP", "JOD", "KWD"].map((b) => ({ code: b, name: CUR[b].short, official: crossOfficial(N, b, "SYP"),
      rows: (DATA.market || []).filter((x) => x.base === b).sort((a, c) => a.sort - c.sort).map((x) => ({ city: x.city_ar, buy: +x.buy, sell: +x.sell })) })),
    pairs: (DATA.marketAll || []).slice().sort((a, b) => (b.id.endsWith(":general") - a.id.endsWith(":general")) || a.sort - b.sort).reduce((o, x) => { const k = x.id.split(":")[0]; if (!o[k]) o[k] = { buy: +x.buy, sell: +x.sell }; return o; }, {}),
    mids: Object.fromEntries(["USD-SYP", "TRY-SYP", "EUR-SYP", "SAR-SYP", "USD-TRY", "EUR-TRY", "EUR-USD", "USD-SAR", "GBP-TRY"].map((k) => [k, cross(N, ...k.split("-"))])),
    silverG: N.XAG ? (1 / N.XAG) / 31.1035 : null, silverOz: N.XAG ? 1 / N.XAG : null, usdTryRaw: cross(N, "USD", "TRY"),
    coins: [["ربع", 1.754, 0.916], ["نص", 3.508, 0.916], ["ليرة", 7.016, 0.916]].map(([n, g, p]) => ({ n, try: gram(N, p, "TRY") * g, usd: gram(N, p, "USD") * g })),
    tryList: ["USD", "EUR", "GBP", "SAR", "AED", "KWD", "QAR", "JOD", "CHF"].map((c) => ({ code: c, name: CUR[c].short, val: cross(N, c, "TRY"), chg: ch((r) => cross(r, c, "TRY")) })),
    gold: [[24, 0.999], [22, 0.916], [21, 0.875], [18, 0.75]].map(([k, p]) => ({ k, usd: gram(N, p, "USD"), try: gram(N, p, "TRY"), syp: gram(N, p, "SYP") })), g24: gram(N, 0.999, "TRY"), g21: gram(N, 0.875, "TRY"), g21syp: gram(N, 0.875, "SYP"), g18: gram(N, 0.75, "TRY"), oz: ozUsd(N), ozChg: ch((r) => gram(r, 0.999, "USD")),
    posts: (DATA.posts || []).slice(0, 10).map((p) => ({ title: p.title, slug: p.slug, summary: p.summary || "", image: p.image_url || "", at: p.created_at })),
  }));
}
console.log(`✓ ${(DATA.posts || []).length} خبر خاص — ${(DATA.news || []).length} خبر — ${pages.length} صفحة — ${when(DATA.ts)} — USD/TRY ${fmt(cross(DATA.now, "USD", "TRY"))} — SYP ${fmt(sypNew(DATA.now))}`);
