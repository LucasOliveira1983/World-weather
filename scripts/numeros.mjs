// Números reais para as artes das redes sociais, lidos do site no ar e calculados pelas mesmas regras dele.
//
//   node scripts/numeros.mjs virada                                      o conteúdo de scripts/arte_reveillon.json
//   node scripts/numeros.mjs placar 2027-01-01 "Tóquio;Rio de Janeiro"   o que cada instituto prevê num dia, como no placar do site
//   node scripts/numeros.mjs diferencas 2027-01-01                       em que cidades do mundo os institutos mais discordam
//   node scripts/numeros.mjs regioes [2027-01-01]                        a previsão do dia (hoje, se não disser) nas cidades de scripts/regioes.json, para os vídeos
//
// Precisa de npm ci em apps/web. No GitHub: Actions → "Números para as artes" → Run workflow.
import { readFileSync } from "node:fs";
import { load } from "../apps/web/tests/lib.mjs";

const API = process.env.API_URL ?? "https://world-weather-api.vercel.app";
const get = async (path) => { const r = await fetch(API + path); if (!r.ok) throw new Error(`${r.status} em ${path.slice(0, 90)}: ${(await r.text()).slice(0, 200)}`); return r.json(); };
// Quando o provedor recusa na hora, a API devolve a última previsão que guardou, que pode ter muitas horas: espera e pede de novo.
const fresh = async (path) => { let d; for (let i = 0; i < 6; i++) { if (i) await new Promise((r) => setTimeout(r, 15000)); d = await get(path); if (Date.now() - Date.parse(d.at) < 2 * 3600000) break; } return d; };
const [virada, outlook, consensus, format, { CITIES }] = await Promise.all(["virada", "outlook", "consensus", "format", "cities"].map(load));
const all = () => true, [task, ...args] = process.argv.slice(2);

// Cidades conhecidas no mundo todo; as que têm página no site usam as coordenadas de lá.
const WORLD = `Auckland,-36.849,174.763;Sydney,-33.868,151.207;Melbourne,-37.814,144.963;Tóquio;Osaka,34.694,135.502;Seul;Pequim;Xangai,31.222,121.458;Hong Kong,22.278,114.175;Manila;Singapura;Bangkok;Jacarta;Nova Délhi;Mumbai,19.073,72.883;Dubai,25.077,55.309;Riad;Moscou;Istambul,41.014,28.95;Atenas;Cairo;Joanesburgo,-26.202,28.044;Cidade do Cabo;Nairóbi;Lagos,6.454,3.395;Roma;Milão,45.464,9.19;Berlim;Viena;Praga;Amsterdã;Paris;Madri;Barcelona,41.389,2.159;Casablanca,33.588,-7.611;Londres;Dublin;Lisboa;Reykjavík;Rio de Janeiro;São Paulo;Buenos Aires;Santiago;Lima;Bogotá;Cidade do México;Miami,25.774,-80.194;Nova York,40.714,-74.006;Washington;Toronto,43.706,-79.399;Montreal,45.509,-73.588;Chicago,41.85,-87.65;Denver,39.739,-104.985;Las Vegas,36.175,-115.137;Los Angeles,34.052,-118.244;São Francisco,37.775,-122.419;Vancouver,49.25,-123.119`
  .split(";").map((x) => { const [name, lat, lon] = x.split(","), c = CITIES.find((c) => c.name === name); return { name, lat: c?.lat ?? +lat, lon: c?.lon ?? +lon, city: c }; });
const find = (name) => { const c = CITIES.find((c) => c.name === name); if (c) return { name, lat: c.lat, lon: c.lon, city: c }; const w = WORLD.find((x) => x.name === name); if (!w) throw new Error(`cidade fora da lista: ${name}`); return w; };
const list = (items) => [...items].sort((a, b) => a.v - b.v).map((x) => `${x.label} ${x.v}`).join(", ");
const items = (d, date) => outlook.perModelDay(d, date, all, { aiTag: "IA" }).filter((m) => m.tmax != null).map((m) => ({ label: m.label, v: format.whole(m.tmax) }));

if (task === "virada") {
  const eve = virada.eveOf(new Date()), spots = virada.ALL_SPOTS;
  const d = await fresh(`/v1/forecast/many?days=${Math.min(16, eve.days + 3)}&points=${encodeURIComponent(spots.map((s) => `${s.lat},${s.lon}`).join(";"))}`); // a mesma consulta da página
  const at = new Date(Date.parse(d.at) - 3 * 3600000), when = `${at.getUTCDate()}/${at.getUTCMonth() + 1} às ${at.getUTCHours()}h`;
  const row = (id, hours) => {
    const i = spots.findIndex((s) => s.id === id), s = spots[i], n = virada.eveForecast(d.places[i].times, d.places[i].models, eve).night;
    return { ...(hours && { h: virada.midnightInBrasilia(s.utc ?? -3).replace("à meia-noite", "0h").replace(/^às? /, "") }), name: s.name, sky: n.sky, a: virada.answerOf(n), t: format.whole(n.temp), votes: `${n.yes}/${n.of}` };
  };
  const GROUPS = [
    ["mundo", "PELO MUNDO", "sydney toquio-japao dubai cidade-do-cabo-africa-do-sul paris-franca londres-reino-unido rio-de-janeiro-rj nova-york los-angeles", true],
    ["brasil", "BRASIL", "rio-de-janeiro-rj sao-paulo-sp belo-horizonte-mg brasilia-df salvador-ba recife-pe fortaleza-ce manaus-am florianopolis-sc"],
    ["litoral-sp", "LITORAL DE SP", "ubatuba-sp ilhabela-sp sao-sebastiao-sp bertioga-sp guaruja-sp santos-sp sao-vicente-sp praia-grande-sp itanhaem-sp"],
  ];
  const line = (g) => `{"id":${JSON.stringify(g.id)},"kicker":${JSON.stringify(g.kicker)},"when":${JSON.stringify(g.when)},"rows":[\n${g.rows.map((r) => JSON.stringify(r)).join(",\n")}]}`;
  console.log(`[${GROUPS.map(([id, where, ids, hours]) => line({ id, kicker: `RÉVEILLON ${eve.year} · ${where}`, when, rows: ids.split(" ").map((x) => row(x, hours)) })).join(",\n")}]`);
} else if (task === "placar") {
  const [date, names] = args;
  for (const p of names.split(";").map((n) => find(n.trim()))) {
    const d = await get(`/v1/forecast/compare?lat=${p.lat}&lon=${p.lon}&mode=consensus&days=15`), br = p.city?.cc === "BR" && p.city;
    const inmet = br ? await get(`/v1/inmet?name=${encodeURIComponent(p.name)}&admin1=${encodeURIComponent(br.admin1)}&country=BR&id=${br.gid}`).catch(() => null) : null;
    const extra = inmet?.days?.length ? [{ group: "inmet", days: Object.fromEntries(inmet.days.map((x) => [x.date, { tmax: x.tmax, tmin: x.tmin }])) }] : [];
    const day = consensus.dailySummary(d.times, d.models, "consensus", all, extra).find((x) => x.date === date), its = items(d, date), own = inmet?.days?.find((x) => x.date === date)?.tmax;
    if (own != null) its.push({ label: "INMET", v: format.whole(own) });
    if (!day || !its.length) { console.log(`${p.name}: sem previsão para ${date}`); continue; }
    const c = outlook.cluster(its), inside = its.length - c.above.length - c.below.length;
    console.log(`${p.name}, máxima de ${date}\n  ${list(its)}\n  combinada: ${format.whole(day.tmax.value)}${outlook.isUncertain(day) ? " (incerto)" : ""} · ${inside} de ${its.length} entre ${c.lo} e ${c.hi} · mais quente: ${c.above.map((x) => x.label).join(", ") || "-"} · mais frio: ${c.below.map((x) => x.label).join(", ") || "-"}`);
  }
} else if (task === "diferencas") {
  const d = await fresh(`/v1/forecast/many?days=4&points=${encodeURIComponent(WORLD.map((p) => `${p.lat},${p.lon}`).join(";"))}`);
  const rows = WORLD.flatMap((p, i) => {
    const { times, models } = d.places[i], its = items({ times, models: models.map((m) => ({ ...m, institute: m.group, kind: m.id.includes("aifs") ? "ai" : "nwp" })) }, args[0] ?? times[8].slice(0, 10));
    return its.length > 4 ? [{ gap: Math.max(...its.map((x) => x.v)) - Math.min(...its.map((x) => x.v)), text: `${p.name}: ${list(its)}` }] : [];
  });
  for (const r of rows.sort((a, b) => b.gap - a.gap).slice(0, 25)) console.log(`${String(r.gap).padStart(2)}° ${r.text}`);
} else if (task === "regioes") {
  // O dia nas principais cidades de cada estado, com as mesmas contas das páginas de cidade: máxima e mínima do dia
  // inteiro (com o INMET) e, para a chuva e o céu, só os períodos que ainda não passaram.
  const regions = JSON.parse(readFileSync(new URL("./regioes.json", import.meta.url), "utf8"));
  const flat = regions.flatMap((r) => r.states.flatMap((s) => s.cities.map((c) => {
    const own = Array.isArray(c) ? null : CITIES.find((x) => x.name === c && x.uf === s.uf);
    if (!own && !Array.isArray(c)) throw new Error(`cidade fora da lista: ${c} (${s.uf})`);
    return { name: own?.name ?? c[0], lat: own?.lat ?? c[1], lon: own?.lon ?? c[2], gid: own?.gid ?? c[3], state: s.name };
  })));
  const places = [], lots = []; for (let i = 0; i < flat.length; i += 45) lots.push(flat.slice(i, i + 45));
  let at; for (const lot of lots) { const d = await fresh(`/v1/forecast/many?days=3&points=${encodeURIComponent(lot.map((p) => `${p.lat},${p.lon}`).join(";"))}`); at = at && at < d.at ? at : d.at; places.push(...d.places); }
  const official = Array(flat.length); let next = 0;
  await Promise.all(Array.from({ length: 6 }, async () => { while (next < flat.length) { const i = next++, p = flat[i]; official[i] = await get(`/v1/inmet?name=${encodeURIComponent(p.name)}&admin1=${encodeURIComponent(p.state)}&country=BR&id=${p.gid}`).catch(() => null); } }));
  const today = new Date(Date.now() - 3 * 3600000).toISOString().slice(0, 10), date = /^\d{4}-/.test(args[0] ?? "") ? args[0] : today, WORDS = { none: "dry", maybe: "maybe", likely: "likely", heavy: "heavy" };
  const city = (p, i) => {
    const { times, models, timezone } = places[i], local = new Date().toLocaleString("sv-SE", { timeZone: timezone }).replace(" ", "T").slice(0, 16);
    const from = date === today ? times.findIndex((t) => t > local) - 1 : times.findIndex((t) => t.startsWith(date)), now_index = Math.max(0, from);
    const x = official[i]?.days?.length ? [{ group: "inmet", days: Object.fromEntries(official[i].days.map((d) => [d.date, { tmax: d.tmax, tmin: d.tmin }])) }] : [];
    const day = consensus.dailySummary(times, models, "consensus", all, x).find((d) => d.date === date);
    const parts = outlook.nextPeriods({ times, models, now_index }, "consensus", all, 4).filter((b) => b.date === date).map((b) => {
      const yes = Math.round((b.rain?.rain_prob ?? 0) * (b.rain?.n_groups ?? 0)), w = outlook.rainWord(b.rain);
      return { key: b.key, sky: b.sky, a: w === "none" && yes ? "slim" : WORDS[w], yes, of: b.rain?.n_groups ?? 0, mm: +(b.rain?.value ?? 0).toFixed(1) };
    });
    return { name: p.name, lat: p.lat, lon: p.lon, max: format.whole(day.tmax.value), min: format.whole(day.tmin.value), n: day.tmax.n_groups, parts };
  };
  let k = 0; const h = new Date(Date.parse(at) - 3 * 3600000);
  console.log(JSON.stringify({ date, when: `${h.getUTCDate()}/${h.getUTCMonth() + 1} às ${h.getUTCHours()}h`, regions: regions.map((r) => ({ ...r, states: r.states.map((s) => ({ ...s, cities: s.cities.map(() => city(flat[k], k++)) })) })) }));
} else {
  console.error("use: virada | placar <data> <cidades> | diferencas [data] | regioes [data]");
  process.exit(1);
}
