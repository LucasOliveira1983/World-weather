"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { Compare, Consolidated, Variable } from "@/lib/api";
import { axisLabel, num } from "@/lib/format";
import type { Lang } from "@/lib/i18n";
import { colorOf } from "@/lib/models";

const UNIT: Record<Variable, string> = { temp: "°C", rain: "mm", wind: "km/h" };

export default function Chart({ data, variable, label, nowIndex, cons, enabled, lang, title }: {
  data: Compare; variable: Variable; label: string; nowIndex: number; cons: (Consolidated | null)[];
  enabled: (id: string) => boolean; lang: Lang; title: string;
}) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const chart = echarts.getInstanceByDom(el.current) ?? echarts.init(el.current);
    const isRain = variable === "rain";
    const narrow = el.current.clientWidth < 560;
    const on = data.models.filter((m) => enabled(m.id));
    // Modelos como linhas finas (chuva em degraus), a combinação em destaque por cima.
    const series: echarts.SeriesOption[] = on.map((m) => ({
      name: `${m.institute} ${m.name}`, type: "line", data: m.values[variable], showSymbol: false,
      smooth: !isRain, step: isRain ? "middle" : undefined, lineStyle: { width: 1.3, color: colorOf(m.id), opacity: 0.85 },
      itemStyle: { color: colorOf(m.id) }, emphasis: { focus: "series" },
    }));
    if (!isRain) {
      series.unshift(
        { name: "p10", type: "line", data: cons.map((c) => c?.p10 ?? null), stack: "band", lineStyle: { opacity: 0 }, showSymbol: false, silent: true, tooltip: { show: false } },
        { name: "p90", type: "line", data: cons.map((c) => (c ? c.p90 - c.p10 : null)), stack: "band", lineStyle: { opacity: 0 }, areaStyle: { color: "rgba(255,255,255,.14)" }, showSymbol: false, silent: true, tooltip: { show: false } },
      );
    }
    series.push({
      name: label, type: isRain ? "bar" : "line", data: cons.map((c) => (c ? +c.value.toFixed(1) : null)),
      showSymbol: false, smooth: true, barWidth: "60%", z: 5,
      lineStyle: { width: 4, color: "#ffffff" }, itemStyle: { color: isRain ? "rgba(255,255,255,.75)" : "#ffffff" },
      markLine: { silent: true, symbol: "none", lineStyle: { color: "#ff6a3d", type: "dashed", width: 1.5 },
        label: { show: true, formatter: lang === "pt" ? "agora" : "now", color: "#ff9b7a", position: "insideEndTop" }, data: [{ xAxis: nowIndex }] },
    });
    chart.setOption({
      animation: false,
      grid: { left: 40, right: 14, top: 24, bottom: 36 },
      tooltip: {
        trigger: "axis", backgroundColor: "#0b2f3b", borderColor: "#2c6578", textStyle: { color: "#eef6f8", fontSize: 12 }, confine: true,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        formatter: (ps: any) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const arr: any[] = (Array.isArray(ps) ? ps : [ps]).filter((p: any) => p.seriesName !== "p10" && p.seriesName !== "p90");
          const head = axisLabel(data.times[arr[0]?.dataIndex ?? 0], lang);
          const mine = arr.filter((p) => p.seriesName === label), rest = arr.filter((p) => p.seriesName !== label);
          const rows = [...mine, ...rest].map((p) =>
            `${p.marker}${p.seriesName === label ? `<b>${p.seriesName}</b>` : p.seriesName}: <b>${num(p.value, lang, 1)}</b> ${UNIT[variable]}`);
          return `<b>${head}</b><br/>${rows.join("<br/>")}`;
        },
      },
      xAxis: {
        type: "category", data: data.times, boundaryGap: isRain,
        axisLabel: { color: "#a9c7d0", interval: Math.round(24 / data.step_hours) * (narrow ? 2 : 1) - 1, formatter: (v: string) => axisLabel(v, lang) },
        axisLine: { lineStyle: { color: "#2c6578" } }, axisTick: { show: false },
      },
      yAxis: { type: "value", scale: variable === "temp", axisLabel: { color: "#a9c7d0", formatter: (v: number) => `${v}` },
        splitLine: { lineStyle: { color: "#1d5062" } } },
      dataZoom: [{ type: "inside" }],
      series,
    }, true);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [data, variable, label, nowIndex, cons, enabled, lang, title]);

  return <div ref={el} className="h-[320px] w-full min-w-0 sm:h-[380px]" role="img" aria-label={title} />;
}
