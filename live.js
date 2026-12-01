/* بيجيب أحدث الأسعار بالمتصفح وبيحدّث الأرقام، وبيشغّل المحوّل. */
import { cross, gram, ozUsd, fmt, fmtPct, merge, CUR } from "./core.js";

let R = (window.__R && window.__R.r) || {};
const prevDay = {};
function evalF(f, r) {
  const [t, a, b, c] = f.split(" ");
  if (t === "x") return cross(r, a, b);
  if (t === "g") return gram(r, +a, b);
  if (t === "c") { const g = gram(r, +b, c); return g == null ? null : g * +a; }
  if (t === "m") { const x = cross(r, b, c); return x == null ? null : x * +a; }
  if (t === "oz") return ozUsd(r);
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
  if (!n.XAU && R.XAU) n.XAU = R.XAU;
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

conv();
refresh();
