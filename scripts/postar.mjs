// Posta os vídeos do dia no Instagram e no YouTube, pelo Buffer (plano grátis: 3 contas e 10 posts na fila de cada uma).
//
//   node scripts/postar.mjs <pasta>              programa na fila o que ainda falta do videos.json da pasta
//   node scripts/postar.mjs <pasta> --simular    só mostra o que faria
//
// A chave fica em BUFFER_API_KEY, nos segredos do GitHub: sem ela, não faz nada. Pode rodar de novo à vontade: antes de
// postar, lê no Buffer o que já foi, e só completa o que falta.
// API: https://developers.buffer.com (até 1.000 pedidos por conta a cada 30 dias; cada noite gasta uns 20).
import { readFileSync } from "node:fs";
import { join } from "node:path";

const API = process.env.BUFFER_API ?? "https://api.buffer.com", UPLOADS = process.env.BUFFER_UPLOADS ?? "https://uploads.buffer.com/uploads";
const KEY = process.env.BUFFER_API_KEY, [pasta, ...opcoes] = process.argv.slice(2), simular = opcoes.includes("--simular");
// Só estas duas contas. O Lucas tem outros canais na mesma conta Google: o do YouTube é conferido pelo código do canal.
const CONTAS = {
  instagram: { rede: "Instagram", nossa: (c) => c.name?.replace(/^@/, "").toLowerCase() === "worldweatherbrasil" },
  youtube: { rede: "YouTube", nossa: (c) => c.serviceId === "UCUKNN_1dTlph6r07YxJFcFg" },
};
// Dias que já foram postados à mão em cada rede: neles, o robô não repete.
const A_MAO = JSON.parse(process.env.POSTADOS_A_MAO ?? readFileSync(new URL("./postados_a_mao.json", import.meta.url), "utf8"));
// Primeiro as regiões que mais andaram. Um por hora: em 31/12, de cada leva postada junto o YouTube só entregou parte
// (Nordeste: 26 visualizações no meio da leva, 431 em sete horas quando saiu sozinho).
const ORDEM = ["sul", "sudeste", "nordeste", "centro-oeste", "norte"], PASSO = Number(process.env.POSTAR_PASSO ?? 60), ESPERA = 10;
const pausa = (s) => new Promise((r) => setTimeout(r, s * 1000 * Number(process.env.POSTAR_RITMO ?? 1)));

async function pedir(url, init) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, init).catch((e) => ({ ok: false, status: 0, text: async () => String(e.cause ?? e) }));
    if (r.ok) return r.json();
    const erro = `${r.status} ${(await r.text()).slice(0, 300)}`;
    if (i === 3 || (r.status && r.status < 500 && r.status !== 429)) throw new Error(erro);
    await pausa(15 * 2 ** i); // rede fora do ar ou limite de pedidos: espera e tenta de novo
  }
}
async function gql(query, variables) {
  const d = await pedir(API, { method: "POST", headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ query, variables }) });
  if (d.errors?.length) throw new Error(d.errors.map((e) => e.message).join("; ").slice(0, 300));
  return d.data;
}
const b64 = (s) => Buffer.from(s).toString("base64");
async function enviar(arquivo, organizationId) {
  const bytes = readFileSync(join(pasta, arquivo));
  const a = await pedir(UPLOADS, { method: "POST", body: bytes, headers: { Authorization: `Bearer ${KEY}`, "Tus-Resumable": "1.0.0", "Content-Type": "application/offset+octet-stream", "Upload-Length": String(bytes.length), "Upload-Metadata": `filename ${b64(arquivo)},organizationId ${b64(organizationId)}` } });
  if (a.status !== "ready") throw new Error(`o Buffer não deixou o vídeo pronto: ${a.status}`);
  return a.id;
}

export function plano(videos, agora = new Date(), passo = PASSO) {
  const v = [...videos].sort((a, b) => ORDEM.indexOf(a.id) - ORDEM.indexOf(b.id));
  const t0 = Math.ceil((agora.getTime() / 60000 + ESPERA) / 5) * 5 * 60000; // de 5 em 5 minutos, a partir de daqui a pouco
  return v.map((x, i) => ({ ...x, quando: new Date(t0 + i * passo * 60000) }));
}

async function principal() {
  const d = JSON.parse(readFileSync(join(pasta, "videos.json"), "utf8")), fila = plano(d.videos);
  if (simular) return fila.forEach((v) => console.log(v.quando.toISOString(), v.id, "·", v.title));
  if (!KEY) return console.log("Sem BUFFER_API_KEY nos segredos do GitHub: nada foi postado.");
  const { account } = await gql("{ account { organizations { id name } } }"), org = account.organizations[0].id;
  const { channels } = await gql("query($i: ChannelsInput!) { channels(input: $i) { id name service serviceId type isDisconnected isLocked isQueuePaused } }", { i: { organizationId: org } });
  const contas = Object.entries(CONTAS).map(([service, c]) => ({ service, rede: c.rede, canal: channels.find((x) => x.service === service && c.nossa(x)) }));
  const problemas = [], ativas = contas.filter(({ service, rede, canal }) => {
    if (A_MAO[service]?.includes(d.date)) { console.log(`${rede}: a previsão de ${d.date} já foi postada à mão`); return false; }
    const p = !canal ? "não está ligado no Buffer" : canal.isDisconnected ? "perdeu a conexão: entre no Buffer e reconecte" : canal.isLocked ? "está bloqueado no Buffer"
      : canal.service === "instagram" && canal.type === "profile" ? "é conta pessoal: mude para profissional para postar sozinho" : null;
    if (p) problemas.push(`${rede} ${p}`);
    return !p;
  });
  if (ativas.length) {
    const desde = new Date(Date.now() - 3 * 86400000).toISOString();
    const { posts } = await gql("query($i: PostsInput!) { posts(input: $i, first: 100) { edges { node { channelId status text } } } }", { i: { organizationId: org, filter: { channelIds: ativas.map((c) => c.canal.id), startDate: desde } } });
    const feitos = (posts.edges ?? []).map((e) => e.node).filter((p) => p.status !== "error" && p.status !== "draft");
    const ja = (canal, v) => feitos.some((p) => p.channelId === canal.id && v.chaves.some((k) => p.text?.startsWith(k)));
    for (const v of fila) {
      const faltam = ativas.filter((c) => !ja(c.canal, v));
      if (!faltam.length) { console.log(`${v.id}: já estava postado`); continue; }
      let video;
      try { video = await enviar(v.file, org); } catch (e) { problemas.push(`${v.id}: o vídeo não subiu (${e.message})`); continue; }
      for (const { service, rede, canal } of faltam) {
        const input = {
          channelId: canal.id, schedulingType: "automatic", mode: "customScheduled", dueAt: v.quando.toISOString(), assets: [{ video: { id: video } }], text: service === "youtube" ? v.youtube : v.caption,
          metadata: service === "youtube" ? { youtube: { type: "short", title: v.title, categoryId: "25", privacy: "public", madeForKids: false } } : { instagram: { type: "reel", shouldShareToFeed: true } },
        };
        try {
          const { createPost: r } = await gql("mutation($i: CreatePostInput!) { createPost(input: $i) { __typename ... on PostActionSuccess { post { id } } ... on MutationError { message } } }", { i: input });
          if (!r.post) throw new Error(r.message ?? r.__typename);
          console.log(`${v.id}: ${rede} às ${v.quando.toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" })}`);
        } catch (e) { problemas.push(`${v.id} no ${rede}: ${e.message}`); }
      }
    }
  }
  if (problemas.length) { for (const p of problemas) console.log(`::error::${p}`); process.exitCode = 1; } // o GitHub avisa por e-mail
}
if (process.argv[1]?.endsWith("postar.mjs")) await principal();
