"use client";

import { Camera, Download, Images, Moon, Play, Radio, Star, Sun, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ExtLink, SectionTitle } from "./ui";
import { livecams, webcams, type Compare, type LiveCams, type Place, type Webcams } from "@/lib/api";
import { cityForPlace, localize } from "@/lib/cities";
import { ago, num } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import { rememberLang } from "@/lib/lang";
import { gidIfForeign, hasCityName } from "@/lib/place";
import { say } from "@/lib/say";
import { useLang } from "@/lib/useLang";

const fold = (x: string) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
const WINDY_ADD = "https://webcams-admin.windy.com";

/* ---------- Por que comparar institutos? ---------- */
/** "Por que comparar?": explicação curta com o exemplo de hoje. Fica recolhida no fim da página. */
export function WhyCompare({ t, lang, data, name }: { t: Dict; lang: Lang; data: Compare; name: string }) {
  // Exemplo concreto com os números de hoje: o argumento mais claro é a própria divergência.
  const today = data.times[0]?.slice(0, 10);
  const idx = data.times.flatMap((x, i) => (x.startsWith(today) ? [i] : []));
  const highs = data.models.map((m) => ({ m, v: Math.max(...idx.map((i) => m.values.temp?.[i]).filter((v): v is number => v != null)) }))
    .filter((x) => Number.isFinite(x.v)).sort((a, b) => b.v - a.v);
  const hot = highs[0], cold = highs.at(-1);
  const who = (m: Compare["models"][number]) => `${m.institute}${m.kind === "ai" ? ` (${t.aiTag})` : ""}`;
  return (
    <div className="mt-3 max-w-3xl text-sm">
      <p className="text-base">{t.whyLead}</p>
      {hot && cold && hot.v - cold.v >= 1 && (
        <p className="mt-3 border-l-[3px] border-primary pl-3">
          {say(t, t.whyExample, { place: name, hot: who(hot.m), hotV: `${num(hot.v, lang)}°`, cold: who(cold.m), coldV: `${num(cold.v, lang)}°` })}
        </p>
      )}
      <ol className="mt-4 space-y-3">
        {t.whySteps.map(([h, p]) => <li key={h}><b>{h}</b> <span className="text-muted">{p}</span></li>)}
      </ol>
    </div>
  );
}

/* ---------- Player (vídeo ao vivo ou timelapse) em janela sobre a página ---------- */
export type PlayerItem = { title: string; src: string; page: string; pageLabel: string; credit: string };

export function Player({ t, open, onClose }: { t: Dict; open: PlayerItem; onClose: () => void }) {
  // <dialog> do navegador: prende o foco na janela, fecha com Esc e devolve o foco a quem abriu.
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} aria-label={open.title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) close(); }}
      className="m-auto w-[calc(100%-1.5rem)] max-w-4xl overflow-hidden rounded-xl bg-surface p-0 text-ink backdrop:bg-black/70">
      <div className="flex items-center justify-between gap-3 p-3">
        <p className="min-w-0 truncate font-semibold">{open.title}</p>
        <button type="button" onClick={close} autoFocus className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong px-3 text-sm hover:bg-surface-2"><X size={16} aria-hidden="true" />{t.camsClose}</button>
      </div>
      <iframe src={open.src} title={open.title} className="aspect-video w-full" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      <p className="flex flex-wrap items-center gap-x-3 px-3 py-1.5 text-xs text-muted"><ExtLink href={open.page}>{open.pageLabel}</ExtLink><span className="pb-1.5 sm:pb-0">{open.credit}</span></p>
    </dialog>
  );
}

/* ---------- Câmeras perto do lugar ---------- */
export function WebcamSection({ t, lang, place, name }: { t: Dict; lang: Lang; place: Place; name: string }) {
  const [res, setRes] = useState<Webcams | null>(null);
  const [live, setLive] = useState<LiveCams | null>(null);
  const [open, setOpen] = useState<PlayerItem | null>(null);
  // Só procura transmissões quando o lugar tem nome de cidade (não "Minha localização" nem coordenada).
  // A busca é sempre pelo nome em português: a mesma cidade em cinco idiomas gasta uma busca só.
  const known = cityForPlace(place), city = !hasCityName(place) ? null : known?.name ?? place.name;
  useEffect(() => {
    let on = true;
    setRes(null); setLive(null);
    webcams(place.lat, place.lon, lang).then((r) => on && setRes(r)).catch(() => on && setRes(null));
    if (city) livecams(city, place.country_code, lang, place.lat, place.lon, known ? undefined : gidIfForeign(place, lang)).then((r) => on && setLive(r)).catch(() => {});
    return () => { on = false; };
    // o nome pode ser traduzido depois; o lugar é a coordenada
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place.lat, place.lon, lang, !city]);

  // Há câmera na própria cidade? Transmissões do YouTube só entram com o nome da cidade no título.
  // No Windy, pelo nome da cidade; só quando o Windy não informa, a até 3 km.
  const cams = res?.available ? res.webcams.slice(0, 8) : [];
  const lives = live?.available ? live.cams : [];
  // Grafias da cidade (Londres, London): a API devolve; o Windy costuma usar o nome em inglês.
  const names = new Set([place.name, known?.name, known?.en, ...(live?.names ?? [])].filter((x): x is string => !!x).map(fold));
  const inCity = lives.length > 0 || cams.some((c) => (c.city && c.city !== "unknown" ? names.has(fold(c.city)) : c.distance_km != null && c.distance_km <= 3));
  const region = cams.length > 0 && !inCity;
  const addLink = <ExtLink href={WINDY_ADD} className="text-primary">{t.camsAdd}</ExtLink>;
  // Até 400 px de largura por foto (tamanho original, como pedem os termos do Windy) e três por linha no computador.
  const grid = "grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3";

  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-12 sm:px-5" aria-labelledby="cams">
      <SectionTitle id="cams" Icon={Camera}>{say(t, region ? t.camsTitleRegion : t.camsTitle, { place: name })}</SectionTitle>
      <p className="mt-1 text-sm text-muted">{lives.length ? t.camsHelpLive : t.camsHelp}</p>
      {region && <p className="mt-2 text-sm">{say(t, t.camsNoneInCity, { place: name })}</p>}

      {lives.length > 0 && (
        <>
          <h3 className="mt-5 flex items-center gap-2 text-base font-semibold">
            <Radio size={18} aria-hidden="true" className="text-live-ink" />{t.liveTitle}
          </h3>
          <ul className={`mt-3 ${grid}`}>
            {lives.map((c) => (
              <li key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                <button type="button" className="group relative block w-full text-left" aria-label={`${c.title} — ${t.liveTitle}`}
                  onClick={() => setOpen({ title: c.title, src: c.embed, page: c.url, pageLabel: t.liveOpen, credit: t.liveCredit })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.thumbnail && <img src={c.thumbnail} alt="" loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />}
                  <span className="absolute left-2 top-2 rounded bg-live px-1.5 py-0.5 text-[11px] font-bold tracking-wide text-white">{t.liveBadge}</span>
                  <span className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-black/60 text-white opacity-90 group-hover:opacity-100" aria-hidden="true">
                    <Play size={20} fill="currentColor" aria-hidden="true" />
                  </span>
                </button>
                <div className="flex flex-1 flex-col px-3 pb-1.5 pt-3">
                  <p className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs text-muted">{[c.channel, c.viewers != null ? say(t, t.liveViewers, { n: c.viewers }) : null].filter(Boolean).join(" · ")}</p>
                  <ExtLink href={c.url} className="mt-auto self-start text-xs text-primary">{t.liveOpen}<span className="sr-only">: {c.title}</span></ExtLink>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">{t.liveCredit}</p>
          {(cams.length > 0 || !res) && <h3 className="mt-8 flex items-center gap-2 text-base font-semibold"><Images size={18} aria-hidden="true" className="text-muted" />{t.imagesTitle}</h3>}
        </>
      )}

      {!res && <div className={`mt-3 ${grid}`} aria-hidden="true">{[0, 1, 2].map((i) => <div key={i} className="aspect-video animate-pulse rounded-xl bg-surface-2" />)}</div>}
      {res && !res.available && !lives.length && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
          <p className="text-sm">{t.camsOff}</p>
          <ExtLink href={res.map_url} className="text-sm text-primary">{t.camsMap}</ExtLink>
        </div>
      )}
      {res?.available && res.webcams.length === 0 && !lives.length && (
        <div className="mt-4 rounded-xl border border-line bg-surface p-4 text-sm">
          <p>{t.camsNone}</p>
          <p className="mt-1 flex flex-wrap gap-x-4"><ExtLink href={res.map_url} className="text-primary">{t.camsMap}</ExtLink>{addLink}</p>
        </div>
      )}
      {cams.length > 0 && (
        <>
          <ul className={`mt-3 ${grid}`}>
            {cams.map((c) => (
              <li key={c.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                <button type="button" className="group block w-full text-left" aria-label={`${c.title} — ${t.camsTimelapse}`}
                  onClick={() => c.player ? setOpen({ title: c.title, src: c.player, page: c.page, pageLabel: t.camsOpen, credit: t.camsCredit }) : window.open(c.page, "_blank", "noopener")}>
                  {/* imagem no tamanho original ou menor, como pedem os termos do Windy */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={c.image} alt="" loading="lazy" className="aspect-video w-full bg-surface-2 object-cover transition group-hover:opacity-90" />
                </button>
                <div className="flex flex-1 flex-col px-3 pb-1.5 pt-3">
                  <p className="line-clamp-2 text-sm font-semibold">{c.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {[c.updated && say(t, t.camsUpdated, { ago: ago(c.updated, lang) }), c.distance_km != null && say(t, t.camsKm, { n: num(c.distance_km, lang) })].filter(Boolean).join(" · ")}
                  </p>
                  <ExtLink href={c.page} className="mt-auto self-start text-xs text-primary">{t.camsOpen}<span className="sr-only">: {c.title}</span></ExtLink>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted"><ExtLink href="https://www.windy.com/webcams">{t.camsCredit}</ExtLink>{addLink}</p>
        </>
      )}
      {open && <Player t={t} open={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ---------- Favoritos (guardados no aparelho) ---------- */
const FAV_KEY = "ww-favs";
// Mesmo lugar: a mesma posição, ou o mesmo nome a menos de ~30 km (a busca, o GPS e a página da cidade
// trazem coordenadas um pouco diferentes para "Santos"; sem isto ela seria salva duas vezes).
const same = (a: Place, b: Place) => {
  const d = Math.max(Math.abs(a.lat - b.lat), Math.abs(a.lon - b.lon));
  return d < 1e-3 || (d < 0.3 && fold(a.name) === fold(b.name));
};

export function useFavorites(lang: Lang) {
  const [favs, setFavs] = useState<Place[]>([]);
  useEffect(() => { try { setFavs(JSON.parse(localStorage.getItem(FAV_KEY) ?? "[]")); } catch {} }, []);
  const save = (list: Place[]) => {
    setFavs(list);
    document.documentElement.dataset.favs = list.length ? "on" : "off";
    try { localStorage.setItem(FAV_KEY, JSON.stringify(list)); } catch {}
  };
  return {
    favs: favs.map((f) => localize(f, lang)),
    isFav: (p: Place) => favs.some((f) => same(f, p)),
    toggle: (p: Place) => save(favs.some((f) => same(f, p)) ? favs.filter((f) => !same(f, p)) : [...favs, p].slice(-12)),
    remove: (p: Place) => save(favs.filter((f) => !same(f, p))),
  };
}

export function FavButton({ t, on, onClick }: { t: Dict; on: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`inline-flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm ${on ? "border-star text-star" : "border-line-strong text-ink hover:bg-surface-2"}`}>
      <Star size={17} aria-hidden="true" fill={on ? "currentColor" : "none"} />{on ? t.faved : t.fav}
    </button>
  );
}

export function FavBar({ t, favs, current, onPick, onRemove }: { t: Dict; favs: Place[]; current: Place; onPick: (p: Place) => void; onRemove: (p: Place) => void }) {
  // Enquanto a lista não foi lida do aparelho, o espaço dela já fica guardado (.fav-slot), para a página não pular.
  if (!favs.length) return <div className="fav-slot bg-hero" />;
  return (
    <nav className="border-t border-line bg-hero text-ink" aria-label={t.favTitle}>
      <div className="mx-auto flex max-w-[1240px] items-center gap-2 overflow-x-auto px-4 py-2 sm:px-5">
        <span className="flex shrink-0 items-center gap-1 text-xs text-muted"><Star size={14} aria-hidden="true" fill="currentColor" className="text-star" />{t.favTitle}</span>
        {favs.map((f) => {
          const active = same(f, current);
          return (
            <span key={`${f.lat},${f.lon}`} className={`flex shrink-0 items-center rounded-full border ${active ? "border-primary bg-primary text-on-primary" : "border-line-strong"}`}>
              <button type="button" onClick={() => onPick(f)} className="min-h-10 pl-3.5 pr-1 text-sm" aria-current={active ? "true" : undefined}>{f.name}</button>
              <button type="button" onClick={() => onRemove(f)} aria-label={`${t.favRemove} ${f.name}`} className="grid min-h-10 min-w-10 place-items-center rounded-full hover:bg-black/10"><X size={15} aria-hidden="true" /></button>
            </span>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------- Instalar como aplicativo (PWA) ---------- */
type BIP = Event & { prompt: () => Promise<void> };
type InstallState = { evt: BIP | null; ios: boolean };
// O navegador avisa uma vez só que o site pode ser instalado; o aviso fica guardado aqui para o botão do
// cabeçalho (computador) e o convite no meio da página (celular), que aparecem em momentos diferentes.
let install: InstallState = { evt: null, ios: false };
let started = false;
const listeners = new Set<(s: InstallState) => void>();
const announce = (s: InstallState) => { install = s; listeners.forEach((f) => f(s)); };

function useInstall() {
  const [s, setS] = useState<InstallState>(install);
  const [lang] = useLang();
  useEffect(() => {
    listeners.add(setS); setS(install);
    if (!started) {
      started = true;
      if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
      const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      if (!standalone) {
        const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
        announce({ evt: null, ios });
        window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); announce({ ...install, evt: e as BIP }); });
        window.addEventListener("appinstalled", () => announce({ evt: null, ios: false }));
      }
    }
    return () => { listeners.delete(setS); };
  }, []);
  return { can: !!s.evt || s.ios, ios: s.ios && !s.evt, // o app instalado abre no idioma em que a pessoa instalou
    prompt: async () => { if (!document.cookie.includes("ww-lang=")) rememberLang(lang); await s.evt?.prompt(); announce({ ...install, evt: null }); } };
}

/** Botão no cabeçalho: só no computador. No celular ele tomava uma linha inteira antes da previsão. */
export function InstallApp({ t }: { t: Dict }) {
  const { can, ios, prompt } = useInstall();
  const [help, setHelp] = useState(false);
  if (!can) return null;
  return (
    <div className="relative hidden lg:block">
      <button type="button" onClick={() => (ios ? setHelp((v) => !v) : prompt())}
        className="flex h-11 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-semibold text-on-primary hover:bg-primary-hover">
        <Download size={17} aria-hidden="true" />{t.install}
      </button>
      {help && <p role="status" className="absolute right-0 top-12 z-30 w-64 rounded-lg border border-line bg-surface p-3 text-sm text-ink shadow-xl">{t.installIos}</p>}
    </div>
  );
}

/** Convite no celular e no tablet, depois da previsão: quem já viu a resposta decide se quer o app. Fechado, não volta. */
export function InstallCard({ t }: { t: Dict }) {
  const { can, ios, prompt } = useInstall();
  const [closed, setClosed] = useState(true);
  const [help, setHelp] = useState(false);
  useEffect(() => { try { setClosed(localStorage.getItem("ww-install") === "1"); } catch { setClosed(false); } }, []);
  if (!can || closed) return null;
  const close = () => { setClosed(true); try { localStorage.setItem("ww-install", "1"); } catch {} };
  return (
    <section className="mx-auto max-w-[1240px] px-4 pt-10 sm:px-5 lg:hidden" aria-label={t.install}>
      <div className="flex items-start gap-3 rounded-xl border border-line bg-surface p-4">
        <Download size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-primary" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{t.installTitle}</p>
          <p className="mt-0.5 text-muted">{help ? t.installIos : t.installHelp}</p>
          {!help && (
            <button type="button" onClick={() => (ios ? setHelp(true) : prompt())}
              className="mt-3 min-h-11 rounded-lg bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover">{t.install}</button>
          )}
        </div>
        <button type="button" onClick={close} aria-label={t.installClose} className="-mr-2 -mt-2 grid min-h-11 min-w-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-ink"><X size={18} aria-hidden="true" /></button>
      </div>
    </section>
  );
}

/* ---------- Tema claro / escuro ---------- */
// Claro é o padrão para todo mundo. O escuro só entra quando a pessoa escolhe, e a escolha fica salva no aparelho.
export function useTheme() {
  const [theme, setTheme] = useState("light");
  useEffect(() => { setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light"); }, []);
  // A barra do navegador acompanha o tema do site, não o do sistema.
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0a1c2c" : "#ffffff"); }, [theme]);
  const toggle = () => {
    const t = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = t; setTheme(t);
    try { localStorage.setItem("ww-theme", t); } catch {}
  };
  return { theme, toggle };
}

export function ThemeToggle({ t, theme, onToggle }: { t: Dict; theme: string; onToggle: () => void }) {
  const dark = theme === "dark";
  const label = dark ? t.themeToLight : t.themeToDark;
  return (
    <button type="button" onClick={onToggle} aria-label={label} title={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line-strong text-ink hover:bg-surface-2">
      {dark ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
    </button>
  );
}
