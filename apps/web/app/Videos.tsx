"use client";

// Os vídeos do dia: baixar, copiar a legenda e postar. Uma página de trabalho, para abrir no celular.
import { Check, Clapperboard, Copy, Download, Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import { useTheme } from "./Extras";
import { openPlace } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { useLang } from "@/lib/useLang";
import { videoUrl, type DayVideo, type DayVideos } from "@/lib/videos";

const time = (s: number) => (s < 60 ? `${s} segundos` : `${Math.floor(s / 60)} min ${s % 60 ? `${s % 60} s` : ""}`.trim());

export default function Videos({ data, ready }: { data: DayVideos | null; ready: boolean }) {
  const [lang, t] = useLang();
  const { theme, toggle } = useTheme();
  const [iphone, setIphone] = useState(false);
  useEffect(() => setIphone(/iPhone|iPad/.test(navigator.userAgent)), []);
  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} alt={inAllLangs((l) => (l === "pt" ? "/videos" : pathOf("home", l)))} theme={theme} onTheme={toggle} onPick={(p) => openPlace(p, lang)} active={null} divider />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1240px] px-4 pb-16 outline-none sm:px-5">
        <h1 className="flex items-start gap-2.5 pt-6 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          <Clapperboard size={32} aria-hidden="true" className="mt-1 shrink-0 text-primary" />Vídeos do dia
        </h1>
        {!data?.videos.length ? (
          <p role="alert" className="mt-3 max-w-2xl text-base text-muted">Não conseguimos buscar os vídeos agora. Tente de novo em alguns minutos.</p>
        ) : (
          <>
            <p className="mt-2 text-lg"><b>{data.day}</b> <span className="text-muted">· previsão de {data.when}</span></p>
            {!ready && <p role="status" className="mt-3 flex max-w-2xl items-start gap-2 rounded-lg bg-surface-2 px-4 py-3 text-sm"><Info size={18} aria-hidden="true" className="mt-px shrink-0" />Os vídeos de hoje ainda não saíram: eles ficam prontos perto das 6h. Estes são do dia escrito acima.</p>}
            <p className="mt-2 max-w-2xl text-sm text-muted">Baixe o vídeo, copie a legenda e cole ao postar no Instagram, no YouTube ou no WhatsApp.
              {iphone && " No iPhone o vídeo vai para o app Arquivos: abra, toque em Compartilhar e em Salvar vídeo. Assim ele aparece no Instagram."}</p>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.videos.map((v) => <Card key={v.id} v={v} />)}
            </ul>
          </>
        )}
      </main>
      <SiteFooter t={t} lang={lang} />
    </div>
  );
}

function Card({ v }: { v: DayVideo }) {
  return (
    <li className="flex gap-4 rounded-xl border border-line bg-surface p-3 shadow-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={videoUrl(v.poster)} alt="" width={108} height={192} className="h-48 w-[108px] shrink-0 rounded-lg bg-surface-2 object-cover" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div>
          <h2 className="font-display text-xl font-extrabold leading-tight">{v.name}</h2>
          <p className="text-sm text-muted">{time(v.seconds)} · {v.mb} MB</p>
        </div>
        <a href={videoUrl(v.file)} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover"><Download size={17} aria-hidden="true" />Baixar vídeo</a>
        <CopyButton text={v.caption} label="Copiar legenda" done="Legenda copiada" />
        <details className="text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">Ver textos</summary>
          <p className="mb-3 whitespace-pre-line break-words">{v.caption}</p>
          <p className="mb-1 font-semibold">Título para o YouTube</p>
          <p className="mb-2">{v.title}</p>
          <CopyButton text={v.title} label="Copiar título" done="Título copiado" />
        </details>
      </div>
    </li>
  );
}

function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [state, setState] = useState<"idle" | "ok" | "fail">("idle"), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    let ok = true;
    try { await navigator.clipboard.writeText(text); } catch { ok = false; }
    setState(ok ? "ok" : "fail"); clearTimeout(timer.current); timer.current = setTimeout(() => setState("idle"), 2500);
  }
  return (
    <button type="button" onClick={copy} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-surface px-3 text-sm font-semibold hover:bg-surface-2">
      {state === "ok" ? <Check size={17} aria-hidden="true" className="text-success" /> : <Copy size={17} aria-hidden="true" />}
      <span aria-live="polite">{state === "ok" ? done : state === "fail" ? "Abra “Ver textos” e copie de lá" : label}</span>
    </button>
  );
}
