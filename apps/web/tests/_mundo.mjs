// temporário: os números do placar (como a página mostra) e a página /reveillon no ar
import { load } from "./lib.mjs";
const o = await load("outlook"), c = await load("consensus"), f = await load("format");
const API = "https://world-weather-api.vercel.app";
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r; };
const C = [["Rio de Janeiro", -22.906, -43.182, "Rio de Janeiro", 3451190], ["Tóquio", 35.689, 139.692], ["Paris", 48.853, 2.349], ["Sydney", -33.868, 151.207], ["Londres", 51.509, -0.126], ["Nova York", 40.714, -74.006], ["Joanesburgo", -26.202, 28.044], ["Délhi", 28.636, 77.224], ["Montreal", 45.509, -73.588], ["Auckland", -36.849, 174.763]];
const cities = await load("cities");
for (const [n, la, lo, uf, gid] of C) {
  const own = cities.CITIES.find((x) => x.name === n), lat = own?.lat ?? la, lon = own?.lon ?? lo;
  const d = await (await get(`${API}/v1/forecast/compare?lat=${lat}&lon=${lon}&mode=consensus&days=15`)).json();
  let inm = null;
  if (uf) inm = await (await get(`${API}/v1/inmet?name=${encodeURIComponent(n)}&admin1=${encodeURIComponent(uf)}&country=BR&id=${gid}`)).json().catch(() => null);
  const extra = inm?.days?.length ? [{ group: "inmet", days: Object.fromEntries(inm.days.map((x) => [x.date, { tmax: x.tmax, tmin: x.tmin }])) }] : [];
  const days = c.dailySummary(d.times, d.models, "consensus", () => true, extra);
  for (const date of ["2026-12-31", "2027-01-01"]) {
    const items = o.perModelDay(d, date, () => true, { aiTag: "IA" }).filter((m) => m.tmax != null).map((m) => ({ label: m.label, v: f.whole ? f.whole(m.tmax) : Math.round(m.tmax) }));
    const i = inm?.days?.find((x) => x.date === date); if (i?.tmax != null) items.push({ label: "INMET", v: Math.round(i.tmax) });
    const day = days.find((x) => x.date === date), k = o.cluster(items);
    console.log(`${date.slice(5)} ${n}: ${items.sort((a, b) => a.v - b.v).map((x) => `${x.label} ${x.v}`).join(", ")} | combinada ${Math.round(day.tmax.value)} | ${o.isUncertain(day) ? "INCERTO" : "ok"} | maioria ${k.lo}-${k.hi} acima ${k.above.map((x) => x.label)} abaixo ${k.below.map((x) => x.label)}`);
  }
}
const html = await (await get(`https://www.worldweather.com.br/reveillon?v=${Date.now()}`)).text();
const clean = (s) => s.replace(/<!--.*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
console.log("== /reveillon", clean(html.match(/Atualizado em.*?\)/s)?.[0] ?? "?"));
for (const s of html.match(/<summary.*?<\/summary>/gs) ?? []) console.log(clean(s));
