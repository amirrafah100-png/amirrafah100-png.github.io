/* أسعار السوق — بوت تلغرام: بينشر الأسعار بالقناة بأوقات محددة، وبينشر أخبارك الجديدة من صفحة الإدارة.
   بيشتغل بـ GitHub Actions بعد البناء. بيحتاج:
   - سر (Secret) اسمه TELEGRAM_BOT_TOKEN  ← رمز البوت من @BotFather
   - متغير (Variable) اسمه TELEGRAM_CHAT   ← رابط القناة متل @sooqrates
   بدون رمز بيطبع الرسالة بس (تجربة). */
import fs from "node:fs";

const T = JSON.parse(fs.readFileSync(new URL("./.tg.json", import.meta.url)));
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || "", CHAT = (process.env.TELEGRAM_CHAT || "").trim();
const FORCE = process.env.FORCE === "true" || process.argv.includes("--force");
const now = Date.now();
const hourIst = +new Date(now).toLocaleString("en-GB", { timeZone: "Europe/Istanbul", hour: "2-digit", hour12: false });

const nf = (x, d) => (x == null || !isFinite(x) ? "—" : x.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }));
const auto = (x) => nf(x, x >= 1000 ? 0 : x >= 1 ? 2 : 4);
const chg = (p) => (p == null || !isFinite(p) ? "" : ` ${p > 0.005 ? "🟢▲" : p < -0.005 ? "🔴▼" : "⚪️"} ${Math.abs(p).toFixed(2)}%`);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const when = new Date(T.ts).toLocaleString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hour12: false });
const link = (path, src) => `${T.base}${path}?utm_source=telegram&utm_medium=social&utm_campaign=${src}`;

function ratesMsg() {
  const L = [];
  L.push(`📊 <b>أسعار السوق اليوم</b>`, `🕒 ${esc(when)} (توقيت إسطنبول)`, "");
  const FLAG = { USD: "🇺🇸", EUR: "🇪🇺", TRY: "🇹🇷", SAR: "🇸🇦", AED: "🇦🇪", GBP: "🇬🇧", JOD: "🇯🇴", KWD: "🇰🇼", QAR: "🇶🇦", CHF: "🇨🇭" };
  // سوريا: شراء ومبيع من سعر السوق (صفحة الإدارة)، وإذا ما في سعر سوق للعملة بنكتب السعر الرسمي
  L.push(`🇸🇾 <b>بالليرة السورية الجديدة</b> (شراء · مبيع)`);
  for (const c of T.syp || []) {
    if (c.rows.length) {
      const r = c.rows[0]; // سعر عام: أول سعر بالترتيب من صفحة الإدارة، بدون اسم مدينة
      L.push(`${FLAG[c.code] || "💱"} ${esc(c.name)}: شراء <b>${auto(r.buy)}</b> · مبيع <b>${auto(r.sell)}</b>`);
    } else if (["USD", "EUR", "TRY"].includes(c.code)) L.push(`${FLAG[c.code] || "💱"} ${esc(c.name)}: <b>${auto(c.official)}</b> (رسمي تقريبي)`);
  }
  L.push("", `🇹🇷 <b>بالليرة التركية</b> (السعر الوسطي)`);
  for (const c of T.tryList || []) L.push(`${FLAG[c.code] || "💱"} ${esc(c.name)}: <b>${auto(c.val)}</b> ₺${chg(c.chg)}`);
  L.push("");
  L.push(`🪙 <b>الذهب (سعر الغرام الخام)</b>`);
  for (const g of T.gold || []) {
    L.push(`<b>عيار ${g.k}</b>`, `    💵 <b>$${nf(g.usd, 2)}</b>  ·  🇹🇷 <b>${nf(g.try, 0)}</b> ₺  ·  🇸🇾 <b>${nf(g.syp, 0)}</b> ل.س`);
  }
  L.push(`الأونصة: <b>$${nf(T.oz, 2)}</b>${chg(T.ozChg)}`, "");
  L.push(`الليرة السورية بالجديدة (100 قديمة = 1 جديدة).`, `📈 الأسعار لحظة بلحظة: ${T.base.replace(/^https?:\/\//, "")}`);
  return L.join("\n");
}

async function tg(method, body) {
  if (!TOKEN || !CHAT) { console.log(`[تجربة] ${method}:\n${body.text || body.caption}\n`); return; }
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: CHAT, ...body }) });
  const j = await r.json().catch(() => ({}));
  if (!j.ok) throw new Error(`${method}: ${j.description || r.status}`);
  console.log(`✓ ${method}`);
}
const btn = (text, url) => ({ reply_markup: { inline_keyboard: [[{ text, url }]] } });

let sent = 0;
// 1) الأسعار بالأوقات المحددة (أو يدوي)
if (FORCE || T.hours.includes(hourIst)) {
  await tg("sendMessage", { text: ratesMsg(), parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...btn("📈 الأسعار مباشرة على الموقع", link("/", "rates")) });
  sent++;
}
// 2) أخبارك الجديدة (آخر ساعة)
for (const p of T.posts.filter((p) => now - Date.parse(p.at) < 60 * 60e3 && now - Date.parse(p.at) >= 0).reverse()) {
  const text = `📰 <b>${esc(p.title)}</b>${p.summary ? `\n\n${esc(p.summary)}` : ""}`;
  const b = btn("اقرأ الخبر كامل", link(`/news/${encodeURIComponent(p.slug)}.html`, "post"));
  if (p.image) await tg("sendPhoto", { photo: p.image, caption: text, parse_mode: "HTML", ...b });
  else await tg("sendMessage", { text, parse_mode: "HTML", link_preview_options: { is_disabled: true }, ...b });
  sent++;
}
console.log(sent ? `تلغرام: ${sent} رسالة` : `تلغرام: ما في شي ينشر هالساعة (${hourIst}:00)`);
