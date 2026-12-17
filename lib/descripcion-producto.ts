/**
 * La descripcion de un producto: un fragmento de HTML con poco formato.
 *
 * Lo que sale del editor de /admin/productos: parrafos, negrita, cursiva,
 * subrayado, tachado, listas, citas, enlaces y la alineacion del parrafo.
 * Nada mas: ni imagenes, ni estilos sueltos, ni scripts. Las descripciones de
 * antes del editor son texto plano (el textarea, el CSV, WooCommerce) y se
 * siguen leyendo: {@link descripcionAHtml} las convierte en parrafos.
 *
 * El backend limpia al guardar (DescripcionDeProducto, con jsoup), pero lo que
 * ya estaba guardado antes no paso por ahi, y el panel mete este HTML en la
 * pagina. Por eso nada llega a innerHTML sin pasar por {@link limpiarDescripcion}.
 *
 * Sin DOM a proposito: el detalle del producto y el editor se pintan tambien
 * en el servidor, donde no hay DOMParser. La limpieza no deja pasar el HTML de
 * entrada: lo lee y escribe uno nuevo con solo lo permitido (el texto
 * escapado, las etiquetas en su forma unica y los atributos validados). Asi no
 * depende de leer el HTML igual que el navegador: lo que no entiende sale
 * como texto.
 */

/** Etiqueta que se acepta -> la unica forma en que se guarda. */
const CANONICA: Record<string, string> = {
  p: "p",
  div: "p",
  h1: "p",
  h2: "p",
  h3: "p",
  h4: "p",
  h5: "p",
  h6: "p",
  br: "br",
  strong: "strong",
  b: "strong",
  em: "em",
  i: "em",
  u: "u",
  s: "s",
  strike: "s",
  del: "s",
  ul: "ul",
  ol: "ol",
  li: "li",
  blockquote: "blockquote",
  a: "a",
};

/** Abrir uno de estos cierra el parrafo abierto, como hace el navegador. */
const BLOQUES = new Set(["p", "ul", "ol", "blockquote"]);

/** Donde puede ir texto; fuera de estos, el texto se envuelve en un parrafo. */
const CON_TEXTO = new Set(["p", "li", "blockquote"]);

const ALINEABLES = new Set(["p", "li", "blockquote"]);
const ALINEACIONES = new Set(["left", "center", "right"]);

/** Su contenido tampoco es texto de la descripcion: se va entero. */
const SIN_CONTENIDO = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "template",
  "noscript",
  "noembed",
  "noframes",
  "svg",
  "math",
  "textarea",
  "title",
  "select",
  "xmp",
  "head",
]);

/**
 * Si el valor guardado es HTML o texto plano de antes del editor. El backend
 * usa la misma regla (DescripcionDeProducto.PARECE_HTML).
 */
const PARECE_HTML = /<\/?(?:p|div|br|strong|b|em|i|u|s|strike|del|ul|ol|li|blockquote|a|span|h[1-6])\b[^>]*>/i;

const ENTIDAD = /^&(?:[a-zA-Z][a-zA-Z0-9]{1,31}|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});/;

/** Lo que un enlace de la descripcion puede abrir: una pagina o un correo. */
const PROTOCOLO_PERMITIDO = /^(?:https?:\/\/|mailto:)/i;

/** El texto ya escapado se respeta (&amp;, &nbsp;); lo demas se escapa. */
function escaparTexto(texto: string): string {
  return texto.replace(/[&<>]/g, (c, donde: number) => {
    if (c === "<") return "&lt;";
    if (c === ">") return "&gt;";
    return ENTIDAD.test(texto.slice(donde, donde + 40)) ? "&" : "&amp;";
  });
}

export function escaparHtml(texto: string): string {
  return texto.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const NOMBRADAS: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  colon: ":",
  sol: "/",
  tab: "\t",
  newline: "\n",
};

/**
 * Lo justo para leer un href escrito con entidades ("&amp;", "&#58;"). No
 * decide la seguridad: el href se revisa ya decodificado y sale escapado, asi
 * que el navegador abre exactamente lo que se reviso.
 */
function decodificar(valor: string): string {
  return valor.replace(/&(?:#([xX][0-9a-fA-F]+|[0-9]+);?|([a-zA-Z]+);)/g, (todo, numero?: string, nombre?: string) => {
    if (numero) {
      const codigo = numero[0] === "x" || numero[0] === "X" ? parseInt(numero.slice(1), 16) : parseInt(numero, 10);
      return codigo > 0 && codigo <= 0x10ffff ? String.fromCodePoint(codigo) : "";
    }
    return NOMBRADAS[(nombre ?? "").toLowerCase()] ?? todo;
  });
}

/** El href si abre una pagina o un correo; null si no (javascript:, data:, rutas). */
function hrefSeguro(href: string | undefined): string | null {
  if (!href) return null;
  const limpio = decodificar(href).replace(/[\u0000-\u001f\u007f]/g, "").trim();
  return PROTOCOLO_PERMITIDO.test(limpio) ? limpio : null;
}

function alineacion(atributos: Map<string, string>): string {
  const estilo = atributos.get("style") ?? "";
  const valor = (/(?:^|;)\s*text-align\s*:\s*([a-z]+)/i.exec(estilo)?.[1] ?? atributos.get("align") ?? "")
    .trim()
    .toLowerCase();
  return ALINEACIONES.has(valor) ? ` style="text-align: ${valor}"` : "";
}

interface Etiqueta {
  nombre: string;
  cierre: boolean;
  atributos: Map<string, string>;
  /** Donde sigue el texto; -1 si la etiqueta no termina. */
  fin: number;
}

function esLetra(c: string | undefined): boolean {
  return c !== undefined && ((c >= "a" && c <= "z") || (c >= "A" && c <= "Z"));
}

function esEspacio(c: string | undefined): boolean {
  return c === " " || c === "\t" || c === "\n" || c === "\r" || c === "\f";
}

/** La etiqueta que empieza en `desde` (un "<"), o null si ahi no empieza ninguna. */
function leerEtiqueta(html: string, desde: number): Etiqueta | null {
  let i = desde + 1;
  const cierre = html[i] === "/";
  if (cierre) i++;
  if (!esLetra(html[i])) return null;
  const inicioNombre = i;
  while (i < html.length && (esLetra(html[i]) || (html[i] >= "0" && html[i] <= "9") || html[i] === "-")) i++;
  const nombre = html.slice(inicioNombre, i).toLowerCase();
  const atributos = new Map<string, string>();

  while (i < html.length) {
    const c = html[i];
    if (c === ">") return { nombre, cierre, atributos, fin: i + 1 };
    if (esEspacio(c) || c === "/") {
      i++;
      continue;
    }
    const inicioClave = i;
    while (i < html.length && !esEspacio(html[i]) && html[i] !== "/" && html[i] !== ">" && html[i] !== "=") i++;
    const clave = html.slice(inicioClave, i).toLowerCase();
    while (esEspacio(html[i])) i++;
    let valor = "";
    if (html[i] === "=") {
      i++;
      while (esEspacio(html[i])) i++;
      const comilla = html[i];
      if (comilla === '"' || comilla === "'") {
        const cierraEn = html.indexOf(comilla, i + 1);
        if (cierraEn === -1) return { nombre, cierre, atributos, fin: -1 };
        valor = html.slice(i + 1, cierraEn);
        i = cierraEn + 1;
      } else {
        const inicioValor = i;
        while (i < html.length && !esEspacio(html[i]) && html[i] !== ">") i++;
        valor = html.slice(inicioValor, i);
      }
    }
    if (clave && !atributos.has(clave)) atributos.set(clave, valor);
  }
  return { nombre, cierre, atributos, fin: -1 };
}

const PARRAFO_VACIO = /<p(?: style="text-align: [a-z]+")?><\/p>/g;
const RENGLONES_EN_BLANCO_AL_BORDE = /^(?:<p><br><\/p>)+|(?:<p><br><\/p>)+$/g;

/**
 * Deja solo el formato permitido, en una forma unica: b -> strong, i -> em,
 * div -> p, la alineacion como "text-align" y cada enlace con
 * target/rel fijos. Las etiquetas quedan cerradas y bien anidadas.
 */
export function limpiarDescripcion(html: string): string {
  const fuera: string[] = [];
  const abiertas: string[] = [];
  const minusculas = html.toLowerCase();

  const abrir = (etiqueta: string, atributos = "") => {
    fuera.push(`<${etiqueta}${atributos}>`);
    abiertas.push(etiqueta);
  };
  const cerrarDesde = (indice: number) => {
    while (abiertas.length > indice) fuera.push(`</${abiertas.pop()}>`);
  };
  const conTexto = () => abiertas.some((e) => CON_TEXTO.has(e));
  const asegurarParrafo = () => {
    if (!conTexto()) abrir("p");
  };
  const texto = (t: string) => {
    if (!t) return;
    if (!conTexto()) {
      if (!t.trim()) return;
      abrir("p");
    }
    fuera.push(escaparTexto(t));
  };

  let i = 0;
  while (i < html.length) {
    const menor = html.indexOf("<", i);
    if (menor === -1) {
      texto(html.slice(i));
      break;
    }
    texto(html.slice(i, menor));

    if (html.startsWith("<!--", menor)) {
      const fin = html.indexOf("-->", menor + 4);
      i = fin === -1 ? html.length : fin + 3;
      continue;
    }
    if (html[menor + 1] === "!" || html[menor + 1] === "?") {
      const fin = html.indexOf(">", menor);
      i = fin === -1 ? html.length : fin + 1;
      continue;
    }

    const leida = leerEtiqueta(html, menor);
    if (!leida) {
      texto("<");
      i = menor + 1;
      continue;
    }
    // Una etiqueta que no termina se come el resto, tambien en el navegador.
    if (leida.fin === -1) break;
    i = leida.fin;

    if (!leida.cierre && SIN_CONTENIDO.has(leida.nombre)) {
      const cierre = minusculas.indexOf(`</${leida.nombre}`, i);
      const fin = cierre === -1 ? -1 : html.indexOf(">", cierre);
      i = fin === -1 ? html.length : fin + 1;
      continue;
    }

    let etiqueta = CANONICA[leida.nombre];
    // Las demas (span, img, font...) se van; su texto se queda.
    if (!etiqueta) continue;

    if (leida.cierre) {
      const donde = abiertas.lastIndexOf(etiqueta);
      if (donde !== -1) cerrarDesde(donde);
      continue;
    }

    if (etiqueta === "br") {
      asegurarParrafo();
      fuera.push("<br>");
      continue;
    }

    if (etiqueta === "a") {
      const href = hrefSeguro(leida.atributos.get("href"));
      if (!href) continue;
      const otro = abiertas.lastIndexOf("a");
      if (otro !== -1) cerrarDesde(otro);
      asegurarParrafo();
      abrir("a", ` href="${escaparHtml(href)}" target="_blank" rel="noopener noreferrer nofollow"`);
      continue;
    }

    if (etiqueta === "li") {
      const lista = Math.max(abiertas.lastIndexOf("ul"), abiertas.lastIndexOf("ol"));
      if (lista === -1) {
        // Un punto de lista sin lista es un parrafo.
        etiqueta = "p";
      } else {
        const anterior = abiertas.lastIndexOf("li");
        if (anterior > lista) cerrarDesde(anterior);
      }
    }

    if (BLOQUES.has(etiqueta)) {
      const parrafo = abiertas.lastIndexOf("p");
      if (parrafo !== -1) cerrarDesde(parrafo);
    } else if (etiqueta !== "li") {
      asegurarParrafo();
    }

    abrir(etiqueta, ALINEABLES.has(etiqueta) ? alineacion(leida.atributos) : "");
  }
  cerrarDesde(0);

  return fuera.join("").replace(PARRAFO_VACIO, "").replace(RENGLONES_EN_BLANCO_AL_BORDE, "");
}

/** El texto que se ve, sin etiquetas. Solo sobre HTML ya limpio. */
function textoVisible(htmlLimpio: string): string {
  return htmlLimpio
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;|&#160;/g, " ")
    .trim();
}

/**
 * Lo guardado, listo para pintar o para el editor: el HTML limpio, o el texto
 * plano de antes en un parrafo por renglon. Vacio si no hay descripcion.
 */
export function descripcionAHtml(valor: string | null | undefined): string {
  if (!valor || !valor.trim()) return "";
  if (PARECE_HTML.test(valor)) return limpiarDescripcion(valor);
  return valor
    .trim()
    .split(/\r?\n/)
    .map((renglon) => (renglon.trim() ? `<p>${escaparHtml(renglon)}</p>` : "<p><br></p>"))
    .join("");
}

/** Lo que se manda al backend: el HTML limpio, o null si no quedo texto. */
export function descripcionParaGuardar(valor: string | null | undefined): string | null {
  const html = descripcionAHtml(valor);
  return textoVisible(html) ? html : null;
}

/**
 * Lo que alguien escribe como enlace, como href: "tienda.com" es
 * "https://tienda.com" y un correo es "mailto:". Null si no es una pagina ni
 * un correo.
 */
export function enlaceEscrito(escrito: string): string | null {
  const t = escrito.trim();
  if (!t) return null;
  const conProtocolo = PROTOCOLO_PERMITIDO.test(t)
    ? t
    : /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(t)
      ? `mailto:${t}`
      : /^[^\s/:]+\.[^\s/:]{2,}(?:[/?#]\S*)?$/.test(t)
        ? `https://${t}`
        : null;
  if (!conProtocolo) return null;
  if (conProtocolo.toLowerCase().startsWith("mailto:")) return conProtocolo;
  try {
    const url = new URL(conProtocolo);
    return url.hostname.includes(".") ? url.href : null;
  } catch {
    return null;
  }
}

export const MAX_DESCRIPCION = 5000;
