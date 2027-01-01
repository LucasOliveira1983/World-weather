// Regras que a tela promete ao público: palavra, ícone e frase dizem a mesma coisa; hoje só conta o que falta do dia;
// o "Agora" acompanha o sol. Rodar com: npm test
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./lib.mjs";

const [o, f, c, { dict }] = await Promise.all([load("outlook"), load("format"), load("consensus"), load("i18n")]);

test("o ícone de Agora acompanha o sol do lugar", () => {
  const at = (lat, lon, iso) => o.isNight(lat, lon, new Date(iso));
  assert.equal(at(-23.96, -46.33, "2026-12-29T21:30Z"), false); // Santos, 18h30: ainda há sol
  assert.equal(at(-23.96, -46.33, "2026-12-29T22:20Z"), true);  // 19h20: noite
  assert.equal(at(59.33, 18.07, "2026-12-29T14:30Z"), true);    // Estocolmo, 15h30 em dezembro
  assert.equal(at(59.33, 18.07, "2026-06-21T19:30Z"), false);   // e 21h30 em junho
});

test("palavra e ícone de chuva usam o mesmo limite", () => {
  const rain = (k) => c.consolidate([..."abcdefg"].map((g, i) => ({ group: g, v: i < k ? 2 : 0 })), "consensus", "rain", 1);
  for (const [k, word, sky] of [[0, "none", "partly"], [1, "slim", "partly"], [2, "maybe", "showers"], [3, "maybe", "showers"], [4, "likely", "rain"], [7, "likely", "rain"]]) {
    assert.equal(o.rainWord(rain(k)), word, `${k} de 7`);
    assert.equal(o.skyOf({ rain: rain(k) }), sky, `${k} de 7`);
  }
});

test("a partir de quantos mm conta como chuva: mais no calor do que no frio", () => {
  const limits = (t) => [3, 6, 24].map((h) => +c.rainLimit(h, t).toFixed(3));
  assert.deepEqual(limits(5), [0.2, 0.5, 1]);
  assert.deepEqual(limits(30), [1, 2, 2]);
  assert.deepEqual(limits(21), [0.6, 1.25, 1.5]);   // no meio do caminho entre 18 e 24 °C
  assert.deepEqual(limits(undefined), limits(0));   // sem temperatura, vale o do frio
});

test("garoa em lugar quente é pouca chance; em lugar frio, é chuva", () => {
  const times = Array.from({ length: 8 }, (_, i) => `2027-01-02T${String(i * 3).padStart(2, "0")}:00`), on = () => true;
  const at = (temp, mm) => ({ times, now_index: 4, step_hours: 3, location: {}, models: [..."abcdefg"].map((g) => ({ id: g, group: g, institute: g, name: g, kind: "nwp",
    values: { temp: times.map(() => temp), rain: times.map((_, i) => (i === 4 ? mm : 0)), wind: times.map(() => 5), cloud: times.map(() => 40), snow: times.map(() => 0) } })) });
  const word = (d) => o.rainWord(o.nextPeriods(d, "consensus", on)[0].rain), day = (d) => o.rainWord(c.dailySummary(times, d.models, "consensus", on)[0].rain);
  for (const [temp, mm, w] of [[30, 1.5, "slim"], [30, 2, "likely"], [8, 0.4, "none"], [8, 1.5, "likely"]]) {
    assert.equal(word(at(temp, mm)), w, `${mm} mm com ${temp} °C, à tarde`);
    assert.equal(day(at(temp, mm)), w, `${mm} mm com ${temp} °C, no dia`);   // o dia e o período dizem a mesma coisa
  }
  const hot = at(30, 1.5), days = c.dailySummary(times, hot.models, "consensus", on);
  assert.equal(c.rainChance(days[0].rain), 0.1);
  assert.match(o.headline(days, o.nextPeriods(hot, "consensus", on), dict.pt, "pt"), /Pouca chance de chuva nas próximas horas/);
});

test("à noite, a linha de hoje não promete a chuva da manhã", () => {
  const times = ["29", "30"].flatMap((d) => Array.from({ length: 8 }, (_, i) => `2026-12-${d}T${String(i * 3).padStart(2, "0")}:00`));
  const models = [..."abcde"].map((g) => ({ id: g, group: g, institute: g, name: g, kind: "nwp",
    values: { temp: times.map(() => 25), rain: times.map((_, i) => (i === 2 ? 6 : 0)), wind: times.map(() => 5), cloud: times.map(() => 10), snow: times.map(() => 0) } }));
  const data = { times, now_index: 7, step_hours: 3, models, location: {} }, on = () => true;
  const days = c.dailySummary(times, models, "consensus", on), rest = o.withRestOfToday(days, data, "consensus", on);
  assert.equal(o.rainWord(days[0].rain), "likely");
  assert.equal(o.rainWord(rest[0].rain), "none");
  assert.equal(rest[0].tmax.value, days[0].tmax.value);
  assert.match(o.headline(rest, o.nextPeriods(data, "consensus", on), dict.pt, "pt"), /Sem chuva nas próximas horas/);
});

test("a frase do placar conta os mesmos números que os cartões mostram", () => {
  const items = (xs) => xs.map((v, i) => ({ label: String(i), v: f.whole(v) }));
  const c1 = o.cluster(items([30.6, 32.1, 28.2, 32.2, 28.8, 30.5, 34.9, 36.7, 38])); // Santos, 30/12/2026
  assert.deepEqual([c1.lo, c1.hi, c1.above.length, c1.below.length], [31, 32, 3, 2]);
  const c2 = o.cluster(items([29.4, 31, 31.2, 30.7, 31.4]));                         // 29° está a 2° de 31°
  assert.deepEqual([c2.lo, c2.hi, c2.above.length, c2.below.length], [31, 31, 0, 1]);
  assert.equal(f.whole(-2.5), -3); // o mesmo que a tela escreve
  assert.equal(f.deg(-2.5, "pt"), "−3°");
  assert.ok(Object.is(f.whole(-0.3), 0));
});
