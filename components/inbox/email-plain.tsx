"use client";

import { useState } from "react";

import { decodificarHtml } from "@/lib/format";

/**
 * Texto plano de un correo: enlaces de verdad y el pie plegado.
 *
 * Llega aqui cuando no hay HTML. Un boletín en texto es una pared de URLs y
 * "unsubscribe"; recortarlo y convertir las direcciones en <a> es lo que
 * permite leerlo sin perderse.
 */
export function EmailPlain({ texto }: { texto: string }) {
  const { visible, resto } = recortar(decodificarHtml(texto));
  const [mas, setMas] = useState(false);

  return (
    <div className="text-[15px] leading-[1.55]">
      <Bloque texto={visible} />
      {resto && !mas && (
        <button
          type="button"
          onClick={() => setMas(true)}
          className="mt-3 rounded-md px-1.5 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          ...
        </button>
      )}
      {resto && mas && <Bloque texto={resto} />}
    </div>
  );
}

function Bloque({ texto }: { texto: string }) {
  return (
    <p className="whitespace-pre-wrap break-words">
      {partir(texto).map((p, i) =>
        p.href ? (
          <a
            key={i}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary underline-offset-2 hover:underline"
          >
            {p.texto}
          </a>
        ) : (
          <span key={i}>{p.texto}</span>
        ),
      )}
    </p>
  );
}

const ENLACE =
  /(https?:\/\/[^\s<>]+|www\.[^\s<>]+|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;

function partir(texto: string): { texto: string; href?: string }[] {
  const partes: { texto: string; href?: string }[] = [];
  let ultimo = 0;
  for (const m of texto.matchAll(ENLACE)) {
    const i = m.index ?? 0;
    if (i > ultimo) partes.push({ texto: texto.slice(ultimo, i) });
    const crudo = m[0].replace(/[),.;:]+$/, "");
    const href = crudo.includes("@") && !crudo.includes("://")
      ? `mailto:${crudo}`
      : crudo.startsWith("http")
        ? crudo
        : `https://${crudo}`;
    partes.push({ texto: crudo, href });
    ultimo = i + crudo.length;
  }
  if (ultimo < texto.length) partes.push({ texto: texto.slice(ultimo) });
  return partes;
}

const CORTE = [
  /\nOn .{0,80} wrote:/i,
  /\nEl .{0,80} escribi[oó]:/,
  /\n-{2,}\s*(Original Message|Mensaje original)/i,
  /\n_{5,}/,
  /\n-{5,}/,
  /\nunsubscribe/i,
  /\nview in browser/i,
  /\ncopyright ©/i,
];

function recortar(texto: string): { visible: string; resto: string | null } {
  const plano = texto.replace(/\r\n?/g, "\n");
  let corte = plano.length;
  for (const marca of CORTE) {
    const m = marca.exec(plano);
    if (m?.index != null && m.index > 40 && m.index < corte) corte = m.index;
  }
  const lineas = plano.split("\n");
  if (lineas.length > 16) {
    const porLineas = lineas.slice(0, 16).join("\n").length;
    if (porLineas < corte) corte = porLineas;
  }
  if (corte >= plano.length) return { visible: plano, resto: null };
  return {
    visible: plano.slice(0, corte).trimEnd(),
    resto: plano.slice(corte),
  };
}
