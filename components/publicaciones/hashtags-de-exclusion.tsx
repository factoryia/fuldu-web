"use client";

import { useRef, useState, useTransition } from "react";
import { Hash } from "lucide-react";

import { guardarHashtagsDeExclusionAction } from "@/lib/actions/comentarios";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tag } from "@/components/ui/tag";
import { toast } from "@/lib/toast";
import type { ExcludedHashtags } from "@/types";

/** Lo mismo que acepta el servidor: letras, numeros, marcas y guion bajo, hasta 100. */
const VALIDO = /^[\p{L}\p{M}\p{N}_]{1,100}$/u;

const MAXIMO_POR_DEFECTO = 50;

/**
 * Como el servidor compara: sin #, NFKC, minusculas y sin tildes. Solo para no
 * repetir en pantalla lo que el servidor contaria una vez; quien decide es el.
 */
export function llaveDeHashtag(escrito: string): string | null {
  let limpio = escrito.normalize("NFKC").trim();
  if (limpio.startsWith("#")) limpio = limpio.slice(1);
  if (!VALIDO.test(limpio)) return null;
  const llave = limpio
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .normalize("NFC");
  return llave.length > 0 ? llave : null;
}

/** Lo que escribio la persona, con un solo # delante. */
function conAlmohadilla(escrito: string): string {
  const limpio = escrito.normalize("NFKC").trim().replace(/^#/, "");
  return `#${limpio}`;
}

/**
 * Los hashtags con los que el negocio saca publicaciones de la automatizacion.
 *
 * Una publicacion de Instagram o Facebook cuyo texto lleve uno no se contesta
 * sola: ni respuesta publica ni mensaje privado. Solo apagan; quitar uno no
 * reabre lo que ya quedo cerrado. Los mismos para las dos redes.
 *
 * La lista se edita en el modal y se guarda entera: hasta pulsar Guardar no
 * cambia nada, y si el servidor la rechaza se queda como estaba.
 */
export function HashtagsDeExclusion({
  businessId,
  inicial,
  puedeEditar,
}: {
  businessId: string;
  /** Lo que hay guardado. Null si no se pudo leer: se ensena el boton igual. */
  inicial: ExcludedHashtags | null;
  /** PUT_PUBLICACIONES. Sin el, se ven pero no se cambian. */
  puedeEditar: boolean;
}) {
  const [guardados, setGuardados] = useState<string[]>(
    () => inicial?.hashtags.map((h) => h.hashtag) ?? [],
  );
  const maximo = inicial?.max ?? MAXIMO_POR_DEFECTO;
  const [abierto, setAbierto] = useState(false);
  const [borrador, setBorrador] = useState<string[]>([]);
  const [escrito, setEscrito] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** Lo que no es un error pero conviene decir: que algo ya estaba en la lista. */
  const [aviso, setAviso] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const enVuelo = useRef(false);

  function abrir() {
    setBorrador(guardados);
    setEscrito("");
    setError(null);
    setAviso(null);
    setAbierto(true);
  }

  function cerrar() {
    if (pending) return;
    setAbierto(false);
  }

  /** Acepta varios a la vez, separados por espacios o comas (lo que se pega de un texto). */
  function anadir() {
    const partes = escrito
      .split(/[\s,;]+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0 && p !== "#");
    if (partes.length === 0) return;
    const porLlave = new Map(borrador.map((h) => [llaveDeHashtag(h), h] as const));
    const siguientes = [...borrador];
    const repetidos: string[] = [];
    for (const parte of partes) {
      const llave = llaveDeHashtag(parte);
      if (!llave) {
        setError(`"${parte}" no es un hashtag valido: solo letras, numeros y guion bajo, hasta 100.`);
        return;
      }
      const yaEsta = porLlave.get(llave);
      if (yaEsta) {
        repetidos.push(
          yaEsta === conAlmohadilla(parte) ? yaEsta : `${conAlmohadilla(parte)} (es ${yaEsta})`,
        );
        continue;
      }
      if (siguientes.length >= maximo) {
        setError(`Como mucho ${maximo} hashtags de exclusion.`);
        return;
      }
      porLlave.set(llave, conAlmohadilla(parte));
      siguientes.push(conAlmohadilla(parte));
    }
    setBorrador(siguientes);
    setEscrito("");
    setError(null);
    setAviso(repetidos.length > 0 ? `Ya estaba en la lista: ${repetidos.join(", ")}.` : null);
  }

  function quitar(hashtag: string) {
    setBorrador((actual) => actual.filter((h) => h !== hashtag));
    setError(null);
    setAviso(null);
  }

  function guardar() {
    if (!puedeEditar || enVuelo.current) return;
    // Lo que quede escrito sin anadir tambien cuenta: nadie espera perderlo.
    if (escrito.trim().length > 0) {
      setError("Pulsa Anadir (o Enter) para incluir lo que escribiste, o borralo.");
      return;
    }
    enVuelo.current = true;
    setError(null);
    startTransition(async () => {
      try {
        const r = await guardarHashtagsDeExclusionAction(businessId, borrador);
        if (r.error || !r.hashtags) {
          const motivo = r.error ?? "No se pudieron guardar los hashtags. Intenta de nuevo.";
          setError(motivo);
          toast.error(motivo);
          return;
        }
        setGuardados(r.hashtags.hashtags.map((h) => h.hashtag));
        setAbierto(false);
        toast.success(
          r.hashtags.closed > 0
            ? `Hashtags guardados. ${r.hashtags.closed} ${r.hashtags.closed === 1 ? "comentario pendiente queda" : "comentarios pendientes quedan"} para una persona.`
            : "Hashtags de exclusion guardados.",
        );
      } finally {
        enVuelo.current = false;
      }
    });
  }

  const cambio =
    borrador.length !== guardados.length || borrador.some((h, i) => h !== guardados[i]);

  return (
    <>
      <Button type="button" variant="secondary" size="sm" onClick={abrir}>
        <Hash className="size-4" aria-hidden />
        Hashtags de exclusion
        {guardados.length > 0 && (
          <span className="ml-1 rounded-full bg-muted px-1.5 text-[11px] font-medium text-muted-foreground">
            {guardados.length}
          </span>
        )}
      </Button>

      {abierto && (
        <Dialog
          title="Hashtags que desactivan el agente"
          description="Cuando una publicacion de Instagram o Facebook contenga alguno de estos hashtags, el agente no respondera automaticamente a sus comentarios ni enviara mensajes privados."
          onClose={cerrar}
          footer={
            puedeEditar ? (
              <div className="flex items-center justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={cerrar} disabled={pending}>
                  Cancelar
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={guardar}
                  disabled={pending || !cambio}
                  aria-busy={pending || undefined}
                >
                  {pending ? "Guardando..." : "Guardar"}
                </Button>
              </div>
            ) : undefined
          }
        >
          <div className="flex flex-col gap-3">
            {puedeEditar && (
              <div className="flex items-center gap-2">
                <Input
                  aria-label="Nuevo hashtag de exclusion"
                  placeholder="#sinagente"
                  value={escrito}
                  maxLength={500}
                  onChange={(e) => {
                    setEscrito(e.target.value);
                    setError(null);
                    setAviso(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      anadir();
                    }
                  }}
                  disabled={pending}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={anadir}
                  disabled={pending || escrito.trim().length === 0}
                >
                  Anadir
                </Button>
              </div>
            )}

            {borrador.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Ningun hashtag de exclusion: el agente actua en todas las publicaciones (si las demas
                configuraciones lo permiten).
              </p>
            ) : (
              <ul aria-label="Hashtags de exclusion" className="flex flex-wrap gap-1.5">
                {borrador.map((h) => (
                  <li key={h}>
                    <Tag onRemove={puedeEditar && !pending ? () => quitar(h) : undefined}>{h}</Tag>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-xs text-muted-foreground">
              {borrador.length} de {maximo}. No distingue mayusculas ni tildes: #SinAgente y #sinagente
              son el mismo. Solo cuentan los del texto de la publicacion, no los de los comentarios.
              Quitar uno no reabre los comentarios que ya quedaron para una persona.
            </p>

            {!puedeEditar && (
              <p className="text-xs text-muted-foreground">No tienes permiso para cambiarlos.</p>
            )}

            {aviso && (
              <p role="status" className="text-xs text-muted-foreground">
                {aviso}
              </p>
            )}

            {error && (
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
