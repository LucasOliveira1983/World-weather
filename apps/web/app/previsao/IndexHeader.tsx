"use client";
import { useEffect, useState } from "react";
import Header from "../Header";
import { useTheme } from "../Extras";
import { cityForPlace, cityHref } from "@/lib/cities";
import type { Place } from "@/lib/api";
import { dict, type Lang } from "@/lib/i18n";

/** Cabeçalho da lista de cidades: a busca leva à página da cidade, se ela tiver uma. */
export default function IndexHeader() {
  const [lang, setLang] = useState<Lang>("pt");
  const { theme, toggle } = useTheme();
  useEffect(() => { try { if (localStorage.getItem("ww-lang") === "en") setLang("en"); } catch {} }, []);
  function pick(p: Place) {
    const c = cityForPlace(p);
    if (c) { window.location.href = cityHref(c); return; }
    const q = new URLSearchParams({ lat: String(p.lat), lon: String(p.lon), name: p.name, kind: p.kind ?? "city" });
    if (p.country_code) q.set("cc", p.country_code);
    window.location.href = `/?${q}`;
  }
  return (
    <Header t={dict[lang]} lang={lang} onLang={(l) => { setLang(l); try { localStorage.setItem("ww-lang", l); } catch {} }}
      theme={theme} onTheme={toggle} onPick={pick} active="forecast" />
  );
}
