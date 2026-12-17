import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/*
  La imagen que se ve al compartir mezzi.app en WhatsApp, redes o Slack.

  Se genera en el build con el mismo lenguaje de la portada -fondo oscuro,
  brillo coral- en vez de una captura fija: cuando cambie el mensaje de la
  portada, se cambia aqui el texto y no hay que volver a exportar un PNG.
*/

export const alt =
  "mezzi: WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden por tu negocio.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const icono = await readFile(join(process.cwd(), "public/mezzi-icon-1024.png"));
  const src = `data:image/png;base64,${icono.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#08080b",
          backgroundImage:
            "radial-gradient(circle at 18% 0%, rgba(239,81,85,0.45), transparent 45%), radial-gradient(circle at 95% 100%, rgba(255,138,92,0.25), transparent 40%)",
          color: "#f6f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <img src={src} width={72} height={72} style={{ borderRadius: 18 }} alt="" />
          <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: "-0.03em" }}>mezzi</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.06, letterSpacing: "-0.045em", display: "flex", flexDirection: "column" }}>
            <span>Tus clientes escriben por todas partes.</span>
            <span style={{ color: "#ff8a5c" }}>mezzi responde en todas.</span>
          </div>
          <div style={{ fontSize: 28, color: "#a8a8b3", lineHeight: 1.35 }}>
            WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden, venden y agendan.
          </div>
        </div>

        <div style={{ fontSize: 24, color: "#8a8a96" }}>mezzi.app</div>
      </div>
    ),
    size,
  );
}
