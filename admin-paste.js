/* صفحة الإدارة: قراءة رسالة أسعار ملصوقة (واتساب/تلغرام) وتعبئة الشراء والمبيع. بيستعمل row و BASES و $ من سكربت الصفحة. */
const { row, BASES } = window.__adm; const $ = (q) => document.querySelector(q);
// ---------------- قراءة رسالة الأسعار الملصوقة
const WORDS = [[/سوري/, "SYP"], [/ترك/, "TRY"], [/دولار/, "USD"], [/يورو/, "EUR"], [/ريال\s*سعودي|السعودي/, "SAR"], [/ريال\s*قطري|القطري/, "QAR"], [/درهم|إمارات|اماراتي/, "AED"], [/[إا]سترليني|باوند/, "GBP"], [/دينار\s*[أا]ردني|الأردني|الاردني/, "JOD"], [/دينار\s*كويتي|الكويتي/, "KWD"]];
const digits = (t) => t.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d)).replace(/٫/g, ".").replace(/،/g, ",");
const numIn = (t) => { const m = digits(t).match(/\d[\d,]*(?:\.\d+)?/); return m ? parseFloat(m[0].replace(/,(?=\d{3}\b)/g, "").replace(",", ".")) : NaN; };
function curOf(part) { const found = []; for (const [rx, c] of WORDS) { const m = part.match(rx); if (m && !found.some((f) => f.c === c)) found.push({ c, at: m.index }); } return found.sort((a, b) => a.at - b.at).map((f) => f.c); }
function rateOf(c) { const R = (window.__R && window.__R.r) || {}; let v = c === "USD" ? 1 : R[c]; if (c === "SYP" && v > 2000) v /= 100; return v; }
function orient(a, b, val) {
  const ra = rateOf(a), rb = rateOf(b);
  if (!(ra > 0 && rb > 0)) return a + "-" + b;
  const ab = rb / ra, ba = ra / rb; // a بعملة b ، و b بعملة a
  return Math.abs(Math.log(val / ab)) <= Math.abs(Math.log(val / ba)) ? a + "-" + b : b + "-" + a;
}
function parseMsg(text) {
  const lines = text.replace(/[*_~`]/g, " ").split(/\n/).map((l) => l.trim()).filter(Boolean);
  const out = []; let cur = null;
  const flush = () => { if (cur && cur.buy > 0 && cur.sell > 0) out.push(cur); cur = null; };
  for (const l of lines) {
    if (/^[-—_=ـ\s]+$/.test(l)) { flush(); continue; }
    if (/مقابل|\bvs\b|\//.test(l) && !/شراء|مبيع|بيع/.test(l)) {
      flush(); const cs = curOf(l); if (cs.length >= 2) cur = { a: cs[0], b: cs[1] }; continue;
    }
    if (!cur) continue;
    const both = digits(l).match(/شراء[^\d]*([\d.,]+)[^\d]+(?:مبيع|بيع)[^\d]*([\d.,]+)/);
    if (both) { cur.buy = numIn(both[1]); cur.sell = numIn(both[2]); continue; }
    if (/شراء/.test(l)) cur.buy = numIn(l.replace(/.*شراء/, ""));
    else if (/مبيع|بيع/.test(l)) cur.sell = numIn(l.replace(/.*(?:مبيع|بيع)/, ""));
  }
  flush();
  return out.map((x) => {
    const sy = x.a === "SYP" || x.b === "SYP";
    let buy = x.buy, sell = x.sell;
    if (sy && buy > 2000) buy /= 100; if (sy && sell > 2000) sell /= 100;
    return { pair: orient(x.a, x.b, (buy + sell) / 2), buy, sell };
  });
}
$("#pclear").onclick = () => { $("#paste").value = ""; $("#pmsg2").textContent = ""; };
$("#parse").onclick = () => {
  const found = parseMsg($("#paste").value), m = $("#pmsg2");
  if (!found.length) { m.textContent = "ما لقيت أسعار بالرسالة. تأكد إنه فيها «مقابل» و«الشراء» و«المبيع»."; return; }
  const names = Object.fromEntries(BASES);
  const placed = [];
  for (const f of found) {
    let d = [...document.querySelectorAll("#rows .row")].find((r) => r.querySelector(".b").value === f.pair && r.querySelector(".c").value === "general");
    if (!d) { if (!names[f.pair]) BASES.push([f.pair, f.pair.replace("-", " ← ")]); row({ pair: f.pair, city: "general" }); d = $("#rows").lastElementChild; if (!d.querySelector(".b").value) { d.querySelector(".b").insertAdjacentHTML("beforeend", '<option value="' + f.pair + '" selected>' + f.pair.replace("-", " ← ") + '</option>'); } }
    d.querySelector(".buy").value = +f.buy.toFixed(4); d.querySelector(".sell").value = +f.sell.toFixed(4);
    d.classList.remove("hl"); void d.offsetWidth; d.classList.add("hl");
    placed.push(d);
  }
  // الأسعار الملصوقة بتصير أول القائمة، فهي اللي بتنعرض بالموقع والقناة
  placed.reverse().forEach((d) => $("#rows").prepend(d));
  m.textContent = "✓ لقيت " + found.length + " أسعار: " + found.map((f) => (names[f.pair] || f.pair) + " " + f.buy + " / " + f.sell).join(" · ") + ". راجعها واضغط «حفظ ونشر».";
};
