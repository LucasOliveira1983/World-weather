// Rodapé do site: marca, navegação, principais cidades, de onde vêm os dados e direitos.
import { ArrowRight, Camera, CloudSun, ExternalLink, List, Map as MapIcon, SquarePlay, Video } from "lucide-react";
import { cityHref, cityName, citySlug } from "@/lib/cities";
import type { Dict, Lang } from "@/lib/i18n";
import { pathOf } from "@/lib/routes";
import { say } from "@/lib/say";
import { SOCIAL } from "@/lib/site";

// Ligações para páginas de cidade (também ajudam o Google a encontrá-las): em cada idioma, as que interessam a quem o fala.
const MAIN: Record<Lang, string[]> = {
  pt: ["sao-paulo-sp", "rio-de-janeiro-rj", "brasilia-df", "salvador-ba", "porto-alegre-rs", "recife-pe", "lisboa-portugal", "londres-reino-unido", "paris-franca", "toquio-japao"],
  en: ["londres-reino-unido", "washington-estados-unidos", "dublin-irlanda", "ottawa-canada", "camberra-australia", "wellington-nova-zelandia", "singapura", "cidade-do-cabo-africa-do-sul", "nova-delhi-india", "rio-de-janeiro-rj"],
  es: ["madri-espanha", "cidade-do-mexico-mexico", "buenos-aires-argentina", "bogota-colombia", "santiago-chile", "lima-peru", "montevideu-uruguai", "quito-equador", "havana-cuba", "rio-de-janeiro-rj"],
  fr: ["paris-franca", "bruxelas-belgica", "berna-suica", "ottawa-canada", "rabat-marrocos", "dakar-senegal", "londres-reino-unido", "madri-espanha", "roma-italia", "rio-de-janeiro-rj"],
  zh: ["pequim-china", "taipe-taiwan", "singapura", "kuala-lumpur-malasia", "toquio-japao", "seul-coreia-do-sul", "bangkok-tailandia", "londres-reino-unido", "paris-franca", "rio-de-janeiro-rj"],
};

const link = "inline-flex min-h-10 items-center text-sm text-muted underline-offset-4 hover:text-ink hover:underline md:min-h-8";

export default function SiteFooter({ t, lang, note }: { t: Dict; lang: Lang; note?: React.ReactNode }) {
  const f = t.foot;
  const [before, source, href, after] = f.warn;
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1240px] gap-8 px-4 py-10 sm:px-5 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1.2fr_1.4fr]">
        <div>
          <a href={pathOf("home", lang)} className="inline-flex items-center gap-3" aria-label={t.home}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" width={32} height={32} className="logo-lift h-8 w-8" />
            </span>
            <span lang="en" className="font-display text-lg font-extrabold leading-none tracking-tight">WORLD WEATHER</span>
          </a>
          <p className="mt-3 text-sm font-medium">{t.tagline}</p>
          <p className="mt-2 max-w-sm text-sm text-muted">{f.pitch}</p>
          <h2 className="mt-5 text-sm font-semibold">{f.follow}</h2>
          <ul className="mt-1 flex flex-wrap gap-x-6">
            <li><a href={SOCIAL.instagram} target="_blank" rel="me noopener" className={`${link} gap-2`}><Camera size={16} aria-hidden="true" />Instagram</a></li>
            <li><a href={SOCIAL.youtube} target="_blank" rel="me noopener" className={`${link} gap-2`}><SquarePlay size={16} aria-hidden="true" />YouTube</a></li>
          </ul>
        </div>

        <nav aria-label={f.explore}>
          <h2 className="text-sm font-semibold">{f.explore}</h2>
          <ul className="mt-1">
            <li><a href={pathOf("home", lang)} className={`${link} gap-2`}><CloudSun size={16} aria-hidden="true" />{t.navForecast}</a></li>
            <li><a href={pathOf("mapa", lang)} className={`${link} gap-2`}><MapIcon size={16} aria-hidden="true" />{t.navMap}</a></li>
            <li><a href={pathOf("ao-vivo", lang)} className={`${link} gap-2`}><Video size={16} aria-hidden="true" />{t.navLive}</a></li>
            <li><a href={pathOf("previsao", lang)} className={`${link} gap-2`}><List size={16} aria-hidden="true" />{f.byCity}</a></li>
          </ul>
        </nav>

        <nav aria-label={f.cities}>
          <h2 className="text-sm font-semibold">{f.cities}</h2>
          <ul className="mt-1 grid grid-cols-2 gap-x-4">
            {MAIN[lang].map((slug) => citySlug(slug)!).map((c) => (
              <li key={c.slug}><a href={cityHref(c, lang)} className={link}>{cityName(c, lang)}</a></li>
            ))}
            <li className="col-span-2"><a href={pathOf("previsao", lang)} className={`${link} whitespace-nowrap font-medium text-primary`}>{f.allCities}<ArrowRight size={15} aria-hidden="true" className="ml-1" /></a></li>
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold">{f.data}</h2>
          <p className="mt-2 text-sm text-muted">{f.institutes}</p>
          <p className="mt-2 text-xs leading-relaxed text-muted">{f.credits}</p>
          {note && <p className="mt-2 text-xs leading-relaxed text-muted">{note}</p>}
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-5 text-xs text-muted sm:px-5 md:flex-row md:items-center md:justify-between">
          {/* a página pode ter sido montada antes da virada do ano: o servidor e o navegador podem escrever anos diferentes */}
          <p className="font-medium text-ink" suppressHydrationWarning>{say(t, f.rights, { y: new Date().getFullYear() })}</p>
          <p className="max-w-2xl md:text-right">
            {before}<a href={href} target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline underline-offset-4 hover:text-ink">{source}<ExternalLink size={12} aria-hidden="true" className="ml-0.5 inline align-[-1px]" /></a>{after}
          </p>
        </div>
      </div>
    </footer>
  );
}
