// scripts/postar.mjs: posta no Instagram e no YouTube pelo Buffer. Aqui o Buffer é de mentira.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../../../scripts/postar.mjs", import.meta.url)), ORG = "a".repeat(24);
const IG = { id: "1".repeat(24), name: "worldweatherbrasil", service: "instagram", serviceId: "178", type: "business", isDisconnected: false, isLocked: false, isQueuePaused: false };
const YT = { id: "2".repeat(24), name: "World Weather Brasil", service: "youtube", serviceId: "UCUKNN_1dTlph6r07YxJFcFg", type: "channel", isDisconnected: false, isLocked: false, isQueuePaused: false };
const REGIOES = ["norte", "nordeste", "centro-oeste", "sudeste", "sul"];

const pasta = mkdtempSync(join(tmpdir(), "postar-"));
writeFileSync(join(pasta, "videos.json"), JSON.stringify({ date: "2027-01-02", videos: REGIOES.map((id) => ({ id, title: `Título ${id}`, file: `${id}.mp4`, caption: `Previsão do tempo para 2 de janeiro, no ${id}: sol`, youtube: `Previsão do tempo para 2 de janeiro, no ${id}: sol, no perfil`, chaves: [`Previsão do tempo de hoje, 2/1, no ${id}:`, `Previsão do tempo para 2 de janeiro, no ${id}:`] })) }));
for (const id of REGIOES) writeFileSync(join(pasta, `${id}.mp4`), `video do ${id}`);

async function rodar({ channels = [IG, YT], posts = [], key = "chave", falhas = 0, aMao = {} } = {}) {
  const pedidos = { envios: [], posts: [] };
  const servidor = createServer(async (req, res) => {
    const partes = []; for await (const p of req) partes.push(p);
    const corpo = Buffer.concat(partes), json = (x, s = 200) => { res.writeHead(s, { "Content-Type": "application/json" }); res.end(JSON.stringify(x)); };
    if (req.headers.authorization !== "Bearer chave") return json({ message: "sem chave" }, 401);
    if (falhas-- > 0) return json({ message: "fora do ar" }, 503);
    if (req.url === "/uploads") {
      const meta = Object.fromEntries(req.headers["upload-metadata"].split(",").map((x) => x.split(" ")).map(([k, v]) => [k, Buffer.from(v, "base64").toString()]));
      assert.equal(Number(req.headers["upload-length"]), corpo.length); assert.equal(meta.organizationId, ORG);
      pedidos.envios.push(meta.filename); return json({ id: `video-${meta.filename}`, type: "video", status: "ready" }, 201);
    }
    const { query, variables } = JSON.parse(corpo);
    if (query.includes("account")) return json({ data: { account: { organizations: [{ id: ORG, name: "WW" }] } } });
    if (query.includes("channels(")) return json({ data: { channels } });
    if (query.includes("posts(")) return json({ data: { posts: { edges: posts.map((node) => ({ node })) } } });
    pedidos.posts.push(variables.i); json({ data: { createPost: { __typename: "PostActionSuccess", post: { id: "p" + pedidos.posts.length } } } });
  });
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const env = { ...process.env, BUFFER_API: base + "/", BUFFER_UPLOADS: base + "/uploads", BUFFER_API_KEY: key, POSTADOS_A_MAO: JSON.stringify(aMao), POSTAR_RITMO: "0", NO_PROXY: "*", no_proxy: "*" };
  const r = await new Promise((ok) => execFile("node", [SCRIPT, pasta], { env }, (e, out, err) => ok({ codigo: e?.code ?? 0, out, err })));
  servidor.close(); return { ...r, ...pedidos };
}

test("posta os cinco vídeos nas duas redes, espaçados e com o texto de cada uma", async () => {
  const r = await rodar({ falhas: 2 }); // fora do ar duas vezes: insiste
  assert.equal(r.codigo, 0, r.out + r.err);
  assert.equal(r.envios.length, 5); assert.equal(r.posts.length, 10);
  assert.deepEqual(r.posts.filter((p) => p.channelId === IG.id).map((p) => p.assets[0].video.id), ["sul", "sudeste", "nordeste", "centro-oeste", "norte"].map((x) => `video-${x}.mp4`));
  const ig = r.posts.find((p) => p.channelId === IG.id), yt = r.posts.find((p) => p.channelId === YT.id);
  assert.deepEqual(ig.metadata, { instagram: { type: "reel", shouldShareToFeed: true } }); assert.ok(ig.text.endsWith("sol"));
  assert.equal(yt.metadata.youtube.title, "Título sul"); assert.equal(yt.metadata.youtube.privacy, "public"); assert.ok(yt.text.endsWith("no perfil"));
  const horas = r.posts.filter((p) => p.channelId === IG.id).map((p) => Date.parse(p.dueAt));
  assert.ok(horas[0] > Date.now() + 5 * 60000); for (let i = 1; i < 5; i++) assert.equal(horas[i] - horas[i - 1], 60 * 60000);
});

test("não repete o que já foi postado, nem com a outra abertura da legenda", async () => {
  const feito = (c, id, abre) => ({ channelId: c.id, status: "sent", text: `${abre}, no ${id}: qualquer coisa` });
  const tudo = REGIOES.flatMap((id) => [feito(IG, id, "Previsão do tempo de hoje, 2/1"), feito(YT, id, "Previsão do tempo para 2 de janeiro")]);
  const r = await rodar({ posts: tudo }); assert.equal(r.codigo, 0); assert.equal(r.envios.length + r.posts.length, 0);
  const falta = await rodar({ posts: tudo.filter((p) => !(p.channelId === YT.id && p.text.includes("no norte"))) });
  assert.equal(falta.posts.length, 1); assert.equal(falta.posts[0].channelId, YT.id);
  const deuErro = await rodar({ posts: [{ ...tudo[0], status: "error" }, ...tudo.slice(1)] }); assert.equal(deuErro.posts.length, 1);
});

test("nunca posta em outra conta e avisa quando falta ligar ou a conta é pessoal", async () => {
  const outro = await rodar({ channels: [IG, { ...YT, name: "Quiz 013", serviceId: "UCoutro" }] });
  assert.equal(outro.codigo, 1); assert.match(outro.out, /YouTube não está ligado/); assert.ok(outro.posts.every((p) => p.channelId === IG.id)); assert.equal(outro.posts.length, 5);
  const pessoal = await rodar({ channels: [{ ...IG, type: "profile" }, YT] });
  assert.equal(pessoal.codigo, 1); assert.match(pessoal.out, /Instagram é conta pessoal/); assert.equal(pessoal.posts.length, 5);
});

test("dia postado à mão numa rede não se repete nela, e a outra segue", async () => {
  const r = await rodar({ aMao: { youtube: ["2027-01-02"] } }); assert.equal(r.codigo, 0, r.out + r.err);
  assert.equal(r.posts.length, 5); assert.ok(r.posts.every((p) => p.channelId === IG.id)); assert.match(r.out, /YouTube: a previsão de 2027-01-02 já foi postada à mão/);
  const outroDia = await rodar({ aMao: { youtube: ["2027-01-01"] } }); assert.equal(outroDia.posts.length, 10);
});

test("sem a chave, não faz nada", async () => { const r = await rodar({ key: "" }); assert.equal(r.codigo, 0); assert.match(r.out, /nada foi postado/); assert.equal(r.posts.length, 0); });
