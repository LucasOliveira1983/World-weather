"use client";

// Rede de segurança: se uma tela quebrar, a pessoa vê o que houve e o que fazer, no lugar de uma página em branco.
import { useEffect, useState } from "react";
import { dict, type Lang } from "@/lib/i18n";
import { storedLang } from "@/lib/useLang";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [lang, setLang] = useState<Lang>("pt");
  useEffect(() => { setLang(storedLang()); console.error(error); }, [error]);
  const t = dict[lang];
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center px-5 py-12">
      <a href="/" className="flex items-center gap-3 self-start" aria-label={t.home}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" width={40} height={40} className="logo-lift" />
        <span className="font-display text-xl font-extrabold tracking-tight">WORLD WEATHER</span>
      </a>
      <h1 className="mt-8 font-display text-3xl font-extrabold leading-tight">{t.oops.title}</h1>
      <p className="mt-2 text-muted" role="alert">{t.oops.text}</p>
      <p className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={reset} className="min-h-11 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary hover:bg-primary-hover">{t.retry}</button>
        <a href="/" className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-4 text-sm font-medium hover:bg-surface-2">{t.oops.home}</a>
      </p>
    </main>
  );
}
