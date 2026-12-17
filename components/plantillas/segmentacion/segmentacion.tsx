"use client";

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ListFilter, MessageSquareOff, SearchX, Send } from "lucide-react";

import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { InboxCheck } from "@/components/inbox/inbox-check";
import {
  buscarContactosAction,
  buscarSegmentoAction,
  cargarFilasAction,
  ultimosMensajesAction,
  type Resultado,
} from "@/lib/actions/segmentacion";
import { estadoDelEncabezado } from "@/lib/seleccion";
import {
  agregarAMano,
  alternarEnElResultado,
  alternarPagina,
  chats,
  diaLegible,
  ESTADO_DEL_CHAT,
  estaElegido,
  etiquetasQueCoinciden,
  filtrosDeEntrada,
  filtrosIniciales,
  hoyEn,
  idsDeLaPagina,
  lineasDelEnvio,
  lineasDelSegmento,
  mismosFiltros,
  momentoLegible,
  motivoParaNoPreparar,
  problemaDeLosFiltros,
  quitarElegido,
  totalDePaginas,
  totalElegidos,
  type Eleccion,
  type EntradaDeSegmento,
  type FiltrosDeSegmento,
} from "@/lib/segmentacion";
import type {
  Message,
  SegmentationOptions,
  SegmentContactSearch,
  SegmentConversation,
  SegmentSearchResult,
  Tag,
} from "@/types";
import { PrepararEnvio, type AccionesDeCampana } from "../campanas/preparar-envio";
import { AgregarAMano } from "./agregar-a-mano";
import { FiltrosDelSegmento } from "./filtros";
import { InspeccionDelChat } from "./inspeccion";

/** Las lecturas que hace la pantalla. Se inyectan para probarla sin servidor. */
export interface AccionesDeSegmentacion {
  buscar: (businessId: string, filtros: FiltrosDeSegmento) => Promise<Resultado<SegmentSearchResult>>;
  filas: (businessId: string, ids: string[]) => Promise<Resultado<SegmentConversation[]>>;
  mensajes: (conversationId: string) => Promise<Resultado<Message[]>>;
  /** Chats por nombre o telefono, para agregarlos a mano. */
  contactos: (businessId: string, texto: string) => Promise<Resultado<SegmentContactSearch>>;
}

const ACCIONES: AccionesDeSegmentacion = {
  buscar: buscarSegmentoAction,
  filas: cargarFilasAction,
  mensajes: ultimosMensajesAction,
  contactos: buscarContactosAction,
};

const NADA_ELEGIDO: Eleccion = { deLaBusqueda: new Set(), aMano: new Map() };

/** El chat que se esta revisando y de donde se abrio. */
interface Revision {
  chat: SegmentConversation;
  /** true = de los resultados de la busqueda; false = de la busqueda por nombre o numero. */
  deLaBusqueda: boolean;
}

/** Lo que devolvio la ultima busqueda, con los filtros con que se hizo. */
interface Busqueda {
  filtros: FiltrosDeSegmento;
  resultado: SegmentSearchResult;
}

/**
 * Buscar chats por segmento y elegir cuales interesan (fase 1 de los envios
 * segmentados, docs/auditoria-envios-segmentados-plantillas.md).
 *
 * <b>Buscar no envia nada.</b> Esta pantalla busca, deja revisar y lleva la
 * cuenta de una seleccion que vive solo aqui, en el navegador. Con chats
 * elegidos aparece "Preparar envio" (fase 2): abre el asistente de campana, que
 * no envia hasta que se confirme, y solo con la busqueda al dia y de un solo
 * numero.
 *
 * <h3>La seleccion</h3>
 *
 * Son dos conjuntos que no se pisan (ver Eleccion en lib/segmentacion).
 *
 * Los elegidos de la busqueda: ids DENTRO del resultado de la ultima busqueda.
 * Ese resultado es fijo: el servidor devuelve todos sus ids de una vez, asi que
 * el total, las paginas y "seleccionar todos" hablan siempre del mismo
 * conjunto aunque mientras tanto alguien escriba o cambie una etiqueta.
 *
 * - Una busqueda nueva empieza sin nada elegido de la busqueda, y si habia algo
 *   se dice. Conservarlo mezclaria chats de dos segmentos sin que se note.
 * - Cambiar un filtro sin buscar no los toca, pero los congela: lo que se ve es
 *   de la busqueda anterior y la pantalla lo avisa.
 * - Revisar un chat no los toca: el panel se abre encima de la lista.
 * - "Esta pagina" y "todos los resultados" son dos controles distintos, cada
 *   uno con su numero.
 *
 * Los agregados a mano: chats buscados por nombre o numero, que no tienen que
 * cumplir los filtros. No dependen de ninguna busqueda, asi que nada de lo de
 * arriba los quita; solo quitarlos. Si uno tambien sale en el resultado, su
 * casilla aparece marcada y quitarla lo quita.
 */
export function Segmentacion({
  businessId,
  opciones,
  etiquetas,
  acciones = ACCIONES,
  accionesDeCampana,
  ahora,
  entrada,
}: {
  businessId: string;
  opciones: SegmentationOptions;
  etiquetas: Tag[];
  /**
   * Llegar con una busqueda hecha (Clientes > Enviar plantilla): sus filtros,
   * y si se eligen todos los resultados. Se busca sola al abrir.
   */
  entrada?: EntradaDeSegmento;
  acciones?: AccionesDeSegmentacion;
  /** Las del asistente de envio; por defecto, las del servidor. */
  accionesDeCampana?: AccionesDeCampana;
  /** Solo para las pruebas: el instante que se toma como "hoy". */
  ahora?: Date;
}) {
  const hoy = hoyEn(opciones.timeZone, ahora);
  const [formulario, setFormulario] = useState<FiltrosDeSegmento>(() =>
    entrada ? filtrosDeEntrada(entrada, opciones.timeZone, ahora) : filtrosIniciales(opciones.timeZone, ahora),
  );
  const [problema, setProblema] = useState<string | null>(null);

  const [buscando, setBuscando] = useState(false);
  const [errorDeBusqueda, setErrorDeBusqueda] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);

  const [eleccion, setEleccion] = useState<Eleccion>(NADA_ELEGIDO);
  const [aviso, setAviso] = useState<string | null>(null);

  const [pagina, setPagina] = useState(1);
  const [filas, setFilas] = useState<ReadonlyMap<string, SegmentConversation>>(() => new Map());
  const [noDisponibles, setNoDisponibles] = useState<ReadonlySet<string>>(() => new Set());
  const [cargandoPagina, setCargandoPagina] = useState(false);
  const [errorDePagina, setErrorDePagina] = useState<string | null>(null);

  const [inspeccionada, setInspeccionada] = useState<Revision | null>(null);
  const disparador = useRef<HTMLElement | null>(null);
  const [preparandoEnvio, setPreparandoEnvio] = useState(false);

  // Cada busqueda lleva un numero: la respuesta (o la pagina) de una busqueda
  // vieja que llegue tarde no pisa la nueva.
  const turno = useRef(0);

  const porPagina = opciones.pageSize;
  const sinNumeros = opciones.channels.length === 0;
  const desactualizada = busqueda !== null && !mismosFiltros(formulario, busqueda.filtros);
  const seleccion = eleccion.deLaBusqueda;
  const total = totalElegidos(eleccion);

  // Para decir de cada agregado si tambien cumple los filtros: solo con una
  // busqueda al dia, que si no se compara con otros filtros.
  const delResultado = useMemo(
    () => (busqueda && !desactualizada ? new Set(busqueda.resultado.ids) : null),
    [busqueda, desactualizada],
  );

  /**
   * @param elegirTodos al terminar, todos los resultados quedan elegidos (se
   *                    llega desde Clientes con la lista que alli se eligio).
   */
  async function buscar({ elegirTodos = false }: { elegirTodos?: boolean } = {}) {
    const motivo = problemaDeLosFiltros(formulario);
    setProblema(motivo);
    if (motivo) return;

    const filtros = { ...formulario, etiquetas: [...formulario.etiquetas] };
    const esta = ++turno.current;
    const habia = seleccion.size;
    const agregados = eleccion.aMano.size;

    setBuscando(true);
    setErrorDeBusqueda(null);
    setErrorDePagina(null);
    // Una pagina de la busqueda anterior que siga en camino ya no cuenta (su
    // respuesta se descarta por el turno): no puede dejar la carga colgada.
    setCargandoPagina(false);
    setInspeccionada(null);
    // Lo anterior se quita ya: mientras se busca no se ensena un resultado que
    // no es el de estos filtros.
    setBusqueda(null);
    // Los agregados a mano no son de ninguna busqueda: se quedan.
    setEleccion((e) => ({ deLaBusqueda: new Set(), aMano: e.aMano }));
    setAviso(
      habia > 0
        ? `Busqueda nueva: se quito la seleccion anterior (${chats(habia)}). Vuelve a elegir sobre estos resultados.${
            agregados > 0 ? ` Los agregados a mano (${agregados}) se conservan.` : ""
          }`
        : null,
    );

    const r = await acciones.buscar(businessId, filtros);
    if (esta !== turno.current) return;
    setBuscando(false);
    if (!r.ok) {
      setErrorDeBusqueda(r.mensaje);
      return;
    }
    setBusqueda({ filtros, resultado: r.valor });
    setPagina(1);
    setFilas(new Map(r.valor.items.map((f) => [f.id, f])));
    setNoDisponibles(new Set());
    if (elegirTodos) setEleccion((e) => ({ deLaBusqueda: new Set(r.valor.ids), aMano: e.aMano }));
  }

  // Llegando con una busqueda hecha, se hace sola una vez. El temporizador
  // (y no la llamada directa) deja que el doble montaje de desarrollo la
  // cancele y la repita una sola vez.
  const buscarAlLlegar = useEffectEvent(() => void buscar({ elegirTodos: entrada?.elegirTodos ?? false }));
  const claveDeEntrada = entrada ? `${entrada.etiqueta}|${entrada.canal ?? ""}|${entrada.desde}` : null;
  useEffect(() => {
    if (claveDeEntrada === null) return;
    const t = window.setTimeout(() => buscarAlLlegar(), 0);
    return () => window.clearTimeout(t);
  }, [claveDeEntrada]);

  async function irAPagina(n: number) {
    if (!busqueda) return;
    setPagina(n);
    setErrorDePagina(null);
    const ids = idsDeLaPagina(busqueda.resultado.ids, n, porPagina);
    const faltan = ids.filter((id) => !filas.has(id) && !noDisponibles.has(id));
    if (faltan.length === 0) return;

    const esta = turno.current;
    setCargandoPagina(true);
    const r = await acciones.filas(businessId, faltan);
    if (esta !== turno.current) return;
    setCargandoPagina(false);
    if (!r.ok) {
      setErrorDePagina(r.mensaje);
      return;
    }
    const llegaron = new Set(r.valor.map((f) => f.id));
    const perdidos = faltan.filter((id) => !llegaron.has(id));
    setFilas((antes) => {
      const siguiente = new Map(antes);
      for (const f of r.valor) siguiente.set(f.id, f);
      return siguiente;
    });
    if (perdidos.length > 0) {
      setNoDisponibles((antes) => new Set([...antes, ...perdidos]));
      // Un chat que ya no esta (se borro desde la busqueda) no puede seguir
      // contando como seleccionado sin que se vea: se quita y se dice.
      const seleccionadosPerdidos = perdidos.filter((id) => seleccion.has(id));
      if (seleccionadosPerdidos.length > 0) {
        setEleccion((antes) => ({
          deLaBusqueda: new Set([...antes.deLaBusqueda].filter((id) => !perdidos.includes(id))),
          aMano: antes.aMano,
        }));
        setAviso(
          `${chats(seleccionadosPerdidos.length)} de esta pagina ya no ${
            seleccionadosPerdidos.length === 1 ? "esta disponible y se quito" : "estan disponibles y se quitaron"
          } de la seleccion.`,
        );
      }
    }
  }

  const abrir = useCallback((chat: SegmentConversation, desde: HTMLElement) => {
    disparador.current = desde;
    setInspeccionada({ chat, deLaBusqueda: true });
  }, []);

  const abrirEncontrado = useCallback((chat: SegmentConversation, desde: HTMLElement) => {
    disparador.current = desde;
    setInspeccionada({ chat, deLaBusqueda: false });
  }, []);

  const cerrar = useCallback(() => {
    setInspeccionada(null);
    // El foco vuelve a donde estaba, no al principio de la pagina.
    disparador.current?.focus();
  }, []);

  const etiquetasPorId = new Map(etiquetas.map((t) => [t.id, t]));
  const varios = opciones.channels.length > 1;
  const canalDeLaBusqueda = busqueda?.filtros.canal ?? null;
  // Lo que va al envio: los de la busqueda en el orden del resultado (el
  // ultimo que escribio, primero) y los agregados en el orden en que se agregaron.
  const idsDeLaBusqueda = busqueda ? busqueda.resultado.ids.filter((id) => seleccion.has(id)) : [];
  const idsAgregados = [...eleccion.aMano.keys()];

  return (
    <section aria-labelledby="segmentacion-titulo" className="space-y-5">
      <div className="space-y-1.5">
        <h2 id="segmentacion-titulo" className="text-base font-semibold">
          Segmentar chats
        </h2>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Busca chats de WhatsApp por la fecha del ultimo mensaje del cliente y por etiquetas, revisalos y elige
          cuales te interesan. Buscar <strong className="font-medium text-foreground">no envia mensajes</strong>: para
          escribirles, prepara un envio con una plantilla, y nada sale hasta que lo confirmes. Tambien puedes buscar a
          alguien por nombre o numero y agregarlo a mano aunque no cumpla los filtros. Que un chat aparezca aqui no
          significa que el cliente haya aceptado recibir mensajes.
        </p>
      </div>

      {entrada?.origen === "clientes" && (
        <Alert variant="info" title="Vienes de Clientes">
          Los clientes que elegiste estan en su lista de difusion y quedan elegidos aqui abajo. Revisalos y pulsa
          Preparar envio para escoger la plantilla: nada se envia hasta que confirmes.
        </Alert>
      )}

      {sinNumeros ? (
        <div className="rounded-xl border border-border">
          <EmptyState
            icon={MessageSquareOff}
            title="No hay numeros de WhatsApp conectados"
            description="Solo se buscan chats de los numeros de WhatsApp del negocio (por Meta o por YCloud). Conecta uno en Ajustes para usar esta seccion."
          />
        </div>
      ) : (
        <>
          <FiltrosDelSegmento
            valor={formulario}
            onChange={(f) => {
              setFormulario(f);
              setProblema(null);
            }}
            onBuscar={() => void buscar()}
            onRestablecer={() => {
              setFormulario(filtrosIniciales(opciones.timeZone, ahora));
              setProblema(null);
            }}
            etiquetas={etiquetas}
            canales={opciones.channels}
            hoy={hoy}
            buscando={buscando}
            problema={problema}
          />

          <p className="text-xs text-muted-foreground">
            Se busca en {opciones.channels.length === 1 ? "el numero" : "los numeros"}{" "}
            {opciones.channels.map((c) => c.number).join(", ")}. No entran los chats desactivados por abandono ni
            las conversaciones del equipo con el asistente. Como mucho {chats(opciones.maxResults)} por busqueda.
          </p>

          {/* Una sola region que anuncia los cambios de estado. */}
          <div role="status" aria-live="polite" className="sr-only">
            {buscando
              ? "Buscando chats"
              : busqueda
                ? `${chats(busqueda.resultado.total)} encontrados, ${total} seleccionados`
                : total > 0
                  ? `${total} seleccionados`
                  : ""}
          </div>

          {aviso && (
            <Alert variant="info" className="items-start">
              <span className="flex flex-wrap items-center gap-x-3">
                {aviso}
                <button
                  type="button"
                  onClick={() => setAviso(null)}
                  className="text-xs underline underline-offset-2 hover:text-foreground"
                >
                  Entendido
                </button>
              </span>
            </Alert>
          )}

          <Resultados
            buscando={buscando}
            error={errorDeBusqueda}
            onReintentar={() => void buscar()}
            busqueda={busqueda}
            desactualizada={desactualizada}
            etiquetasPorId={etiquetasPorId}
            canales={opciones.channels}
            eleccion={eleccion}
            onEleccion={setEleccion}
            pagina={pagina}
            porPagina={porPagina}
            maximo={opciones.maxResults}
            onPagina={(n) => void irAPagina(n)}
            filas={filas}
            noDisponibles={noDisponibles}
            cargandoPagina={cargandoPagina}
            errorDePagina={errorDePagina}
            onAbrir={abrir}
          />

          <AgregarAMano
            businessId={businessId}
            buscar={acciones.contactos}
            eleccion={eleccion}
            delResultado={delResultado}
            conNumero={varios}
            onAgregar={(fila) => setEleccion((e) => agregarAMano(e, fila))}
            onQuitar={(id) => setEleccion((e) => quitarElegido(e, id))}
            onQuitarTodos={() => setEleccion((e) => ({ deLaBusqueda: e.deLaBusqueda, aMano: new Map() }))}
            onRevisar={abrirEncontrado}
          />

          {total > 0 && (
            <BarraDeEnvio
              deLaBusqueda={seleccion.size}
              agregados={eleccion.aMano.size}
              motivo={motivoParaNoPreparar({
                eleccion,
                desactualizada,
                canales: opciones.channels,
                canalDeLaBusqueda,
              })}
              onPreparar={() => setPreparandoEnvio(true)}
            />
          )}
        </>
      )}

      {preparandoEnvio && (
        <PrepararEnvio
          businessId={businessId}
          // Los filtros solo viajan si se eligio algo de su busqueda.
          filtros={busqueda && idsDeLaBusqueda.length > 0 ? busqueda.filtros : null}
          ids={idsDeLaBusqueda}
          agregados={idsAgregados}
          segmento={lineasDelEnvio(
            busqueda?.filtros ?? null,
            idsDeLaBusqueda.length,
            idsAgregados.length,
            (id) => etiquetasPorId.get(id)?.name,
            {
              varios,
              elegido: canalDeLaBusqueda ? opciones.channels.find((c) => c.id === canalDeLaBusqueda)?.number : null,
            },
          )}
          onCerrar={() => setPreparandoEnvio(false)}
          acciones={accionesDeCampana}
          ahora={ahora}
        />
      )}

      {inspeccionada && (!inspeccionada.deLaBusqueda || busqueda) && (
        <InspeccionDelChat
          chat={inspeccionada.chat}
          etiquetasBuscadas={inspeccionada.deLaBusqueda && busqueda ? busqueda.filtros.etiquetas : []}
          rango={
            inspeccionada.deLaBusqueda && busqueda
              ? `${diaLegible(busqueda.filtros.desde)} al ${diaLegible(busqueda.filtros.hasta)}`
              : null
          }
          seleccionado={estaElegido(eleccion, inspeccionada.chat.id)}
          // Lo de la busqueda se congela con los filtros cambiados; agregar a mano, no.
          puedeSeleccionar={!inspeccionada.deLaBusqueda || !desactualizada}
          onAlternar={() =>
            setEleccion((e) =>
              estaElegido(e, inspeccionada.chat.id)
                ? quitarElegido(e, inspeccionada.chat.id)
                : inspeccionada.deLaBusqueda
                  ? alternarEnElResultado(e, inspeccionada.chat.id)
                  : agregarAMano(e, inspeccionada.chat),
            )
          }
          onCerrar={cerrar}
          cargarMensajes={acciones.mensajes}
        />
      )}
    </section>
  );
}

function Resultados({
  buscando,
  error,
  onReintentar,
  busqueda,
  desactualizada,
  etiquetasPorId,
  canales,
  eleccion,
  onEleccion,
  pagina,
  porPagina,
  maximo,
  onPagina,
  filas,
  noDisponibles,
  cargandoPagina,
  errorDePagina,
  onAbrir,
}: {
  buscando: boolean;
  error: string | null;
  onReintentar: () => void;
  busqueda: Busqueda | null;
  desactualizada: boolean;
  etiquetasPorId: Map<string, Tag>;
  canales: SegmentationOptions["channels"];
  eleccion: Eleccion;
  onEleccion: (e: Eleccion) => void;
  pagina: number;
  porPagina: number;
  maximo: number;
  onPagina: (n: number) => void;
  filas: ReadonlyMap<string, SegmentConversation>;
  noDisponibles: ReadonlySet<string>;
  cargandoPagina: boolean;
  errorDePagina: string | null;
  onAbrir: (chat: SegmentConversation, desde: HTMLElement) => void;
}) {
  if (buscando) {
    return (
      <div className="space-y-2 rounded-xl border border-border p-4" aria-busy="true">
        <p className="text-sm text-muted-foreground">Buscando chats...</p>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-14" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error" title="No se pudo hacer la busqueda">
        <span className="flex flex-wrap items-center gap-x-3">
          {error}
          <button type="button" onClick={onReintentar} className="underline underline-offset-2">
            Reintentar
          </button>
        </span>
      </Alert>
    );
  }

  if (!busqueda) {
    return (
      <div className="rounded-xl border border-dashed border-border">
        <EmptyState
          icon={ListFilter}
          title="Todavia no has buscado"
          description="Elige el rango de fechas y al menos una etiqueta, y pulsa Buscar chats. Los resultados aparecen aqui."
        />
      </div>
    );
  }

  const { filtros, resultado } = busqueda;
  const canalElegido = filtros.canal ? canales.find((c) => c.id === filtros.canal)?.number : null;
  // Los del resultado que estan elegidos, sea de la busqueda o a mano.
  const elegidosDelResultado = resultado.ids.filter((id) => estaElegido(eleccion, id)).length;

  const resumen = (
    <Resumen
      total={resultado.total}
      seleccionados={elegidosDelResultado}
      filtros={lineasDelSegmento(filtros, (id) => etiquetasPorId.get(id)?.name, {
        varios: canales.length > 1,
        elegido: canalElegido,
      })}
      desactualizada={desactualizada}
    />
  );

  if (resultado.exceedsLimit) {
    return (
      <div className="space-y-3">
        {resumen}
        <Alert variant="warning" title="Demasiados chats para revisar">
          Hay {chats(resultado.total)} con estos filtros, mas que el maximo de {chats(maximo)} por busqueda. Acota las
          fechas o elige etiquetas mas precisas.
        </Alert>
      </div>
    );
  }

  if (resultado.total === 0) {
    return (
      <div className="space-y-3">
        {resumen}
        <div className="rounded-xl border border-border">
          <EmptyState
            icon={SearchX}
            title="Ningun chat cumple estos filtros"
            description="Prueba con un rango mas amplio u otras etiquetas. Los chats cuyo cliente nunca escribio no tienen fecha y no aparecen."
          />
        </div>
      </div>
    );
  }

  const paginas = totalDePaginas(resultado.ids.length, porPagina);
  const idsPagina = idsDeLaPagina(resultado.ids, pagina, porPagina);
  const seleccionables = idsPagina.filter((id) => !noDisponibles.has(id));
  const encabezado = estadoDelEncabezado(
    new Set(seleccionables.filter((id) => estaElegido(eleccion, id))),
    seleccionables,
  );
  const todosSeleccionados = elegidosDelResultado >= resultado.ids.length - noDisponibles.size;
  const primero = (pagina - 1) * porPagina + 1;
  const ultimo = Math.min(pagina * porPagina, resultado.ids.length);
  const conNumero = canales.length > 1;

  return (
    <div className="space-y-3">
      {resumen}

      {desactualizada && (
        <div
          role="status"
          className="rounded-xl border border-[var(--warning,#b45309)]/30 bg-[var(--warning,#b45309)]/8 p-3 text-sm text-[var(--warning,#b45309)]"
        >
          Cambiaste los filtros. Lo que ves es de la busqueda anterior: pulsa <strong>Buscar chats</strong> para
          actualizarlo. Mientras tanto no se puede cambiar la seleccion.
        </div>
      )}

      <div
        className={cn(
          "overflow-hidden rounded-xl border border-border",
          desactualizada && "opacity-60",
        )}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border bg-muted/40 px-3 py-2">
          <InboxCheck
            checked={encabezado === "todos"}
            indeterminate={encabezado === "algunos"}
            onToggle={() => {
              if (!desactualizada) onEleccion(alternarPagina(eleccion, seleccionables));
            }}
            aria-label={
              encabezado === "todos"
                ? `Quitar los ${seleccionables.length} chats de esta pagina de la seleccion`
                : `Seleccionar los ${seleccionables.length} chats de esta pagina`
            }
          />
          <span className="text-xs text-muted-foreground">
            Esta pagina ({primero}-{ultimo})
          </span>
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {!todosSeleccionados && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={desactualizada}
                onClick={() =>
                  onEleccion({
                    deLaBusqueda: new Set(
                      resultado.ids.filter((id) => !noDisponibles.has(id) && !eleccion.aMano.has(id)),
                    ),
                    aMano: eleccion.aMano,
                  })
                }
              >
                {resultado.ids.length - noDisponibles.size === 1
                  ? "Seleccionar el chat"
                  : `Seleccionar los ${chats(resultado.ids.length - noDisponibles.size)}`}
              </Button>
            )}
            {eleccion.deLaBusqueda.size > 0 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={desactualizada}
                onClick={() => onEleccion({ deLaBusqueda: new Set(), aMano: eleccion.aMano })}
              >
                {/* Los agregados a mano no se tocan desde aqui: se quitan en su lista. */}
                {eleccion.aMano.size > 0 ? "Quitar los elegidos de la busqueda" : "Quitar toda la seleccion"}
              </Button>
            )}
          </span>
        </div>

        {errorDePagina && (
          <div className="border-b border-border p-3">
            <Alert variant="error">
              <span className="flex flex-wrap items-center gap-x-3">
                {errorDePagina}
                <button type="button" onClick={() => onPagina(pagina)} className="underline underline-offset-2">
                  Reintentar
                </button>
              </span>
            </Alert>
          </div>
        )}

        <ul aria-label={`Chats de la pagina ${pagina}`} aria-busy={cargandoPagina || undefined}>
          {idsPagina.map((id) => {
            const fila = filas.get(id);
            if (noDisponibles.has(id)) {
              return (
                <li key={id} className="border-b border-border px-3 py-3 text-sm text-muted-foreground last:border-b-0">
                  Este chat ya no esta disponible.
                </li>
              );
            }
            if (!fila) {
              return (
                <li key={id} className="border-b border-border px-3 py-3 last:border-b-0">
                  <Skeleton className="h-10" />
                </li>
              );
            }
            return (
              <FilaDelChat
                key={id}
                fila={fila}
                seleccionado={estaElegido(eleccion, id)}
                aMano={eleccion.aMano.has(id)}
                deshabilitado={desactualizada}
                etiquetasBuscadas={filtros.etiquetas}
                conNumero={conNumero}
                onAlternar={() => onEleccion(alternarEnElResultado(eleccion, id))}
                onAbrir={onAbrir}
              />
            );
          })}
        </ul>

        {paginas > 1 && (
          <nav
            aria-label="Paginas de resultados"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2"
          >
            <p className="text-xs text-muted-foreground">
              Mostrando {primero}-{ultimo} de {resultado.ids.length.toLocaleString("es-CO")} · Pagina {pagina} de{" "}
              {paginas}
            </p>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagina <= 1 || cargandoPagina}
                onClick={() => onPagina(pagina - 1)}
              >
                <ChevronLeft aria-hidden />
                Anterior
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={pagina >= paginas || cargandoPagina}
                onClick={() => onPagina(pagina + 1)}
              >
                Siguiente
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

/**
 * Lo que se puede hacer con la seleccion: preparar un envio, con lo elegido de
 * la busqueda y lo agregado a mano juntos. Lo de la busqueda solo con la
 * busqueda al dia (si no, es de otros filtros); todo, de un solo numero (cada
 * campana sale por uno). El motivo lo da motivoParaNoPreparar.
 */
function BarraDeEnvio({
  deLaBusqueda,
  agregados,
  motivo,
  onPreparar,
}: {
  deLaBusqueda: number;
  agregados: number;
  motivo: string | null;
  onPreparar: () => void;
}) {
  const seleccionados = deLaBusqueda + agregados;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm">
        <span className="font-medium" data-testid="para-enviar">
          {chats(seleccionados)}
        </span>{" "}
        {seleccionados === 1 ? "seleccionado" : "seleccionados"}.
        {agregados > 0 && (
          <span className="block text-xs text-muted-foreground">
            {deLaBusqueda.toLocaleString("es-CO")} de la busqueda y {agregados.toLocaleString("es-CO")}{" "}
            {agregados === 1 ? "agregado" : "agregados"} a mano, sin repetir.
          </span>
        )}
        {motivo && <span className="block text-xs text-muted-foreground">{motivo}</span>}
      </p>
      <Button type="button" disabled={motivo !== null} onClick={onPreparar}>
        <Send aria-hidden />
        Preparar envio
      </Button>
    </div>
  );
}

/** Lo que se busco y como va la seleccion, en una caja compacta encima de la lista. */
function Resumen({
  total,
  seleccionados,
  filtros,
  desactualizada,
}: {
  total: number;
  seleccionados: number;
  filtros: (string | null)[];
  desactualizada: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-start sm:justify-between">
      <dl className="flex gap-6">
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-subtle">Encontrados</dt>
          <dd className="text-lg font-semibold tabular-nums" data-testid="total">
            {total.toLocaleString("es-CO")}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] uppercase tracking-[0.06em] text-subtle">Seleccionados</dt>
          <dd className="text-lg font-semibold tabular-nums" data-testid="seleccionados">
            {seleccionados.toLocaleString("es-CO")}
          </dd>
        </div>
      </dl>
      <div className="min-w-0 space-y-1 sm:text-right">
        <Badge variant={desactualizada ? "warning" : "success"}>
          {desactualizada ? "Filtros cambiados sin buscar" : "Busqueda al dia"}
        </Badge>
        <ul className="space-y-0.5 text-xs text-muted-foreground" aria-label="Filtros aplicados">
          {filtros.filter(Boolean).map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function FilaDelChat({
  fila,
  seleccionado,
  aMano,
  deshabilitado,
  etiquetasBuscadas,
  conNumero,
  onAlternar,
  onAbrir,
}: {
  fila: SegmentConversation;
  seleccionado: boolean;
  /** Si esta elegido porque se agrego a mano (y no se va con una busqueda nueva). */
  aMano: boolean;
  deshabilitado: boolean;
  etiquetasBuscadas: string[];
  conNumero: boolean;
  onAlternar: () => void;
  onAbrir: (chat: SegmentConversation, desde: HTMLElement) => void;
}) {
  const coinciden = new Set(etiquetasQueCoinciden(fila, etiquetasBuscadas).map((t) => t.id));
  return (
    <li
      className={cn(
        "flex items-start gap-2 border-b border-border px-3 py-2.5 last:border-b-0",
        seleccionado && "bg-primary/5",
      )}
    >
      <InboxCheck
        checked={seleccionado}
        onToggle={() => {
          if (!deshabilitado) onAlternar();
        }}
        aria-label={`${seleccionado ? "Quitar" : "Seleccionar"} el chat de ${fila.name}`}
      />
      <div className="min-w-0 flex-1 space-y-1 pt-1.5">
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="truncate text-sm font-medium">{fila.name}</span>
          {fila.phone && fila.phone !== fila.name && (
            <span className="font-mono text-xs text-muted-foreground">{fila.phone}</span>
          )}
          {aMano && <Badge>Agregado a mano</Badge>}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>
            Escribio:{" "}
            {fila.lastInboundAt ? (
              <time dateTime={fila.lastInboundAt}>{momentoLegible(fila.lastInboundAt)}</time>
            ) : (
              "sin fecha"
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
        </p>
        {fila.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1" aria-label="Etiquetas del chat">
            {fila.tags.map((t) => (
              <li
                key={t.id}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px]",
                  coinciden.has(t.id)
                    ? "border-border bg-secondary font-medium text-foreground"
                    : "border-transparent text-muted-foreground",
                )}
              >
                <span style={{ backgroundColor: t.color }} className="size-1.5 rounded-full" aria-hidden />
                {t.name}
                {coinciden.has(t.id) && <span className="sr-only"> (buscada)</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1 shrink-0"
        onClick={(e) => onAbrir(fila, e.currentTarget)}
        aria-label={`Revisar el chat de ${fila.name}`}
      >
        Revisar
      </Button>
    </li>
  );
}
