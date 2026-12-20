import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

/*
  La imagen que se ve al compartir fuldu en WhatsApp, redes o Slack.

  Se genera en el build con el mismo lenguaje de la portada -fondo oscuro,
  brillo suave- en vez de una captura fija: cuando cambie el mensaje de la
  portada, se cambia aqui el texto y no hay que volver a exportar un PNG.
*/

export const alt =
  "fuldu: WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden por tu negocio.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const icono = await readFile(join(process.cwd(), "app/icon.png"));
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
            "radial-gradient(circle at 18% 0%, rgba(79,110,247,0.35), transparent 45%), radial-gradient(circle at 95% 100%, rgba(143,168,255,0.18), transparent 40%)",
          color: "#f6f5f4",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <img src={src} width={72} height={72} alt="" />
          <span style={{ fontSize: 44, fontWeight: 700, letterSpacing: "-0.03em" }}>fuldu</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.06, letterSpacing: "-0.045em", display: "flex", flexDirection: "column" }}>
            <span>Tus clientes escriben por todas partes.</span>
            <span style={{ color: "#8fa8ff" }}>fuldu responde en todas.</span>
          </div>
          <div style={{ fontSize: 28, color: "#a8a8b3", lineHeight: 1.35 }}>
            WhatsApp, Instagram, Facebook y correo en una sola bandeja, con agentes de IA que atienden, venden y agendan.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
