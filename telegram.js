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

const CUR = { USD: "الدولار 🇺🇸", TRY: "الليرة التركية 🇹🇷", SYP: "الليرة السورية 🇸🇾", EUR: "اليورو 🇪🇺", SAR: "الريال السعودي 🇸🇦", AED: "الدرهم الإماراتي 🇦🇪", GBP: "الجنيه الإسترليني 🇬🇧", JOD: "الدينار الأردني 🇯🇴", KWD: "الدينار الكويتي 🇰🇼" };
const LINE = "━━━━━━━━━━━━";
const ORDER = ["USD-SYP", "TRY-SYP", "USD-TRY", "EUR-SYP", "EUR-USD", "USD-SAR"];
const dp = (x) => (x >= 1000 ? 0 : x >= 10 ? 2 : x >= 1 ? 3 : 4);
const num = (x) => nf(x, dp(x));

function pairBlock(k) {
  const [a, q] = k.split("-"), p = (T.pairs || {})[k], m = (T.mids || {})[k];
  if (!p && !m) return null;
  const L = [`<b>${CUR[a] || a} مقابل ${CUR[q] || q}</b>`];
  if (p) L.push(`🟢 الشراء   <b>${num(p.buy)}</b>`, `🔴 المبيع   <b>${num(p.sell)}</b>`);
  else L.push(`⚖️ السعر الوسطي   <b>${num(m)}</b>`);
  if (k === "USD-TRY" && T.usdTryChg != null) L.push(`${chg(T.usdTryChg).trim()} عن أمس`);
  return L.join("\n");
}

function ratesMsg() {
  const day = new Date(T.ts).toLocaleDateString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", weekday: "long", day: "numeric", month: "long" });
  const hm = new Date(T.ts).toLocaleTimeString("ar-u-nu-latn", { timeZone: "Europe/Istanbul", hour: "2-digit", minute: "2-digit", hour12: false });
  const keys = [...ORDER, ...Object.keys(T.pairs || {}).filter((k) => !ORDER.includes(k))];
  const blocks = keys.map(pairBlock).filter(Boolean);
  const L = [`💱 <b>أسعار الصرف لحظة بلحظة</b>`, `<b>${esc(T.name)}</b> | ${T.base.replace(/^https?:\/\//, "")}`, `🗓 ${esc(day)}  ·  🕒 ${hm}`, LINE];
  L.push(blocks.join(`\n${LINE}\n`), LINE);
  L.push(`🟡 <b>الذهب</b> (سعر الغرام الخام)`);
  for (const g of T.gold || []) L.push(`<b>عيار ${g.k}</b>   $${nf(g.usd, 2)}  ·  ${nf(g.try, 0)} ₺  ·  ${nf(g.syp, 0)} ل.س`);
  L.push("", `🪙 <b>الذهب التركي</b> (عيار 22)`);
  for (const c of T.coins || []) L.push(`${c.n}   <b>${nf(c.try, 0)}</b> ₺  ·  $${nf(c.usd, 0)}`);
  if (T.silverG) L.push("", `⚪️ <b>الفضة</b>`, `الغرام   $${nf(T.silverG, 2)}  ·  ${nf(T.silverG * T.usdTryRaw, 2)} ₺`, `الأونصة   $${nf(T.silverOz, 2)}`);
  L.push("", `📈 أونصة الذهب   <b>$${nf(T.oz, 2)}</b>${chg(T.ozChg)}`, LINE);
  L.push(`ℹ️ الأسعار بالليرة السورية الجديدة (100 قديمة = 1 جديدة).`, `🔔 فعّل الإشعارات وشارك القناة مع أصحابك${CHAT.startsWith("@") ? `: ${CHAT}` : ""}`);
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
