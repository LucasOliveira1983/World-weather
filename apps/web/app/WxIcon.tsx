import type { Sky } from "@/lib/outlook";

// Ícones de tempo desenhados à mão, planos, nas cores do tema (claro e escuro).
const CLOUD = "M9.6 24h13.6a4.6 4.6 0 0 0 .6-9.15 6.6 6.6 0 0 0-12.55-1.6A5.4 5.4 0 0 0 9.6 24z";

function Sun({ cx = 16, cy = 16, r = 6, rays = 4 }: { cx?: number; cy?: number; r?: number; rays?: number }) {
  return (
    <g fill="var(--ww-sun)" stroke="var(--ww-sun)" strokeWidth={1.8} strokeLinecap="round">
      <circle cx={cx} cy={cy} r={r} stroke="none" />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4, d1 = r + 2.2, d2 = r + 2.2 + rays;
        return <line key={i} x1={cx + d1 * Math.cos(a)} y1={cy + d1 * Math.sin(a)} x2={cx + d2 * Math.cos(a)} y2={cy + d2 * Math.sin(a)} />;
      })}
    </g>
  );
}
const Moon = ({ s = 1, x = 0, y = 0 }: { s?: number; x?: number; y?: number }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} fill="var(--ww-moon)" d="M20.5 6.2a9.6 9.6 0 1 0 5.3 15.6A8.2 8.2 0 0 1 20.5 6.2z" />
);
const Cloud = ({ y = 0, tone = "var(--ww-cloud)" }: { y?: number; tone?: string }) => <path transform={`translate(0 ${y})`} fill={tone} d={CLOUD} />;
const Drops = ({ n }: { n: number }) => (
  <g stroke="var(--ww-rain)" strokeWidth={2} strokeLinecap="round">
    {[11, 16, 21].slice(0, n).map((x) => <line key={x} x1={x} y1={24.5} x2={x - 1.4} y2={28.5} />)}
  </g>
);

export default function WxIcon({ sky, night = false, size = 28, label }: { sky: Sky; night?: boolean; size?: number; label?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="shrink-0">
      {sky === "clear" && (night ? <Moon /> : <Sun />)}
      {sky === "partly" && <>{night ? <Moon s={0.62} x={9} y={-1.5} /> : <Sun cx={21} cy={10.5} r={4.2} rays={2.5} />}<Cloud y={1.5} /></>}
      {sky === "cloudy" && <><Cloud y={-3.5} tone="var(--ww-cloud-2)" /><Cloud y={1.5} /></>}
      {sky === "showers" && <>{!night && <Sun cx={22} cy={9} r={3.6} rays={2} />}<Cloud y={-2} /><Drops n={2} /></>}
      {sky === "rain" && <><Cloud y={-2} tone="var(--ww-cloud-2)" /><Drops n={3} /></>}
      {sky === "snow" && <><Cloud y={-2} /><g fill="var(--ww-snow)">{[11, 16, 21].map((x, i) => <circle key={x} cx={x} cy={i === 1 ? 28 : 26} r={1.6} />)}</g></>}
    </svg>
  );
}
