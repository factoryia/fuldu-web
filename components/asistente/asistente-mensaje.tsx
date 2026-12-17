import { cn } from "@/lib/utils";

type Bloque =
  | { tipo: "titulo"; nivel: 1 | 2 | 3; texto: string }
  | { tipo: "parrafo"; texto: string }
  | { tipo: "lista"; ordenada: boolean; items: string[] };

/**
 * El asistente te cuenta lo que vio, como una persona.
 * Markdown ligero (titulos, listas, negrita). Si el texto viejo venia
 * en el formato de bandeja, se narra antes de pintarlo.
 */
export function AsistenteMensaje({ texto }: { texto: string }) {
  const prosa = narrarFormatoViejo(texto);
  return (
    <div className="max-w-[min(100%,42rem)] space-y-3 text-[15px] leading-[1.7] text-foreground">
      {bloquesDe(prosa).map((b, i) => (
        <BloqueVista key={i} bloque={b} />
      ))}
    </div>
  );
}

const LINEA_BANDEJA =
  /^(?:[-•*]\s*)?(?:De:\s*)?(.+?)\s*\|\s*(?:Asunto:\s*)?(.+?)\s*\|\s*(?:Cuando:\s*)?(.+)$/i;

/**
 * El modelo un tiempo listaba correos como "De: | Asunto: | Cuando:".
 * Eso ya no se pide; esto solo cubre hilos que quedaron guardados asi.
 */
function narrarFormatoViejo(texto: string): string {
  const lineas = texto
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lineas.length < 2) return texto;

  const items: { de: string; asunto: string; cuando: string }[] = [];
  const intro: string[] = [];

  for (const linea of lineas) {
    const m = linea.match(LINEA_BANDEJA);
    if (m) {
      items.push({ de: m[1]!.trim(), asunto: m[2]!.trim(), cuando: m[3]!.trim() });
      continue;
    }
    if (items.length === 0) intro.push(linea);
  }

  if (items.length < 2) return texto;

  const cuenta = texto.match(/([a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,})/i)?.[1];
  const donde = /\bgmail\b/i.test(texto)
    ? "Gmail"
    : /\boutlook\b/i.test(texto)
      ? "Outlook"
      : "el correo";
  const cabeza =
    `Te llegaron ${items.length} correos en ${donde}` +
    (cuenta ? ` (${cuenta})` : "") +
    ".";
  const extra = intro
    .join(" ")
    .replace(/hoy en (gmail|outlook)\s*\([^)]*\)\s*:?/i, "")
    .replace(cuenta ?? "", "")
    .replace(/\(\s*\)/g, "")
    .replace(/^[:.\s]+|[:.\s]+$/g, "")
    .trim();

  const lista = items.map((c) => {
    const cuando = c.cuando ? ` (${c.cuando})` : "";
    return `- **${c.de}**: ${c.asunto}${cuando}`;
  });

  return [extra, cabeza, "", ...lista].filter(Boolean).join("\n");
}

function BloqueVista({ bloque }: { bloque: Bloque }) {
  if (bloque.tipo === "titulo") {
    return (
      <p
        className={cn(
          "font-semibold tracking-tight text-foreground",
          bloque.nivel === 1 ? "text-base" : "text-[15px]",
        )}
      >
        <Inline texto={bloque.texto} />
      </p>
    );
  }

  if (bloque.tipo === "lista") {
    const Tag = bloque.ordenada ? "ol" : "ul";
    return (
      <Tag
        className={cn(
          "space-y-1.5 pl-5 text-foreground",
          bloque.ordenada ? "list-decimal" : "list-disc",
        )}
      >
        {bloque.items.map((item, i) => (
          <li key={i} className="pl-1">
            <Inline texto={item} />
          </li>
        ))}
      </Tag>
    );
  }

  return (
    <p>
      <Inline texto={bloque.texto} />
    </p>
  );
}

/** Negrita **asi** y un poco de enfasis *asi*, sin HTML crudo. */
function Inline({ texto }: { texto: string }) {
  const partes = texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return (
    <>
      {partes.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**") && p.length > 4) {
          return (
            <strong key={i} className="font-semibold">
              {p.slice(2, -2)}
            </strong>
          );
        }
        if (p.startsWith("*") && p.endsWith("*") && p.length > 2) {
          return (
            <em key={i} className="not-italic font-medium">
              {p.slice(1, -1)}
            </em>
          );
        }
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}

function bloquesDe(texto: string): Bloque[] {
  const lineas = texto.replace(/\r\n/g, "\n").split("\n");
  const out: Bloque[] = [];
  let i = 0;

  while (i < lineas.length) {
    const cruda = lineas[i]!;
    const linea = cruda.trim();

    if (!linea) {
      i += 1;
      continue;
    }

    const titulo = linea.match(/^(#{1,3})\s+(.+)$/);
    if (titulo) {
      out.push({
        tipo: "titulo",
        nivel: titulo[1]!.length as 1 | 2 | 3,
        texto: titulo[2]!.trim(),
      });
      i += 1;
      continue;
    }

    const vineta = linea.match(/^[-•*]\s+(.+)$/);
    const numerada = linea.match(/^\d+[.)]\s+(.+)$/);
    if (vineta || numerada) {
      const ordenada = Boolean(numerada);
      const items: string[] = [];
      while (i < lineas.length) {
        const t = lineas[i]!.trim();
        const v = t.match(/^[-•*]\s+(.+)$/);
        const n = t.match(/^\d+[.)]\s+(.+)$/);
        if (ordenada ? n : v) {
          items.push((ordenada ? n![1] : v![1])!.trim());
          i += 1;
          continue;
        }
        break;
      }
      out.push({ tipo: "lista", ordenada, items });
      continue;
    }

    const parrafos: string[] = [linea];
    i += 1;
    while (i < lineas.length) {
      const t = lineas[i]!.trim();
      if (!t) break;
      if (/^(#{1,3})\s+/.test(t) || /^[-•*]\s+/.test(t) || /^\d+[.)]\s+/.test(t)) break;
      parrafos.push(t);
      i += 1;
    }
    out.push({ tipo: "parrafo", texto: parrafos.join(" ") });
  }

  return out.length > 0 ? out : [{ tipo: "parrafo", texto }];
}
