import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PlanDeVariantes } from "@/lib/api";

const accion = vi.fn();
vi.mock("@/lib/actions/productos", () => ({ variantesDesdeExcelAction: (...a: unknown[]) => accion(...a) }));

const { VariantesDesdeExcel } = await import("./variantes-desde-excel");

const plan: PlanDeVariantes = {
  grupos: [
    {
      grupo: "aceite-masajes-almendras-beautika",
      nombre: "ACEITE MASAJES ALMENDRAS",
      marca: "BEAUTIKA",
      variantes: [
        { productId: "p1", sku: "ALM250", titulo: "Aceite x 250 ml", presentacion: "250 ml", precioCents: 1_200_000, accion: "AGRUPAR" },
        { productId: null, sku: null, titulo: "Aceite x 500 ml", presentacion: "500 ml", precioCents: 1_600_000, accion: "CREAR" },
      ],
    },
    {
      grupo: "ag-spf-ag",
      nombre: "AG SPF",
      marca: "AG",
      variantes: [
        { productId: "p2", sku: "AG1", titulo: "AG SPF 4 Oil Spray", presentacion: "4 Oil Spray", precioCents: 5_000_000, accion: "AGRUPAR" },
        { productId: null, sku: null, titulo: "AG SPF 4 Gel", presentacion: "4 Gel", precioCents: 5_000_000, accion: "CREAR" },
      ],
    },
  ],
  agrupados: 2,
  creados: 2,
  sinPrecio: 0,
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("VariantesDesdeExcel (The Body Shop, 26-oct-2026)", () => {
  it("primero el plan; se desmarca lo que no es el mismo producto y se aplica solo lo marcado", async () => {
    accion.mockResolvedValueOnce({ ok: true, plan });
    accion.mockResolvedValueOnce({ ok: true, plan: { ...plan, grupos: [plan.grupos[0]!], agrupados: 1, creados: 1 } });
    render(<VariantesDesdeExcel businessId="b" onClose={vi.fn()} />);

    const archivo = new File(["x"], "productos.xlsx");
    fireEvent.change(screen.getByLabelText("Excel de productos"), { target: { files: [archivo] } });
    fireEvent.click(screen.getByRole("button", { name: "Ver el plan" }));

    await waitFor(() => expect(screen.getByText("ACEITE MASAJES ALMENDRAS")).toBeTruthy(), { timeout: 5000 });
    expect((accion.mock.calls[0]![1] as FormData).get("aplicar")).toBeNull();
    expect(screen.getAllByText("Se crea").length).toBe(2);

    fireEvent.click(screen.getByLabelText("Agrupar AG SPF"));
    fireEvent.click(screen.getByRole("button", { name: "Aplicar (1)" }));

    await waitFor(() => expect(screen.getByText(/1 agrupados y 1/)).toBeTruthy(), { timeout: 5000 });
    const enviado = accion.mock.calls[1]![1] as FormData;
    expect(enviado.get("aplicar")).toBe("true");
    expect(enviado.getAll("grupos")).toEqual(["aceite-masajes-almendras-beautika"]);
  }, 20_000);

  it("lo que no se toca sale con su motivo y el resultado dice cuantas quedaron como estaban (27-oct-2026)", async () => {
    const conRechazos: PlanDeVariantes = {
      grupos: [
        {
          ...plan.grupos[0]!,
          variantes: [
            plan.grupos[0]!.variantes[0]!,
            {
              productId: "p3",
              sku: "ALM500",
              titulo: "Aceite x 500 ml",
              presentacion: "500 ml",
              precioCents: 1_600_000,
              accion: "EN_OTRO_GRUPO",
              detalle: 'Ya esta en el grupo "otro": no se mueve.',
            },
            {
              productId: null,
              sku: null,
              titulo: "Aceite x 1000 ml",
              presentacion: "1000 ml",
              precioCents: 0,
              accion: "DATOS_INVALIDOS",
              detalle: "El precio del Excel no es un precio valido: no se crea.",
            },
          ],
        },
      ],
      agrupados: 1,
      creados: 0,
      sinPrecio: 0,
      rechazados: 2,
    };
    accion.mockResolvedValueOnce({ ok: true, plan: conRechazos });
    accion.mockResolvedValueOnce({ ok: true, plan: conRechazos });
    render(<VariantesDesdeExcel businessId="b" onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Excel de productos"), {
      target: { files: [new File(["x"], "productos.xlsx")] },
    });
    // Los botones por su texto y no con getByRole: en jsdom getByRole recalcula
    // el arbol de accesibilidad entero y es lo que mas tarda.
    fireEvent.click(screen.getByText("Ver el plan"));

    await waitFor(() => expect(screen.getByText("En otro grupo: no se mueve")).toBeTruthy(), { timeout: 5000 });
    expect(screen.getByText("No se toca")).toBeTruthy();
    expect(screen.getByTitle('Aceite x 500 ml: Ya esta en el grupo "otro": no se mueve.')).toBeTruthy();

    // Hasta que termina la transicion de "Ver el plan" el boton sigue con loading,
    // o sea deshabilitado, y un clic en ese momento no hace nada. Con la suite
    // completa en paralelo ese momento duraba lo suficiente para que la prueba
    // fallara en 4 de 10 vueltas (27 oct 2026): se espera a que se pueda pulsar.
    const aplicar = screen.getByText("Aplicar (1)").closest("button") as HTMLButtonElement;
    await waitFor(() => expect(aplicar.disabled).toBe(false), { timeout: 5000 });
    fireEvent.click(aplicar);
    await waitFor(() => expect(screen.getByText(/2 quedaron como estaban/)).toBeTruthy(), { timeout: 5000 });
  }, 20_000);

  it("con la casilla, pide tambien los productos que no estan en mezzi y los marca como nuevos (28-oct-2026)", async () => {
    const conNuevo: PlanDeVariantes = {
      ...plan,
      grupos: [
        {
          grupo: "kaba-keratina-kaba",
          nombre: "KABA KERATINA",
          marca: "Kaba",
          nuevo: true,
          variantes: [
            { productId: null, sku: "k250", titulo: "Kaba keratina 250 ml", presentacion: "250 ml", precioCents: 8_300_000, accion: "CREAR" },
            { productId: null, sku: "k500", titulo: "Kaba keratina 500 ml", presentacion: "500 ml", precioCents: 13_300_000, accion: "CREAR" },
          ],
        },
      ],
    };
    accion.mockResolvedValueOnce({ ok: true, plan: conNuevo });
    accion.mockResolvedValueOnce({ ok: true, plan: { ...conNuevo, agrupados: 0, creados: 2 } });
    render(<VariantesDesdeExcel businessId="b" onClose={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Excel de productos"), { target: { files: [new File(["x"], "p.xlsx")] } });
    fireEvent.click(screen.getByLabelText(/Crear también los productos que aún no están en fuldu/));
    fireEvent.click(screen.getByRole("button", { name: "Ver el plan" }));

    await waitFor(() => expect(screen.getByText("Nuevo en fuldu · sin foto")).toBeTruthy(), { timeout: 5000 });
    expect((accion.mock.calls[0]![1] as FormData).get("nuevos")).toBe("true");

    // Con la maquina cargada el boton tarda en habilitarse tras el plan: un
    // clic antes no hace nada y "2 creados" no llega nunca.
    const aplicar = screen.getByRole("button", { name: "Aplicar (1)" }) as HTMLButtonElement;
    await waitFor(() => expect(aplicar.disabled).toBe(false), { timeout: 5000 });
    fireEvent.click(aplicar);
    await waitFor(() => expect(screen.getByText(/2 creados/)).toBeTruthy(), { timeout: 5000 });
    expect((accion.mock.calls[1]![1] as FormData).get("nuevos")).toBe("true");
  }, 20_000);
});
