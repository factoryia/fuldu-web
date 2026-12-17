/**
 * Utilidades para el bloque HTML libre.
 *
 * Fragmento: HTML con Tailwind del sitio (sin script).
 * Pagina completa: <!doctype html> con CDN/JS en iframe aislado.
 * Con Mezzi activo se inyecta window.Mezzi para productos, carrito y rutas.
 */

import { scriptMezziSdk } from "@/lib/tienda/mezzi-bridge";

export function esDocumentoCompleto(html: string) {
  const t = html.trim();
  return /^<!doctype/i.test(t) || /<html[\s>]/i.test(t);
}

function inyectarAntesDeCierreBody(html: string, fragmento: string) {
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${fragmento}\n</body>`);
  return `${html}\n${fragmento}`;
}

/** Rutas que no deben ir en un iframe dentro del HTML (causan el editor/tienda duplicado). */
function embedInternoPeligroso(src: string): boolean {
  const s = src.trim().toLowerCase();
  if (!s || s === "#") return true;
  if (s.startsWith("javascript:")) return true;
  if (s.startsWith("/admin")) return true;
  if (s.startsWith("/t/")) return true;
  if (/\/editor\b/i.test(s)) return true;
  if (s === "/" || s === "./") return true;
  if (/^https?:\/\/[^/]+\/(admin|t)\//i.test(s)) return true;
  return false;
}

/** Quita iframes que cargan el panel o la tienda dentro del HTML. */
export function sanitizarEmbedsInternos(html: string): string {
  return html.replace(/<(?:iframe|frame|embed|object)\b[^>]*>/gi, (tag) => {
    const src = tag.match(/\b(?:src|data)\s*=\s*["']([^"']*)["']/i)?.[1] ?? "";
    if (embedInternoPeligroso(src)) {
      return "<!-- Mezzi: embed interno bloqueado (no embeber el panel ni la tienda aqui) -->";
    }
    return tag;
  });
}

/** Detecta si pegaron el HTML de esta app por error (View Source del editor). */
export function pareceHtmlDelEditor(html: string): boolean {
  const señales = [
    /admin-shell/i,
    /EditorTienda/i,
    /admin\/ajustes\/tienda\/editor/i,
    /__NEXT_DATA__/i,
    /Tu pagina[\s\S]{0,300}(Diseno|Asistente)/i,
    /"Capas"[\s\S]{0,200}"Insertar"/i,
  ];
  return señales.filter((r) => r.test(html)).length >= 2;
}

/** Documento listo para srcDoc del iframe. */
export function prepararDocumentoIframe(
  html: string,
  opciones?: { mezzi?: boolean; tomarControl?: boolean; carritoHtml?: boolean },
) {
  const t = html.trim();
  const limpio = sanitizarEmbedsInternos(t);
  const base = esDocumentoCompleto(limpio)
    ? limpio
    : `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
${limpio}
</body>
</html>`;

  if (!opciones?.mezzi) return base;

  let doc = base;
  if (opciones.tomarControl !== false) {
    const stub = `<script>window.addToCart=function(){};window.renderProducts=function(){};</script>`;
    if (/<head[\s>]/i.test(doc)) doc = doc.replace(/<head([^>]*)>/i, "<head$1>$stub");
    else doc = stub + doc;
  }

  return inyectarAntesDeCierreBody(doc, scriptMezziSdk({ tomarControl: opciones.tomarControl, carritoHtml: opciones.carritoHtml }));
}

/**
 * Fragmento seguro para dangerouslySetInnerHTML (sin scripts ni handlers).
 */
export function sanitizarHtml(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

/** Si pegaron pagina entera dentro del textarea, saca solo el body para modo fragmento. */
export function extraerBody(html: string): string {
  if (!esDocumentoCompleto(html)) return html;
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return body?.[1]?.trim() ?? html;
}

export function usarIframe(html: string, modo?: string) {
  if (modo === "PAGINA_COMPLETA" || modo === "AUTO") {
    if (modo === "PAGINA_COMPLETA") return true;
    return esDocumentoCompleto(html);
  }
  if (esDocumentoCompleto(html)) return true;
  return false;
}
