import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { InsumoDelMaestroConEntrega } from "@/types";

const guardarInsumo = vi.fn();
const guardarCategoria = vi.fn();
vi.mock("@/lib/actions/abastecimiento", () => ({
  guardarInsumoDelMaestroAction: (...a: unknown[]) => guardarInsumo(...a),
  guardarCategoriaDeSedeAction: (...a: unknown[]) => guardarCategoria(...a),
}));

const { MaestroDeInsumos, categoriaDe } = await import("./maestro-de-insumos");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const polvo: InsumoDelMaestroConEntrega = {
  referencia: "m:1",
  siguienteEntrega: null,
  insumo: {
    id: "1", nombre: "Polvo Panar Tecnas x kilo", seccion: "Especias", origen: "PLANTA", modalidad: "MANUAL",
    unidad: "Kilo", unidadBodega: null, factor: null, maxAaa: 6, minAaa: 3, maxAa: 2, minAa: 2, maxA: 1, minA: 1,
    cantidadPorEntrega: null, frecuenciaDias: null, fechaBase: null, posRef: null, nota: null, habilitado: true, orden: 0,
  },
};
const cats = [
  { nombre: "Unicentro", categoria: "AA" as const },
  { nombre: "Santa Fe Medellín", categoria: "AAA" as const },
  { nombre: "Santa Fe de Bogotá", categoria: "AA" as const },
];

describe("Maestro de insumos (Al Carbón, spec v1.0)", () => {
  it("la categoría de la sede del POS sale como en el servidor: el nombre más largo del Excel gana", () => {
    expect(categoriaDe(cats, "AL CARBON UNICENTRO")?.categoria).toBe("AA");
    expect(categoriaDe(cats, "SANTA FE MEDELLIN")?.categoria).toBe("AAA");
    expect(categoriaDe(cats, "Titán")).toBeNull();
  });

  it("cambiar el máximo AA de un insumo lo guarda con el número nuevo", async () => {
    guardarInsumo.mockResolvedValue({ ok: true, datos: { ...polvo.insumo, maxAa: 4 } });
    render(<MaestroDeInsumos businessId="b1" insumos={[polvo]} categorias={cats} sedesDelPos={["AL CARBON UNICENTRO"]} puedeEditar />);

    expect((screen.getByLabelText("Categoría de AL CARBON UNICENTRO") as HTMLSelectElement).value).toBe("AA");
    fireEvent.change(screen.getByLabelText("maxAa de Polvo Panar Tecnas x kilo"), { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(guardarInsumo).toHaveBeenCalled());
    expect(guardarInsumo.mock.calls[0]![1]).toMatchObject({ id: "1", maxAa: 4, minAa: 2, modalidad: "MANUAL" });
  });

  it("QA 10-nov: se puede agregar un insumo nuevo y aparece en la tabla", async () => {
    guardarInsumo.mockResolvedValue({
      ok: true,
      datos: { ...polvo.insumo, id: "2", nombre: "Aceite galón x 5 litros", unidad: "Galón", maxAa: null, minAa: null },
    });
    render(<MaestroDeInsumos businessId="b1" insumos={[polvo]} categorias={cats} sedesDelPos={[]} puedeEditar />);

    fireEvent.click(screen.getByRole("button", { name: "Agregar insumo" }));
    fireEvent.change(screen.getByLabelText("Nombre del insumo nuevo"), { target: { value: "Aceite galón x 5 litros" } });
    fireEvent.change(screen.getByLabelText("Unidad del insumo nuevo"), { target: { value: "Galón" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));

    await waitFor(() => expect(guardarInsumo).toHaveBeenCalled());
    expect(guardarInsumo.mock.calls[0]![1]).toMatchObject({ nombre: "Aceite galón x 5 litros", unidad: "Galón", modalidad: "MANUAL" });
    expect(guardarInsumo.mock.calls[0]![1].id).toBeUndefined();
    expect(await screen.findByTitle("Aceite galón x 5 litros")).toBeTruthy();
  });

  it("sin permiso de editar no aparece Agregar insumo", () => {
    render(<MaestroDeInsumos businessId="b1" insumos={[polvo]} categorias={cats} sedesDelPos={[]} puedeEditar={false} />);
    expect(screen.queryByRole("button", { name: "Agregar insumo" })).toBeNull();
  });
});

describe("Pestañas del maestro (Al Carbón, 23 dic 2026)", () => {
  it("abre en los insumos; las sedes y el calendario van en su pestaña", () => {
    render(<MaestroDeInsumos businessId="b1" insumos={[polvo]} categorias={cats} sedesDelPos={["AL CARBON UNICENTRO"]} puedeEditar />);
    expect(screen.getByRole("searchbox", { name: "Buscar insumo" })).toBeTruthy();
    expect(screen.queryByRole("combobox", { name: "Categoría de AL CARBON UNICENTRO" })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Categoría de las sedes" }));
    expect(screen.getByRole("combobox", { name: "Categoría de AL CARBON UNICENTRO" })).toBeTruthy();
    expect(screen.queryByRole("searchbox", { name: "Buscar insumo" })).toBeNull();
  });
});

describe("Calendario de frecuencia en el maestro (Camilo, 11 nov 2026)", () => {
  it("muestra en qué domingo de pedido cae cada insumo por frecuencia y avisa los que no tienen fecha", () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-11T15:00:00Z"));
    const freq = (id: string, nombre: string, dias: number | null, base: string | null): InsumoDelMaestroConEntrega => ({
      referencia: `m:${id}`, siguienteEntrega: null,
      insumo: { ...polvo.insumo, id, nombre, modalidad: "FRECUENCIA", frecuenciaDias: dias, fechaBase: base,
        cantidadPorEntrega: 1, unidad: "Tarro, entra 1 sale 1" },
    });
    render(<MaestroDeInsumos businessId="b1" categorias={cats} sedesDelPos={[]} puedeEditar={false} pestana="calendario"
      insumos={[polvo, freq("2", "Ácido peracético", 21, "2026-10-12"), freq("3", "Jabón para platos", null, null)]} />);
    vi.useRealTimers();

    const calendario = screen.getByRole("region", { name: "Calendario de frecuencia" });
    expect(calendario.textContent).toMatch(/Ácido peracético · 1 Tarro/);
    expect(calendario.textContent).toMatch(/Sin frecuencia o sin fecha.*Jabón para platos/);
  });
});
