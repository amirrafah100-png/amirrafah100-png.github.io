/* أسعار السوق — القسم الإنكليزي (sooqrates.com/en/) للزوار الأجانب: سياح تركيا، المقيمين، والمهتمين بسوريا.
   الأسعار نفسها والإدارة نفسها؛ بس النصوص بالإنكليزي والاتجاه من اليسار لليمين. */
import { CUR, KARATS, TR_COINS, cross, crossOfficial, gram, ozUsd, fmt, fmtPct, spark } from "./core.js";

/** صفحات إنكليزية بتقابل صفحة عربية (لـ hreflang). */
export const EN_ALT = {
  "/": "/en/",
  "/usd-try.html": "/en/dollar-to-turkish-lira.html",
  "/eur-try.html": "/en/euro-to-turkish-lira.html",
  "/gbp-try.html": "/en/pound-to-turkish-lira.html",
  "/usd-syp.html": "/en/syrian-pound-black-market-rate.html",
  "/gold-turkey.html": "/en/grand-bazaar-gold-price.html",
  "/guides/new-syrian-pound.html": "/en/old-vs-new-syrian-pound.html",
  "/about.html": "/en/about.html",
  "/news.html": "/en/news.html",
};

export const EN_NAV = [
  ["/en/", "Home", "home"],
  ["/en/euro-to-turkish-lira.html", "Euro → Lira", "fx"],
  ["/en/grand-bazaar-gold-price.html", "Gold", "gold"],
  ["/en/istanbul-prices.html", "Istanbul prices", "prices"],
  ["/en/syrian-pound-black-market-rate.html", "Syrian pound", "syp"],
  ["/en/news.html", "News", "news"],
];

const CITY_EN = { general: "General", damascus: "Damascus", aleppo: "Aleppo", idlib: "Idlib", homs: "Homs", hama: "Hama", latakia: "Latakia", tartus: "Tartus", daraa: "Daraa", sweida: "Sweida", deirezzor: "Deir ez-Zor", hasakah: "Hasakah", qamishli: "Qamishli", raqqa: "Raqqa", azaz: "Azaz", albab: "Al-Bab", afrin: "Afrin" };
const SYM = { EUR: "€", GBP: "£", USD: "$", TRY: "₺", CHF: "CHF", SYP: "SYP" };
const KARAT_EN = { 24: "24K (999)", 22: "22K (916)", 21: "21K (875)", 18: "18K (750)", 14: "14K (585)" };
const CHECKED = "December 2026";

export function enPages(H) {
  const { page, DATA, v, esc, BASE, CFG, guilloche, histOf, changeOf, crumbs, ad, tickerOf } = H;
  const N = DATA.now;
  const whenEn = (ts) => new Date(ts).toLocaleString("en-GB", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  const dayEn = (d) => new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const name = (c) => CUR[c].en;
  /** خلية سعرها بيتبدّل حسب العملة المختارة ({C}). */
  const vt = (tpl, C, d = 2) => { const f = tpl.replace("{C}", C); const [, a, A, B] = f.split(" "); const val = cross(N, A, B) * +a; return `<span data-f="${f}" data-tpl="${tpl}" data-d="${d}">${fmt(val, d)}</span>`; };
  const sym = (C = "EUR") => `<span data-sym>${SYM[C]}</span>`;
  const curSwitch = (list = ["EUR", "GBP", "USD"]) => `<div class="cursw" data-cur role="group" aria-label="Show prices in">${list.map((c, i) => `<button type="button" data-c="${c}" aria-pressed="${i === 0}">${SYM[c]} ${c}</button>`).join("")}</div>`;
  const range = (lo, hi, C = "EUR", from = "TRY") => hi == null ? `${sym(C)}${vt(`m ${lo} ${from} {C}`, C, lo * cross(N, from, C) < 10 ? 2 : 0)}` : `${sym(C)}${vt(`m ${lo} ${from} {C}`, C, lo * cross(N, from, C) < 10 ? 2 : 0)}–${vt(`m ${hi} ${from} {C}`, C, hi * cross(N, from, C) < 10 ? 2 : 0)}`;
  const tl = (lo, hi) => hi == null ? `${fmt(lo, lo % 1 ? 2 : 0)} ₺` : `${fmt(lo, 0)}–${fmt(hi, 0)} ₺`;

  function note({ label, sub, f, val, d, series, chg, unit, foot = "" }) {
    const sp = spark(series, 600, 90, 4);
    const ok = series.filter(Number.isFinite); const lo = Math.min(...ok), hi = Math.max(...ok);
    const dir = chg == null ? "" : chg > 0 ? "up" : chg < 0 ? "down" : "";
    return `<section class="note" aria-labelledby="note-h">
  ${guilloche()}
  <div class="note-in">
    <h1 id="note-h" class="note-h">${esc(label)}</h1>
    ${sub ? `<p class="note-sub">${sub}</p>` : ""}
    <p class="note-v"><span class="num">${v(f, val, d)}</span><span class="unit">${esc(unit)}</span></p>
    <p class="note-chg ${dir}" data-chg="${f}">${chg == null ? "" : `${chg > 0 ? "▲" : chg < 0 ? "▼" : "■"} <span class="num">${fmtPct(chg)}</span> vs yesterday`}</p>
    ${sp ? `<figure class="note-spark"><svg viewBox="0 0 600 90" preserveAspectRatio="none" role="img" aria-label="Last 30 days: from ${fmt(lo, d)} to ${fmt(hi, d)}"><path d="${sp}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      <figcaption><span>${dayEn(DATA.hist[0].d)}</span><span>Low ${fmt(lo, d)} · High ${fmt(hi, d)}</span><span>Today</span></figcaption></figure>` : ""}
    <p class="note-time">Updated <time data-ts>${whenEn(DATA.ts)}</time> (Istanbul time)</p>
    ${foot}
  </div>
</section>`;
  }
  function faq(items) {
    return {
      html: `<section class="faq" aria-labelledby="faq-h"><h2 id="faq-h">Common questions</h2>${items.map((q) => `<details><summary>${esc(q.q)}</summary><p>${q.a}</p></details>`).join("")}</section>`,
      schema: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((q) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a.replace(/<[^>]+>/g, "") } })) },
    };
  }
  const LIST = ["EUR", "GBP", "USD", "CHF", "TRY", "SYP", "SAR", "AED", "KWD", "QAR", "JOD", "EGP", "IQD"];
  function converter(from = "EUR", to = "TRY", amount = 100, title = "Currency converter") {
    const opts = (sel) => LIST.map((c) => `<option value="${c}"${c === sel ? " selected" : ""}>${c} · ${name(c)}</option>`).join("");
    return `<section class="conv" id="convert" aria-labelledby="conv-h">
  <h2 id="conv-h">${esc(title)}</h2>
  <form class="conv-s" onsubmit="return false">
    <label class="vh" for="ca">Amount</label><input id="ca" inputmode="decimal" value="${amount}" autocomplete="off">
    <label class="vh" for="cf">From</label><select id="cf">${opts(from)}</select>
    <span class="eq">equals</span>
    <output id="cr" for="ca cf ct">${fmt(cross(N, from, to) * amount)}</output>
    <label class="vh" for="ct">To</label><select id="ct">${opts(to)}</select>
    <button type="button" id="cs" class="swap" aria-label="Swap currencies">⇄</button>
  </form>
  <p class="muted small" id="cn">1 ${name(from)} = ${fmt(cross(N, from, to))} ${name(to)}</p>
</section>`;
  }
  function board(target = "TRY", list = ["EUR", "GBP", "USD", "CHF", "SAR", "AED", "KWD", "QAR"]) {
    const rows = list.map((c) => {
      const fn = (r) => cross(r, c, target); const ch = changeOf(fn);
      const href = { EUR: "/en/euro-to-turkish-lira.html", GBP: "/en/pound-to-turkish-lira.html", USD: "/en/dollar-to-turkish-lira.html" }[c];
      const nm = target === "TRY" && href ? `<a href="${href}">${esc(name(c))}</a>` : esc(name(c));
      return `<tr><th scope="row"><span class="code">${c}</span>${nm}</th><td class="r">${v(`x ${c} ${target}`, fn(N))}</td><td class="c ${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="x ${c} ${target}">${fmtPct(ch)}</td></tr>`;
    }).join("");
    return `<table class="board"><caption>${target === "TRY" ? "Turkish lira" : "New Syrian pounds"} for 1 unit of each currency</caption>
  <thead><tr><th scope="col">Currency</th><th scope="col" class="r">${target === "TRY" ? "₺ TRY" : "SYP"}</th><th scope="col" class="c">vs yesterday</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function goldTable(C = "EUR", coins = true) {
    const rows = KARATS.map((k) => `<tr><th scope="row">${KARAT_EN[k.k]}</th><td class="r">${v(`g ${k.purity} TRY`, gram(N, k.purity, "TRY"))}</td><td class="r">${sym(C)}<span data-f="g ${k.purity} ${C}" data-tpl="g ${k.purity} {C}" data-d="2">${fmt(gram(N, k.purity, C), 2)}</span></td></tr>`).join("");
    const crow = TR_COINS.map((c) => `<tr><th scope="row">${esc(c.tr)}<span class="lat">${c.g} g · ${c.purity === 0.995 ? "24K" : "22K"}</span></th><td class="r">${v(`c ${c.g} ${c.purity} TRY`, gram(N, c.purity, "TRY") * c.g)}</td><td class="r">${sym(C)}<span data-f="c ${c.g} ${c.purity} ${C}" data-tpl="c ${c.g} ${c.purity} {C}" data-d="0">${fmt(gram(N, c.purity, C) * c.g, 0)}</span></td></tr>`).join("");
    return `<table class="board gold-t"><caption>Raw gold price per gram (no workmanship)</caption><thead><tr><th scope="col">Karat</th><th scope="col" class="r">₺</th><th scope="col" class="r">${sym(C)}</th></tr></thead><tbody>${rows}</tbody></table>
${coins ? `<table class="board gold-t"><caption>Turkish gold coins (raw gold value)</caption><thead><tr><th scope="col">Coin</th><th scope="col" class="r">₺</th><th scope="col" class="r">${sym(C)}</th></tr></thead><tbody>${crow}</tbody></table>` : ""}`;
  }
  function marketTable(base = "USD") {
    const rows = (DATA.market || []).filter((x) => x.base === base).sort((a, b) => a.sort - b.sort);
    const off = crossOfficial(N, base, "SYP");
    if (!rows.length) return `<p class="muted small">Showing the approximate official rate: ${fmt(off)} SYP.</p>`;
    const t = rows.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), "");
    return `<section class="mktbl" aria-labelledby="mk-${base}"><h2 id="mk-${base}">${name(base)} on the Syrian market</h2>
  <table class="board"><caption>New Syrian pounds · updated <time data-mkt-ts>${whenEn(t)}</time></caption><thead><tr><th scope="col">City</th><th scope="col" class="r">Buy</th><th scope="col" class="r">Sell</th></tr></thead>
  <tbody data-mkrows="${base}" data-mkkind="tr">${rows.map((x) => { const id = x.id.split(":")[1]; return `<tr><th scope="row">${esc(id === "general" ? "Market rate" : CITY_EN[id] || x.city_ar)}</th><td class="r num" data-mk="${esc(x.id)}:buy">${fmt(+x.buy, 2)}</td><td class="r num" data-mk="${esc(x.id)}:sell">${fmt(+x.sell, 2)}</td></tr>`; }).join("")}</tbody></table>
  <p class="muted small">Official rate (Central Bank of Syria, approx.): <b class="num">${v(`o ${base} SYP`, off)}</b> SYP — ${fmt(off * 100, 0)} in old pounds.</p></section>`;
  }
  const hasM = (b) => (DATA.market || []).some((x) => x.base === b);
  const related = (skip) => {
    const all = [["/en/euro-to-turkish-lira.html", "Euro to Turkish lira today", "Live rate, plus where to exchange in Istanbul."], ["/en/grand-bazaar-gold-price.html", "Buying gold in the Grand Bazaar", "Today's gram price and a fair-price checker."], ["/en/istanbul-prices.html", "How much things cost in Istanbul", "Transport, food and sights, in your currency."], ["/en/tipping-cash-or-card-turkey.html", "Tipping, cash or card in Turkey", "What to tip and when cash still wins."], ["/en/cost-of-living-turkey.html", "Cost of living in Istanbul & Antalya", "Rent and monthly budgets in euros."], ["/en/property-price-converter.html", "Turkish property price converter", "Lira to euro, plus buying costs."], ["/en/syrian-pound-black-market-rate.html", "Syrian pound market rate", "Street rate by city vs the official rate."], ["/en/old-vs-new-syrian-pound.html", "Old vs new Syrian pound", "Two zeros removed: convert instantly."]];
    return `<section class="gstrip" aria-labelledby="rel-h"><h2 id="rel-h">Useful for your trip</h2><div class="glist">${all.filter((x) => x[0] !== skip).slice(0, 4).map(([h, t, d]) => `<a class="gitem" href="${h}"><h3>${esc(t)}</h3><p>${esc(d)}</p></a>`).join("")}</div></section>`;
  };
  const exchangeTips = (C) => `<section class="art tips" aria-labelledby="ex-h"><h2 id="ex-h">Where to exchange money in Istanbul</h2>
<p>Today's mid-market rate is <b class="num">${v(`x ${C} TRY`, cross(N, C, "TRY"))}</b> lira for 1 ${name(C).toLowerCase()}. A good exchange office pays within about 1–2% of that, so for <b>100 ${C}</b> you should get around <b class="num">${v(`m 98.5 ${C} TRY`, cross(N, C, "TRY") * 98.5, 0)} ₺</b>. If you are offered much less, walk to the next office.</p>
<ul>
<li><b>Skip the airport and hotel desks</b> for anything more than taxi money. Their rates are usually the worst you will see.</li>
<li><b>Exchange offices (döviz bürosu)</b> around the Grand Bazaar, Sirkeci and Eminönü are known for tight rates. Look at the board: <i>alış</i> is what they pay you.</li>
<li><b>No commission</b> is normal in Turkey. If someone mentions a fee, go elsewhere.</li>
<li><b>ATMs:</b> use bank machines (Ziraat, İş Bankası, Garanti, Akbank) and avoid stand-alone machines in tourist streets. When the screen offers to "convert" for you, decline and withdraw in lira.</li>
<li><b>Paying by card:</b> always choose to pay in <b>TRY</b>, never in your home currency. The "home currency" option adds a hidden markup.</li>
<li>Bring clean, undamaged notes. Torn or marked notes are often refused.</li>
</ul></section>`;

  // ------------------------------------------------ الأخبار
  const CAT = { gold: "Gold", fx: "Currencies", econ: "Economy" };
  const ago = (iso) => { const m = Math.max(0, Math.round((DATA.ts - Date.parse(iso)) / 60000)); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };
  const chipCls = (ch) => (ch > 0 ? "up" : ch < 0 ? "down" : "");
  function chip(n) {
    const t = tickerOf(n);
    if (t === "gold") { const ch = changeOf((r) => gram(r, 0.999, "USD")); return `<a class="nchip" href="/en/grand-bazaar-gold-price.html">Gold oz <b>$${v("oz", ozUsd(N), 2)}</b> <span class="${chipCls(ch)}" data-chg="g 0.999 USD">${fmtPct(ch)}</span></a>`; }
    if (t === "syp") { const ch = changeOf((r) => cross(r, "USD", "SYP")); return `<a class="nchip" href="/en/syrian-pound-black-market-rate.html">USD/SYP <b>${v("x USD SYP", cross(N, "USD", "SYP"))}</b> <span class="${chipCls(ch)}" data-chg="x USD SYP">${fmtPct(ch)}</span></a>`; }
    if (t === "try") { const ch = changeOf((r) => cross(r, "EUR", "TRY")); return `<a class="nchip" href="/en/euro-to-turkish-lira.html">EUR/TRY <b>${v("x EUR TRY", cross(N, "EUR", "TRY"))}</b> <span class="${chipCls(ch)}" data-chg="x EUR TRY">${fmtPct(ch)}</span></a>`; }
    return "";
  }
  function item(n, big = false) {
    const tags = [CAT[n.cat], n.syria ? "Syria" : "", n.turkey ? "Turkey" : ""].filter(Boolean);
    const keys = [n.cat, n.syria ? "syria" : "", n.turkey ? "turkey" : ""].filter(Boolean).join(" ");
    return `<article class="nitem${big ? " big" : ""} c-${n.cat}" data-cat="${keys}">
  <div class="nmeta"><span class="ntag">${tags.map(esc).join(" · ")}</span>${chip(n)}</div>
  <h3><a href="${esc(n.link)}" target="_blank" rel="noopener nofollow ugc" lang="en">${esc(n.title)}</a></h3>
  ${big && n.desc ? `<p class="ndesc">${esc(n.desc)}</p>` : ""}
  <p class="nsrc"><span>${esc(n.source)}</span>${n.date ? ` <time datetime="${esc(n.date)}" data-ago>${ago(n.date)}</time>` : ""}</p>
</article>`;
  }
  const NEWS = DATA.newsEn || [];
  const newsStrip = () => NEWS.length ? `<section class="nstrip" aria-labelledby="ns-h"><div class="sec-hd"><h2 id="ns-h">Latest news</h2><a href="/en/news.html">All news</a></div><div class="ngrid">${NEWS.slice(0, 4).map((n) => item(n)).join("")}</div></section>` : "";
  {
    const tabs = [["all", "All"], ["gold", "Gold"], ["fx", "Currencies"], ["turkey", "Turkey"], ["syria", "Syria"], ["econ", "Economy"]];
    page("en/news.html", {
      lang: "en", title: `Turkey & Syria economy news: lira, gold, Syrian pound | ${CFG.nameEn}`, desc: "Latest news on the Turkish lira, the Syrian pound, gold prices and the economy of Turkey and Syria, with today's rate next to every headline.",
      active: "news", schema: [crumbs([["Home", "/en/"], ["News", "/en/news.html"]])],
      body: `<header class="ph"><h1>Economy news</h1><p class="muted">Headlines on gold, the lira, the Syrian pound and the economies of Turkey and Syria, straight from the source. Updated every two hours.</p></header>
<div class="ntabs" role="toolbar" aria-label="Filter news">${tabs.map(([k, t], i) => `<button type="button" data-tab="${k}" aria-pressed="${i === 0}">${t}</button>`).join("")}</div>
${ad("top")}
${NEWS.length ? `<div class="nlist">${NEWS.map((n, i) => item(n, i < 2)).join("")}</div>` : `<p class="muted">No headlines right now. Check back soon.</p>`}<p class="nempty muted" hidden>No news in this section right now.</p>
<p class="muted small">Headlines and short excerpts belong to their publishers; each link opens the original article on its site. ${esc(CFG.nameEn)} is not responsible for external content.</p>
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ الرئيسية
  {
    const fn = (r) => cross(r, "EUR", "TRY");
    const tiles = [["EUR", "TRY", "/en/euro-to-turkish-lira.html"], ["GBP", "TRY", "/en/pound-to-turkish-lira.html"], ["USD", "TRY", "/en/dollar-to-turkish-lira.html"], ["USD", "SYP", "/en/syrian-pound-black-market-rate.html"]].map(([a, b, h]) => {
      const f = (r) => cross(r, a, b); const ch = changeOf(f);
      return `<a class="q" href="${h}"><span class="q-l">${a} → ${b}</span><span class="q-v num">${v(`x ${a} ${b}`, f(N))}</span><span class="q-c ${ch > 0 ? "up" : ch < 0 ? "down" : ""}" data-chg="x ${a} ${b}">${fmtPct(ch)}</span></a>`;
    }).join("");
    const gch = changeOf((r) => gram(r, 0.999, "EUR"));
    const g = `<a class="q gq" href="/en/grand-bazaar-gold-price.html"><span class="q-l">Gold 24K / gram</span><span class="q-v num">€${v("g 0.999 EUR", gram(N, 0.999, "EUR"), 2)}</span><span class="q-c ${gch > 0 ? "up" : gch < 0 ? "down" : ""}" data-chg="g 0.999 EUR">${fmtPct(gch)}</span></a>`;
    const F = faq([
      { q: "How many Turkish lira is 1 euro today?", a: `About <b>${fmt(fn(N))}</b> lira (mid-market rate, updated ${whenEn(DATA.ts)}). Exchange offices pay a little less.` },
      { q: "Should I bring euros or lira to Turkey?", a: "Bring a card that has no foreign-transaction fee, plus some euros or pounds in cash. Change cash in the city, not at the airport, and withdraw lira from bank ATMs when you need more." },
      { q: "Is the Syrian pound rate here the official or the market rate?", a: "Both. We show the street (market) rate by city, entered by our team, next to the Central Bank of Syria's approximate official rate." },
    ]);
    page("en/index.html", {
      lang: "en", title: `Euro to Turkish Lira today, gold & Istanbul prices | ${CFG.nameEn}`,
      desc: "Live euro, pound and dollar to Turkish lira rates, gold price per gram in Turkey, Istanbul prices for tourists, and the Syrian pound market rate.",
      active: "home", schema: [F.schema, { "@context": "https://schema.org", "@type": "WebSite", name: CFG.nameEn, url: BASE + "/en/", inLanguage: "en" }],
      body: `${note({ label: "Euro to Turkish lira", sub: "How many lira you get for 1 euro", f: "x EUR TRY", val: fn(N), series: histOf(fn), chg: changeOf(fn), unit: "₺" })}
<nav class="quick" aria-label="Key rates">${tiles}${g}</nav>
${ad("top")}
<div class="cols">
  <div>${converter("EUR", "TRY", 100)}<section aria-labelledby="b-h"><h2 id="b-h">Currencies against the Turkish lira</h2>${board("TRY")}</section></div>
  <aside><section class="gold" aria-labelledby="gold-h"><div class="gold-hd"><h2 id="gold-h">Gold in Turkey</h2><p class="live" data-live><span class="dot" aria-hidden="true"></span>Live · ounce <b>$${v("oz", ozUsd(N), 2)}</b></p></div>${goldTable("EUR", false)}<p class="muted small"><a href="/en/grand-bazaar-gold-price.html">Buying gold in the Grand Bazaar: check if a price is fair</a></p></section></aside>
</div>
${ad("inline")}
${newsStrip()}
${related("")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ الأزواج
  for (const [C, file, word] of [["EUR", "euro-to-turkish-lira", "euro"], ["GBP", "pound-to-turkish-lira", "pound"], ["USD", "dollar-to-turkish-lira", "dollar"]]) {
    const fn = (r) => cross(r, C, "TRY"); const val = fn(N);
    const Title = `${name(C)} to Turkish Lira today`;
    const amts = [1, 5, 10, 20, 50, 100, 200, 500, 1000];
    const back = [100, 500, 1000, 2000, 5000, 10000];
    const F = faq([
      { q: `How much is 1 ${word} in Turkish lira today?`, a: `1 ${C} = <b>${fmt(val)}</b> TRY (mid-market, updated ${whenEn(DATA.ts)}).` },
      { q: `How much is 1,000 lira in ${word}s?`, a: `1,000 TRY ≈ <b>${SYM[C]}${fmt(cross(N, "TRY", C) * 1000, 2)}</b>.` },
      { q: "Is it better to exchange money in my country or in Turkey?", a: "Almost always in Turkey. City exchange offices in Istanbul usually beat both your home bank and the airport. Change a small amount at the airport only if you need a taxi." },
      { q: "Why is the rate here different from my bank's?", a: "We show the mid-market rate, halfway between buying and selling. Banks and exchange offices buy below it and sell above it; that gap is their margin." },
    ]);
    page(`en/${file}.html`, {
      lang: "en", title: `${Title}: ${fmt(val)} TRY | ${CFG.nameEn}`, desc: `${Title}: 1 ${C} = ${fmt(val)} TRY. Live rate, 30-day chart, converter, and where to get the best rate in Istanbul.`,
      active: C === "EUR" ? "fx" : "", schema: [F.schema, crumbs([["Home", "/en/"], [Title, `/en/${file}.html`]])],
      body: `${note({ label: Title, sub: `Turkish lira for 1 ${name(C).toLowerCase()}`, f: `x ${C} TRY`, val, series: histOf(fn), chg: changeOf(fn), unit: "₺" })}
${ad("top")}
<div class="cols"><div>${converter(C, "TRY", 100)}
<table class="board amt"><caption>${C} to TRY</caption><thead><tr><th scope="col">${C}</th><th scope="col" class="r">TRY</th></tr></thead><tbody>${amts.map((a) => `<tr><th scope="row" class="num">${SYM[C]}${fmt(a, 0)}</th><td class="r">${v(`m ${a} ${C} TRY`, val * a)} ₺</td></tr>`).join("")}</tbody></table>
<table class="board amt"><caption>TRY to ${C}</caption><thead><tr><th scope="col">TRY</th><th scope="col" class="r">${C}</th></tr></thead><tbody>${back.map((a) => `<tr><th scope="row" class="num">${fmt(a, 0)} ₺</th><td class="r">${SYM[C]}${v(`m ${a} TRY ${C}`, cross(N, "TRY", C) * a, 2)}</td></tr>`).join("")}</tbody></table></div>
<aside>${exchangeTips(C)}</aside></div>
${ad("inline")}
<section aria-labelledby="b-h"><h2 id="b-h">Other currencies against the lira</h2>${board("TRY", ["EUR", "GBP", "USD", "CHF", "SAR", "AED"].filter((x) => x !== C))}</section>
${related(`/en/${file}.html`)}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ أسعار إسطنبول
  {
    const C = "EUR";
    const groups = [
      ["Getting around", [["Metro, tram, bus or ferry ride (Istanbulkart)", 46.2], ["Taxi: starting fare", 71.94], ["Taxi: per km", 47.92], ["Taxi: minimum fare", 230]]],
      ["Food & drink", [["Simit (sesame bread ring) from a street cart", 20, 30], ["Glass of Turkish tea", 20, 40], ["Turkish coffee in a café", 100, 200], ["Döner wrap", 150, 250], ["Lunch at a local lokanta", 250, 450], ["Dinner at a mid-range restaurant, per person", 900, 1800], ["Bottle of water (0.5 L) from a kiosk", 15, 25], ["Beer (0.5 L) in a bar", 200, 300]]],
      ["Sights", [["Topkapı Palace incl. Harem", 2750], ["Dolmabahçe Palace", 2000], ["Hagia Sophia (upper gallery)", 25, null, "EUR"], ["Galata Tower", 30, null, "EUR"], ["Museum Pass Istanbul (5 days)", 105, null, "EUR"]]],
    ];
    const rows = (list) => list.map(([t, lo, hi, cur = "TRY"]) => cur === "TRY"
      ? `<tr><th scope="row">${esc(t)}</th><td class="r num">${tl(lo, hi)}</td><td class="r num">${range(lo, hi, C)}</td></tr>`
      : `<tr><th scope="row">${esc(t)}</th><td class="r num">${v(`m ${lo} EUR TRY`, cross(N, "EUR", "TRY") * lo, 0)} ₺</td><td class="r num">${sym(C)}${vt(`m ${lo} EUR {C}`, C, 0)}</td></tr>`).join("");
    const F = faq([
      { q: "Is Istanbul expensive for tourists in 2026?", a: "Transport and street food are still cheap by European standards. Sit-down restaurants in tourist areas, hotels and the big museums cost about the same as in southern Europe." },
      { q: "How much cash should I carry in Istanbul?", a: `About 500–1,000 lira a day (${SYM.EUR}${fmt(cross(N, "TRY", "EUR") * 500, 0)}–${fmt(cross(N, "TRY", "EUR") * 1000, 0)}) covers street food, tea, tips and small shops. Cards work almost everywhere else.` },
      { q: "Do I need an Istanbulkart?", a: "Yes, if you will use public transport. One card works on metro, tram, bus, Marmaray and city ferries, and can be shared by several people. Buy and top it up at the machines in stations." },
    ]);
    page("en/istanbul-prices.html", {
      lang: "en", title: `How much things cost in Istanbul (${CHECKED}) | ${CFG.nameEn}`, desc: "Istanbul prices for tourists: Istanbulkart and taxi fares, tea, coffee, döner, restaurant meals and museum tickets, in lira and in your currency at today's rate.",
      active: "prices", schema: [F.schema, crumbs([["Home", "/en/"], ["Istanbul prices", "/en/istanbul-prices.html"]])],
      body: `<header class="ph"><h1>How much things cost in Istanbul</h1><p class="lead">Typical prices, checked ${CHECKED}, converted at today's exchange rate. Tourist areas such as Sultanahmet and Taksim charge more.</p></header>
${curSwitch()}
${ad("top")}
${groups.map(([h, list]) => `<table class="board prices"><caption>${h}</caption><thead><tr><th scope="col">Item</th><th scope="col" class="r">Lira</th><th scope="col" class="r">${sym(C)}</th></tr></thead><tbody>${rows(list)}</tbody></table>`).join("\n")}
<p class="muted small">Transport fares: Istanbul municipality tariff from 20 July 2026. Museum prices for foreign visitors. Food prices are typical ranges and vary by neighbourhood. Prices in Turkey rise often; check on the spot.</p>
${ad("inline")}
<div class="cols"><div>${converter("EUR", "TRY", 50, "Convert a price")}</div><aside><section class="art tips"><h2>Ways to spend less</h2><ul><li>Eat where locals eat: a <i>lokanta</i> one street back from the main square is often half the price.</li><li>Use the ferry to cross the Bosphorus. It costs the same as a metro ride.</li><li>Ask for the price before ordering in places with no menu.</li><li>Taxis: insist on the meter (<i>taksimetre</i>), or use BiTaksi.</li></ul></section></aside></div>
${related("/en/istanbul-prices.html")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ ذهب البازار الكبير
  {
    const fn = (r) => gram(r, 0.999, "EUR");
    const F = faq([
      { q: "How much is gold per gram in Turkey today?", a: `24K raw gold is about <b>${fmt(gram(N, 0.999, "TRY"))}</b> lira (€${fmt(gram(N, 0.999, "EUR"), 2)}) per gram, before workmanship. 22K is about ${fmt(gram(N, 0.916, "TRY"))} lira.` },
      { q: "Is gold cheaper in Turkey?", a: "The gold itself costs the same worldwide. Turkey is attractive because 22K and 24K pieces are common and workmanship (işçilik) is often low on simple bracelets and coins. Ornate jewellery can carry a big markup." },
      { q: "Can I take gold out of Turkey?", a: "Keep the invoice (fatura) for everything you buy. Personal jewellery is normally fine; for high-value purchases ask the shop about customs rules before you fly, and check your home country's allowance." },
    ]);
    page("en/grand-bazaar-gold-price.html", {
      lang: "en", title: `Gold price in Turkey today (Istanbul): 24K ${fmt(gram(N, 0.999, "TRY"), 0)} TRY per gram | ${CFG.nameEn}`, desc: `Gold price in Turkey and Istanbul today: 24K gold is about ${fmt(gram(N, 0.999, "TRY"), 0)} lira (€${fmt(gram(N, 0.999, "EUR"), 2)}) per gram. Live 24K, 22K, 18K and 14K prices, Turkish gold coins, and a Grand Bazaar fair-price checker.`,
      active: "gold", schema: [F.schema, crumbs([["Home", "/en/"], ["Gold price in Turkey", "/en/grand-bazaar-gold-price.html"]])],
      body: `${note({ label: "Gold price in Turkey today", sub: "24K raw gold, per gram, in euros", f: "g 0.999 EUR", val: fn(N), d: 2, series: histOf(fn), chg: changeOf(fn), unit: "€",
        foot: `<p class="note-old">In lira: <b class="num">${v("g 0.999 TRY", gram(N, 0.999, "TRY"))}</b> ₺ · Ounce: <b class="num">$${v("oz", ozUsd(N), 2)}</b></p>` })}
${ad("top")}
<div class="cols"><div><section class="gold" aria-labelledby="gold-h"><div class="gold-hd"><h2 id="gold-h">Price per gram today</h2><p class="live" data-live><span class="dot" aria-hidden="true"></span>Live, every minute</p></div>${curSwitch()}${goldTable("EUR", true)}</section></div>
<aside><section class="calc" id="gb" aria-labelledby="gb-h"><h2 id="gb-h">Is this price fair?</h2>
<p class="muted small">Enter what the shop is asking. We compare it with the raw gold inside the piece.</p>
<div class="calc-f">
<label>Weight (grams)<input id="gb-w" inputmode="decimal" value="10"></label>
<label>Karat<select id="gb-k">${KARATS.map((k) => `<option value="${k.purity}"${k.k === 22 ? " selected" : ""}>${KARAT_EN[k.k]}</option>`).join("")}</select></label>
<label>Asking price<input id="gb-p" inputmode="decimal" value=""></label>
<label>Currency<select id="gb-c">${["TRY", "EUR", "GBP", "USD"].map((c) => `<option>${c}</option>`).join("")}</select></label>
</div>
<p class="calc-r" id="gb-r" aria-live="polite">Raw gold value: <b class="num">${fmt(gram(N, 0.916, "TRY") * 10, 0)} ₺</b></p>
</section></aside></div>
${ad("inline")}
<article class="art"><h2>How to buy gold in the Grand Bazaar</h2>
<ol class="steps">
<li><b>Know today's gram price</b> (table above). Shops price everything from it, then add workmanship, called <i>işçilik</i>.</li>
<li><b>Look for the hallmark</b>: 916 means 22K, 750 is 18K, 585 is 14K. Most Turkish bracelets (<i>bilezik</i>) are 22K.</li>
<li><b>Ask them to weigh it</b> in front of you and to give the price per gram and the workmanship separately.</li>
<li><b>Compare 2–3 shops.</b> Plain bracelets, coins and bars usually carry a small markup; detailed jewellery more.</li>
<li><b>Pay in lira</b> if you can. Cash often gets a better price than card. Always ask for the invoice (<i>fatura</i>).</li>
</ol>
<h2>What markup is normal?</h2>
<p>As a rough guide: coins and bars a few percent above raw gold; plain 22K bracelets around 5–15%; fine jewellery 20% or more. A big markup is not always a scam (hand work costs money), but you should know what you are paying for. When you sell gold back, shops pay close to the raw value and nothing for workmanship.</p>
<p class="muted small">Prices here are raw gold at the world spot price, converted at today's rate. They are a reference, not a shop's offer.</p></article>
${related("/en/grand-bazaar-gold-price.html")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ البقشيش والكاش
  {
    const C = "EUR";
    const tips = [["Restaurant (sit-down)", "5–10% of the bill, in cash, left on the table. Check whether service (<i>servis</i>) is already included."], ["Café or tea", "Round up or leave small change."], ["Taxi", "Round up to the next 10 or 20 lira. No percentage expected."], ["Hotel porter", `50–100 ₺ per bag (${sym(C)}${vt("m 50 TRY {C}", C, 2)}–${vt("m 100 TRY {C}", C, 2)})`], ["Housekeeping", `50–100 ₺ per night, left in the room`], ["Hammam attendant", "10–15% of the price, given to your attendant"], ["Tour guide (day tour)", `200–500 ₺ per person (${sym(C)}${vt("m 200 TRY {C}", C, 0)}–${vt("m 500 TRY {C}", C, 0)})`], ["Barber", "Round up, or 10%"]];
    const F = faq([
      { q: "Is tipping expected in Turkey?", a: "It is appreciated rather than required. Around 5–10% in restaurants is normal; elsewhere rounding up is enough." },
      { q: "Can I tip on a card?", a: "Usually not. Card machines rarely have a tip option, so keep some small lira notes for tips." },
      { q: "Should I pay in lira or in my currency?", a: "Always in lira. When a card machine or ATM offers your home currency, decline: the conversion it uses is worse than your bank's." },
    ]);
    page("en/tipping-cash-or-card-turkey.html", {
      lang: "en", title: `Tipping in Turkey & cash or card? (${CHECKED}) | ${CFG.nameEn}`, desc: "How much to tip in Turkey in restaurants, taxis, hotels and hammams, in lira and euros, and when you still need cash instead of a card.",
      schema: [F.schema, crumbs([["Home", "/en/"], ["Tipping, cash or card", "/en/tipping-cash-or-card-turkey.html"]])],
      body: `<article class="art"><h1>Tipping in Turkey, and cash or card?</h1><p class="lead">A short, practical guide for visitors. Amounts are converted at today's rate.</p></article>
${curSwitch()}
<table class="board tipt"><caption>How much to tip</caption><thead><tr><th scope="col">Where</th><th scope="col">Usual tip</th></tr></thead><tbody>${tips.map(([w, t]) => `<tr><th scope="row">${w}</th><td>${t}</td></tr>`).join("")}</tbody></table>
${ad("top")}
<article class="art"><h2>Cash or card?</h2>
<p><b>Cards</b> (Visa, Mastercard, contactless) work in hotels, restaurants, supermarkets, chain shops, museums and most taxis in big cities. <b>Cash in lira</b> is still needed for street food, small cafés, markets, tips, some taxis and smaller towns.</p>
<ul><li>Carry around 500–1,000 ₺ (${sym(C)}${vt("m 500 TRY {C}", C, 0)}–${vt("m 1000 TRY {C}", C, 0)}) for a day of sightseeing.</li><li>Small notes (20, 50, 100 ₺) are easier; many places cannot change a 200 ₺ note for a tea.</li><li>Euros are accepted in some tourist shops, but at a poor rate. Pay in lira.</li><li>On card machines and ATMs, always choose <b>TRY</b>, never your home currency.</li><li>Some bazaar shops give a discount for cash. It is fine to ask.</li></ul>
<h2>Bargaining</h2><p>Expected in the Grand Bazaar and markets, not in shops with price tags, restaurants or supermarkets. Start well below the asking price, stay friendly, and be ready to walk away.</p></article>
${ad("inline")}
${converter("EUR", "TRY", 20, "Quick converter")}
${related("/en/tipping-cash-or-card-turkey.html")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ تكلفة المعيشة
  {
    const C = "EUR";
    const rent = [["Istanbul 1-bedroom, simple (central district)", 32000], ["Istanbul 1-bedroom, comfortable", 54000], ["Istanbul 1-bedroom, premium", 88000], ["Kadıköy, 100 m² home (average)", 65100], ["Beşiktaş, 100 m² home (average)", 59200], ["Şişli, 100 m² home (average)", 45200], ["Üsküdar, 100 m² home (average)", 42500], ["Antalya, 85 m² furnished, normal area", 15850], ["Antalya, 85 m² furnished, expensive area", 26000]];
    const month = [["Utilities + internet", 3900, 5900], ["Mobile plan with data", 730, 980], ["Groceries", 9800, 15600], ["Eating out & cafés", 7300, 17100], ["Transport", 2400, 4900], ["Gym", 1500, 2900], ["Private health insurance", 2400, 4900]];
    const tot = [["Simple lifestyle, incl. rent", 63400], ["Comfortable lifestyle, incl. rent", 117100]];
    const row = ([t, lo, hi]) => `<tr><th scope="row">${esc(t)}</th><td class="r num">${tl(lo, hi)}</td><td class="r num">${range(lo, hi, C)}</td></tr>`;
    const F = faq([
      { q: "How much do you need per month to live in Istanbul?", a: `A single person needs roughly 63,000 lira (${SYM.EUR}${fmt(cross(N, "TRY", "EUR") * 63400, 0)}) for a simple life including rent, or about 117,000 lira (${SYM.EUR}${fmt(cross(N, "TRY", "EUR") * 117100, 0)}) for a comfortable one.` },
      { q: "Is Antalya cheaper than Istanbul?", a: "Rents are clearly lower in Antalya, especially away from the seafront. Daily costs such as groceries are similar across Turkey." },
      { q: "Why are prices in lira changing so fast?", a: "Turkey has high inflation, so lira prices rise through the year. In euros or pounds, costs move much less, which is why we convert everything at today's rate." },
    ]);
    page("en/cost-of-living-turkey.html", {
      lang: "en", title: `Cost of living in Istanbul & Antalya (${CHECKED}) | ${CFG.nameEn}`, desc: "Rent and monthly costs in Istanbul and Antalya for expats, digital nomads and retirees, in lira and in euros, pounds or dollars at today's rate.",
      schema: [F.schema, crumbs([["Home", "/en/"], ["Cost of living", "/en/cost-of-living-turkey.html"]])],
      body: `<header class="ph"><h1>Cost of living in Istanbul &amp; Antalya</h1><p class="lead">What one person spends per month, checked ${CHECKED}. Lira figures stay fixed; the other column follows today's exchange rate.</p></header>
${curSwitch()}
<table class="board prices"><caption>Monthly rent</caption><thead><tr><th scope="col">Home</th><th scope="col" class="r">Lira</th><th scope="col" class="r">${sym(C)}</th></tr></thead><tbody>${rent.map(row).join("")}</tbody></table>
${ad("top")}
<table class="board prices"><caption>Other monthly costs (simple – comfortable)</caption><thead><tr><th scope="col">Item</th><th scope="col" class="r">Lira</th><th scope="col" class="r">${sym(C)}</th></tr></thead><tbody>${month.map(row).join("")}</tbody></table>
<table class="board prices tot"><caption>Total for one person in Istanbul</caption><tbody>${tot.map(row).join("")}</tbody></table>
<p class="muted small">Sources: Istanbul district rents (2026) and budget ranges compiled from Nomad Istanbul's 2026 cost guide; Antalya rents from Expatistan. Figures are averages and exclude deposits, furniture, visas and flights. Turkish prices rise through the year with inflation.</p>
${ad("inline")}
<article class="art"><h2>Tips before you move</h2><ul><li>Landlords usually ask for one or two months' deposit and sometimes several months up front.</li><li>Rents for foreigners are often quoted higher. A Turkish-speaking friend or a local agent can help.</li><li>Furnished flats on short lets cost noticeably more than long-term unfurnished rentals.</li><li>Keep savings in your home currency and convert as you go.</li></ul></article>
${converter("EUR", "TRY", 1000, "Convert your budget")}
${related("/en/cost-of-living-turkey.html")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ محوّل العقارات
  {
    const F = faq([
      { q: "What taxes do foreigners pay when buying property in Turkey?", a: "The main one is the 4% title deed fee (tapu harcı), legally split 2% buyer and 2% seller, though buyers often pay all of it. Add a fixed land registry fee, earthquake insurance (DASK), translation, and agent commission if there is one." },
      { q: "How much should I budget on top of the price?", a: "Plan for about 6–9% of the purchase price to cover taxes and fees." },
      { q: "Should I pay in lira or in euros?", a: "The title deed records a price in lira. If you bring foreign currency, you exchange it at a Turkish bank, which issues a currency purchase certificate (DAB). Sale prices are often quoted in euros or dollars, so compare in one currency." },
    ]);
    page("en/property-price-converter.html", {
      lang: "en", title: `Turkish property price converter: lira to euro + buying costs | ${CFG.nameEn}`, desc: "Convert Turkish property prices from lira to euros, pounds or dollars at today's rate, and estimate the title deed fee and other buying costs for foreigners.",
      schema: [F.schema, crumbs([["Home", "/en/"], ["Property price converter", "/en/property-price-converter.html"]])],
      body: `<header class="ph"><h1>Turkish property price converter</h1><p class="lead">Turn a listing price into your currency at today's rate, and see roughly what buying costs on top.</p></header>
<div class="cols"><div><section class="calc" id="pp" aria-labelledby="pp-h"><h2 id="pp-h">Price and buying costs</h2>
<div class="calc-f">
<label>Price in lira<input id="pp-p" inputmode="decimal" value="5000000"></label>
<label>Size (m²)<input id="pp-m" inputmode="decimal" value="90"></label>
<label>Show in<select id="pp-c">${["EUR", "GBP", "USD"].map((c) => `<option>${c}</option>`).join("")}</select></label>
<label>Title deed fee<select id="pp-t"><option value="0.04">I pay the full 4%</option><option value="0.02">Split with seller (2%)</option></select></label>
<label class="chk"><input type="checkbox" id="pp-a" checked> Agent fee (2% + 20% VAT)</label>
</div>
<table class="board calc-t" id="pp-out"><tbody><tr><th scope="row">Price</th><td class="r num">—</td></tr></tbody></table>
<p class="muted small">Fixed fees used: land registry revolving fund 48,417 ₺ (foreign buyer and seller), DASK earthquake insurance about 2,000 ₺, sworn translator about €150, and 0.2% currency purchase tax (DAB) when you exchange money in Turkey. Figures for ${CHECKED}; confirm with your lawyer.</p>
</section></div>
<aside>${converter("TRY", "EUR", 5000000, "Quick lira converter")}
<table class="board amt"><caption>Common price points</caption><thead><tr><th scope="col">Lira</th><th scope="col" class="r">${sym("EUR")}</th></tr></thead><tbody>${[2500000, 5000000, 7500000, 10000000, 15000000, 25000000].map((a) => `<tr><th scope="row" class="num">${fmt(a, 0)} ₺</th><td class="r">€${v(`m ${a} TRY EUR`, cross(N, "TRY", "EUR") * a, 0)}</td></tr>`).join("")}</tbody></table></aside></div>
${ad("inline")}
<article class="art"><h2>Before you buy</h2><ul><li>Check the title deed (<i>tapu</i>) and that the property has a habitation certificate (<i>iskan</i>).</li><li>Use your own lawyer and a sworn translator, not the seller's.</li><li>A property worth at least $400,000 can qualify for citizenship; that route needs an official valuation report.</li><li>After buying, annual property tax is about 0.1–0.2% of the registered value.</li></ul></article>
${related("/en/property-price-converter.html")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ الليرة السورية
  {
    const fn = (r) => cross(r, "USD", "SYP"); const val = fn(N); const off = crossOfficial(N, "USD", "SYP");
    const mk = !!(N.M && N.M.USD);
    const F = faq([
      { q: "What is the Syrian pound black market rate today?", a: `About <b>${fmt(val)}</b> new Syrian pounds per US dollar${mk ? " on the street market" : " (official rate; market data not available right now)"} — ${fmt(val * 100, 0)} in old pounds.` },
      { q: "Why are there two rates for the Syrian pound?", a: "The Central Bank of Syria publishes an official rate, but most cash changes hands at exchange shops at the market rate, which can differ. Remittances and everyday prices usually follow the market rate." },
      { q: "What is the new Syrian pound?", a: "Syria introduced a new pound by removing two zeros: 100 old pounds = 1 new pound. The value did not change, only the number of digits. <a href=\"/en/old-vs-new-syrian-pound.html\">Convert old to new</a>." },
    ]);
    page("en/syrian-pound-black-market-rate.html", {
      lang: "en", title: `Syrian pound black market rate today: ${fmt(val)} per USD | ${CFG.nameEn}`, desc: "Today's Syrian pound market (black market) rate against the US dollar, euro and Turkish lira by city — Damascus, Aleppo, Idlib — next to the official Central Bank rate.",
      active: "syp", schema: [F.schema, crumbs([["Home", "/en/"], ["Syrian pound market rate", "/en/syrian-pound-black-market-rate.html"]])],
      body: `${note({ label: "Syrian pound market rate", sub: `${mk ? "Street market rate" : "Approximate official rate"}: new Syrian pounds for 1 US dollar`, f: "x USD SYP", val, series: histOf(fn), chg: changeOf(fn), unit: "SYP",
        foot: `<p class="note-old">Old pounds: <b class="num">${v("m 100 USD SYP", val * 100, 0)}</b> · Official: <b class="num">${v("o USD SYP", off)}</b></p>` })}
${marketTable(hasM("USD") ? "USD" : "USD")}
${["EUR", "TRY"].filter(hasM).map(marketTable).join("")}
${ad("top")}
<div class="cols"><div>${converter("USD", "SYP", 100)}<section aria-labelledby="sb-h"><h2 id="sb-h">Currencies against the Syrian pound</h2>${board("SYP", ["USD", "EUR", "GBP", "TRY", "SAR", "AED", "JOD"])}</section></div>
<aside><section class="art tips"><h2>Official vs market rate</h2><p>The official rate is set by the Central Bank of Syria. The market rate is what exchange shops in Damascus, Aleppo or Idlib actually pay in cash, and it moves daily.</p><p>For travel budgets, remittances and prices in shops, the market rate is the one that matters. Our team records buy and sell prices by city and every update is time-stamped.</p><p class="muted small">All figures are in <b>new</b> Syrian pounds. <a href="/en/old-vs-new-syrian-pound.html">Old vs new pound</a></p></section></aside></div>
${ad("inline")}
${F.html}
${ad("bottom")}`,
    });
  }
  {
    const usd = cross(N, "USD", "SYP");
    const ex = [1000, 10000, 50000, 100000, 500000, 1000000];
    const F = faq([
      { q: "How do I convert old Syrian pounds to new ones?", a: "Divide by 100. For example, 50,000 old pounds = 500 new pounds." },
      { q: "Are old Syrian banknotes still valid?", a: "Old and new notes circulate side by side during the changeover period. Check the latest Central Bank of Syria announcements for the end date." },
      { q: "How much is 1 US dollar in old Syrian pounds?", a: `About <b>${fmt(usd * 100, 0)}</b> old pounds (${fmt(usd)} new pounds).` },
    ]);
    page("en/old-vs-new-syrian-pound.html", {
      lang: "en", title: `Old vs new Syrian pound: converter & examples | ${CFG.nameEn}`, desc: "The new Syrian pound removed two zeros: 100 old pounds = 1 new pound. Instant converter, examples and today's dollar value.",
      schema: [F.schema, crumbs([["Home", "/en/"], ["Old vs new Syrian pound", "/en/old-vs-new-syrian-pound.html"]])],
      body: `<article class="art"><h1>Old vs new Syrian pound</h1><p class="lead">The Central Bank of Syria issued a new pound by removing <b>two zeros</b>. Every <b>100 old pounds = 1 new pound</b>. Prices simply have fewer digits; their value is the same.</p>
<h2>Convert</h2>
<div class="oldnew"><label>Old pounds <input id="on-old" inputmode="decimal" value="100000"></label><span aria-hidden="true">=</span><label>New pounds <input id="on-new" inputmode="decimal" value="1000"></label></div>
<table class="board amt"><caption>Examples, with today's dollar value</caption><thead><tr><th scope="col">Old</th><th scope="col" class="r">New</th><th scope="col" class="r">USD</th></tr></thead><tbody>${ex.map((a) => `<tr><th scope="row" class="num">${fmt(a, 0)}</th><td class="r num">${fmt(a / 100, 0)}</td><td class="r">$${v(`m ${a / 100} SYP USD`, cross(N, "SYP", "USD") * a / 100, 2)}</td></tr>`).join("")}</tbody></table>
<p>Today 1 US dollar is about <b class="num">${v("x USD SYP", usd)}</b> new pounds, or <b class="num">${v("m 100 USD SYP", usd * 100, 0)}</b> old pounds. <a href="/en/syrian-pound-black-market-rate.html">See the market rate by city</a>.</p>
<p class="muted small">When someone in Syria quotes a price, ask whether they mean old or new pounds — both are still used in conversation.</p></article>
${ad("inline")}
${F.html}
${ad("bottom")}`,
    });
  }

  // ------------------------------------------------ من نحن
  page("en/about.html", {
    lang: "en", title: `About ${CFG.nameEn}`, desc: `${CFG.nameEn} shows live exchange rates and gold prices for Turkey and Syria, including the Syrian pound market rate. How we collect prices and how to contact us.`,
    schema: [{ "@context": "https://schema.org", "@type": "AboutPage", name: `About ${CFG.nameEn}`, url: BASE + "/en/about.html", inLanguage: "en", mainEntity: { "@type": "Organization", name: CFG.nameEn, url: BASE + "/", ...(CFG.email ? { email: CFG.email } : {}) } }],
    body: `<article class="art about"><h1>About ${esc(CFG.nameEn)}</h1>
<p class="lead">${esc(CFG.nameEn)} (in Arabic: ${esc(CFG.name)}) answers one daily question: what are the lira, the Syrian pound and gold worth today? Built in Istanbul for visitors, residents and anyone following Syria.</p>
<h2>Where our prices come from</h2><ul>
<li><b>Gold and silver:</b> world spot price, refreshed every minute while the page is open. Gram prices are raw gold by purity, without workmanship.</li>
<li><b>Currencies:</b> global exchange-rate data providers, updated several times a day.</li>
<li><b>Syrian pound market rate:</b> entered by our team from buy and sell prices quoted in each city, and time-stamped.</li>
<li><b>Istanbul prices and guides:</b> checked by hand from official tariffs and recent sources, with the check date shown.</li></ul>
<h2>Disclaimer</h2><p>All rates are mid-market and approximate, for information only. Banks, exchange offices and jewellers apply their own buy and sell prices and fees. We are independent and not affiliated with any bank, government or exchange company. The site may show ads from third-party networks, which can use cookies under their own policies.</p>
<h2 id="contact">Contact</h2>${CFG.email ? `<p>Corrections, suggestions and advertising: <a href="mailto:${esc(CFG.email)}">${esc(CFG.email)}</a></p>` : "<p>A contact email will be added here soon.</p>"}
<p><a href="/" lang="ar" dir="rtl">الموقع بالعربي</a></p></article>`,
  });
}
