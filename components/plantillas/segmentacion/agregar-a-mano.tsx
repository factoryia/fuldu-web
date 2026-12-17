"use client";

import { useRef, useState } from "react";
import { Search, UserPlus } from "lucide-react";

import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Resultado } from "@/lib/actions/segmentacion";
import {
  chats,
  ESTADO_DEL_CHAT,
  LARGO_MAXIMO_DE_BUSQUEDA,
  momentoLegible,
  problemaDeLaBusquedaDeContactos,
  type Eleccion,
} from "@/lib/segmentacion";
import type { SegmentContactSearch, SegmentConversation } from "@/types";

/** Lo que devolvio la ultima busqueda de contactos, con lo que se tecleo. */
interface Encontrados {
  texto: string;
  resultado: SegmentContactSearch;
}

/**
 * Buscar a alguien por nombre o numero y agregarlo a mano al envio, aunque no
 * cumpla las fechas ni las etiquetas de los filtros (buscar a Nury y
 * agregarla aunque no tenga la etiqueta).
 *
 * <b>Es otra forma de elegir, no otro envio.</b> Lo agregado va al mismo
 * "Preparar envio" que lo elegido de la busqueda, y ahi el servidor lo revisa
 * igual: que sea del negocio y del numero del envio, bajas, consentimiento,
 * periodicidad. Lo unico que se salta es el rango y las etiquetas.
 *
 * Lo agregado no depende de ninguna busqueda: ni cambiar los filtros, ni
 * buscar chats de nuevo, ni buscar otro contacto, ni limpiar este buscador lo
 * quita. Solo "Quitar".
 */
export function AgregarAMano({
  businessId,
  buscar,
  eleccion,
  delResultado,
  conNumero,
  onAgregar,
  onQuitar,
  onQuitarTodos,
  onRevisar,
}: {
  businessId: string;
  buscar: (businessId: string, texto: string) => Promise<Resultado<SegmentContactSearch>>;
  eleccion: Eleccion;
  /** Los ids del resultado de la busqueda de chats si esta al dia; null si no hay o cambiaron los filtros. */
  delResultado: ReadonlySet<string> | null;
  /** Si el negocio tiene varios numeros: entonces se dice el de cada chat. */
  conNumero: boolean;
  onAgregar: (fila: SegmentConversation) => void;
  onQuitar: (id: string) => void;
  onQuitarTodos: () => void;
  onRevisar: (fila: SegmentConversation, desde: HTMLElement) => void;
}) {
  const [texto, setTexto] = useState("");
  const [problema, setProblema] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encontrados, setEncontrados] = useState<Encontrados | null>(null);
  // La respuesta de una busqueda vieja que llegue tarde no pisa la nueva.
  const turno = useRef(0);

  async function enviar() {
    const motivo = problemaDeLaBusquedaDeContactos(texto);
    setProblema(motivo);
    if (motivo) return;
    const buscado = texto.trim();
    const este = ++turno.current;
    setBuscando(true);
    setError(null);
    const r = await buscar(businessId, buscado);
    if (este !== turno.current) return;
    setBuscando(false);
    if (!r.ok) {
      setError(r.mensaje);
      return;
    }
    setEncontrados({ texto: buscado, resultado: r.valor });
  }

  function limpiar() {
    turno.current++;
    setTexto("");
    setProblema(null);
    setError(null);
    setBuscando(false);
    setEncontrados(null);
  }

  const agregados = [...eleccion.aMano.values()];

  return (
    <section aria-labelledby="a-mano-titulo" className="space-y-3 rounded-xl border border-border p-4">
      <div className="space-y-1">
        <h3 id="a-mano-titulo" className="text-sm font-semibold">
          Agregar chats a mano
        </h3>
        <p className="max-w-3xl text-xs text-muted-foreground">
          Busca a alguien por nombre o numero (completo o una parte, con o sin el +57) y agregalo aunque no cumpla
          las fechas ni las etiquetas de los filtros. Lo que agregues se queda aunque cambies los filtros o busques de
          nuevo, y al preparar el envio pasa por las mismas comprobaciones que los demas.
        </p>
      </div>

      <form
        role="search"
        aria-label="Buscar un contacto"
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar();
        }}
      >
        <Input
          type="search"
          aria-label="Nombre o numero del contacto"
          placeholder="Por ejemplo: Nury o 300 123 4567"
          value={texto}
          maxLength={LARGO_MAXIMO_DE_BUSQUEDA}
          onChange={(e) => {
            setTexto(e.target.value);
            setProblema(null);
          }}
          className="sm:max-w-sm"
        />
        <div className="flex gap-2">
          <Button type="submit" variant="outline" loading={buscando}>
            <Search aria-hidden />
            Buscar contacto
          </Button>
          {(encontrados || texto) && (
            <Button type="button" variant="ghost" onClick={limpiar}>
              Limpiar
            </Button>
          )}
        </div>
      </form>

      {problema && (
        <p role="alert" className="text-sm text-destructive">
          {problema}
        </p>
      )}

      {error && (
        <Alert variant="error" title="No se pudo buscar el contacto">
          <span className="flex flex-wrap items-center gap-x-3">
            {error}
            <button type="button" onClick={() => void enviar()} className="underline underline-offset-2">
              Reintentar
            </button>
          </span>
        </Alert>
      )}

      {encontrados && !error && (
        <div className="space-y-2">
          {encontrados.resultado.items.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
              Ningun chat coincide con &quot;{encontrados.texto}&quot;. Solo se buscan chats de los numeros de WhatsApp
              conectados (Meta o YCloud), sin los desactivados ni los del equipo.
            </p>
          ) : (
            <ul
              aria-label={`Chats que coinciden con ${encontrados.texto}`}
              className="divide-y divide-border rounded-lg border border-border"
            >
              {encontrados.resultado.items.map((fila) => (
                <FilaEncontrada
                  key={fila.id}
                  fila={fila}
                  agregado={eleccion.aMano.has(fila.id)}
                  elegidoDeLaBusqueda={eleccion.deLaBusqueda.has(fila.id)}
                  conNumero={conNumero}
                  onAgregar={() => onAgregar(fila)}
                  onQuitar={() => onQuitar(fila.id)}
                  onRevisar={onRevisar}
                />
              ))}
            </ul>
          )}
          {encontrados.resultado.hasMore && (
            <p className="text-xs text-muted-foreground">
              Hay mas coincidencias que las {encontrados.resultado.items.length} que se ven: escribe mas del nombre o
              mas cifras del numero.
            </p>
          )}
        </div>
      )}

      {agregados.length > 0 && (
        <div className="space-y-2 border-t border-border pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-medium">
              Agregados a mano <span className="tabular-nums text-muted-foreground">({agregados.length})</span>
            </h4>
            <Button type="button" variant="ghost" size="sm" onClick={onQuitarTodos}>
              Quitar todos los agregados
            </Button>
          </div>
          <ul aria-label="Agregados a mano" className="divide-y divide-border rounded-lg border border-border">
            {agregados.map((fila) => (
              <li key={fila.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="font-medium">{fila.name}</span>
                  {fila.phone && fila.phone !== fila.name && (
                    <span className="ml-2 font-mono text-xs text-muted-foreground">{fila.phone}</span>
                  )}
                  {conNumero && fila.channel && (
                    <span className="ml-2 text-xs text-muted-foreground">{fila.channel.number}</span>
                  )}
                </span>
                {delResultado && (
                  <span className="text-xs text-muted-foreground">
                    {delResultado.has(fila.id) ? "Tambien cumple los filtros" : "No cumple los filtros: va igual"}
                  </span>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => onQuitar(fila.id)}
                  aria-label={`Quitar a ${fila.name} de los agregados`}
                >
                  Quitar
                </Button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            {chats(agregados.length)} {agregados.length === 1 ? "agregado" : "agregados"} a mano. Se suman a lo que
            elijas de la busqueda sin repetirse.
          </p>
        </div>
      )}
    </section>
  );
}

function FilaEncontrada({
  fila,
  agregado,
  elegidoDeLaBusqueda,
  conNumero,
  onAgregar,
  onQuitar,
  onRevisar,
}: {
  fila: SegmentConversation;
  agregado: boolean;
  elegidoDeLaBusqueda: boolean;
  conNumero: boolean;
  onAgregar: () => void;
  onQuitar: () => void;
  onRevisar: (fila: SegmentConversation, desde: HTMLElement) => void;
}) {
  return (
    <li className={cn("flex flex-wrap items-start gap-x-3 gap-y-2 px-3 py-2.5", agregado && "bg-primary/5")}>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="truncate text-sm font-medium">{fila.name}</span>
          {fila.phone && fila.phone !== fila.name && (
            <span className="font-mono text-xs text-muted-foreground">{fila.phone}</span>
          )}
          {agregado && <Badge>Agregado a mano</Badge>}
          {!agregado && elegidoDeLaBusqueda && <Badge>Ya elegido en los resultados</Badge>}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>
            Escribio:{" "}
            {fila.lastInboundAt ? (
              <time dateTime={fila.lastInboundAt}>{momentoLegible(fila.lastInboundAt)}</time>
            ) : (
              "nunca"
            )}
          </span>
          <span aria-hidden>·</span>
          <span>{ESTADO_DEL_CHAT[fila.status] ?? fila.status}</span>
          {conNumero && fila.channel && (
            <>
              <span aria-hidden>·</span>
              <span>{fila.channel.number}</span>
            </>
          )}
          {fila.tags.length > 0 && (
            <>
              <span aria-hidden>·</span>
              <span>{fila.tags.map((t) => t.name).join(", ")}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={(e) => onRevisar(fila, e.currentTarget)}
          aria-label={`Revisar el chat de ${fila.name}`}
        >
          Revisar
        </Button>
        {agregado ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onQuitar}
            aria-label={`Quitar a ${fila.name} de los agregados`}
          >
            Quitar
          </Button>
        ) : (
          <Button type="button" size="sm" onClick={onAgregar} aria-label={`Agregar a ${fila.name}`}>
            <UserPlus aria-hidden />
            Agregar
          </Button>
        )}
      </div>
    </li>
  );
}
