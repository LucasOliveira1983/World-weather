import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Imagem que aparece quando o link é compartilhado (WhatsApp, redes sociais) e às vezes no Google.
export const alt = "WORLD WEATHER — previsão do tempo comparada";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const logo = await readFile(path.join(process.cwd(), "public", "og-logo.png"));
  const src = `data:image/png;base64,${logo.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", gap: 56, padding: "0 90px",
        background: "linear-gradient(135deg, #f5f8fb 0%, #e3eef8 100%)", color: "#0b1b2a", fontFamily: "sans-serif" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={300} height={300} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 800, letterSpacing: -2 }}>WORLD WEATHER</div>
          <div style={{ fontSize: 36, marginTop: 18, color: "#0f73d0", fontWeight: 700 }}>Previsão do tempo comparada</div>
          <div style={{ fontSize: 28, marginTop: 22, color: "#52667a", maxWidth: 680, lineHeight: 1.35 }}>
            8 institutos do mundo, até 15 dias, mapa e câmeras ao vivo. Grátis.
          </div>
          <div style={{ fontSize: 26, marginTop: 34, color: "#0b1b2a", fontWeight: 700 }}>worldweather.com.br</div>
        </div>
      </div>
    ),
    size,
  );
}
