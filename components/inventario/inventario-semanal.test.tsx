import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { InventarioDeLaSemana, ProductoDeInventario } from "@/types";

const semana = vi.fn();
const guardar = vi.fn();
const limites = vi.fn();
vi.mock("@/lib/actions/abastecimiento", () => ({
  inventarioDeLaSemanaAction: (...a: unknown[]) => semana(...a),
  guardarLimitesAction: (...a: unknown[]) => guardar(...a),
  limitesDeStockAction: (...a: unknown[]) => limites(...a),
}));
vi.mock("@/lib/toast", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));

const { InventarioSemanal } = await import("./inventario-semanal");

const prod = (over: Partial<ProductoDeInventario>): ProductoDeInventario => ({
  idproducto: 1, codigo: "0010001", producto: "SOLOMITO", unidad: "UNIDADES", existencia_pos: 160,
  kardex_saldo: 36, kardex_fecha: "2026-08-04", entradas: 0, salidas: 5, conteo_fisico: null,
  recibido_planta: 0, consumo_semanal: 40, ...over,
});

const DATOS: InventarioDeLaSemana = {
  sede: "AL CARBON ASADOS FLORIDA",
  idalmacen: 31,
  semana: { desde: "2026-08-02", hasta: "2026-08-09" },
  datos_hasta: "2026-08-10",
  kardex_desde: "2026-07-23",
  kardex_hasta: "2026-08-10",
  ultimo_traslado: "2026-07-17",
  semanas_con_datos: ["2026-08-09", "2026-08-02", "2026-07-26"],
  semanas_de_consumo: 4,
  productos: [
    prod({}),
    prod({ idproducto: 21, codigo: "0010021", producto: "POLLO PLANCHA", kardex_saldo: 108, consumo_semanal: 30 }),
    prod({ idproducto: 659, codigo: "659", producto: "PUERRO", unidad: "GRAMOS", kardex_saldo: 9000, consumo_semanal: null }),
  ],
};

function pintar() {
  return render(
    <InventarioSemanal
      businessId="b1"
      sedes={[{ idalmacen: 31, sede: "AL CARBON ASADOS FLORIDA", direccion: null, telefono: null }]}
      sedeInicial="31"
      inicial={DATOS}
      limitesIniciales={[{ sede: "31", productRef: "1", productName: "SOLOMITO", min: 40, max: 100, updatedAt: "" }]}
    />,
  );
}

const fila = (nombre: string) => screen.getByText(nombre).closest("tr") as HTMLElement;

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Inventario semanal (Al Carbon, 21-oct-2026)", () => {
  it("dice hasta cuando llegan los datos y muestra POS y kardex, sin minimo ni maximo para Kardex (tarea 1, 11 nov 2026)", () => {
    pintar();

    expect(screen.getByRole("note").textContent).toMatch(/llegan hasta el 10 ago 2026/);
    expect(screen.getByRole("note").textContent).toMatch(/no está en vivo/);
    const solomito = fila("SOLOMITO");
    expect(within(solomito).getByText("160 und")).toBeTruthy();
    expect(within(solomito).getByText("36 und")).toBeTruthy();
    expect(within(solomito).queryByText("Entró")).toBeNull();
    expect(within(fila("PUERRO")).getByText("9 kg")).toBeTruthy();
    expect(screen.queryByRole("textbox", { name: /Mínimo de/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Falta definir/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Proponer mín\/máx/ })).toBeNull();
    expect(screen.getByText(/sin mínimo ni máximo/)).toBeTruthy();
  });

  // Kardex ya no lleva minimo ni maximo (tarea 1): vuelve si se enciende MIN_MAX_KARDEX.
  it.skip("editar un minimo deja el cambio pendiente y Guardar lo manda todo junto", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { guardados: 1, quitados: 0 } });
    pintar();

    const min = screen.getByRole("textbox", { name: "Mínimo de POLLO PLANCHA" });
    fireEvent.change(min, { target: { value: "20" } });
    fireEvent.blur(min);
    const max = screen.getByRole("textbox", { name: "Máximo de POLLO PLANCHA" });
    fireEvent.change(max, { target: { value: "45,5" } });
    fireEvent.blur(max);

    expect(screen.getByText("1 cambio sin guardar")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Guardar mínimos y máximos" }));

    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b1", "31", [
        { productRef: "21", productName: "POLLO PLANCHA", min: 20, max: 45.5, enabled: true, counted: false },
      ]),
    );
    await waitFor(() => expect(screen.queryByText(/sin guardar/)).toBeNull());
  });

  // Kardex ya no lleva minimo ni maximo (tarea 1): vuelve si se enciende MIN_MAX_KARDEX.
  it.skip("si el POS cuenta en gramos, el minimo y el maximo se escriben en kg y se guardan en gramos (30-oct-2026)", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { guardados: 1, quitados: 0 } });
    pintar();

    expect(within(fila("PUERRO")).getAllByText("kg").length).toBe(2);
    const min = screen.getByRole("textbox", { name: "Mínimo de PUERRO" });
    fireEvent.change(min, { target: { value: "10" } });
    fireEvent.blur(min);
    const max = screen.getByRole("textbox", { name: "Máximo de PUERRO" });
    fireEvent.change(max, { target: { value: "2,5" } });
    fireEvent.blur(max);
    expect((min as HTMLInputElement).value).toBe("10");

    fireEvent.click(screen.getByRole("button", { name: "Guardar mínimos y máximos" }));
    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b1", "31", [
        { productRef: "659", productName: "PUERRO", min: 10_000, max: 2_500, enabled: true, counted: false },
      ]),
    );
  });

  it("el aviso dice que el consumo sale de las ventas del Kardex, no de los traslados", () => {
    pintar();
    expect(screen.getByText(/lo que la sede vendió según el Kardex/)).toBeTruthy();
    expect(screen.queryByText(/le llegó mercancía de la planta/)).toBeNull();
  });

  // Kardex ya no lleva minimo ni maximo (tarea 1): vuelve si se enciende MIN_MAX_KARDEX.
  it.skip("proponer con el consumo llena solo los que no tienen limites y tienen consumo", () => {
    pintar();

    fireEvent.click(screen.getByRole("button", { name: /Proponer mín\/máx/ }));

    expect((screen.getByRole("textbox", { name: "Mínimo de POLLO PLANCHA" }) as HTMLInputElement).value).toBe("15");
    expect((screen.getByRole("textbox", { name: "Máximo de POLLO PLANCHA" }) as HTMLInputElement).value).toBe("45");
    expect((screen.getByRole("textbox", { name: "Mínimo de SOLOMITO" }) as HTMLInputElement).value).toBe("40");
    expect((screen.getByRole("textbox", { name: "Mínimo de PUERRO" }) as HTMLInputElement).value).toBe("");
    expect(screen.getByText("1 cambio sin guardar")).toBeTruthy();
  });

  // Kardex ya no lleva minimo ni maximo (tarea 1): vuelve si se enciende MIN_MAX_KARDEX.
  it.skip("importar una hoja carga los cambios y dice que filas no casaron", async () => {
    pintar();
    const csv = "codigo;minimo;maximo\n0010021;10;30\nNOEXISTE;1;2\n";
    const archivo = new File([csv], "limites.csv", { type: "text/csv" });

    fireEvent.change(screen.getByLabelText("Archivo de mínimos y máximos"), { target: { files: [archivo] } });

    await waitFor(() => expect(screen.getByText("1 cambio sin guardar")).toBeTruthy());
    expect(screen.getByText(/no encontré "NOEXISTE"/)).toBeTruthy();
  });

  it("cambiar de semana le pide al POS esa semana", async () => {
    semana.mockResolvedValue({ ok: true, datos: { ...DATOS, semana: { desde: "2026-07-26", hasta: "2026-08-02" } } });
    pintar();

    fireEvent.click(screen.getByRole("button", { name: "Semana anterior" }));

    await waitFor(() => expect(semana).toHaveBeenCalledWith("b1", { sede: "31", desde: "2026-07-26" }));
  });

  it("esconde los productos en cero y sin consumo, y se pueden mostrar", () => {
    const vacio = prod({ idproducto: 900, codigo: "900", producto: "ABLANDA TECNAS", existencia_pos: 0, kardex_saldo: 0, consumo_semanal: null, salidas: 0 });
    const signos = prod({ idproducto: 901, codigo: "901", producto: ",,.,.,,", existencia_pos: 0, kardex_saldo: 0, consumo_semanal: null, salidas: 0 });
    render(
      <InventarioSemanal
        businessId="b1"
        sedes={[{ idalmacen: 31, sede: "AL CARBON ASADOS FLORIDA", direccion: null, telefono: null }]}
        sedeInicial="31"
        inicial={{ ...DATOS, productos: [...DATOS.productos, vacio, signos] }}
        limitesIniciales={[]}
      />,
    );

    expect(screen.queryByText("ABLANDA TECNAS")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Mostrar también los 2 productos sin movimiento/ }));
    expect(screen.getByText("ABLANDA TECNAS")).toBeTruthy();
  });

  it("lo que entro y salio no estorba: queda detras de «movimientos»", () => {
    render(
      <InventarioSemanal
        businessId="b1"
        sedes={[{ idalmacen: 31, sede: "AL CARBON ASADOS FLORIDA", direccion: null, telefono: null }]}
        sedeInicial="31"
        inicial={{ ...DATOS, productos: [prod({ entradas: 12, salidas: 5, recibido_planta: 8 })] }}
        limitesIniciales={[]}
      />,
    );

    expect(screen.queryByText(/En esta semana: entró/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /movimientos/ }));
    expect(screen.getByText(/En esta semana: entró/).textContent).toMatch(/entró 12 und, salió 5 und y llegó de la planta 8 und/);
  });

  it("ABA-06 y ABA-07: se marca que la sede no pide un insumo o que lo cuenta a mano, y se guarda", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { guardados: 1, quitados: 0 } });
    pintar();

    const pollo = fila("POLLO PLANCHA");
    fireEvent.click(within(pollo).getByRole("checkbox", { name: "La sede lo pide" }));
    fireEvent.click(within(pollo).getByRole("checkbox", { name: "Se cuenta a mano" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b1", "31", [
        { productRef: "21", productName: "POLLO PLANCHA", min: null, max: null, enabled: false, counted: true },
      ]),
    );
  });
});
