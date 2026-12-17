"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Cuerpo HTML de un correo, aislado del resto de la pagina.
 *
 * Va en un iframe con sandbox: el HTML llega de un tercero y no puede
 * ejecutar scripts ni tocar la sesion. El alto se ajusta al contenido para
 * que no haya un scroll dentro de otro; los enlaces salen en pestana nueva
 * y las imagenes se ven a lo ancho del hilo.
 *
 * El fondo y el texto siguen el tema del panel (claro/oscuro): antes iba
 * siempre en blanco y en modo oscuro se leia como un rectangulo suelto.
 */
export function EmailHtml({ html }: { html: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const oscuro = useHtmlOscuro();

  useEffect(() => {
    const frame = ref.current;
    if (!frame) return;

    const doc = envolver(html, coloresDelTema());
    const onLoad = () => ajustar(frame);

    frame.addEventListener("load", onLoad);
    // Reasignar srcdoc dispara load de verdad: el atributo de React a veces
    // no lo hace tras hidratar, y el iframe se quedaba en 80 px vacio.
    frame.srcdoc = doc;

    return () => frame.removeEventListener("load", onLoad);
  }, [html, oscuro]);

  return (
    <iframe
      ref={ref}
      title="Cuerpo del correo"
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      className="block w-full border-0 bg-transparent"
      style={{ minHeight: 80, height: 80, overflow: "hidden", colorScheme: oscuro ? "dark" : "light" }}
    />
  );
}

function useHtmlOscuro() {
  const [oscuro, setOscuro] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setOscuro(root.classList.contains("dark"));
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  return oscuro;
}

function coloresDelTema() {
  const s = getComputedStyle(document.documentElement);
  return {
    bg: s.getPropertyValue("--background").trim() || "#ffffff",
    fg: s.getPropertyValue("--foreground").trim() || "#171717",
    link: s.getPropertyValue("--primary").trim() || "#765cf6",
  };
}

function ajustar(frame: HTMLIFrameElement | null) {
  const doc = frame?.contentDocument;
  if (!frame || !doc) return;

  for (const a of doc.querySelectorAll("a[href]")) {
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener noreferrer");
  }

  const medir = () => {
    const alto = Math.max(
      doc.documentElement?.scrollHeight ?? 0,
      doc.body?.scrollHeight ?? 0,
      doc.body?.offsetHeight ?? 0,
      80,
    );
    frame.style.height = `${alto}px`;
  };

  medir();
  for (const img of doc.querySelectorAll("img")) {
    img.addEventListener("load", medir);
  }
}

function resetCss(bg: string, fg: string) {
  return `<style>html,body{margin:0;min-height:0!important;height:auto!important;overflow:visible;background:${bg}!important;color:${fg}}img{max-width:100%;height:auto}table{max-width:100%}</style>`;
}

function envolver(html: string, tema: { bg: string; fg: string; link: string }) {
  const reset = resetCss(tema.bg, tema.fg);
  if (!/<!DOCTYPE|<html[\s>]/i.test(html)) return fragmento(html, tema, reset);
  const base = `<base target="_blank">`;
  if (/<head[^>]*>/i.test(html)) {
    return html.replace(/<head([^>]*)>/i, `<head$1>${base}${reset}`);
  }
  return html.replace(/<html([^>]*)>/i, `<html$1><head>${base}${reset}</head>`);
}

function fragmento(
  html: string,
  tema: { bg: string; fg: string; link: string },
  reset: string,
) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><base target="_blank">${reset}<style>
    body{font:15px/1.55 system-ui,-apple-system,sans-serif;word-break:break-word}
    a{color:${tema.link}}
  </style></head><body>${html}</body></html>`;
}
