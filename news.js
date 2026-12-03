/* سعر اليوم — الأخبار: بيجمع العناوين من خلاصات RSS عامة وقت البناء.
   منعرض العنوان ومقتطف قصير واسم المصدر ورابط للخبر الأصلي فقط (بدون نسخ النص الكامل أو الصور). */

export const DEFAULT_FEEDS = [
  { name: "الجزيرة نت", url: "https://www.aljazeera.net/aljazeerarss/a7c186be-1baa-4bd4-9d80-a84db769f779/73d0e1b4-532f-45ef-b135-bfdff8b8cab9" },
  { name: "سكاي نيوز عربية", url: "https://www.skynewsarabia.com/rss.xml" },
  { name: "BBC عربي", url: "https://feeds.bbci.co.uk/arabic/rss.xml" },
  { name: "عنب بلدي", url: "https://www.enabbaladi.net/feed" },
  { name: "تلفزيون سوريا", url: "https://www.syria.tv/rss.xml" },
  { name: "Investing.com عربي", url: "https://sa.investing.com/rss/news.rss" },
  { name: "الأناضول", url: "https://www.aa.com.tr/ar/rss/default?cat=economy" },
];

/** مصادر إنكليزية للقسم الإنكليزي (/en/news.html). */
export const EN_FEEDS = [
  { name: "Daily Sabah", url: "https://www.dailysabah.com/rss/business" },
  { name: "Hürriyet Daily News", url: "https://www.hurriyetdailynews.com/rss/economy" },
  { name: "Anadolu Agency", url: "https://www.aa.com.tr/en/rss/default?cat=economy" },
  { name: "Enab Baladi", url: "https://english.enabbaladi.net/feed/" },
  { name: "Investing.com", url: "https://www.investing.com/rss/news_11.rss" },
  { name: "Investing.com", url: "https://www.investing.com/rss/news_1.rss" },
];
export const RX_EN = {
  gold: /\bgold\b|bullion|precious metal|\bsilver\b|ounce/i,
  fx: /\blira\b|syrian pound|exchange rate|currenc|forex|central bank|interest rate|rate cut|rate hike|\bfed\b|federal reserve|\becb\b|inflation|dollar index/i,
  econ: /econom|inflation|prices|\boil\b|fuel|stock|borsa|wage|salar|tax|export|import|budget|touris|property|housing|\brents?\b|reconstruction|sanction|investment/i,
  syria: /syria|damascus|aleppo|idlib|homs|latakia|deir ez/i,
  turkey: /turkey|türkiye|turkiye|turkish|ankara|istanbul|izmir|antalya|erdogan|erdoğan/i,
};

/** التصنيفات: الخبر لازم يكون اقتصادي (ذهب/عملات/اقتصاد) حتى ينعرض. سوريا وتركيا وسوم إضافية. */
const RX = {
  gold: /ذهب|الذهب|المعدن الأصفر|الفضة|أونصة|الأونصة|المعادن النفيسة/,
  fx: /سعر الدولار|الدولار الأمريكي مقابل|الدولار مقابل|أمام الدولار|مقابل الدولار|الليرة|اليورو|العملة|العملات|سعر الصرف|أسعار الصرف|المصرف المركزي|البنك المركزي|الفائدة|الفيدرالي|التضخم/,
  econ: /الاقتصاد السوري|الاقتصاد التركي|اقتصاد سوريا|اقتصاد تركيا|الأسعار|أسعار|النفط|المحروقات|البورصة|الرواتب|الأجور|الضرائب|الصادرات|الواردات|الميزانية|الغلاء|التضخم/,
  syria: /سوري|سوريا|سورية|دمشق|حلب|إدلب|حمص|اللاذقية|الحسكة|دير الزور|درعا/,
  turkey: /تركيا|التركي|التركية|أنقرة|إسطنبول|اسطنبول/,
};

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", ndash: "–", mdash: "—" };
function decode(s) {
  return String(s || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ").trim();
}
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i")); return m ? m[1] : ""; };
function linkOf(xml) {
  const l = tag(xml, "link"); if (l && !/^\s*$/.test(decode(l))) return decode(l);
  const a = xml.match(/<link[^>]*href="([^"]+)"/i); return a ? a[1] : "";
}

/** يحلل RSS أو Atom لقائمة {title, link, date, desc}. */
export function parseFeed(xml) {
  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocks.map((b) => {
    const date = new Date(decode(tag(b, "pubDate") || tag(b, "published") || tag(b, "updated") || tag(b, "dc:date")));
    return { title: decode(tag(b, "title")), link: linkOf(b), date: isNaN(date) ? null : date.toISOString(), desc: decode(tag(b, "description") || tag(b, "summary")).slice(0, 220) };
  }).filter((x) => x.title && /^https?:\/\//.test(x.link));
}

export function classify(text, rxs = RX) {
  const t = {}; for (const [k, rx] of Object.entries(rxs)) t[k] = rx.test(text);
  if (!(t.gold || t.fx || t.econ)) return null;
  if (!t.gold && !t.fx && !(t.syria || t.turkey)) return null; // اقتصاد عام بعيد عن جمهورنا
  const cat = t.gold ? "gold" : t.fx ? "fx" : "econ";
  return { cat, syria: t.syria, turkey: t.turkey };
}

/** أنسب سعر نعرضه جنب الخبر. */
export function tickerOf(c) {
  if (c.cat === "gold") return "gold";
  if (c.syria) return "syp";
  if (c.turkey || c.cat === "fx") return "try";
  return null;
}

export async function fetchNews(feeds, { max = 60, maxAgeDays = 4, rx = RX } = {}) {
  const now = Date.now();
  const all = [];
  await Promise.all(feeds.map(async (f) => {
    try {
      const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(f.url, { signal: ctl.signal, headers: { "user-agent": "Mozilla/5.0 (compatible; sa3r-alyawm/1.0; +https://amirrafah100-png.github.io)", accept: "application/rss+xml, application/xml, text/xml, */*" } });
      clearTimeout(tm);
      if (!r.ok) { console.warn(`× ${f.name}: HTTP ${r.status}`); return; }
      const items = parseFeed(await r.text());
      let kept = 0;
      for (const it of items) {
        const c = classify(it.title + " " + it.desc, rx); if (!c) continue;
        if (it.date && now - Date.parse(it.date) > maxAgeDays * 864e5) continue;
        all.push({ ...it, source: f.name, ...c }); kept++;
      }
      console.log(`✓ ${f.name}${rx === RX ? "" : " (en)"}: ${kept}/${items.length}`);
    } catch (e) { console.warn(`× ${f.name}: ${e.message}`); }
  }));
  // إزالة المكرر (نفس العنوان تقريباً)
  const seen = new Set();
  const norm = (s) => s.replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 60);
  return all
    .sort((a, b) => (Date.parse(b.date || 0) || 0) - (Date.parse(a.date || 0) || 0))
    .filter((x) => { const k = norm(x.title); if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, max);
}

/** أخبار تجريبية للمعاينة بدون إنترنت. */
export function mockNews(ts) {
  const h = (n) => new Date(ts - n * 60e3).toISOString();
  return [
    { title: "الذهب يتراجع من أعلى مستوياته مع صعود الدولار وترقب بيانات التضخم الأمريكية", link: "https://example.com/1", date: h(13), desc: "تراجعت أسعار الذهب في المعاملات الفورية بعد أن لامست مستوى قياسياً…", source: "Investing.com عربي", cat: "gold", syria: false, turkey: false },
    { title: "الليرة السورية تستقر أمام الدولار في أسواق دمشق وحلب", link: "https://example.com/2", date: h(55), desc: "استقر سعر صرف الليرة السورية في السوق الموازية…", source: "عنب بلدي", cat: "fx", syria: true, turkey: false },
    { title: "المركزي التركي يبقي سعر الفائدة دون تغيير ويؤكد استمرار التشديد", link: "https://example.com/3", date: h(140), desc: "أبقى البنك المركزي التركي على سعر الفائدة الرئيسي…", source: "الأناضول", cat: "fx", syria: false, turkey: true },
    { title: "أسعار النفط ترتفع بعد قرار أوبك+ تمديد خفض الإنتاج", link: "https://example.com/4", date: h(230), desc: "ارتفعت أسعار النفط الخام…", source: "سكاي نيوز عربية", cat: "econ", syria: false, turkey: false },
    { title: "الطلب على الذهب في تركيا يرتفع مع اقتراب موسم الأعراس", link: "https://example.com/5", date: h(380), desc: "زاد إقبال الأتراك على شراء القطع الذهبية…", source: "تلفزيون سوريا", cat: "gold", syria: false, turkey: true },
    { title: "الحكومة السورية تعلن زيادة على الرواتب وتعديل أسعار المحروقات", link: "https://example.com/6", date: h(600), desc: "أعلنت الحكومة السورية…", source: "الجزيرة نت", cat: "econ", syria: true, turkey: false },
  ];
}

export function mockNewsEn(ts) {
  const h = (n) => new Date(ts - n * 60e3).toISOString();
  return [
    { title: "Gold slips from record high as dollar firms ahead of US inflation data", link: "https://example.com/e1", date: h(20), desc: "Spot gold eased after touching a fresh record…", source: "Investing.com", cat: "gold", syria: false, turkey: false },
    { title: "Turkish central bank holds rates, signals tight policy will continue", link: "https://example.com/e2", date: h(95), desc: "The Central Bank of the Republic of Türkiye kept its policy rate unchanged…", source: "Daily Sabah", cat: "fx", syria: false, turkey: true },
    { title: "Syrian pound steadies in Damascus as new banknotes circulate", link: "https://example.com/e3", date: h(180), desc: "Exchange shops reported a stable rate…", source: "Enab Baladi", cat: "fx", syria: true, turkey: false },
    { title: "Türkiye's tourism revenue rises as European arrivals grow", link: "https://example.com/e4", date: h(300), desc: "Foreign visitor spending increased…", source: "Anadolu Agency", cat: "econ", syria: false, turkey: true },
    { title: "Istanbul rents keep climbing despite slowing inflation", link: "https://example.com/e5", date: h(520), desc: "Average rents in Istanbul rose…", source: "Hürriyet Daily News", cat: "econ", syria: false, turkey: true },
  ];
}
