"use client";

import { useEffect, useRef, useState } from "react";

import { cargarProductosAction } from "@/lib/actions/productos";
import type { FiltroDeCatalogo } from "@/lib/api";
import type { ProductPage } from "@/types";

/** Cuanto espera la busqueda a que se deje de escribir antes de pedir. */
export const ESPERA_AL_ESCRIBIR_MS = 300;

export interface VistaDelCatalogo {
  filtro: FiltroDeCatalogo;
  /** Desde cero, como el backend. */
  page: number;
  size: number;
}

/**
 * Una tabla del catalogo paginada EN EL BACKEND.
 *
 * Antes la pantalla recibia los 858 productos (3,6 MB, casi todo URLs firmadas)
 * y paginaba en memoria. Ahora la primera pagina llega con el servidor y cada
 * cambio de pagina o de filtro pide solo esa pagina.
 *
 * Lo que cuida:
 * - **Lo que ya se ve no se borra mientras carga.** `cargando` es para un
 *   indicador local; la tabla anterior sigue ahi hasta que llega la nueva.
 * - **Respuestas fuera de orden.** Si se pide la pagina 3 y enseguida la 4,
 *   la 3 puede llegar despues: cada pedido lleva un numero y solo pinta el
 *   ultimo.
 * - **Escribir no dispara un pedido por letra**: la busqueda espera
 *   ESPERA_AL_ESCRIBIR_MS.
 * - **Una pagina que dejo de existir** (se borraron productos) salta a la
 *   ultima que si existe.
 */
export function useCatalogoPaginado({
  businessId,
  inicial,
  alCambiarFiltro,
  filtroInicial = {},
  alCambiarVista,
}: {
  businessId: string;
  /** La primera pagina, con {@code filtroInicial}, que ya trajo el servidor. */
  inicial: ProductPage;
  /** Se llama cuando sale el pedido de un filtro nuevo (no al cambiar de pagina). */
  alCambiarFiltro?: (filtro: FiltroDeCatalogo) => void;
  /** El filtro con que se pidio la primera pagina (un enlace con ?stock=agotado). */
  filtroInicial?: FiltroDeCatalogo;
  /** Se llama con cada pedido, tambien al cambiar de pagina: para anotar donde se esta. */
  alCambiarVista?: (vista: VistaDelCatalogo) => void;
}) {
  const [vista, setVista] = useState<VistaDelCatalogo>({ filtro: filtroInicial, page: inicial.page, size: inicial.size });
  const [pagina, setPagina] = useState<ProductPage>(inicial);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // La ultima vista pedida: la que componen los cambios seguidos (un filtro
  // mientras corre la espera de la busqueda) y la que repite "Reintentar".
  const ultima = useRef<VistaDelCatalogo>({ filtro: filtroInicial, page: inicial.page, size: inicial.size });
  const pedido = useRef(0);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (espera.current) clearTimeout(espera.current);
      // Lo que llegue despues de salir ya no cuenta (ni mueve la direccion de otra pantalla).
      pedido.current++;
    },
    [],
  );

  async function cargar(v: VistaDelCatalogo) {
    if (espera.current) {
      clearTimeout(espera.current);
      espera.current = null;
    }
    ultima.current = v;
    const n = ++pedido.current;
    alCambiarVista?.(v);
    setVista(v);
    setCargando(true);
    setError(null);

    const r = await cargarProductosAction(businessId, v.filtro, { page: v.page, size: v.size });
    if (n !== pedido.current) return;

    if (!r.ok) {
      setCargando(false);
      setError(r.message);
      return;
    }
    const ultimaPagina = Math.max(0, Math.ceil(r.pagina.total / v.size) - 1);
    if (r.pagina.items.length === 0 && v.page > ultimaPagina) {
      void cargar({ ...v, page: ultimaPagina });
      return;
    }
    setPagina(r.pagina);
    setCargando(false);
  }

  /** Cambia filtros y vuelve a la primera pagina. Con `esperar`, aguarda a que se deje de escribir. */
  function filtrar(cambios: Partial<FiltroDeCatalogo>, { esperar = false } = {}) {
    const v: VistaDelCatalogo = { filtro: { ...ultima.current.filtro, ...cambios }, page: 0, size: ultima.current.size };
    const despachar = () => {
      alCambiarFiltro?.(v.filtro);
      void cargar(v);
    };
    if (!esperar) {
      despachar();
      return;
    }
    // El campo se actualiza ya; el pedido, cuando se deja de escribir.
    ultima.current = v;
    setVista(v);
    if (espera.current) clearTimeout(espera.current);
    espera.current = setTimeout(despachar, ESPERA_AL_ESCRIBIR_MS);
  }

  return {
    /** Los filtros elegidos (los campos los muestran aunque el pedido siga en camino). */
    filtro: vista.filtro,
    /** La pagina pedida, desde cero. */
    page: vista.page,
    size: vista.size,
    /** Lo ultimo que llego: se sigue viendo mientras carga lo siguiente. */
    datos: pagina,
    cargando,
    error,
    filtrar,
    /** Una vista completa: otro filtro, otra pagina y otro tamano a la vez. */
    irAVista: (v: VistaDelCatalogo) => void cargar(v),
    irAPagina: (page: number) => void cargar({ ...ultima.current, page }),
    cambiarTamano: (size: number) => void cargar({ ...ultima.current, page: 0, size }),
    recargar: () => void cargar(ultima.current),
  };
}
