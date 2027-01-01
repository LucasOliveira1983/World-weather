"use client";

// "Vai chover na virada?": a resposta curta para cada cidade e, ao tocar, o que cada instituto prevê das 21h às 3h.
// Só em português: é uma página de Réveillon para quem está no Brasil.
import { CalendarDays, Camera, Check, ChevronDown, Info, Link2, List, PartyPopper, Search as SearchIcon, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Header from "./Header";
import SiteFooter from "./SiteFooter";
import WxIcon from "./WxIcon";
import { useTheme } from "./Extras";
import { compare, type Place } from "@/lib/api";
import { deg, num } from "@/lib/format";
import { cityForPlace, cityHref } from "@/lib/cities";
import { placeFromUrl, placeQuery, subtitle } from "@/lib/place";
import { inAllLangs, pathOf } from "@/lib/routes";
import { SITE_URL, SOCIAL } from "@/lib/site";
import { useLang } from "@/lib/useLang";
import { ALL_SPOTS, SPOTS, alreadyNewYear, answerOf, eveForecast, hoursOf, midnightInBrasilia, votes, type Answer, type CityEve, type Eve } from "@/lib/virada";

const INST: Record<string, { label: string; flag: string }> = {
  ecmwf: { label: "ECMWF", flag: "eu" }, noaa: { label: "NOAA", flag: "us" }, dwd: { label: "DWD", flag: "de" }, meteofrance: { label: "Météo-France", flag: "fr" },
  jma: { label: "JMA", flag: "jp" }, eccc: { label: "ECCC", flag: "ca" }, ukmo: { label: "UK Met Office", flag: "gb" },
};
const WORD: Record<Answer, string> = { dry: "Sem chuva", slim: "Pouca chance", maybe: "Pode chover", likely: "Chuva provável", heavy: "Chuva forte" };
const DAY_WORD = { none: "sem chuva", slim: "pouca chance de chuva", maybe: "pode chover", likely: "chuva provável", heavy: "chuva forte" } as const;
const PAGE = "/reveillon", FULL = `${SITE_URL}${PAGE}`;
const wa = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
const askCity = (name: string, r: CityEve, url: string, eve: Eve) => `Vai chover na virada em ${name}? ${votes(r.night)} ${hoursOf(eve)}. Veja a sua cidade: ${url}`;

export default function Virada({ eve, at, results }: { eve: Eve; at: string | null; results: Record<string, CityEve | null> | null }) {
  const [lang, t] = useLang();
  const { theme, toggle } = useTheme();
  const [copied, setCopied] = useState(false);
  const [picked, setPicked] = useState<{ place: Place; r: CityEve | "wait" | "fail" } | null>(null);
  const top = useRef<HTMLElement>(null);

  // Um lugar da busca (ou do link): se estiver na lista, abre a linha dele; senão, a resposta aparece no topo.
  function choose(p: Place) {
    const near = ALL_SPOTS.find((s) => Math.abs(s.lat - p.lat) < 0.06 && Math.abs(s.lon - p.lon) < 0.06);
    if (near && results?.[near.id]) { setPicked(null); return openRow(near.id); }
    history.replaceState(null, "", `${PAGE}?${placeQuery(p, lang)}`);
    setPicked({ place: p, r: "wait" });
    requestAnimationFrame(() => top.current?.scrollIntoView({ block: "center" }));
    compare(p, "consensus").then((d) => { const r = eveForecast(d.times, d.models, eve); setPicked((cur) => (cur?.place === p ? { place: p, r: r ?? "fail" } : cur)); })
      .catch(() => setPicked((cur) => (cur?.place === p ? { place: p, r: "fail" } : cur)));
  }
  useEffect(() => {
    const url = placeFromUrl(window.location.search, lang);
    if (url) choose(url.place); else if (window.location.hash) openRow(decodeURIComponent(window.location.hash.slice(1)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function copy() {
    try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  }

  const all = results ? ALL_SPOTS.flatMap((s) => (results[s.id] ? [results[s.id]!] : [])) : [];
  const of = Math.max(0, ...all.map((r) => r.night.of));
  const when = at && new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(at)).replace(/, 0?(\d+):/, " às $1h");

  return (
    <div className="min-h-dvh">
      <Header t={t} lang={lang} alt={inAllLangs((l) => (l === "pt" ? PAGE : pathOf("home", l)))} theme={theme} onTheme={toggle} onPick={choose} active={null} divider />
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-[1240px] px-4 pb-16 outline-none sm:px-5">
        <h1 className="flex items-start gap-2.5 pt-6 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
          <PartyPopper size={32} aria-hidden="true" className="mt-1 shrink-0 text-primary" />Vai chover na virada do ano?
        </h1>

        {all.length > 0 ? (
          <>
            <p className="mt-3 max-w-3xl text-lg sm:text-xl">
              {overall(all)}
            </p>
            <p className="mt-1 max-w-3xl text-sm text-muted">O que {of} institutos de meteorologia preveem para a noite de 31 de dezembro, {hoursOf(eve)}. Atualizado em {when} (Brasília).</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
              <button type="button" onClick={() => document.querySelector<HTMLInputElement>("header input")?.focus()}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 font-semibold text-on-primary hover:bg-primary-hover"><SearchIcon size={17} aria-hidden="true" />Buscar a minha cidade</button>
              <a href={wa(`Vai chover na virada? Compare o que ${of} institutos preveem para a sua cidade: ${FULL}`)} target="_blank" rel="noopener"
                className="flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 font-semibold hover:bg-surface-2"><Send size={17} aria-hidden="true" />Enviar no WhatsApp</a>
              <button type="button" onClick={copy} className="flex min-h-11 items-center gap-1.5 text-muted underline decoration-line-strong underline-offset-4 hover:text-ink">
                {copied ? <><Check size={16} aria-hidden="true" className="text-success" />{t.copied}</> : <><Link2 size={16} aria-hidden="true" />{t.share}</>}
              </button>
            </div>
          </>
        ) : results || eve.days <= 14 ? (
          <p role="alert" className="mt-3 max-w-2xl text-base text-muted">Não conseguimos buscar a previsão agora. Tente de novo em alguns minutos ou abra a página da sua cidade.</p>
        ) : (
          <p className="mt-3 max-w-2xl text-base text-muted">A previsão para 31 de dezembro de {eve.year - 1} aparece aqui a partir de 17 de dezembro. Antes disso, nenhum instituto enxerga tão longe.</p>
        )}

        <section ref={top} aria-live="polite" className={picked ? "mt-6 rounded-xl border border-line bg-surface px-4 py-2 shadow-card" : ""}>
          {picked && (typeof picked.r === "string" ? (
            <p className="py-3 text-sm text-muted"><b className="text-ink">{picked.place.name}</b> · {picked.r === "wait" ? t.loading : "Não conseguimos buscar a previsão deste lugar. Tente de novo em instantes."}</p>
          ) : (
            <Row open eve={eve} id="lugar" name={picked.place.name} uf={subtitle(picked.place, lang)} r={picked.r} href={hrefOf(picked.place)} url={`${FULL}?${placeQuery(picked.place, "pt")}`} />
          ))}
        </section>

        {all.length > 0 && (
          <div className="mt-8 grid items-start gap-x-10 gap-y-8 lg:grid-cols-2">
            {[SPOTS.slice(0, 4), SPOTS.slice(4)].map((half, i) => (
              <div key={i} className="space-y-8">
                {half.map(({ title, note, spots }) => (
                  <section key={title} aria-label={title}>
                    <h2 className="font-display text-xl font-extrabold">{title}</h2>
                    {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
                    <div className="mt-2 divide-y divide-line border-y border-line">
                      {spots.map((s) => results![s.id] && <Row key={s.id} eve={eve} id={s.id} name={s.name} uf={s.utc == null ? s.uf : <When utc={s.utc} eve={eve} />} r={results![s.id]!} href={s.href} url={`${FULL}#${s.id}`} />)}
                    </div>
                  </section>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 max-w-3xl space-y-2 text-sm text-muted">
          {all.length > 0 && <p className="flex items-start gap-1.5"><Info size={16} aria-hidden="true" className="mt-0.5 shrink-0" />Conta como chuva a partir de 0,5 mm entre 21h e 3h, no horário de cada cidade (2 mm onde faz calor, porque lá os institutos exageram na garoa). “Chuva provável”: pelo menos metade dos institutos. “Pode chover”: ao menos 1 em cada 4. “Pouca chance”: menos que isso. A temperatura é a da meia-noite. A previsão muda: volte a olhar no dia.</p>}
          <p className="flex flex-wrap gap-x-6">
            <a href={pathOf("previsao", "pt")} className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline underline-offset-4"><List size={16} aria-hidden="true" />{t.byCity}</a>
            <a href={SOCIAL.instagram} target="_blank" rel="me noopener" className="inline-flex min-h-11 items-center gap-1.5 font-medium text-primary underline underline-offset-4"><Camera size={16} aria-hidden="true" />Previsão em vídeo no Instagram</a>
          </p>
        </div>
      </main>
      <SiteFooter t={t} lang={lang} />
    </div>
  );
}

/** "Sem chuva em 20 das 50 cidades. Pouca chance em 8, pode chover em 10 e chuva provável em 12." */
function overall(all: CityEve[]) {
  const n = (w: Answer[]) => all.filter((r) => w.includes(answerOf(r.night))).length;
  const dry = n(["dry"]), rest = [[n(["slim"]), "pouca chance"], [n(["maybe"]), "pode chover"], [n(["likely", "heavy"]), "chuva provável"]].filter(([k]) => k).map(([k, w]) => `${w} em ${k}`);
  const text = rest.length > 1 ? `${rest.slice(0, -1).join(", ")} e ${rest.at(-1)}` : rest[0] ?? "";
  return <><b>{dry === all.length ? `Sem chuva nas ${dry} cidades.` : `Sem chuva em ${dry} das ${all.length} cidades.`}</b>{text && ` ${text[0].toUpperCase()}${text.slice(1)}.`}</>;
}

const hrefOf = (p: Place) => { const c = p.kind === "airport" ? undefined : cityForPlace(p); return c ? cityHref(c, "pt") : `/?${placeQuery(p, "pt")}`; };

/** Abre a linha da cidade e leva a tela até ela (links como /reveillon#santos-sp). */
function openRow(id: string) {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLDetailsElement)) return;
  el.open = true;
  requestAnimationFrame(() => el.scrollIntoView({ block: "center" }));
}

/** Fora do Brasil, no lugar da sigla do estado vai a hora da virada lá. Quem sabe se ela já passou é o relógio do aparelho. */
function When({ utc, eve }: { utc: number; eve: Eve }) {
  const [done, setDone] = useState(false);
  useEffect(() => setDone(alreadyNewYear(utc, eve, Date.now())), [utc, eve]);
  return <>{done ? `já é ${eve.year}` : midnightInBrasilia(utc)}</>;
}

/** Uma cidade: a resposta numa linha; aberta, o voto de cada instituto. É um <details>: funciona até sem JavaScript. */
function Row({ id, name, uf, r, eve, href, url, open = false }: { id: string; name: string; uf: React.ReactNode; r: CityEve; eve: Eve; href: string; url: string; open?: boolean }) {
  const { night, day } = r, answer = answerOf(night), rain = answer !== "dry" && answer !== "slim";
  return (
    <details id={id} open={open || undefined} className="group scroll-mt-4" onToggle={(e) => { if (!open && e.currentTarget.open) history.replaceState(null, "", `${PAGE}#${id}`); }}>
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <WxIcon sky={night.sky} night size={34} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold leading-snug group-hover:underline group-hover:underline-offset-4">{name} <span className="text-sm font-normal text-muted">{uf}</span></span>
          <span className="block text-sm leading-snug text-muted"><b className={rain ? "text-rain" : "text-ink"}>{WORD[answer]}</b> · {night.yes === 0 ? `nenhum dos ${night.of} prevê` : `${night.yes} de ${night.of} ${night.yes === 1 ? "prevê" : "preveem"}`}</span>
        </span>
        <span className="shrink-0 font-display text-xl font-extrabold tabular-nums"><span className="sr-only">À meia-noite, </span>{deg(night.temp, "pt")}</span>
        <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-muted transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="pb-4">
        <p className="text-sm text-muted">Chuva {hoursOf(eve)} em cada instituto:</p>
        <ul className="mt-2 grid grid-cols-2 gap-2 min-[430px]:grid-cols-3 sm:grid-cols-4">
          {night.each.map(({ group, mm }) => {
            const i = INST[group], yes = mm >= night.limit;
            return i && (
              <li key={group} className={`rounded-xl border bg-surface px-3 py-2 ${yes ? "border-rain" : "border-line"}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <p className="flex items-center gap-1.5 text-sm font-semibold leading-tight"><img src={`/flags/${i.flag}.svg`} alt="" width={18} height={13} className="h-[13px] w-[18px] shrink-0 rounded-[2px] object-cover shadow-[0_0_0_0.5px_rgba(0,0,0,0.2)]" />{i.label}</p>
                <p className={`mt-0.5 text-sm ${yes ? "font-bold text-rain" : "text-muted"}`}>{yes ? `${num(mm, "pt", mm < 10 ? 1 : 0)} mm` : mm >= 0.5 ? "só garoa" : "sem chuva"}</p>
              </li>
            );
          })}
        </ul>
        {day && <p className="mt-3 flex items-start gap-1.5 text-sm"><CalendarDays size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" /><span>No dia 1º: máxima de <b>{deg(day.max, "pt")}</b>, {DAY_WORD[day.word]}.</span></p>}
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm">
          <a href={wa(askCity(name, r, url, eve))} target="_blank" rel="noopener" className="flex min-h-11 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 font-semibold hover:bg-surface-2"><Send size={16} aria-hidden="true" />Enviar no WhatsApp</a>
          <a href={href} className="flex min-h-11 items-center font-medium text-primary underline underline-offset-4">Ver previsão completa</a>
        </div>
      </div>
    </details>
  );
}
