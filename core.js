/* سعر اليوم — الحسابات المشتركة بين البناء (Node) والمتصفح. كل الأسعار: كم وحدة مقابل 1 دولار. */
export const OZ = 31.1034768;

export const CUR = {
  USD: { ar: "الدولار الأمريكي", short: "دولار", sym: "$", en: "US dollar" },
  EUR: { ar: "اليورو", short: "يورو", sym: "€", en: "Euro" },
  TRY: { ar: "الليرة التركية", short: "ليرة تركية", sym: "₺", en: "Turkish lira" },
  SYP: { ar: "الليرة السورية", short: "ليرة سورية", sym: "ل.س", en: "Syrian pound" },
  GBP: { ar: "الجنيه الإسترليني", short: "جنيه إسترليني", sym: "£", en: "British pound" },
  SAR: { ar: "الريال السعودي", short: "ريال سعودي", sym: "ر.س", en: "Saudi riyal" },
  AED: { ar: "الدرهم الإماراتي", short: "درهم إماراتي", sym: "د.إ", en: "UAE dirham" },
  KWD: { ar: "الدينار الكويتي", short: "دينار كويتي", sym: "د.ك", en: "Kuwaiti dinar" },
  QAR: { ar: "الريال القطري", short: "ريال قطري", sym: "ر.ق", en: "Qatari riyal" },
  JOD: { ar: "الدينار الأردني", short: "دينار أردني", sym: "د.أ", en: "Jordanian dinar" },
  IQD: { ar: "الدينار العراقي", short: "دينار عراقي", sym: "د.ع", en: "Iraqi dinar" },
  EGP: { ar: "الجنيه المصري", short: "جنيه مصري", sym: "ج.م", en: "Egyptian pound" },
  LBP: { ar: "الليرة اللبنانية", short: "ليرة لبنانية", sym: "ل.ل", en: "Lebanese pound" },
  CHF: { ar: "الفرنك السويسري", short: "فرنك سويسري", sym: "CHF", en: "Swiss franc" },
};
/** العملات اللي إلها صفحة مقابل الليرة التركية. */
export const VS_TRY = ["USD", "EUR", "GBP", "SAR", "AED", "KWD", "QAR", "JOD", "IQD", "EGP", "CHF", "SYP"];

export const KARATS = [
  { k: 24, purity: 0.999, ar: "عيار 24" },
  { k: 22, purity: 0.916, ar: "عيار 22" },
  { k: 21, purity: 0.875, ar: "عيار 21" },
  { k: 18, purity: 0.75, ar: "عيار 18" },
  { k: 14, purity: 0.585, ar: "عيار 14" },
];
/** القطع الذهبية التركية (الوزن بالغرام × النقاوة). */
export const TR_COINS = [
  { id: "gram", ar: "غرام ذهب", tr: "Gram altın", g: 1, purity: 0.995 },
  { id: "ceyrek", ar: "ربع ليرة", tr: "Çeyrek", g: 1.754, purity: 0.916 },
  { id: "yarim", ar: "نصف ليرة", tr: "Yarım", g: 3.508, purity: 0.916 },
  { id: "tam", ar: "ليرة كاملة", tr: "Tam", g: 7.016, purity: 0.916 },
  { id: "cumhuriyet", ar: "ليرة جمهورية", tr: "Cumhuriyet", g: 7.216, purity: 0.916 },
];

/** الليرة السورية الرسمية (المصدر ممكن يعطي القديمة بالآلاف — منحوّلها للجديدة بحذف صفرين). */
export function sypOfficial(r) { const v = r.SYP; if (!v) return null; return v > 2000 ? v / 100 : v; }
/** سعر الدولار بالليرة السورية الجديدة: سعر السوق إذا موجود، وإلا الرسمي. */
export function sypNew(r) { return (r.M && r.M.USD) || sypOfficial(r); }

/** سعر 1 من from بعملة to. لليرة السورية منستعمل سعر السوق (r.M: ليرة جديدة لكل وحدة) إذا موجود. */
export function cross(r, from, to) {
  if (from === to) return 1;
  if (to === "SYP" && r.M && r.M[from]) return r.M[from];
  if (from === "SYP" && r.M && r.M[to]) return 1 / r.M[to];
  const get = (c) => (c === "USD" ? 1 : c === "SYP" ? sypNew(r) : r[c]);
  const a = get(from), b = get(to);
  if (!a || !b) return null;
  return b / a;
}
/** السعر الرسمي لليرة السورية (بدون سعر السوق). */
export function crossOfficial(r, from, to) { const { M, ...o } = r; return cross(o, from, to); }
/** غرام الفضة. */
export function silverGram(r, cur) { if (!r.XAG) return null; const c = cur === "USD" ? 1 : cross(r, "USD", cur); return c == null ? null : (1 / r.XAG / OZ) * 0.999 * c; }
/** وسطي الشراء والمبيع. */
export const mid = (row) => (Number(row.buy) + Number(row.sell)) / 2;
/** من صفوف market_rates لـ {USD: …, TRY: …} حسب أول مدينة (الترتيب). */
export function marketMap(rows) {
  const M = {};
  [...(rows || [])].filter((x) => !x.quote || x.quote === "SYP").sort((a, b) => (a.sort || 0) - (b.sort || 0)).forEach((x) => { if (!M[x.base]) M[x.base] = mid(x); });
  return M;
}
/** سعر غرام الذهب بعملة معيّنة. */
export function gram(r, purity, cur) {
  if (!r.XAU) return null;
  const usdPerOz = 1 / r.XAU;
  const c = cur === "USD" ? 1 : cross(r, "USD", cur);
  return c == null ? null : (usdPerOz / OZ) * purity * c;
}
export function ozUsd(r) { return r.XAU ? 1 / r.XAU : null; }

/** عدد المنازل حسب حجم الرقم. */
export function digits(v) { const a = Math.abs(v); return a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 4 : 6; }
export function fmt(v, d) {
  if (v == null || !isFinite(v)) return "—";
  const n = d == null ? digits(v) : d;
  return v.toLocaleString("en-US", { minimumFractionDigits: n, maximumFractionDigits: n });
}
export function pct(now, prev) { if (!now || !prev) return null; return ((now - prev) / prev) * 100; }
export function fmtPct(p) { if (p == null || !isFinite(p)) return ""; if (Math.abs(p) < 0.005) return "0.00%"; const s = p > 0 ? "+" : p < 0 ? "−" : ""; return s + Math.abs(p).toFixed(2) + "%"; }

/** مسار SVG صغير (sparkline) من قائمة قيم. */
export function spark(vals, w = 320, h = 64, pad = 4) {
  const v = vals.filter((x) => x != null && isFinite(x));
  if (v.length < 2) return "";
  const mn = Math.min(...v), mx = Math.max(...v), span = mx - mn || mx * 0.001 || 1;
  return v.map((x, i) => `${i ? "L" : "M"}${(pad + (i * (w - pad * 2)) / (v.length - 1)).toFixed(1)},${(h - pad - ((x - mn) / span) * (h - pad * 2)).toFixed(1)}`).join("");
}

/** دمج مصدرين: open.er-api (العملات) + fawazahmed0 (الذهب والاحتياط). */
export function merge(er, fz) {
  const out = {};
  // ملاحظة: XAU/XAG هون «أونصة لكل دولار»
  if (fz && fz.usd) for (const [k, v] of Object.entries(fz.usd)) out[k.toUpperCase()] = v;
  if (er && er.rates) for (const [k, v] of Object.entries(er.rates)) out[k] = v;
  return out;
}

/** نص المقال (كتابة بسيطة) → HTML آمن: فقرات بسطر فاضي، «## عنوان»، «- قائمة»، **عريض**، [نص](https://رابط). */
export function renderBody(text) {
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const inline = (s) => esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]{1,120})\]\((https:\/\/[^\s)]{4,300})\)/g, (_, t, u) => `<a href="${u}" target="_blank" rel="noopener nofollow">${t}</a>`);
  return String(text || "").replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean).map((b) => {
    if (/^##\s+/.test(b)) return `<h2>${inline(b.replace(/^##\s+/, ""))}</h2>`;
    const lines = b.split("\n");
    if (lines.every((l) => /^[-•]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^[-•]\s+/, ""))}</li>`).join("")}</ul>`;
    return `<p>${lines.map(inline).join("<br>")}</p>`;
  }).join("\n");
}

// ---------------------------------------------------------------- لوحة أسعار الصرافة (من صفحة الإدارة)
export const PAIR_NAMES = { USD: "الدولار", TRY: "الليرة التركية", SYP: "الليرة السورية", EUR: "اليورو", SAR: "الريال السعودي", AED: "الدرهم الإماراتي", GBP: "الجنيه الإسترليني", JOD: "الدينار الأردني", KWD: "الدينار الكويتي", QAR: "الريال القطري" };
export const PAIR_FLAGS = { USD: "🇺🇸", TRY: "🇹🇷", SYP: "🇸🇾", EUR: "🇪🇺", SAR: "🇸🇦", AED: "🇦🇪", GBP: "🇬🇧", JOD: "🇯🇴", KWD: "🇰🇼", QAR: "🇶🇦" };
export const PAIR_SHORT = { USD: "دولار", TRY: "تركي", SYP: "سوري", EUR: "يورو", SAR: "ريال", AED: "درهم", GBP: "إسترليني", JOD: "دينار أردني", KWD: "دينار كويتي", QAR: "ريال قطري" };
export const PAIR_ORDER = ["USD-SYP", "TRY-SYP", "USD-TRY", "EUR-SYP", "EUR-USD", "USD-SAR"];
/** سعر واحد لكل زوج: «عام» أول، وإلا أول مدينة بالترتيب. */
export function boardPairs(rows) {
  const by = {};
  [...(rows || [])].sort((a, b) => (String(b.id).endsWith(":general") - String(a.id).endsWith(":general")) || (a.sort || 0) - (b.sort || 0))
    .forEach((x) => { const k = String(x.id).split(":")[0]; if (!by[k]) by[k] = x; });
  const keys = [...PAIR_ORDER.filter((k) => by[k]), ...Object.keys(by).filter((k) => !PAIR_ORDER.includes(k))];
  return keys.map((k) => ({ k, ...by[k] }));
}
const escH = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const dpx = (x) => (x >= 1000 ? 0 : 2);
/** رقم الصرافة متل ما انكتب: لحد 4 خانات عشرية، وأقل شي خانتين. */
const fx4 = (x) => { if (!(x > 0)) return "—"; if (x >= 1000) return fmt(x, 0); const t = (+x.toFixed(4)).toString(); const d = Math.max(2, (t.split(".")[1] || "").length); return fmt(x, d); };
export function boardCards(rows) {
  return boardPairs(rows).map((x) => {
    const [a, q] = x.k.split("-");
    return `<article class="xc"><h3><span class="ln"><span>${PAIR_FLAGS[a] || ""} ${escH(PAIR_NAMES[a] || a)}</span><span class="xvs">مقابل</span><span>${PAIR_FLAGS[q] || ""} ${escH(PAIR_NAMES[q] || q)}</span></span><span class="sn" aria-hidden="true">${PAIR_FLAGS[a] || ""} ${escH(PAIR_SHORT[a] || a)} ← ${escH(PAIR_SHORT[q] || q)} ${PAIR_FLAGS[q] || ""}</span></h3>
<dl><div class="xb"><dt>الشراء</dt><dd class="num">${fx4(+x.buy)}</dd></div><div class="xs"><dt>المبيع</dt><dd class="num">${fx4(+x.sell)}</dd></div></dl></article>`;
  }).join("");
}
export function boardLine(rows, k) {
  const x = boardPairs(rows).find((p) => p.k === k);
  return x ? `سعر الصرافة: شراء <b class="num">${fx4(+x.buy)}</b> · مبيع <b class="num">${fx4(+x.sell)}</b>` : "";
}
