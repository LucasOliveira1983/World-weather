"use client";

// Peças repetidas em todas as telas. Ficam aqui para que título, botão e link sejam iguais no site inteiro.
import { ExternalLink, type LucideIcon } from "lucide-react";

/** Título de seção: um tamanho só no site todo (20 px no celular, 24 px do tablet para cima). */
export function SectionTitle({ id, Icon, tone = "text-muted", children }: { id?: string; Icon: LucideIcon; tone?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-start gap-2 font-display text-xl font-extrabold leading-tight sm:text-2xl">
      <Icon aria-hidden="true" className={`mt-px h-6 w-6 shrink-0 sm:mt-[3px] ${tone}`} /><span className="min-w-0">{children}</span>
    </h2>
  );
}

/** Escolha entre poucas opções, com a atual marcada. O rótulo é lido em voz alta, mas não ocupa a tela. */
export function Seg<T extends string>({ label, items, value, onChange, text, icon, compact = false }: {
  label: string; items: readonly T[]; value: T; onChange: (v: T) => void; text: (v: T) => string; icon?: (v: T) => LucideIcon; compact?: boolean;
}) {
  return (
    <div className="inline-flex max-w-full flex-wrap rounded-lg bg-surface-2 p-1" role="group" aria-label={label}>
      {items.map((i) => {
        const on = value === i, I = icon?.(i);
        return (
          <button key={i} type="button" aria-pressed={on} onClick={() => onChange(i)}
            className={`flex min-h-10 items-center rounded-md text-sm transition-colors ${compact ? "gap-1 px-2" : "gap-1.5 px-3"} ${on ? "bg-primary font-semibold text-on-primary" : "text-muted hover:text-ink"}`}>
            {I && <I size={compact ? 15 : 16} aria-hidden="true" />}{text(i)}
          </button>
        );
      })}
    </div>
  );
}

/** Link para outro site: sublinhado, com a setinha, e com altura boa para o dedo. */
export function ExtLink({ href, children, className = "" }: { href: string; children: React.ReactNode; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={`inline-flex min-h-10 items-center gap-1 underline underline-offset-4 hover:no-underline sm:min-h-8 ${className}`}>
      <span>{children}</span><ExternalLink size={13} aria-hidden="true" className="shrink-0" />
    </a>
  );
}
