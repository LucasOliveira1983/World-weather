// O site em cinco idiomas: nenhum texto faltando ou esquecido em português, plurais, datas e números de cada língua,
// endereços sem repetição e o mesmo lugar reconhecido em qualquer idioma. Rodar com: npm test
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import test from "node:test";
import { load, root } from "./lib.mjs";

const [{ dict }, { LANGS, MY_LOCATION }, f, cities, routes, place, { say, listOf, scoreLine, whenDay }] = await Promise.all(["i18n", "lang", "format", "cities", "routes", "place", "say"].map(load));
const { CITIES, cityByAnySlug, cityForPlace, cityHref, cityLabel, cityName, citySlug, placeOf } = cities;

/** Todos os textos de um idioma, com o caminho de cada um. */
const flat = (x, at = "") => (typeof x === "string" ? [[at, x]] : typeof x === "object" ? Object.entries(x).flatMap(([k, v]) => flat(v, at ? `${at}.${k}` : k)) : []);
const texts = Object.fromEntries(LANGS.map((l) => [l, new Map(flat(dict[l]))]));

test("os cinco idiomas têm exatamente os mesmos textos, nenhum vazio", () => {
  for (const l of LANGS) {
    assert.deepEqual([...texts[l].keys()].sort(), [...texts.pt.keys()].sort(), l);
    for (const [k, v] of texts[l]) assert.ok(v.trim() || /^(h1\.|gap)/.test(k), `${l}: ${k} está vazio`);
  }
});

test("as frases usam os mesmos {valores} em todos os idiomas", () => {
  const values = (v) => [...new Set([...v.matchAll(/\{([^{}|@]+)/g)].map((m) => m[1]))].sort().join();
  for (const l of LANGS) for (const [k, v] of texts[l]) {
    if (!/^s\.whenDay|^s\.at\./.test(k)) assert.equal(values(v), values(texts.pt.get(k)), `${l}: ${k}`);
    assert.doesNotMatch(v.replace(/\{[^{}|@]+(@(à|de)|\|[^{}|]*\|[^{}|]*)?\}/g, "").replace(/\[[^[\]]*\]/g, ""), /[{}[\]]/, `${l}: ${k} tem chave ou colchete solto`);
  }
});

test("nada ficou em português nos outros idiomas", () => {
  // palavras curtas coincidem de verdade entre as línguas ("Mapa", "Modelo"); frase igual é esquecimento, menos estas do espanhol
  const twins = ["es chartTitle.temp", "es s.viewEach", "es sum.more.1", "es foot.institutes"], words = (v) => v.replace(/\{[^}]*\}|[\d\W]/g, "").length;
  const left = LANGS.slice(1).flatMap((l) => [...texts[l]].filter(([k, v]) => words(v) > 12 && v === texts.pt.get(k)).map(([k]) => `${l} ${k}`));
  assert.deepEqual(left, twins);
  for (const [k, v] of texts.zh) if (words(v) > 12 && !/warn\.2|institutes/.test(k)) assert.match(v, /[\u4e00-\u9fff]/, `zh: ${k}`);
  for (const l of ["en", "es", "fr"]) for (const [k, v] of texts[l]) assert.doesNotMatch(v, /[\u4e00-\u9fff]|ã|õ|\bvocê\b|\bprevisão\b/i, `${l}: ${k}`);
});

test("pontuação de cada língua", () => {
  for (const [k, v] of texts.fr) assert.doesNotMatch(v, / [:;?!»]|« /, `fr: ${k} precisa de espaço que não quebra`);
  for (const [k, v] of texts.zh) assert.doesNotMatch(v, /[\u4e00-\u9fff][,;:?!](?!\/)/, `zh: ${k} usa pontuação latina`);
  for (const [k, v] of texts.es) if (v.includes("?")) assert.match(v, /¿/, `es: ${k}`);
});

test("singular, plural e listas", () => {
  assert.equal(scoreLine(dict.pt, 1, 9, "31", "32"), "1 de 9 previsões fica entre 31° e 32°.");
  assert.equal(scoreLine(dict.es, 1, 9, "31", "32"), "1 de 9 pronósticos está entre 31° y 32°.");
  assert.equal(scoreLine(dict.es, 9, 9, "31", "31"), "Los 9 pronósticos están en 31°.");
  assert.equal(scoreLine(dict.fr, 1, 9, "31", "32"), "1 prévision sur 9 est entre 31° et 32°.");
  assert.equal(scoreLine(dict.fr, 4, 9, "31", "31"), "4 prévisions sur 9 sont à 31°.");
  assert.equal(scoreLine(dict.zh, 4, 9, "31", "32"), "9 份预报中有 4 份在 31° 到 32° 之间。");
  assert.equal(scoreLine(dict.zh, 9, 9, "31", "31"), "9 份预报都是 31°。");
  assert.deepEqual([0, 1, 2].map((n) => say(dict.fr, dict.fr.mapListTitle, { n })), ["0 ville dans cette zone", "1 ville dans cette zone", "2 villes dans cette zone"]);
  assert.deepEqual([0, 1, 2].map((n) => say(dict.es, dict.es.mapListTitle, { n })), ["0 ciudades en esta área", "1 ciudad en esta área", "2 ciudades en esta área"]);
  assert.equal(listOf(dict.es, ["hoy", "mañana", whenDay(dict.es, 2, "jueves")]), "hoy, mañana y el jueves");
  assert.equal(listOf(dict.zh, ["今天", "明天", "周四"]), "今天、明天和周四");
});

test("trecho opcional some quando falta o valor, e valor esquecido aparece", () => {
  const waves = (l, v) => say(dict[l], dict[l].s.seaWaves, v);
  assert.equal(waves("pt", { h: "1,2", from: "do sul", per: "7" }), "Ondas de 1,2\u00a0m, vindas do sul, a cada 7\u00a0s.");
  assert.equal(waves("fr", { h: "1,2", from: null, per: null }), "Vagues de 1,2\u00a0m.");
  assert.equal(waves("zh", { h: "1.2", from: "东南", per: null }), "浪高 1.2\u00a0米，来自东南方向。");
  assert.equal(say(dict.pt, "{x} e {y}", { x: 1 }), "1 e {y}");
});

test("francês junta a preposição ao nome da cidade", () => {
  const near = (place) => say(dict.fr, dict.fr.camsTitle, { place });
  assert.deepEqual(["Le Caire", "Athènes", "São Paulo", "La Havane"].map(near), ["Caméras près du Caire", "Caméras près d’Athènes", "Caméras près de São Paulo", "Caméras près de La Havane"]);
  assert.match(say(dict.fr, dict.fr.camsNoneInCity, { place: "Le Cap" }), /caméra publique au Cap\./);
});

test("números, horas e datas", () => {
  const d = "2026-12-31", at = `${d}T15:00`;
  assert.deepEqual(LANGS.map((l) => f.dayShort(d, l)), ["Qui 31", "Thu 31", "Jue 31", "Jeu 31", "周四 31日"]);
  assert.deepEqual(LANGS.map((l) => f.weekdayLong(d, l)), ["quinta", "Thursday", "jueves", "jeudi", "周四"]);
  assert.deepEqual(LANGS.map((l) => f.hour(at, l)), ["15h", "3 PM", "15\u00a0h", "15\u00a0h", "15:00"]);
  assert.deepEqual(["T00:00", "T12:00"].map((h) => f.hour(d + h, "en")), ["12 AM", "12 PM"]);
  assert.deepEqual(LANGS.map((l) => f.dateText(d, l, "long")), ["quinta-feira, 31/12", "Thursday, December 31", "jueves 31 de diciembre", "jeudi 31 décembre", "12月31日星期四"]);
  assert.deepEqual(LANGS.map((l) => f.num(1.25, l, 1)), ["1,3", "1.3", "1,3", "1,3", "1.3"]);
  assert.deepEqual(LANGS.map((l) => f.pct(0.4, l)), ["40%", "40%", "40\u00a0%", "40\u00a0%", "40%"]);
  for (const l of LANGS) { assert.equal(f.deg(-3.2, l), "−3°"); assert.equal(f.deg(-0.3, l), "0°"); }
  assert.doesNotMatch(f.ago(new Date().toISOString(), "pt"), /este minuto/);
});

test("cidades e países com nome em todos os idiomas", () => {
  const london = CITIES.find((c) => c.capital_id === "london"), santos = citySlug("santos-sp");
  assert.deepEqual(LANGS.map((l) => cityLabel(london, l)), ["Londres (Reino Unido)", "London (United Kingdom)", "Londres (Reino Unido)", "Londres (Royaume-Uni)", "伦敦（英国）"]);
  assert.deepEqual(LANGS.map((l) => cityLabel(santos, l)), ["Santos (SP)", "Santos (Brazil)", "Santos (Brasil)", "Santos (Brésil)", "桑托斯（巴西）"]);
  assert.equal(placeOf(santos, "zh").sub, "Santos · 圣保罗州，巴西");
  for (const c of CITIES) { assert.match(cityName(c, "zh"), /^[\u4e00-\u9fff]+$/, c.slug); assert.ok(f.countryName(c.cc, "fr") !== c.cc, c.cc); }
});

test("cada página tem um endereço por idioma, sem repetição, e os de português não mudaram", () => {
  const all = LANGS.flatMap((l) => [...["home", "mapa", "ao-vivo", "previsao"].map((p) => routes.pathOf(p, l)), ...CITIES.map((c) => cityHref(c, l))]);
  assert.equal(new Set(all).size, all.length);
  for (const u of all) assert.match(u, /^\/[a-z0-9/-]*$/);
  assert.equal(cityHref(citySlug("santos-sp"), "pt"), "/previsao/santos-sp");
  assert.equal(cityHref(citySlug("londres-reino-unido"), "en"), "/en/forecast/london-united-kingdom");
  assert.equal(cityHref(citySlug("cairo-egito"), "fr"), "/fr/previsions/le-caire-egypte");
  assert.equal(citySlug("london-united-kingdom", "zh"), citySlug("londres-reino-unido"));
  assert.equal(cityByAnySlug("londres-royaume-uni"), citySlug("londres-reino-unido"));
  assert.deepEqual(["/", "/mapa", "/en", "/zh/map", "/english"].map(routes.langOfPath), ["pt", "pt", "en", "zh", "pt"]);
});

test("o mesmo lugar é reconhecido em qualquer idioma", async () => {
  const sp = citySlug("sao-paulo-sp"), at = { lat: -23.55, lon: -46.64, country_code: "BR" };
  for (const p of [{ name: "圣保罗" }, { name: "Sao Paulo" }, { name: "qualquer", gid: sp.gid }]) assert.equal(cityForPlace({ ...at, ...p }), sp);
  assert.equal(cityForPlace({ ...at, name: "Osasco" }), undefined);
  assert.equal(cityForPlace({ name: "London", lat: 42.98, lon: -81.25, country_code: "CA" }), undefined); // London, Ontário
  const q = place.placeQuery({ ...at, name: "圣保罗", sub: "圣保罗州，巴西", kind: "city", gid: sp.gid }, "zh");
  const back = place.placeFromUrl(`?${q}&hl=zh`, "fr");
  assert.equal(back.written, "zh");
  assert.deepEqual([(await place.translate(back.place, "fr")).name, (await place.translate(back.place, "fr")).sub], ["São Paulo", "São Paulo, Brésil"]);
  assert.equal(place.placeFromUrl(`?${q}`, "zh").written, null);
  for (const name of Object.values(MY_LOCATION)) assert.equal(place.hasCityName({ name, lat: 0, lon: 0 }), false);
});

test("cada idioma tem arquivo do app e imagem de compartilhar", () => {
  for (const l of LANGS) {
    const m = JSON.parse(readFileSync(path.join(root, "public", l === "pt" ? "manifest.webmanifest" : `manifest.${l}.webmanifest`), "utf8"));
    assert.equal(m.start_url, "/?source=app"); // a página inicial escolhe o idioma guardado
    assert.ok(existsSync(path.join(root, "public", "og", `${l}.png`)));
  }
});

test("os cinco idiomas juntos não vão para o navegador", () => {
  // só páginas do servidor importam `dict`; as telas recebem os textos do idioma delas por useLang()
  const files = ["app", "lib"].flatMap((d) => readdirSync(path.join(root, d), { recursive: true }).map((f) => path.join(d, f))).filter((f) => /\.tsx?$/.test(f));
  const using = files.filter((f) => /^import (?!type)[^\n]*from "(@\/lib|\.)\/i18n"/m.test(readFileSync(path.join(root, f), "utf8"))).sort();
  assert.deepEqual(using, ["app/[lang]/layout.tsx", "app/[lang]/previsao/page.tsx"]);
  for (const f of using) assert.doesNotMatch(readFileSync(path.join(root, f), "utf8"), /"use client"/, f);
});
