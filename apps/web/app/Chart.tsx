"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { Compare, Variable } from "@/lib/api";

const COLORS: Record<string, string> = {
  ecmwf_ifs025: "#2f6fde", ecmwf_aifs025_single: "#7aa7f5", gfs_seamless: "#e0412f", icon_seamless: "#1f9d6b",
  meteofrance_seamless: "#8a4fd6", jma_seamless: "#d6377c", gem_seamless: "#c9861a", ukmo_seamless: "#18a3b8",
};
const UNIT: Record<Variable, string> = { temp: "°C", rain: "mm", wind: "km/h" };

export default function Chart({ data, variable, label, nowIndex }: { data: Compare; variable: Variable; label: string; nowIndex: number }) {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!el.current) return;
    const chart = echarts.getInstanceByDom(el.current) ?? echarts.init(el.current);
    const cons = data.consolidated[variable] ?? [];
    const isRain = variable === "rain";
    const series: echarts.SeriesOption[] = data.models.map((m) => ({
      name: `${m.institute} ${m.name}`, type: isRain ? "bar" : "line", data: m.values[variable], showSymbol: false,
      smooth: !isRain, lineStyle: { width: 1.4, color: COLORS[m.id] }, itemStyle: { color: COLORS[m.id] },
    }));
    if (!isRain) {
      series.unshift(
        { name: "p10", type: "line", data: cons.map((c) => c?.p10 ?? null), stack: "b", lineStyle: { opacity: 0 }, showSymbol: false, silent: true },
        { name: "p90", type: "line", data: cons.map((c) => (c ? c.p90 - c.p10 : null)), stack: "b", lineStyle: { opacity: 0 }, areaStyle: { color: "rgba(255,255,255,.16)" }, showSymbol: false, silent: true },
      );
    }
    series.push({
      name: label, type: "line", data: cons.map((c) => c?.value ?? null), showSymbol: false, smooth: true,
      lineStyle: { width: 4, color: "#fff" }, itemStyle: { color: "#fff" }, z: 5,
      markLine: { silent: true, symbol: "none", label: { show: false }, lineStyle: { color: "#ff6a3d", type: "dashed" }, data: [{ xAxis: nowIndex }] },
    });
    chart.setOption({
      animation: false,
      grid: { left: 44, right: 12, top: 18, bottom: 40 },
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: data.times.map((t) => t.replace("T", " ").slice(5, 16)), axisLabel: { color: "#a9c7d0" } },
      yAxis: { type: "value", name: UNIT[variable], scale: variable === "temp", axisLabel: { color: "#a9c7d0" }, splitLine: { lineStyle: { color: "#1d5062" } } },
      series,
    }, true);
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el.current);
    return () => ro.disconnect();
  }, [data, variable, label, nowIndex]);

  return <div ref={el} className="h-[380px] w-full" role="img" aria-label="Comparação entre modelos" />;
}
