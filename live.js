/* بيجيب أحدث الأسعار بالمتصفح وبيحدّث الأرقام، وبيشغّل المحوّل. */
import { cross, crossOfficial, gram, silverGram, ozUsd, fmt, fmtPct, merge, marketMap, renderBody, CUR, boardCards, boardLine, boardPairs } from "./core.js";

let R = (window.__R && window.__R.r) || {};
const EN = document.documentElement.lang === "en";
const LOC = EN ? "en-GB" : "ar-u-nu-latn";
const cname = (c) => (EN ? CUR[c].en : CUR[c].short);
const prevDay = {};
function evalF(f, r) {
  const [t, a, b, c] = f.split(" ");
  if (t === "x") return cross(r, a, b);
  if (t === "g") return gram(r, +a, b);
  if (t === "c") { const g = gram(r, +b, c); return g == null ? null : g * +a; }
  if (t === "m") { const x = cross(r, b, c); return x == null ? null : x * +a; }
  if (t === "oz") return ozUsd(r);
  if (t === "s") return silverGram(r, a);
  if (t === "so") { const x = cross(r, "USD", a); return x == null || !r.XAG ? null : x / r.XAG; }
  if (t === "o") return crossOfficial(r, a, b);
  return null;
}
function paint(flash) {
  document.querySelectorAll("[data-f]").forEach((el) => {
    const val = evalF(el.dataset.f, R); if (val == null) return;
    const d = el.dataset.d != null ? +el.dataset.d : undefined;
    const txt = fmt(val, d);
    if (el.textContent !== txt) { el.textContent = txt; if (flash) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh"); } }
  });
  document.querySelectorAll("[data-chg]").forEach((el) => {
    const f = el.dataset.chg, now = evalF(f, R), was = evalF(f, window.__P || {});
    if (now == null || was == null) return;
    const p = ((now - was) / was) * 100, up = p > 0.0005, dn = p < -0.0005;
    el.classList.toggle("up", up); el.classList.toggle("down", dn);
    el.innerHTML = el.classList.contains("note-chg") ? `${up ? "▲" : dn ? "▼" : "■"} <span class="num">${fmtPct(p)}</span> ${EN ? "vs yesterday" : "عن أمس"}` : fmtPct(p);
  });
  conv(); calcs();
}
async function j(u) { try { const r = await fetch(u, { cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; } }
async function refresh() {
  const [er, fz] = await Promise.all([
    j("https://open.er-api.com/v6/latest/USD"),
    j("https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json").then((x) => x || j("https://latest.currency-api.pages.dev/v1/currencies/usd.min.json")),
  ]);
  const n = merge(er, fz);
  if (!n.TRY) return;
  // المعادن والسوق السوري بيجوا من مصادرهم اللحظية — منحافظ عليهم
  for (const k of ["XAU", "XAG", "M"]) if (R[k]) n[k] = R[k];
  R = n;
  const t = er && er.time_last_update_unix ? er.time_last_update_unix * 1000 : Date.now();
  const el = document.querySelector("[data-ts]");
  if (el && t > (window.__R?.ts || 0)) el.textContent = new Date(t).toLocaleString(LOC, { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  paint(true);
}

// المحوّل
const $ = (id) => document.getElementById(id);
function conv() {
  const a = $("ca"), f = $("cf"), t = $("ct"), o = $("cr"), n = $("cn"); if (!a) return;
  const amt = parseFloat(String(a.value).replace(/,/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const x = cross(R, f.value, t.value);
  o.textContent = isFinite(amt) && x != null ? fmt(amt * x) : "—";
  if (n && x != null) n.textContent = `1 ${cname(f.value)} = ${fmt(x)} ${cname(t.value)}`;
}
["ca", "cf", "ct"].forEach((id) => $(id)?.addEventListener("input", conv));
$("cs")?.addEventListener("click", () => { const f = $("cf"), t = $("ct"); [f.value, t.value] = [t.value, f.value]; conv(); });

// محوّل الليرة القديمة/الجديدة
const on = $("on-old"), nn = $("on-new");
if (on && nn) {
  const p = (s) => parseFloat(String(s).replace(/,/g, ""));
  on.addEventListener("input", () => { const v = p(on.value); nn.value = isFinite(v) ? +(v / 100).toFixed(2) : ""; });
  nn.addEventListener("input", () => { const v = p(nn.value); on.value = isFinite(v) ? Math.round(v * 100) : ""; });
}

// المعادن لحظياً: كل دقيقة (xaus.com)
async function metals(flash) {
  const x = await j("https://xaus.com/api/v1/spot?compact=1");
  if (!x || !(x.spot_usd_oz > 0)) return;
  R.XAU = 1 / x.spot_usd_oz; if (x.silver_usd_oz > 0) R.XAG = 1 / x.silver_usd_oz;
  document.querySelectorAll("[data-live]").forEach((e) => e.classList.add("on"));
  paint(flash);
}
// سعر السوق لليرة السورية (من صفحة الإدارة)
async function market(flash) {
  const S = window.__SB; if (!S) return;
  let rows = null;
  try { const r = await fetch(`${S.u}/rest/v1/market_rates?select=*&order=sort.asc`, { headers: { apikey: S.k }, cache: "no-store" }); if (r.ok) rows = await r.json(); } catch {}
  if (!rows || !rows.length) return;
  R.M = marketMap(rows);
  let latest = "";
  rows.forEach((x) => {
    for (const side of ["buy", "sell"]) { const el = document.querySelector(`[data-mk="${x.id}:${side}"]`); if (el) { const t = fmt(+x[side], 2); if (el.textContent !== t) { el.textContent = t; if (flash) { el.classList.remove("fresh"); void el.offsetWidth; el.classList.add("fresh"); } } } }
    if (x.updated_at > latest) latest = x.updated_at;
  });
  // لوحة أسعار الصرافة + سطر الشراء والمبيع تحت الرقم الكبير
  const xb = document.querySelector("[data-xboard]");
  if (xb) { const h = boardCards(rows); if (xb.dataset.h !== h) { xb.innerHTML = h; xb.dataset.h = h; } const w = xb.closest("[data-xwrap]"); if (w) w.hidden = !h; }
  { const bp = boardPairs(rows); const xn = (x) => { const t = (+(+x).toFixed(4)).toString(); return fmt(+x, Math.max(2, (t.split(".")[1] || "").length)); };
    document.querySelectorAll("[data-xb]").forEach((el) => { const [k, w] = el.dataset.xb.split(":"); const x = bp.find((p) => p.k === k); el.textContent = x ? xn(x[w]) : "—"; }); }
  document.querySelectorAll("[data-xline]").forEach((el) => { const h = boardLine(rows, el.dataset.xline); el.innerHTML = h; el.hidden = !h; });
  const xts = document.querySelector("[data-xts]"); const lt = rows.reduce((a, x) => (x.updated_at > a ? x.updated_at : a), "");
  if (xts && lt) xts.textContent = new Date(lt).toLocaleString(LOC, { timeZone: "Europe/Istanbul", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false });
  // إعادة بناء بطاقات/جداول المدن من آخر أسعار محفوظة (بدون ما نستنى بناء الموقع)
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const nm = (x) => (String(x.id).endsWith(":general") ? (EN ? "Market rate" : "سعر السوق") : x.city_ar);
  document.querySelectorAll("[data-mkrows]").forEach((box) => {
    const list = rows.filter((x) => x.base === box.dataset.mkrows && (!x.quote || x.quote === "SYP")).sort((a, b) => a.sort - b.sort);
    if (!list.length) return;
    const B = EN ? "Buy" : "شراء", S2 = EN ? "Sell" : "مبيع";
    const html = list.map((x) => box.dataset.mkkind === "card"
      ? `<article class="city"><h3>${esc(nm(x))}</h3><dl><div><dt>${S2}</dt><dd class="num" data-mk="${esc(x.id)}:sell">${fmt(+x.sell, 2)}</dd></div><div><dt>${B}</dt><dd class="num" data-mk="${esc(x.id)}:buy">${fmt(+x.buy, 2)}</dd></div></dl></article>`
      : `<tr><th scope="row">${esc(nm(x))}</th><td class="r num" data-mk="${esc(x.id)}:buy">${fmt(+x.buy, 2)}</td><td class="r num" data-mk="${esc(x.id)}:sell">${fmt(+x.sell, 2)}</td></tr>`).join("");
    const keep = box.dataset.mkkind === "card" ? [...box.querySelectorAll(".city.off")] : [];
    const sig = list.map((x) => x.id + x.buy + x.sell).join("|");
    if (box.dataset.sig === sig) return; box.dataset.sig = sig;
    box.innerHTML = html; keep.forEach((k) => box.appendChild(k));
  });
  const te = document.querySelector("[data-mkt-ts]");
  if (te && latest) te.textContent = new Date(latest).toLocaleString(LOC, { timeZone: "Europe/Istanbul", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false });
  paint(flash);
}

// اختيار العملة (القسم الإنكليزي): € / £ / $
const SYMS = { EUR: "€", GBP: "£", USD: "$", TRY: "₺", SYP: "ل.س" };
document.querySelectorAll("[data-cur] button").forEach((b) => b.addEventListener("click", () => {
  const c = b.dataset.c;
  document.querySelectorAll("[data-cur] button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.c === c)));
  document.querySelectorAll("[data-tpl]").forEach((el) => { el.dataset.f = el.dataset.tpl.replace("{C}", c); });
  document.querySelectorAll("[data-sym]").forEach((el) => { el.textContent = SYMS[c] || c; });
  paint(false);
}));

// الحاسبات: «هل السعر منصف؟» (ذهب) و«تكاليف شراء العقار»
const num = (id) => { const e = $(id); return e ? parseFloat(String(e.value).replace(/[, ]/g, "")) : NaN; };
function calcs() {
  const gr = $("gb-r");
  if (gr) {
    const w = num("gb-w"), k = +$("gb-k").value, p = num("gb-p"), c = $("gb-c").value;
    const raw = gram(R, k, c), val = raw == null || !(w > 0) ? null : raw * w;
    if (val == null) { gr.textContent = "Enter the weight in grams."; }
    else {
      let h = `Raw gold value: <b class="num">${SYMS[c] || ""}${fmt(val, c === "TRY" ? 0 : 2)}</b>`;
      if (p > 0) {
        const m = ((p - val) / val) * 100;
        const verdict = m < 0 ? "below raw gold value: double-check weight and karat" : m <= 8 ? "close to raw gold: a good price (typical for coins, bars, plain pieces)" : m <= 20 ? "normal workmanship for most jewellery" : m <= 35 ? "on the high side: compare other shops" : "very high: negotiate or walk away";
        h += `<br>Markup: <b class="num">${m >= 0 ? "+" : ""}${m.toFixed(1)}%</b> — ${verdict}.`;
      }
      gr.innerHTML = h;
    }
  }
  const po = $("pp-out");
  if (po) {
    const P = num("pp-p"), m2 = num("pp-m"), c = $("pp-c").value, t = +$("pp-t").value, ag = $("pp-a").checked;
    const x = cross(R, "TRY", c); if (!(P > 0) || x == null) { po.innerHTML = '<tr><td>Enter a price in lira.</td></tr>'; return; }
    const eurTry = cross(R, "EUR", "TRY") || 0;
    const items = [["Title deed fee", P * t], ...(ag ? [["Agent fee (2% + VAT)", P * 0.024]] : []), ["Land registry fee", 48417], ["DASK earthquake insurance", 2000], ["Sworn translator", 150 * eurTry], ["Currency purchase tax (DAB 0.2%)", P * 0.002]];
    const costs = items.reduce((a, [, v]) => a + v, 0);
    const s = SYMS[c] || c, row = (l, v, b) => `<tr${b ? ' class="tot"' : ""}><th scope="row">${l}</th><td class="r num">${fmt(v, 0)} ₺</td><td class="r num">${s}${fmt(v * x, 0)}</td></tr>`;
    po.innerHTML = row("Price", P) + (m2 > 0 ? `<tr><th scope="row">Per m²</th><td class="r num">${fmt(P / m2, 0)} ₺</td><td class="r num">${s}${fmt((P / m2) * x, 0)}</td></tr>` : "") + items.map(([l, v]) => row(l, v)).join("") + row(`Buying costs (${((costs / P) * 100).toFixed(1)}%)`, costs, true) + row("Total", P + costs, true);
  }
}
["gb-w", "gb-k", "gb-p", "gb-c", "pp-p", "pp-m", "pp-c", "pp-t", "pp-a"].forEach((id) => { $(id)?.addEventListener("input", calcs); $(id)?.addEventListener("change", calcs); });

// تبويبات عامة (الواجهة، العملات)
document.querySelectorAll("[data-tabgroup]").forEach((g) => {
  const bs = [...g.querySelectorAll(":scope [role=tab]")];
  const sel = (b, focus) => { bs.forEach((x) => { const on = x === b; x.setAttribute("aria-selected", String(on)); x.tabIndex = on ? 0 : -1; const p = document.getElementById(x.getAttribute("aria-controls")); if (p) p.hidden = !on; }); if (focus) b.focus(); };
  bs.forEach((b, i) => {
    b.addEventListener("click", () => sel(b));
    b.addEventListener("keydown", (e) => { const d = { ArrowLeft: 1, ArrowRight: -1 }[e.key] * (document.dir === "ltr" ? -1 : 1); if (d) { e.preventDefault(); sel(bs[(i + d + bs.length) % bs.length], true); } });
  });
});

// الإعلانات (Adsterra): كل مكان بياخد المقاس المناسب للشاشة، وجوا إطار لحاله حتى ما يأثر على الصفحة
(function ads() {
  const A = window.__ADS; if (!A) return;
  const wide = innerWidth >= 760;
  document.querySelectorAll("[data-ad]").forEach((el) => {
    const s = A.slots[el.dataset.ad]; const ids = s ? [].concat(wide ? s.d : s.m) : []; const u = ids.map((i) => A.units[i]).find(Boolean);
    if (!u) { el.remove(); return; }
    if (u.html) { el.innerHTML = u.html; el.querySelectorAll("script").forEach((o) => { const n = document.createElement("script"); [...o.attributes].forEach((a) => n.setAttribute(a.name, a.value)); n.text = o.text; o.replaceWith(n); }); return; }
    const f = document.createElement("iframe");
    f.width = u.w; f.height = u.h; f.title = "إعلان"; f.loading = "lazy"; f.setAttribute("scrolling", "no"); f.style.border = "0";
    f.srcdoc = `<!doctype html><html><body style="margin:0;overflow:hidden"><script>atOptions={key:"${u.key}",format:"iframe",height:${u.h},width:${u.w},params:{}};<\/script><script src="${A.base}${u.key}"><\/script></body></html>`;
    el.appendChild(f);
  });
})();

conv(); calcs();
Promise.all([refresh(), market(false)]).then(() => metals(true));
setInterval(() => { if (!document.hidden) metals(true); }, 60_000);
setInterval(() => { if (!document.hidden) market(true); }, 5 * 60_000);
setInterval(() => { if (!document.hidden) refresh(); }, 10 * 60_000);
let lastShown = Date.now();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  metals(true); market(true);
  if (Date.now() - lastShown > 5 * 60_000) refresh();
  lastShown = Date.now();
});

// الأخبار: «منذ …» بتتحدث، وتبويبات التصفية
function agoText(iso) {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (EN) return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
  return m < 1 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : `منذ ${Math.round(m / 1440)} يوم`;
}
function ages() { document.querySelectorAll("time[data-ago]").forEach((t) => { t.textContent = agoText(t.getAttribute("datetime")); }); }
ages(); setInterval(ages, 60_000);
document.querySelectorAll(".ntabs button").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.tab;
  document.querySelectorAll(".ntabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  let shown = 0;
  document.querySelectorAll(".nlist .nitem, .plist-pub .pcard").forEach((it) => { const ok = k === "all" || it.dataset.cat.split(" ").includes(k); it.hidden = !ok; if (ok) shown++; });
  const e = document.querySelector(".nempty"); if (e) e.hidden = shown > 0;
}));

// على الهاتف: خلي القسم الحالي ظاهر بشريط الأقسام
document.querySelector('.nav a[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });


// أخبار الموقع الجديدة: بتظهر فوراً قبل ما ينبنى الموقع من جديد
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const CATS = { gold: "ذهب", fx: "عملات", econ: "اقتصاد" };
async function sbGet(q) { const S = window.__SB; if (!S) return null; try { const r = await fetch(`${S.u}/rest/v1/${q}`, { headers: { apikey: S.k }, cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; } }
const box = document.getElementById("ourposts");
if (box) {
  sbGet("site_posts?select=slug,title,summary,image_url,category,syria,turkey,created_at&published=eq.true&order=created_at.desc&limit=20").then((rows) => {
    if (!rows) return;
    const have = new Set([...box.querySelectorAll(".pcard a")].map((a) => a.getAttribute("href")));
    const fresh = rows.filter((p) => !have.has(`/news/${p.slug}.html`));
    if (!fresh.length) return;
    const tagsOf = (p) => [CATS[p.category], p.syria ? "سوريا" : "", p.turkey ? "تركيا" : ""].filter(Boolean).join(" · ");
    box.insertAdjacentHTML("afterbegin", fresh.map((p) => `<article class="pcard" data-cat="${[p.category, p.syria ? "syria" : "", p.turkey ? "turkey" : "", "ours"].filter(Boolean).join(" ")}"><a class="pc-a" href="/news/p.html#${esc(p.slug)}">${p.image_url ? `<img src="${esc(p.image_url)}" alt="" loading="lazy">` : '<span class="pc-ph" aria-hidden="true"><svg viewBox="0 0 40 40" width="56" height="56"><circle cx="20" cy="20" r="18.5" fill="none" stroke="currentColor" stroke-width="1.2"/><circle cx="20" cy="20" r="14.5" fill="none" stroke="currentColor" stroke-width=".6" stroke-dasharray="1.4 1.6"/><path d="M13 23.5c2.2 2.6 5 3.4 8 2.6 3-.8 5-3.4 5.2-6.4M20 10.5v19M16.2 15.6l7.6-2.6M16.2 19.6l7.6-2.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span>'}<span class="pc-t"><span class="ntag">${esc(tagsOf(p))}</span><h3>${esc(p.title)}</h3>${p.summary ? `<span class="pc-s">${esc(p.summary)}</span>` : ""}<span class="nsrc"><time datetime="${esc(p.created_at)}" data-ago>${agoText(p.created_at)}</time></span></span></a></article>`).join(""));
    box.querySelectorAll(".pcard.big").forEach((c) => c.classList.remove("big")); box.firstElementChild?.classList.add("big");
  });
}
const lp = document.getElementById("livepost");
if (lp) {
  const slug = decodeURIComponent(location.hash.slice(1)).replace(/[^a-z0-9-]/g, "");
  (slug ? sbGet(`site_posts?select=*&slug=eq.${slug}&published=eq.true&limit=1`) : Promise.resolve(null)).then((rows) => {
    const p = rows && rows[0];
    if (!p) { lp.innerHTML = '<h1>الخبر مش موجود</h1><p>يمكن انحذف أو الرابط ناقص. <a href="/news.html">ارجع للأخبار</a></p>'; return; }
    document.title = p.title;
    lp.innerHTML = `<p class="crumb"><a href="/news.html">أخبار</a></p><h1>${esc(p.title)}</h1><p class="post-meta"><time datetime="${esc(p.created_at)}">${new Date(p.created_at).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })}</time></p>${p.summary ? `<p class="lead">${esc(p.summary)}</p>` : ""}${p.image_url ? `<figure class="post-img"><img src="${esc(p.image_url)}" alt=""></figure>` : ""}<div class="post-body">${renderBody(p.body)}</div>`;
  });
}
