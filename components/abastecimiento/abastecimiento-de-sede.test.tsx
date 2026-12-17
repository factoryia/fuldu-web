import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/actions/abastecimiento", () => ({
  pedidoSugeridoAction: vi.fn(),
  enviarPedidoAction: vi.fn(),
  verPedidoAction: vi.fn(),
  decidirPedidoAction: vi.fn(),
  despacharPedidoAction: vi.fn(),
  pasoDelTrasladoAction: vi.fn(),
  asignarSedeAction: vi.fn(),
  guardarUmbralAction: vi.fn(),
  consolidadoAction: vi.fn(),
  stockDeBodegaAction: vi.fn(),
  inventarioDeLaSemanaAction: vi.fn(),
  limitesDeStockAction: vi.fn(),
  guardarLimitesAction: vi.fn(),
}));

const { AbastecimientoDeSede } = await import("./abastecimiento-de-sede");
const { SEDES_DE_EJEMPLO, pedidoSugeridoDeEjemplo } =
  await import("@/lib/demo-de-abastecimiento");

const ESPERA = { timeout: 5000 };

/** Del paso de contar al de revisar (los datos de ejemplo traen un insumo que se cuenta). */
const irARevisar = () =>
  fireEvent.click(screen.getByRole("button", { name: "Siguiente: revisar pedido" }));

afterEach(() => {
  cleanup();
  // El borrador del conteo vive en el equipo: una prueba no hereda lo que contó otra.
  localStorage.clear();
});

describe("Enviar el pedido de la sede", () => {
  it("si el servidor lo rechaza, el motivo sale junto al boton, no arriba fuera de la vista (Al Carbon, 30-oct-2026)", async () => {
    const hoy = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Bogota",
    }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const inicial = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const enviarPedido = vi.fn(async () => ({
      ok: false as const,
      message: "Tu usuario no tiene una sede asignada en Abastecimiento.",
    }));
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido }}
      />,
    );

    irARevisar();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar pedido" }));

    const aviso = await screen.findByText(
      "No se envió: Tu usuario no tiene una sede asignada en Abastecimiento.",
      {},
      ESPERA,
    );
    expect(aviso.getAttribute("role")).toBe("alert");
    expect(enviarPedido).toHaveBeenCalledOnce();
    // Sale en el resumen, junto al boton, para corregir y volver a intentar.
    expect(aviso.closest("[data-resumen]")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Confirmar pedido" }),
    ).toBeTruthy();
  }, 20_000);

  it("C-02 / T02: un insumo manual se cuenta y lo que se pide sigue al sugerido; el refuerzo viaja marcado (spec v1.0)", async () => {
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const manual = {
      ...base.insumos[0]!,
      productRef: "m:polvo",
      nombre: "Polvo Panar Tecnas x kilo",
      unidad: "Kilo",
      estado: "PEDIR" as const,
      existencia: 0,
      dias: null,
      necesitaSemana: 0,
      sugeridoBase: 0,
      sugerido: 0,
      tope: 2,
      minimo: 2,
      maximo: 2,
      normalHasta: 0,
      contado: true,
      modalidad: "MANUAL" as const,
      detalle: "Manual · AA · mín 2 / máx 2 · escribe lo que tienes",
    };
    const inicial = { ...base, insumos: [manual] };
    const enviarPedido = vi.fn(async () => ({ ok: false as const, message: "x" }));
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido }}
      />,
    );

    // Arranca contando (mockup 1): el avance, la unidad y lo que resulta de cada conteo.
    expect(screen.getByText("Contaste 0 de 1")).toBeTruthy();
    expect(screen.getByText("Se cuenta por kilo")).toBeTruthy();
    const tienes = () => screen.getByLabelText("Tienes de Polvo Panar Tecnas x kilo") as HTMLInputElement;

    fireEvent.change(tienes(), { target: { value: "0" } });
    expect(screen.getByText("Tienes 0 kg. Se piden 2 kg para completar 2 kg.")).toBeTruthy();
    expect(screen.getByText("Contaste 1 de 1")).toBeTruthy();
    fireEvent.change(tienes(), { target: { value: "2" } });
    // Con 2 (su minimo AA es 2 y el maximo 2) no se sugiere nada: el ejemplo de Cristian.
    expect(screen.getByText("Alcanza. No hace falta pedir.")).toBeTruthy();

    // − y + de uno en uno, sin bajar de cero; las letras no entran.
    fireEvent.click(screen.getByRole("button", { name: "Quitar uno de Polvo Panar Tecnas x kilo" }));
    expect(tienes().value).toBe("1");
    fireEvent.change(tienes(), { target: { value: "1x" } });
    expect(tienes().value).toBe("1");

    irARevisar();
    expect((screen.getByLabelText("Pedir de Polvo Panar Tecnas x kilo") as HTMLInputElement).value).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Pedir un refuerzo urgente" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar refuerzo" }));
    await waitFor(() => expect(enviarPedido).toHaveBeenCalledOnce(), ESPERA);
    const enviado = (enviarPedido.mock.calls[0] as unknown[])[1] as {
      extraordinario: boolean;
      lines: { productRef: string; onHand: number; requested: number }[];
    };
    expect(enviado.extraordinario).toBe(true);
    expect(enviado.lines).toEqual([expect.objectContaining({ productRef: "m:polvo", onHand: 1, requested: 1 })]);
  }, 20_000);

  it("QA 10-nov: un manual se cuenta aunque no tenga minimo ni maximo, y sin contar no pide justificar nada", async () => {
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const manual = (ref: string, nombre: string, min: number | null, max: number | null) => ({
      ...base.insumos[0]!,
      productRef: ref,
      nombre,
      unidad: "Tarro",
      estado: "PEDIR" as const,
      existencia: 0,
      dias: null,
      necesitaSemana: 0,
      sugeridoBase: 0,
      sugerido: 0,
      tope: max,
      minimo: min,
      maximo: max,
      normalHasta: 0,
      // Como venia del servidor antes del arreglo: sin limites, contado en false.
      contado: min !== null,
      modalidad: "MANUAL" as const,
      detalle: "Manual",
    });
    const inicial = {
      ...base,
      insumos: [manual("m:ahumador", "Ahumador Zafran", 1, 1), manual("m:ajo", "Ajo", null, null)],
    };
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido: vi.fn() }}
      />,
    );

    // El ajo, sin limites, tambien se cuenta.
    expect(screen.getByText("Contaste 0 de 2")).toBeTruthy();
    expect(screen.getByLabelText("Tienes de Ajo")).toBeTruthy();

    // Se puede revisar sin haber contado: no se puede pedir todavia, no sale
    // ninguna justificacion y se avisa cuantos faltan, con la puerta para contar.
    irARevisar();
    expect((screen.getByLabelText("Pedir de Ahumador Zafran") as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByLabelText("Justificación de Ahumador Zafran")).toBeNull();
    expect(screen.getByText(/Falta contar 2 insumos manuales/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Contar ahora" }));

    // Las letras no entran: «0 tarros» queda en 0 (11 nov 2026).
    fireEvent.change(screen.getByLabelText("Tienes de Ajo"), { target: { value: "0 tarros" } });
    expect((screen.getByLabelText("Tienes de Ajo") as HTMLInputElement).value).toBe("0");

    // «Ver solo lo que falta» deja los que no tienen conteo.
    fireEvent.click(screen.getByRole("button", { name: "Quitar uno de Ajo" }));
    fireEvent.click(screen.getByRole("button", { name: "Ver solo lo que falta" }));
    expect(screen.queryByLabelText("Tienes de Ajo")).toBeNull();
    expect(screen.getByLabelText("Tienes de Ahumador Zafran")).toBeTruthy();

    // Tiene 0 con minimo 1 y maximo 1: se sugiere 1 y no hay nada que justificar.
    fireEvent.click(screen.getByRole("button", { name: "Quitar uno de Ahumador Zafran" }));
    expect(screen.getByText("Conteo completo")).toBeTruthy();
    irARevisar();
    expect(screen.getByRole("button", { name: "1 · Contar: listo" })).toBeTruthy();
    const pedir = screen.getByLabelText("Pedir de Ahumador Zafran") as HTMLInputElement;
    expect(pedir.disabled).toBe(false);
    expect(pedir.value).toBe("1");
    expect(screen.queryByLabelText("Justificación de Ahumador Zafran")).toBeNull();

    // Tiene 1: no se sugiere nada, y no pedir tampoco se justifica.
    fireEvent.change(screen.getByLabelText("Tienes de Ahumador Zafran"), { target: { value: "1" } });
    expect(pedir.value).toBe("");
    expect(screen.queryByLabelText("Justificación de Ahumador Zafran")).toBeNull();

    // Pedir 3 con 1 en la sede pasa del maximo: ahi si se justifica. Mientras
    // escribe sigue en su fila; al salir del campo sube a lo que necesita atencion.
    fireEvent.change(pedir, { target: { value: "3" } });
    expect(screen.queryByRole("group", { name: "Razón de Ahumador Zafran" })).toBeNull();
    fireEvent.blur(pedir);
    expect(screen.getByText("1 insumo necesita tu atención")).toBeTruthy();
    expect(screen.getByText("Resuelve el insumo de arriba para confirmar.")).toBeTruthy();
    expect(screen.getByRole("group", { name: "Razón de Ahumador Zafran" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Otra razón" }));
    expect(screen.getByLabelText("Justificación de Ahumador Zafran")).toBeTruthy();

    // Lo demas sigue abajo, listo, y el ajo se puede seguir contando.
    expect(screen.getByText("Lo demás está listo: 1 insumo")).toBeTruthy();
    expect(screen.getByLabelText("Tienes de Ajo")).toBeTruthy();

    // "Quitar del pedido" lo resuelve de un toque y vuelve a la lista.
    fireEvent.click(screen.getByRole("button", { name: "Quitar del pedido" }));
    expect(screen.queryByText("1 insumo necesita tu atención")).toBeNull();
    expect(screen.getByText("Listo: 2 insumos")).toBeTruthy();
  }, 20_000);

  it("QA 10-nov: la busqueda encuentra por pedazos y sin tildes", () => {
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const inicial = {
      ...base,
      insumos: [
        { ...base.insumos[0]!, productRef: "a", nombre: "Adobo de piña x 250gr" },
        { ...base.insumos[0]!, productRef: "b", nombre: "Aceite Galon * 5 Litros" },
      ],
    };
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido: vi.fn() }}
      />,
    );
    fireEvent.change(screen.getByLabelText("Buscar insumo"), { target: { value: "adob pina" } });
    expect(screen.getByText("Adobo de piña x 250gr")).toBeTruthy();
    expect(screen.queryByText("Aceite Galon * 5 Litros")).toBeNull();
  });

  it("el filtro Frecuencia sale aunque esa semana no toque ninguno, con el calendario y «Ver ese pedido»", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-11T15:00:00Z"));
    const hoy = "2026-07-23";
    const sede = SEDES_DE_EJEMPLO[0]!;
    const inicial = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const pedidoSugerido = vi.fn(async () => ({ ok: true as const, datos: inicial }));
    const trapero = {
      id: "t", nombre: "Traperos de microfibra", seccion: null, origen: "PLANTA" as const, modalidad: "FRECUENCIA" as const,
      unidad: "Unidad", unidadBodega: null, factor: null, maxAaa: null, minAaa: null, maxAa: null, minAa: null,
      maxA: null, minA: null, cantidadPorEntrega: 1, frecuenciaDias: 30, fechaBase: "2026-10-26", posRef: null,
      nota: null, habilitado: true, orden: 0,
    };
    render(
      <AbastecimientoDeSede businessId="b" sedes={SEDES_DE_EJEMPLO} sedeInicial={String(sede.idalmacen)}
        inicial={inicial} acciones={{ pedidoSugerido, enviarPedido: vi.fn() }} frecuencias={[trapero]} />,
    );
    // La fecha fija dura hasta el final: «Ver ese pedido» calcula la proxima
    // entrega con la fecha de ese momento. Con useRealTimers antes del clic,
    // la prueba se rompio sola el 23-nov-2026, al pasar el 22 en el calendario.
    try {
      irARevisar();
      fireEvent.click(screen.getByRole("button", { name: /^Por fecha/ }));
      expect(screen.getByText(/no entra ningún insumo por frecuencia/)).toBeTruthy();
      expect(screen.getAllByText("Traperos de microfibra").length).toBeGreaterThan(0);
      fireEvent.click(screen.getAllByRole("button", { name: "Ver ese pedido" })[0]!);
      await waitFor(() => expect(pedidoSugerido).toHaveBeenCalledWith("b", String(sede.idalmacen), "2026-11-22", expect.anything()));
    } finally {
      vi.useRealTimers();
    }
  }, 20_000);
  it("mockup 2: lo que se pide de mas sube a «necesitan tu atención», se resuelve con una razon de un toque y solo entonces deja confirmar", async () => {
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const insumo = (ref: string, nombre: string) => ({
      ...base.insumos[0]!,
      productRef: ref,
      nombre,
      unidad: "UNIDADES",
      estado: "PEDIR" as const,
      existencia: 5,
      sugeridoBase: 20,
      sugerido: 20,
      tope: null,
      minimo: null,
      maximo: null,
      normalHasta: 26,
      contado: false,
      modalidad: "KARDEX" as const,
    });
    const inicial = { ...base, insumos: [insumo("s", "Solomito"), insumo("p", "Punta de anca")] };
    const enviarPedido = vi.fn(async () => ({ ok: false as const, message: "x" }));
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido }}
      />,
    );
    const confirmar = () => screen.getByRole("button", { name: "Confirmar pedido" }) as HTMLButtonElement;
    // Con lo sugerido tal cual no hay nada que atender.
    expect(screen.getByText("Listo: 2 insumos")).toBeTruthy();
    expect(confirmar().disabled).toBe(false);

    // Solo numeros: las letras no entran al campo.
    const pedir = screen.getByLabelText("Pedir de Solomito") as HTMLInputElement;
    fireEvent.change(pedir, { target: { value: "50a" } });
    expect(pedir.value).toBe("50");
    fireEvent.blur(pedir);

    expect(screen.getByText("1 insumo necesita tu atención")).toBeTruthy();
    expect(screen.getByText("Pides 30 und más de lo sugerido. Cuéntale a Compras por qué.")).toBeTruthy();
    expect(screen.getByText("Lo demás está listo: 1 insumo")).toBeTruthy();
    expect(confirmar().disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Temporada o festivo" }));
    expect(screen.getByText("Todo resuelto: ya puedes confirmar")).toBeTruthy();
    expect(confirmar().disabled).toBe(false);

    fireEvent.click(confirmar());
    await waitFor(() => expect(enviarPedido).toHaveBeenCalledOnce(), ESPERA);
    const enviado = (enviarPedido.mock.calls[0] as unknown[])[1] as {
      lines: { productRef: string; requested: number; justification: string | null }[];
    };
    expect(enviado.lines).toEqual([
      expect.objectContaining({ productRef: "s", requested: 50, justification: "Temporada o festivo" }),
      expect.objectContaining({ productRef: "p", requested: 20, justification: null }),
    ]);

    // "Volver a 20" deja lo sugerido y el insumo baja a lo listo.
    fireEvent.click(screen.getByRole("button", { name: "Volver a 20" }));
    expect(screen.getByText("Listo: 2 insumos")).toBeTruthy();
    expect((screen.getByLabelText("Pedir de Solomito") as HTMLInputElement).value).toBe("20");
  }, 20_000);
  it("ABA-18: un insumo por frecuencia se pide antes de su fecha desde «Por fecha», exige explicar por que y viaja con su razon", async () => {
    const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), hoy)!;
    const inicial = {
      ...base,
      insumos: [{ ...base.insumos[0]!, productRef: "s", nombre: "Solomito", sugerido: 20, normalHasta: 26, tope: null, minimo: null, maximo: null }],
      fueraDeFecha: [
        { productRef: "m:hipo", nombre: "Hipoclorito", unidad: "Garrafa", proximaEntrega: "2026-11-30", cadaCuanto: "cada mes", cantidadPorEntrega: 1 },
      ],
    };
    const enviarPedido = vi.fn(async () => ({ ok: false as const, message: "x" }));
    render(
      <AbastecimientoDeSede
        businessId="b"
        sedes={SEDES_DE_EJEMPLO}
        sedeInicial={String(sede.idalmacen)}
        inicial={inicial}
        acciones={{ pedidoSugerido: vi.fn(), enviarPedido }}
      />,
    );
    const confirmar = () => screen.getByRole("button", { name: "Confirmar pedido" }) as HTMLButtonElement;

    fireEvent.click(screen.getByRole("button", { name: /^Por fecha/ }));
    fireEvent.click(screen.getByRole("button", { name: "Pedir Hipoclorito antes de su fecha" }));

    // Sube a lo que necesita atencion, con su proxima entrega, y bloquea Confirmar.
    expect(screen.getByText("1 insumo necesita tu atención")).toBeTruthy();
    expect(screen.getByText(/Se envía cada mes\. La próxima entrega es el lunes, 30 de nov/)).toBeTruthy();
    expect(screen.getByText("Lo pides antes de su fecha. Compras recibe una alerta.")).toBeTruthy();
    expect((screen.getByLabelText("Pedir de Hipoclorito") as HTMLInputElement).value).toBe("1");
    expect(confirmar().disabled).toBe(true);
    // Ya no se ofrece otra vez.
    expect(screen.queryByRole("button", { name: "Pedir Hipoclorito antes de su fecha" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Pedirlo y explicar por qué" }));
    fireEvent.change(screen.getByLabelText("Justificación de Hipoclorito"), { target: { value: "Se regó una garrafa" } });
    expect(confirmar().disabled).toBe(false);

    fireEvent.click(confirmar());
    await waitFor(() => expect(enviarPedido).toHaveBeenCalledOnce(), ESPERA);
    const enviado = (enviarPedido.mock.calls[0] as unknown[])[1] as {
      lines: { productRef: string; requested: number; justification: string | null }[];
    };
    expect(enviado.lines).toContainEqual(
      expect.objectContaining({ productRef: "m:hipo", requested: 1, justification: "Se regó una garrafa" }),
    );

    // «Quitar del pedido» lo saca y vuelve a quedar disponible para pedirlo.
    fireEvent.click(screen.getByRole("button", { name: "Quitar del pedido" }));
    expect(screen.queryByText("1 insumo necesita tu atención")).toBeNull();
    expect(screen.queryByLabelText("Pedir de Hipoclorito")).toBeNull();
    expect(screen.getByRole("button", { name: "Pedir Hipoclorito antes de su fecha" })).toBeTruthy();
  }, 20_000);
});

describe("El conteo se guarda en el equipo (25 nov 2026)", () => {
  it("lo contado vuelve al abrir de nuevo el pedido y se borra al enviarlo", async () => {
    const sede = SEDES_DE_EJEMPLO[0]!;
    const base = pedidoSugeridoDeEjemplo(String(sede.idalmacen), "2026-07-23")!;
    const manual = {
      ...base.insumos[0]!, productRef: "m1", nombre: "Sal marina", modalidad: "MANUAL" as const,
      unidad: "Kilo", existencia: 0, sugerido: 0, necesitaSemana: 0, minimo: 2, maximo: 10,
    };
    const inicial = { ...base, insumos: [manual] };
    const enviarPedido = vi.fn(async () => ({ ok: true as const, datos: { sedeName: "S", orderDate: "2026-07-26", lines: [], exceedingLines: 0 } as never }));
    const pantalla = () => (
      <AbastecimientoDeSede businessId="b" sedes={SEDES_DE_EJEMPLO} sedeInicial={String(sede.idalmacen)}
        inicial={inicial} acciones={{ pedidoSugerido: vi.fn(), enviarPedido }} />
    );
    const primera = render(pantalla());
    fireEvent.click(screen.getByRole("button", { name: "Agregar uno de Sal marina" }));
    expect(screen.getByText("Contaste 1 de 1")).toBeTruthy();
    primera.unmount();

    render(pantalla());
    await waitFor(() => expect(screen.getByText("Contaste 1 de 1")).toBeTruthy());
    expect(screen.getByText(/Recuperamos 1 conteo de este equipo/)).toBeTruthy();

    // Los datos de ejemplo son viejos: enviar pide confirmar.
    const confirmar = vi.spyOn(window, "confirm").mockReturnValue(true);
    irARevisar();
    const boton = screen.getByRole("button", { name: "Confirmar pedido" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(false);
    fireEvent.click(boton);
    await waitFor(() => expect(enviarPedido).toHaveBeenCalled());
    await waitFor(() => expect(localStorage.length).toBe(0));
    confirmar.mockRestore();
  });
});
