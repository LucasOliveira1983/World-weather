"use client";

import { useEffect, useRef } from "react";
import type { SeriesOption } from "echarts";
import { BarChart, LineChart } from "echarts/charts";
import { GridComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import * as echarts from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import type { Compare, Consolidated, Variable } from "@/lib/api";
import { axisLabel, dayShort, num } from "@/lib/format";
import type { Dict, Lang } from "@/lib/i18n";
import { colorOf } from "@/lib/models";
import { say } from "@/lib/say";

// Só as peças usadas: a biblioteca inteira pesa mais que o resto do site somado.
echarts.use([LineChart, BarChart, GridComponent, TooltipComponent, MarkLineComponent, CanvasRenderer]);

// O texto do gráfico é desenhado, não herda a letra da página: em chinês, a do aparelho.
const FONT = 'Roboto, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif';
const UNIT: Record<Variable, string> = { temp: "°C", rain: "mm", wind: "km/h" };
// Cores do gráfico vêm dos tokens do tema (globals.css), então claro e escuro ficam certos.
const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/**
 * Calmo (each=false): só a previsão combinada e a faixa onde fica a maioria — uma curva, não um eletrocardiograma.
 * Cada instituto (each=true): as linhas de todos os modelos ligados por baixo da combinada.
 */
export default function Chart({ t, data, variable, label, nowIndex, cons, enabled, lang, title, theme, each = true }: {
  t: Dict; data: Compare; variable: Variable; label: string; nowIndex: number; cons: (Consolidated | null)[];
  enabled: (id: string) => boolean; lang: Lang; title: string; theme: string; each?: boolean;
}) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const chart = echarts.getInstanceByDom(el.current) ?? echarts.init(el.current);
    const isRain = variable === "rain";
    const perDay = Math.round(24 / data.step_hours), nDays = data.times.length / perDay;
    const every = Math.max(1, Math.ceil(nDays / Math.max(1, Math.floor((el.current.clientWidth - 54) / (lang === "zh" ? 64 : 52)))));
    const c = { main: css("--ww-chart-main"), band: css("--ww-chart-band"), grid: css("--ww-chart-grid"), muted: css("--ww-muted"),
      line: css("--ww-line"), surface: css("--ww-surface"), ink: css("--ww-ink"), now: css("--ww-now"), rain: css("--ww-rain") };
    const on = each ? data.models.filter((m) => enabled(m.id)) : [];
    // Modelos como linhas finas (chuva em degraus), a combinação em destaque por cima.
    const series: SeriesOption[] = on.map((m) => ({
      name: `${m.institute} ${m.name}`, type: "line", data: m.values[variable] ?? [], showSymbol: false,
      smooth: !isRain, step: isRain ? "middle" : undefined, lineStyle: { width: 1.3, color: colorOf(m.id), opacity: 0.85 },
      itemStyle: { color: colorOf(m.id) }, emphasis: { focus: "series" },
    }));
    if (!isRain) {
      series.unshift(
        { name: "p10", type: "line", data: cons.map((c) => c?.p10 ?? null), stack: "band", lineStyle: { opacity: 0 }, showSymbol: false, silent: true, tooltip: { show: false } },
        { name: "p90", type: "line", data: cons.map((c) => (c ? c.p90 - c.p10 : null)), stack: "band", lineStyle: { opacity: 0 }, areaStyle: { color: c.band }, showSymbol: false, silent: true, tooltip: { show: false } },
      );
    }
    series.push({
      name: label, type: isRain ? "bar" : "line", data: cons.map((c) => (c ? +c.value.toFixed(1) : null)),
      showSymbol: false, smooth: true, barWidth: "60%", z: 5,
      lineStyle: { width: 4, color: c.main }, itemStyle: { color: isRain ? c.rain : c.main }, // chuva é azul no site todo
      markLine: { silent: true, symbol: "none", lineStyle: { color: c.now, type: "dashed", width: 1.5 },
        label: { show: true, formatter: t.chartNow, color: c.now, position: "end", rotate: 0, distance: 4, align: nowIndex < data.times.length * 0.1 ? "left" : "center", fontFamily: FONT, fontWeight: 500 }, data: [{ xAxis: nowIndex }] },
    });
    chart.setOption({
      animation: false,
      grid: { left: 40, right: 14, top: 24, bottom: 36 },
      tooltip: {
        trigger: "axis", backgroundColor: c.surface, borderColor: c.line, textStyle: { color: c.ink, fontSize: 12, fontFamily: FONT }, confine: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (ps: any) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const arr: any[] = (Array.isArray(ps) ? ps : [ps]).filter((p: any) => p.seriesName !== "p10" && p.seriesName !== "p90");
          const head = axisLabel(data.times[arr[0]?.dataIndex ?? 0], lang);
          const mine = arr.filter((p) => p.seriesName === label), rest = arr.filter((p) => p.seriesName !== label);
          const rows = [...mine, ...rest].map((p) =>
            `${p.marker}${p.seriesName === label ? `<b>${p.seriesName}</b>` : p.seriesName}${t.colon}<b>${num(p.value, lang, 1)}</b> ${UNIT[variable]}`);
          const c0 = cons[arr[0]?.dataIndex ?? 0];
          // no modo calmo, a faixa vira texto: "a maioria entre 27 e 30 °C"
          if (!each && c0 && !isRain && c0.n_groups > 1) rows.push(say(t, t.chartMost, { a: num(c0.p10, lang), b: num(c0.p90, lang), unit: UNIT[variable] }));
          return `<b>${head}</b><br/>${rows.join("<br/>")}`;
        },
      },
      xAxis: {
        type: "category", data: data.times, boundaryGap: isRain,
        // um rótulo por dia ("Qui 31"), na virada da meia-noite; em 15 dias no celular, um dia sim, outro não
        axisLabel: { color: c.muted, fontFamily: FONT, interval: perDay * every - 1, formatter: (v: string) => dayShort(v, lang) },
        axisLine: { lineStyle: { color: c.line } }, axisTick: { show: false },
      },
      yAxis: { type: "value", scale: variable === "temp", axisLabel: { color: c.muted, fontFamily: FONT, formatter: (v: number) => `${num(v, lang, Number.isInteger(v) ? 0 : 1)}${variable === "temp" ? "°" : ""}` },
        splitLine: { lineStyle: { color: c.grid } } },
      series,
    }, true);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [t, data, variable, label, nowIndex, cons, enabled, lang, title, theme, each]);

  return <div ref={el} className={`w-full min-w-0 ${each ? "h-[320px] sm:h-[380px]" : "h-[240px] sm:h-[300px]"}`} role="img" aria-label={title} />;
}
