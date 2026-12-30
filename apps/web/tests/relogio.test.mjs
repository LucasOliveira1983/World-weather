// O "agora" e o "hoje" da previsão valem no momento em que a pessoa abre a página, mesmo que a resposta tenha alguns minutos.
import assert from "node:assert/strict";
import test from "node:test";
import { load } from "./lib.mjs";

const c = await load("clock");
const times = ["2026-12-29", "2026-12-30", "2026-12-31"].flatMap((d) => Array.from({ length: 8 }, (_, i) => `${d}T${String(i * 3).padStart(2, "0")}:00`));
const data = { location: { timezone: "America/Sao_Paulo" }, times, now_index: 7, step_hours: 3,
  models: [{ id: "gfs_seamless", values: { temp: times.map((_, i) => i), rain: times.map(() => 0) } }], consolidated: { temp: times.map((_, i) => ({ value: i })) } };

test("a hora é a do lugar, não a do aparelho", () => {
  const at = new Date("2026-12-30T03:10:00Z");
  assert.equal(c.localTime("America/Sao_Paulo", at), "2026-12-30T00:10");
  assert.equal(c.localTime("Asia/Tokyo", at), "2026-12-30T12:10");
  assert.equal(c.localTime("lugar/nenhum", at), "2026-12-30T03:10"); // fuso desconhecido: UTC, como na API
});

test("uma resposta guardada antes da meia-noite perde o dia que passou", () => {
  const d = c.upToDate(data, new Date("2026-12-30T03:10:00Z"));
  assert.deepEqual([d.times[0], d.times.length, d.now_index], ["2026-12-30T00:00", 16, 0]);
  assert.deepEqual([d.models[0].values.temp[0], d.models[0].values.rain.length, d.consolidated.temp[0].value], [8, 16, 8]); // tudo anda junto
  assert.equal(data.times.length, 24); // a original fica como estava
});

test("o horário de agora anda com o relógio", () => {
  const now = (iso) => c.upToDate(data, new Date(iso)), at = (d) => d.times[d.now_index];
  assert.equal(at(now("2026-12-30T17:59:00Z")), "2026-12-30T12:00"); // 14h59
  assert.equal(at(now("2026-12-30T18:00:00Z")), "2026-12-30T15:00"); // 15h
});

test("resposta velha, sem internet: mostra o que tem e fica no último horário", () => {
  const d = c.upToDate(data, new Date("2027-01-05T12:00:00Z"));
  assert.deepEqual([d.times.length, d.now_index], [24, 23]);
});

test("o mar também acerta a hora; sem mar, nada muda", () => {
  assert.equal(c.seaUpToDate({ available: true, times, now_index: 0, location: { timezone: "America/Sao_Paulo" } }, new Date("2026-12-30T18:00:00Z")).now_index, 13);
  const none = { available: false, reason: "interior" };
  assert.equal(c.seaUpToDate(none, new Date()), none);
});
