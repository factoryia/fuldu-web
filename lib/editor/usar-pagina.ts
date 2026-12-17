"use client";

import { useCallback, useRef, useState } from "react";

import { nuevoBloque } from "@/lib/editor/pagina";
import type { BloqueGuardado, PaginaGuardada } from "@/lib/editor/tipos";

/**
 * El estado de la pagina que se esta editando, con deshacer y rehacer.
 *
 * <h3>El historial no es un lujo</h3>
 *
 * Aqui se borran secciones enteras con un clic. Sin deshacer, un clic
 * equivocado se lleva un rato de trabajo y no hay forma de recuperarlo: la
 * pagina guardada es la de la ultima vez que se publico. Cuesta veinte lineas
 * y evita la peor llamada de soporte que existe.
 *
 * Se guardan hasta 50 pasos. Mas no sirve -nadie deshace cincuenta veces- y
 * cada paso es una copia entera de la pagina.
 */
const TOPE_HISTORIAL = 50;

export function usarPagina(inicial: PaginaGuardada) {
  const [pagina, setPaginaBruta] = useState<PaginaGuardada>(inicial);
  const [seleccion, setSeleccion] = useState<string | null>(null);

  const atras = useRef<PaginaGuardada[]>([]);
  const adelante = useRef<PaginaGuardada[]>([]);
  const [, refrescar] = useState(0);

  const aplicar = useCallback((siguiente: PaginaGuardada) => {
    setPaginaBruta((actual) => {
      atras.current = [...atras.current, actual].slice(-TOPE_HISTORIAL);
      adelante.current = [];
      return siguiente;
    });
    refrescar((n) => n + 1);
  }, []);

  const deshacer = useCallback(() => {
    setPaginaBruta((actual) => {
      const previo = atras.current.at(-1);
      if (!previo) return actual;
      atras.current = atras.current.slice(0, -1);
      adelante.current = [...adelante.current, actual];
      return previo;
    });
    refrescar((n) => n + 1);
  }, []);

  const rehacer = useCallback(() => {
    setPaginaBruta((actual) => {
      const siguiente = adelante.current.at(-1);
      if (!siguiente) return actual;
      adelante.current = adelante.current.slice(0, -1);
      atras.current = [...atras.current, actual];
      return siguiente;
    });
    refrescar((n) => n + 1);
  }, []);

  const cambiarProps = useCallback(
    (id: string, props: Record<string, unknown>) => {
      aplicar({
        ...pagina,
        content: pagina.content.map((b) => (b.props.id === id ? { ...b, props: { ...b.props, ...props } } : b)),
      });
    },
    [aplicar, pagina],
  );

  const mover = useCallback(
    (id: string, delta: number) => {
      const i = pagina.content.findIndex((b) => b.props.id === id);
      const j = i + delta;
      if (i < 0 || j < 0 || j >= pagina.content.length) return;
      const content = [...pagina.content];
      [content[i], content[j]] = [content[j], content[i]];
      aplicar({ ...pagina, content });
    },
    [aplicar, pagina],
  );

  const moverA = useCallback(
    (id: string, destino: number) => {
      const i = pagina.content.findIndex((b) => b.props.id === id);
      if (i < 0 || destino < 0 || destino > pagina.content.length) return;
      const content = [...pagina.content];
      const [bloque] = content.splice(i, 1);
      content.splice(destino > i ? destino - 1 : destino, 0, bloque);
      aplicar({ ...pagina, content });
    },
    [aplicar, pagina],
  );

  const borrar = useCallback(
    (id: string) => {
      aplicar({ ...pagina, content: pagina.content.filter((b) => b.props.id !== id) });
      setSeleccion((s) => (s === id ? null : s));
    },
    [aplicar, pagina],
  );

  const duplicar = useCallback(
    (id: string) => {
      const i = pagina.content.findIndex((b) => b.props.id === id);
      if (i < 0) return;
      const copia = nuevoBloque(pagina.content[i].type);
      if (!copia) return;
      // Se copian las propiedades pero NUNCA el id: dos bloques con el mismo
      // id hacen que editar uno cambie el otro.
      copia.props = { ...JSON.parse(JSON.stringify(pagina.content[i].props)), id: copia.props.id };
      const content = [...pagina.content];
      content.splice(i + 1, 0, copia);
      aplicar({ ...pagina, content });
      setSeleccion(copia.props.id);
    },
    [aplicar, pagina],
  );

  const insertar = useCallback(
    (tipo: string, indice?: number) => {
      const bloque = nuevoBloque(tipo);
      if (!bloque) return;
      const content = [...pagina.content];
      content.splice(indice ?? content.length, 0, bloque);
      aplicar({ ...pagina, content });
      setSeleccion(bloque.props.id);
    },
    [aplicar, pagina],
  );

  const reemplazar = useCallback(
    (siguiente: PaginaGuardada) => {
      aplicar(siguiente);
      setSeleccion(null);
    },
    [aplicar],
  );

  const bloque: BloqueGuardado | null =
    pagina.content.find((b) => b.props.id === seleccion) ?? null;

  return {
    pagina,
    seleccion,
    setSeleccion,
    bloque,
    cambiarProps,
    mover,
    moverA,
    borrar,
    duplicar,
    insertar,
    reemplazar,
    deshacer,
    rehacer,
    puedeDeshacer: atras.current.length > 0,
    puedeRehacer: adelante.current.length > 0,
  };
}
