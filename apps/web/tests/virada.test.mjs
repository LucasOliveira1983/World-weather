// A página "Vai chover na virada?": qual virada vale agora, quais horas contam e um voto por instituto.
import assert from "node:assert/strict";
import { test } from "node:test";
import { load } from "./lib.mjs";

const v = await load("virada");
const eve = { eve: "2026-12-31", newYear: "2027-01-01", year: 2027, days: 1, started: false };

test("a virada que vale agora, no horário de Brasília", () => {
  const at = (s) => v.eveOf(new Date(s));
  assert.deepEqual(at("2026-12-30T04:00:00Z"), eve);
  assert.equal(at("2027-01-01T02:59:00Z").days, 0);                    // 23h59 do dia 31
  assert.equal(at("2027-01-01T08:59:00Z").eve, "2026-12-31");          // 5h59 do dia 1º: ainda é esta virada
  assert.equal(v.hoursOf(at("2027-01-01T03:30:00Z")), "da meia-noite às 3h");
  assert.deepEqual(at("2027-01-01T09:00:00Z"), { eve: "2027-12-31", newYear: "2028-01-01", year: 2028, days: 364, started: false });
  assert.equal(at("2027-12-17T12:00:00Z").days, v.HORIZON);
});

const times = ["2026-12-31", "2027-01-01"].flatMap((d) => [0, 3, 6, 9, 12, 15, 18, 21].map((h) => `${d}T${String(h).padStart(2, "0")}:00`));
const model = (id, group, rainAt = {}, temp = 26, cloud = 20) => ({ id, group, values: { temp: times.map(() => temp), cloud: times.map(() => cloud), rain: times.map((t) => rainAt[t] ?? 0) } });

test("só conta a chuva das 21h às 3h, e o ECMWF tem um voto só", () => {
  const r = v.eveForecast(times, [
    model("ecmwf_ifs025", "ecmwf", { "2026-12-31T21:00": 4 }), model("ecmwf_aifs025_single", "ecmwf"),   // média 2 mm: vota chuva
    model("gfs_seamless", "noaa", { "2026-12-31T18:00": 9, "2027-01-01T03:00": 9 }),                      // antes das 21h e depois das 3h
    model("icon_seamless", "dwd", { "2026-12-31T21:00": 0.8, "2027-01-01T00:00": 1.2 }),                  // 2 mm somando: chove
    model("jma_seamless", "jma", { "2027-01-01T00:00": 1.6 }),                                            // 1,6 mm, com 26 °C: só garoa
  ], eve);
  assert.deepEqual([r.night.yes, r.night.of], [2, 4]);
  assert.equal(r.night.word, "likely");                                                                   // metade dos institutos
  assert.equal(r.night.temp, 26);
  assert.equal(r.night.each.find((x) => x.group === "ecmwf").mm, 2);
  assert.equal(r.day.max, 26);
});

test("sem as horas da virada ou sem dados, não inventa", () => {
  assert.equal(v.eveForecast(times.slice(0, 8), [model("gfs_seamless", "noaa")], eve), null);          // sem a meia-noite
  const first = model("gfs_seamless", "noaa", { "2027-01-01T00:00": 1.2 });                             // já é dia 1º: a série começa à meia-noite
  const late = { ...first, values: Object.fromEntries(Object.entries(first.values).map(([k, xs]) => [k, xs.slice(8)])) };
  assert.deepEqual(((r) => [r.night.yes, r.night.of, r.night.temp])(v.eveForecast(times.slice(8), [late], eve)), [1, 1, 26]);
  const empty = { id: "x", group: "x", values: { temp: [], rain: times.map(() => null), cloud: [] } };
  assert.equal(v.eveForecast(times, [empty], eve), null);
});

test("o convite na página inicial só aparece em volta da virada", async () => {
  const { eveIsNear } = await load("eveNear");
  const near = (s) => eveIsNear(new Date(s));
  assert.deepEqual(["2026-12-26T02:00:00Z", "2026-12-26T03:00:00Z", "2027-01-01T05:59:00Z", "2027-01-01T06:00:00Z", "2027-06-10T12:00:00Z"].map(near), [false, true, true, false, false]);
});

test("um voto em sete, ou só garoa, é pouca chance, não \"sem chuva\"", () => {
  const groups = ["noaa", "dwd", "jma", "eccc", "ukmo", "meteofrance", "ecmwf"];
  const night = (mm, temp) => v.eveForecast(times, groups.map((g, i) => model(g, g, { "2026-12-31T21:00": mm[i] ?? 0 }, temp)), eve).night;
  assert.deepEqual([[], [3], [3, 3], [3, 3, 3, 3]].map((mm) => v.answerOf(night(mm, 26))), ["dry", "slim", "maybe", "likely"]);
  const drizzle = [1, 1, 1, 1, 1, 1, 1];
  assert.equal(v.answerOf(night(drizzle, 26)), "slim");                                                   // no calor, 1 mm em todos ainda é garoa
  assert.equal(v.votes(night(drizzle, 26)), "Nenhum dos 7 institutos prevê mais que garoa");
  assert.equal(v.answerOf(night(drizzle, 4)), "likely");                                                  // no frio, é chuva
});

test("a frase dos votos", () => {
  assert.equal(v.votes({ yes: 0, of: 7 }), "Nenhum dos 7 institutos prevê chuva");
  assert.equal(v.votes({ yes: 1, of: 7 }), "1 de 7 institutos prevê chuva");
  assert.equal(v.votes({ yes: 3, of: 7 }), "3 de 7 institutos preveem chuva");
  assert.equal(v.votes({ yes: 7, of: 7 }), "Os 7 institutos preveem chuva");
});

test("as cidades da página: sem repetição e com endereço", () => {
  const ids = v.ALL_SPOTS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.length >= 48 && ids.length <= 60);
  for (const s of v.ALL_SPOTS) assert.ok(s.name && s.href.startsWith("/") && Math.abs(s.lat) <= 90 && Math.abs(s.lon) <= 180, s.id);
  for (const s of v.ALL_SPOTS.filter((s) => s.utc == null)) assert.ok(s.uf && Math.abs(s.lat) < 34 && s.lon < -30, s.id);
});

test("o site é mundial: a página começa pelo mundo, na ordem em que a virada acontece", () => {
  const [world, ...brazil] = v.SPOTS;
  assert.equal(world.title, "Pelo mundo");
  assert.ok(world.spots.every((s, i) => s.utc != null && (!i || s.utc <= world.spots[i - 1].utc)));
  assert.ok(brazil.every((r) => r.spots.every((s) => s.utc == null)));
  assert.deepEqual([11, 9, 0, -2, -3, -5, -8].map(v.midnightInBrasilia), ["às 10h", "às 12h", "às 21h", "às 23h", "à meia-noite", "às 2h", "às 5h"]);
  assert.deepEqual(["2026-12-31T12:59:00Z", "2026-12-31T13:00:00Z"].map((t) => v.alreadyNewYear(11, eve, Date.parse(t))), [false, true]);   // Sydney: 10h de Brasília
  assert.deepEqual(["2027-01-01T04:59:00Z", "2027-01-01T05:00:00Z"].map((t) => v.alreadyNewYear(-5, eve, Date.parse(t))), [false, true]);  // Nova York: 2h
});
