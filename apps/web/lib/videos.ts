// Os vídeos da previsão do dia, um por região do Brasil. Quem faz e publica é .github/workflows/videos.yml, na noite da véspera.
// Os arquivos ficam no GitHub (de graça) e não passam pela Vercel: cinco vídeos por pessoa acabariam com a cota do site.
const BASE = "https://github.com/LucasOliveira1983/World-weather/releases/download/videos-do-dia";

export interface DayVideo { id: string; name: string; title: string; caption: string; file: string; poster: string; seconds: number; mb: number }
export interface DayVideos { date: string; day: string; when: string; videos: DayVideo[] }

export const videoUrl = (file: string) => `${BASE}/${file}`;

export async function dayVideos(): Promise<DayVideos | null> {
  try {
    const r = await fetch(videoUrl("videos.json"), { cache: "no-store", signal: AbortSignal.timeout(8000) });
    return r.ok ? ((await r.json()) as DayVideos) : null;
  } catch { return null; }
}
