"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import type { InboxEstado } from "@/lib/inbox-nav";
import type { Conversation, InboxCounts, InboxPage } from "@/types";

/** Lo que devuelve pedir una pagina al servidor: la accion, o un doble en las pruebas. */
export type CargarPagina = (opts: {
  channelId?: string;
  tagId?: string;
  estado?: InboxEstado;
  pruebas?: boolean;
  before?: string;
  beforeId?: string;
}) => Promise<
  | { ok: true; items: Conversation[]; hasMore: boolean; counts: InboxCounts | null }
  | { ok: false; message: string }
>;

/**
 * La clave de una bandeja: negocio, canal, etiqueta y estado.
 *
 * Es lo que separa unos datos de otros. Lo que se cargo para el numero A vive
 * bajo su clave y nunca se pinta bajo la de B: al cambiar de numero -o de
 * etiqueta- se cambia de clave, y una clave nueva empieza vacia. Sin eso, al
 * pulsar "Lead caliente" se veria un instante la lista anterior como si fuera
 * el resultado del filtro. Lo mismo al pasar de la bandeja a Archivados: la
 * lista de abiertas no se pinta ni un instante como si fuera la de archivadas.
 */
export function claveDeBandeja(
  businessId: string,
  numero: string | undefined,
  etiqueta?: string,
  estado?: InboxEstado,
  pruebas = false,
) {
  const clave = `${businessId}:${numero ?? "todos"}:${etiqueta ?? "todas"}:${estado ?? "ambos"}`;
  return pruebas ? `${clave}:pruebas` : clave;
}

/** La primera pagina de un canal, tal como la devolvio el servidor. */
type Cargada = { items: Conversation[]; hasMore: boolean; counts: InboxCounts | null };

type Estado = {
  clave: string;
  /** null mientras la primera pagina del canal no ha llegado. */
  cargada: Cargada | null;
  /** Las paginas siguientes, cargadas al llegar al final de la lista. */
  extra: Conversation[];
  /** Si queda mas despues de las paginas extra. null = manda la primera. */
  hasMoreExtra: boolean | null;
  error: string | null;
};

function vacio(clave: string): Estado {
  return { clave, cargada: null, extra: [], hasMoreExtra: null, error: null };
}

function sinRepetidos(primera: Conversation[], extra: Conversation[]) {
  const vistos = new Set(primera.map((c) => c.id));
  return [...primera, ...extra.filter((c) => !vistos.has(c.id))];
}

/**
 * La lista que toca mirar: la del negocio, la de un numero o la de una etiqueta.
 *
 * <h3>Por que existe</h3>
 *
 * El layout trae la bandeja del negocio pero no puede leer la URL, y la URL
 * es donde vive el numero elegido. Antes el panel filtraba en el navegador
 * la pagina del negocio -cincuenta hilos, de los que quiza dos eran del
 * numero pedido-, y los conteos se calculaban sobre esa pagina. Ahora, con
 * un numero en la URL, el panel le pide al servidor LA BANDEJA DE ESE CANAL:
 * la pagina, el cursor y los conteos son del canal, porque los hizo el
 * servidor sobre el canal.
 *
 * La ETIQUETA funciona igual y por lo mismo. Es el filtro dinamico de la
 * bandeja, y tampoco se resuelve en pantalla: una pagina de cincuenta hilos
 * del negocio recortada por etiqueta puede quedarse en tres, y los de esa
 * etiqueta que sean mas viejos que el corte no aparecerian nunca.
 *
 * El ESTADO -abiertas o archivadas- tambien. Filtrarlo en pantalla dejaba
 * Archivados vacio en cuanto los diez hilos mas recientes estaban abiertos, y
 * con la lista vacia no habia "Cargar mas" para llegar a los archivados: en
 * MvL el primero estaba en la posicion 113.
 *
 * <h3>Las reglas</h3>
 *
 * - Sin numero, sin etiqueta y en la bandeja de abiertas, la lista es la que
 *   trae el servidor (`inicial`, que el layout pide con estado "abiertas"),
 *   tal cual: no se vuelve a pedir.
 * - Con numero, con etiqueta o en Archivados, se pide con `channelId`, `tagId`
 *   y `estado` y se guarda bajo su clave. Cambiar cualquiera de los tres
 *   cambia de clave: la lista se vacia y se vuelve a pedir; nunca se muestran
 *   los hilos de la lista anterior mientras llega la nueva.
 * - Cada vez que el servidor vuelve a mandar `inicial` -eso es lo que hace
 *   `router.refresh()` cuando llega un aviso de la bandeja- la pagina se
 *   vuelve a pedir con los mismos filtros. Un aviso de otro canal solo cuesta
 *   una peticion; no puede meter hilos ajenos en esta lista.
 * - Las paginas siguientes se piden siempre con los mismos filtros.
 * - Los chats de prueba son otra lista: se piden siempre al servidor, que no
 *   los manda en la del negocio.
 */
export function useInboxPage({
  businessId,
  numero,
  etiqueta,
  estado: lista,
  pruebas = false,
  inicial,
  cargar,
}: {
  businessId: string;
  /** El id del canal elegido en la URL, o undefined para todo el negocio. */
  numero: string | undefined;
  /** El id de la etiqueta elegida como filtro, o undefined para no filtrar. */
  etiqueta?: string;
  /**
   * Abiertas o archivadas, tal como lo pide la URL. Undefined es "las dos",
   * igual que en el servidor; la bandeja siempre manda uno.
   */
  estado?: InboxEstado;
  /** Los chats de prueba del agente en vez de los de clientes. */
  pruebas?: boolean;
  /** La bandeja del negocio que trajo el servidor en esta respuesta. */
  inicial: InboxPage;
  /** Quien pide paginas al servidor. Tiene que ser estable entre renders. */
  cargar: CargarPagina;
}) {
  const clave = claveDeBandeja(businessId, numero, etiqueta, lista, pruebas);

  // Si lo que se mira lo tiene que resolver el servidor. Sin filtros, la
  // bandeja del negocio ya viene con la respuesta y pedirla otra vez seria un
  // viaje para traer lo mismo. Archivados nunca: lo que trae el layout son
  // las abiertas.
  const alServidor =
    pruebas || numero !== undefined || etiqueta !== undefined || lista === "archivadas";
  const [estado, setEstado] = useState<Estado>(() => vacio(clave));
  const [cargandoMas, setCargandoMas] = useState(false);

  // Cambio de clave: lo de la clave anterior se descarta EN ESTE MISMO
  // render, antes de pintar nada. Es el patron de React para ajustar estado
  // cuando cambia una prop, y evita un render con la lista del otro canal.
  if (estado.clave !== clave) {
    setEstado(vacio(clave));
  }
  const actual = estado.clave === clave ? estado : vacio(clave);

  // Cada peticion lleva su numero de version: una respuesta que llega tarde,
  // de un canal del que ya se salio, se descarta en vez de pisar la lista.
  const version = useRef(0);

  useEffect(() => {
    if (!alServidor) return;
    const mia = ++version.current;
    let cancelado = false;
    void cargar({
      channelId: numero,
      tagId: etiqueta,
      estado: lista,
      pruebas: pruebas || undefined,
    }).then((r) => {
      if (cancelado || mia !== version.current) return;
      setEstado((prev) => {
        if (prev.clave !== clave) return prev;
        if (!r.ok) {
          // Se marca como cargada para no quedarse en "cargando" para siempre.
          return { ...prev, cargada: prev.cargada ?? { items: [], hasMore: false, counts: null }, error: r.message };
        }
        return { ...prev, cargada: { items: r.items, hasMore: r.hasMore, counts: r.counts }, error: null };
      });
    });
    return () => {
      cancelado = true;
    };
  }, [alServidor, numero, etiqueta, lista, pruebas, clave, inicial, cargar]);

  // Sin filtros, la bandeja del negocio se lee tal cual de lo que trajo el
  // servidor: no pasa por el estado, asi que un refresco la actualiza sola.
  const cargadaItems = actual.cargada?.items;
  const primera = useMemo(
    () => (alServidor ? (cargadaItems ?? []) : inicial.items),
    [alServidor, cargadaItems, inicial.items],
  );
  const cargado = alServidor ? actual.cargada !== null : true;
  const counts = alServidor ? (actual.cargada?.counts ?? null) : inicial.counts;
  const hasMore =
    actual.hasMoreExtra ?? (alServidor ? (actual.cargada?.hasMore ?? false) : inicial.hasMore);

  const items = useMemo(() => sinRepetidos(primera, actual.extra), [primera, actual.extra]);

  const cargarMas = useCallback(async () => {
    if (!hasMore || cargandoMas || items.length === 0) return;
    const ultimo = items[items.length - 1];
    setCargandoMas(true);
    // Con los mismos filtros que la primera pagina: la siguiente es de lo
    // mismo que se esta mirando, no de la bandeja entera: la siguiente de
    // Archivados es de archivados.
    const r = await cargar({
      channelId: numero,
      tagId: etiqueta,
      estado: lista,
      pruebas: pruebas || undefined,
      before: ultimo.lastMessageAt,
      beforeId: ultimo.id,
    });
    setEstado((prev) => {
      if (prev.clave !== clave) return prev;
      if (!r.ok) return { ...prev, error: r.message };
      const vistos = new Set([...primera, ...prev.extra].map((c) => c.id));
      const nuevos = r.items.filter((c) => !vistos.has(c.id));
      return { ...prev, extra: [...prev.extra, ...nuevos], hasMoreExtra: r.hasMore && nuevos.length > 0 };
    });
    setCargandoMas(false);
  }, [hasMore, cargandoMas, items, cargar, numero, etiqueta, lista, pruebas, clave, primera]);

  return {
    clave,
    items,
    hasMore,
    counts,
    cargado,
    cargandoMas,
    cargarMas,
    error: actual.error,
  };
}
