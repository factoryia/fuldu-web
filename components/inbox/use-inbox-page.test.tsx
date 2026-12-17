import { act, renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CANAL_A, CANAL_B, conteos, etiqueta, hilo, NEGOCIO, pagina } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

import { claveDeBandeja, useInboxPage, type CargarPagina } from "./use-inbox-page";

/**
 * Un servidor de mentira: cada canal tiene su bandeja, y lo que se pidio
 * queda anotado para poder afirmar QUE se pidio.
 */
function servidor(porCanal: Record<string, Conversation[]>, tamano = 50) {
  const pedidos: Parameters<CargarPagina>[0][] = [];
  const cargar: CargarPagina = async (opts) => {
    pedidos.push(opts);
    const delCanal = porCanal[opts.channelId ?? "todos"] ?? [];
    // El filtro por etiqueta lo hace el servidor, igual que el del canal: lo
    // que llega al hook ya viene filtrado, con su pagina y su cursor.
    const todos = opts.tagId
      ? delCanal.filter((c) => c.tags.some((t) => t.id === opts.tagId))
      : delCanal;
    const desde = opts.beforeId ? todos.findIndex((c) => c.id === opts.beforeId) + 1 : 0;
    const items = todos.slice(desde, desde + tamano);
    return {
      ok: true,
      items,
      hasMore: desde + tamano < todos.length,
      counts: opts.beforeId ? null : conteos(todos.length),
    };
  };
  return { cargar, pedidos };
}

const deA = [hilo(CANAL_A, "+573001"), hilo(CANAL_A, "+573002"), hilo(CANAL_A, "+573003")];
const deB = [hilo(CANAL_B, "+573004"), hilo(CANAL_B, "+573005")];

function montar(
  numero: string | undefined,
  cargar: CargarPagina,
  inicial = pagina([...deA, ...deB]),
  etiqueta: string | undefined = undefined,
) {
  return renderHook(
    ({ numero, etiqueta, inicial }) =>
      useInboxPage({ businessId: NEGOCIO, numero, etiqueta, inicial, cargar }),
    { initialProps: { numero, etiqueta, inicial } },
  );
}

describe("useInboxPage", () => {
  it("8. con el canal A elegido, la pagina se pide al servidor con channelId=A", async () => {
    const { cargar, pedidos } = servidor({ [CANAL_A.id]: deA, [CANAL_B.id]: deB });

    const { result } = montar(CANAL_A.id, cargar);

    expect(result.current.cargado).toBe(false);
    expect(result.current.items).toEqual([]);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(pedidos).toEqual([{ channelId: CANAL_A.id }]);
    expect(result.current.items.map((c) => c.channelId)).toEqual([CANAL_A.id, CANAL_A.id, CANAL_A.id]);
  });

  it("9. al pasar a B se pide channelId=B y los hilos de A no se reutilizan", async () => {
    const { cargar, pedidos } = servidor({ [CANAL_A.id]: deA, [CANAL_B.id]: deB });
    const { result, rerender } = montar(CANAL_A.id, cargar);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    const inicial = pagina([...deA, ...deB]);

    rerender({ numero: CANAL_B.id, etiqueta: undefined, inicial });

    // Mientras llega B, no se muestra A: la clave cambio y la lista esta vacia.
    expect(result.current.clave).toBe(claveDeBandeja(NEGOCIO, CANAL_B.id));
    expect(result.current.cargado).toBe(false);
    expect(result.current.items).toEqual([]);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(pedidos.at(-1)).toEqual({ channelId: CANAL_B.id });
    expect(result.current.items.map((c) => c.channelId)).toEqual([CANAL_B.id, CANAL_B.id]);
    expect(result.current.items.some((c) => c.channelId === CANAL_A.id)).toBe(false);
  });

  it("sin numero, la bandeja del negocio es la que trajo el servidor y no se vuelve a pedir", () => {
    const { cargar, pedidos } = servidor({});

    const { result } = montar(undefined, cargar, pagina([...deA, ...deB], false, conteos(5)));

    expect(result.current.cargado).toBe(true);
    expect(result.current.items).toHaveLength(5);
    expect(result.current.counts?.todas).toBe(5);
    expect(pedidos).toEqual([]);
  });

  it("11. los conteos son los del canal que se mira, y cambian con el", async () => {
    const { cargar } = servidor({ [CANAL_A.id]: deA, [CANAL_B.id]: deB });
    const { result, rerender } = montar(CANAL_A.id, cargar, pagina([...deA, ...deB], false, conteos(5)));
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.counts?.todas).toBe(3);

    rerender({
      numero: CANAL_B.id,
      etiqueta: undefined,
      inicial: pagina([...deA, ...deB], false, conteos(5)),
    });

    expect(result.current.counts).toBeNull();
    await waitFor(() => expect(result.current.counts?.todas).toBe(2));
  });

  it("12. la pagina siguiente conserva el channelId y sigue sobre el canal", async () => {
    const muchos = Array.from({ length: 7 }, (_, i) => hilo(CANAL_A, `+57300${i}`));
    const { cargar, pedidos } = servidor({ [CANAL_A.id]: muchos, [CANAL_B.id]: deB }, 3);
    const { result } = montar(CANAL_A.id, cargar);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.items).toHaveLength(3);
    expect(result.current.hasMore).toBe(true);

    await act(() => result.current.cargarMas());
    await act(() => result.current.cargarMas());

    expect(pedidos.slice(1).map((p) => p.channelId)).toEqual([CANAL_A.id, CANAL_A.id]);
    expect(pedidos[1].beforeId).toBe(muchos[2].id);
    expect(pedidos[2].beforeId).toBe(muchos[5].id);
    expect(result.current.items.map((c) => c.id)).toEqual(muchos.map((c) => c.id));
    expect(result.current.hasMore).toBe(false);
    expect(result.current.items.every((c) => c.channelId === CANAL_A.id)).toBe(true);
  });

  it("13. un aviso de la bandeja (nuevo inicial) vuelve a pedir el MISMO canal; nada ajeno entra", async () => {
    const { cargar, pedidos } = servidor({ [CANAL_A.id]: deA, [CANAL_B.id]: deB });
    const { result, rerender } = montar(CANAL_A.id, cargar);
    await waitFor(() => expect(result.current.cargado).toBe(true));

    // Llego un mensaje al numero B: el servidor manda otra vez la bandeja del
    // negocio (eso es router.refresh) y B tiene un hilo mas.
    const nuevoEnB = hilo(CANAL_B, "+573009");
    rerender({ numero: CANAL_A.id, etiqueta: undefined, inicial: pagina([nuevoEnB, ...deA, ...deB]) });

    await waitFor(() => expect(pedidos).toHaveLength(2));
    expect(pedidos[1]).toEqual({ channelId: CANAL_A.id });
    expect(result.current.items.map((c) => c.channelId)).toEqual([CANAL_A.id, CANAL_A.id, CANAL_A.id]);
    expect(result.current.items.some((c) => c.id === nuevoEnB.id)).toBe(false);
  });

  it("una respuesta tardia de un canal del que ya se salio no pisa la lista", async () => {
    let soltarA: (() => void) | null = null;
    const cargar: CargarPagina = (opts) =>
      new Promise((resolve) => {
        const responder = () =>
          resolve({
            ok: true,
            items: opts.channelId === CANAL_A.id ? deA : deB,
            hasMore: false,
            counts: null,
          });
        if (opts.channelId === CANAL_A.id) soltarA = responder;
        else responder();
      });
    const { result, rerender } = montar(CANAL_A.id, cargar);

    rerender({ numero: CANAL_B.id, etiqueta: undefined, inicial: pagina([]) });
    await waitFor(() => expect(result.current.cargado).toBe(true));
    await act(async () => {
      soltarA?.();
    });

    expect(result.current.items.map((c) => c.channelId)).toEqual([CANAL_B.id, CANAL_B.id]);
  });
});

/*
  El filtro dinamico: una etiqueta elegida en la barra de filtros.

  Lo que se comprueba es que NO se resuelve en pantalla. La bandeja del negocio
  que trae el servidor tiene de todo; pulsar "Lead caliente" tiene que pedirle
  al servidor la bandeja de esa etiqueta -su pagina y su cursor- igual que
  pulsar un numero pide la del canal.
*/
const LEAD = etiqueta("t-lead", "Lead caliente");
const VIP = etiqueta("t-vip", "Cliente VIP");

const conLead = [
  hilo(CANAL_A, "+573101", { tags: [LEAD] }),
  hilo(CANAL_B, "+573102", { tags: [LEAD] }),
];
const conVip = [hilo(CANAL_A, "+573103", { tags: [VIP] })];
const sinNada = [hilo(CANAL_A, "+573104")];
const todosLosHilos = [...conLead, ...conVip, ...sinNada];

describe("useInboxPage con un filtro por etiqueta", () => {
  it("con la etiqueta puesta, la pagina se pide con tagId y solo trae los suyos", async () => {
    const { cargar, pedidos } = servidor({ todos: todosLosHilos });

    const { result } = montar(undefined, cargar, pagina(todosLosHilos), LEAD.id);

    // Mientras llega no se pinta la bandeja del negocio: seria ensenar hilos
    // sin la etiqueta como si fueran el resultado del filtro.
    expect(result.current.cargado).toBe(false);
    expect(result.current.items).toEqual([]);

    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(pedidos).toEqual([{ channelId: undefined, tagId: LEAD.id }]);
    expect(result.current.items.map((c) => c.id)).toEqual(conLead.map((c) => c.id));
  });

  it("cambiar de etiqueta vacia la lista y vuelve a pedir", async () => {
    const { cargar, pedidos } = servidor({ todos: todosLosHilos });
    const { result, rerender } = montar(undefined, cargar, pagina(todosLosHilos), LEAD.id);
    await waitFor(() => expect(result.current.cargado).toBe(true));

    rerender({ numero: undefined, etiqueta: VIP.id, inicial: pagina(todosLosHilos) });

    expect(result.current.items).toEqual([]);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.items.map((c) => c.id)).toEqual(conVip.map((c) => c.id));
    expect(pedidos.at(-1)?.tagId).toBe(VIP.id);
  });

  it("al quitar el filtro se vuelve a la bandeja del servidor, sin pedir nada", async () => {
    const { cargar, pedidos } = servidor({ todos: todosLosHilos });
    const { result, rerender } = montar(undefined, cargar, pagina(todosLosHilos), LEAD.id);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    const pedidosConFiltro = pedidos.length;

    rerender({ numero: undefined, etiqueta: undefined, inicial: pagina(todosLosHilos) });

    expect(result.current.cargado).toBe(true);
    expect(result.current.items.map((c) => c.id)).toEqual(todosLosHilos.map((c) => c.id));
    expect(pedidos).toHaveLength(pedidosConFiltro);
  });

  it("la pagina siguiente conserva la etiqueta", async () => {
    const muchos = Array.from({ length: 5 }, (_, i) => hilo(CANAL_A, `+57320${i}`, { tags: [LEAD] }));
    const { cargar, pedidos } = servidor({ todos: [...muchos, ...sinNada] }, 2);
    const { result } = montar(undefined, cargar, pagina([...muchos, ...sinNada]), LEAD.id);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(result.current.items).toHaveLength(2);

    await act(() => result.current.cargarMas());

    expect(pedidos[1].tagId).toBe(LEAD.id);
    expect(pedidos[1].beforeId).toBe(muchos[1].id);
    expect(result.current.items).toHaveLength(4);
    expect(result.current.items.every((c) => c.tags.some((t) => t.id === LEAD.id))).toBe(true);
  });

  it("el numero y la etiqueta se piden juntos, no uno en pantalla", async () => {
    const { cargar, pedidos } = servidor({
      [CANAL_A.id]: [...conLead.filter((c) => c.channelId === CANAL_A.id), ...conVip],
      [CANAL_B.id]: conLead.filter((c) => c.channelId === CANAL_B.id),
    });

    const { result } = montar(CANAL_A.id, cargar, pagina(todosLosHilos), LEAD.id);
    await waitFor(() => expect(result.current.cargado).toBe(true));

    expect(pedidos).toEqual([{ channelId: CANAL_A.id, tagId: LEAD.id }]);
    expect(result.current.items.map((c) => c.channelId)).toEqual([CANAL_A.id]);
  });
});

describe("useInboxPage con estado", () => {
  /** Lo que hay en el negocio: abiertas mas recientes, archivadas detras. */
  const abiertas = [hilo(CANAL_A, "+573101"), hilo(CANAL_A, "+573102"), hilo(CANAL_A, "+573103")];
  const archivadas = [
    hilo(CANAL_A, "+573104", { status: "RESOLVED" }),
    hilo(CANAL_A, "+573105", { status: "RESOLVED" }),
  ];

  /** Un servidor que filtra por estado, como el de verdad. */
  function porEstado(tamano = 50) {
    const pedidos: Parameters<CargarPagina>[0][] = [];
    const cargar: CargarPagina = async (opts) => {
      pedidos.push(opts);
      const todos =
        opts.estado === "archivadas" ? archivadas : opts.estado === "abiertas" ? abiertas : [...abiertas, ...archivadas];
      const desde = opts.beforeId ? todos.findIndex((c) => c.id === opts.beforeId) + 1 : 0;
      return {
        ok: true,
        items: todos.slice(desde, desde + tamano),
        hasMore: desde + tamano < todos.length,
        counts: null,
      };
    };
    return { cargar, pedidos };
  }

  it("Archivados, aun sin numero ni etiqueta, se pide al servidor con estado=archivadas", async () => {
    const { cargar, pedidos } = porEstado();

    // Lo que trajo el layout son abiertas: no sirve para Archivados. Una sola
    // vez: un inicial nuevo en cada render es un refresco en cada render.
    const inicial = pagina(abiertas, true);
    const { result } = renderHook(() =>
      useInboxPage({ businessId: NEGOCIO, numero: undefined, estado: "archivadas", inicial, cargar }),
    );

    expect(result.current.items).toEqual([]);
    await waitFor(() => expect(result.current.cargado).toBe(true));
    expect(pedidos).toEqual([{ estado: "archivadas" }]);
    expect(result.current.items.map((c) => c.id)).toEqual(archivadas.map((c) => c.id));
  });

  it("la bandeja de abiertas sale de lo que trajo el layout y pagina con estado=abiertas", async () => {
    const { cargar, pedidos } = porEstado(1);

    const inicial = pagina(abiertas.slice(0, 1), true);
    const { result } = renderHook(() =>
      useInboxPage({ businessId: NEGOCIO, numero: undefined, estado: "abiertas", inicial, cargar }),
    );

    expect(result.current.cargado).toBe(true);
    expect(pedidos).toEqual([]);

    await act(() => result.current.cargarMas());

    expect(pedidos).toEqual([{ estado: "abiertas", beforeId: abiertas[0].id, before: abiertas[0].lastMessageAt }]);
    expect(result.current.items.map((c) => c.id)).toEqual(abiertas.slice(0, 2).map((c) => c.id));
  });
});

describe("claveDeBandeja", () => {
  it("separa los canales, las etiquetas, el estado y el negocio entero", () => {
    expect(claveDeBandeja(NEGOCIO, CANAL_A.id)).not.toBe(claveDeBandeja(NEGOCIO, CANAL_B.id));
    expect(claveDeBandeja(NEGOCIO, undefined)).toBe(`${NEGOCIO}:todos:todas:ambos`);
    // Abiertas y archivadas son dos listas: pasar de una a otra no reutiliza nada.
    expect(claveDeBandeja(NEGOCIO, undefined, undefined, "abiertas")).not.toBe(
      claveDeBandeja(NEGOCIO, undefined, undefined, "archivadas"),
    );
    // Dos filtros distintos sobre el mismo canal son dos listas distintas.
    expect(claveDeBandeja(NEGOCIO, undefined, "t1")).not.toBe(
      claveDeBandeja(NEGOCIO, undefined, "t2"),
    );
    expect(claveDeBandeja(NEGOCIO, CANAL_A.id, "t1")).not.toBe(
      claveDeBandeja(NEGOCIO, undefined, "t1"),
    );
  });
});
