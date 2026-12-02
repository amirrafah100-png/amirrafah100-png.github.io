/* بيجيب أحدث الأسعار بالمتصفح وبيحدّث الأرقام، وبيشغّل المحوّل. */
import { cross, crossOfficial, gram, silverGram, ozUsd, fmt, fmtPct, merge, marketMap, CUR } from "./core.js";

let R = (window.__R && window.__R.r) || {};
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
    el.innerHTML = el.classList.contains("note-chg") ? `${up ? "▲" : dn ? "▼" : "■"} <span class="num">${fmtPct(p)}</span> عن أمس` : fmtPct(p);
  });
  conv();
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
  if (el && t > (window.__R?.ts || 0)) el.textContent = new Date(t).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
  paint(true);
}

// المحوّل
const $ = (id) => document.getElementById(id);
function conv() {
  const a = $("ca"), f = $("cf"), t = $("ct"), o = $("cr"), n = $("cn"); if (!a) return;
  const amt = parseFloat(String(a.value).replace(/,/g, "").replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)));
  const x = cross(R, f.value, t.value);
  o.textContent = isFinite(amt) && x != null ? fmt(amt * x) : "—";
  if (n && x != null) n.textContent = `1 ${CUR[f.value].short} = ${fmt(x)} ${CUR[t.value].short}`;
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
  const te = document.querySelector("[data-mkt-ts]");
  if (te && latest) te.textContent = new Date(latest).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false });
  paint(flash);
}

conv();
Promise.all([refresh(), market(false)]).then(() => metals(true));
setInterval(() => { if (!document.hidden) metals(true); }, 60_000);
setInterval(() => { if (!document.hidden) market(true); }, 5 * 60_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { metals(true); market(true); } });

// الأخبار: «منذ …» بتتحدث، وتبويبات التصفية
function agoText(iso) {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  return m < 1 ? "الآن" : m < 60 ? `منذ ${m} دقيقة` : m < 1440 ? `منذ ${Math.round(m / 60)} ساعة` : `منذ ${Math.round(m / 1440)} يوم`;
}
function ages() { document.querySelectorAll("time[data-ago]").forEach((t) => { t.textContent = agoText(t.getAttribute("datetime")); }); }
ages(); setInterval(ages, 60_000);
document.querySelectorAll(".ntabs button").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.tab;
  document.querySelectorAll(".ntabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  let shown = 0;
  document.querySelectorAll(".nlist .nitem").forEach((it) => { const ok = k === "all" || it.dataset.cat.split(" ").includes(k); it.hidden = !ok; if (ok) shown++; });
  const e = document.querySelector(".nempty"); if (e) e.hidden = shown > 0;
}));

// على الهاتف: خلي القسم الحالي ظاهر بشريط الأقسام
document.querySelector('.nav a[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
