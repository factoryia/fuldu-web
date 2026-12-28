import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InsumoDelMaestro, InsumoDelMaestroConEntrega } from "@/types";

const guardarInsumo = vi.fn();
vi.mock("@/lib/actions/abastecimiento", () => ({
  guardarInsumoDelMaestroAction: (...a: unknown[]) => guardarInsumo(...a),
  guardarCategoriaDeSedeAction: vi.fn(),
}));
vi.mock("@/lib/acciones-de-abastecimiento", () => ({
  ACCIONES_DE_RECEPCION: {
    recientes: async () => ({ ok: true, datos: [] }),
    proveedores: async () => ({ ok: true, datos: [] }),
    insumos: async () => ({ ok: true, datos: [] }),
  },
}));

const { ConRecibirProveedor } = await import("./recepcion-de-proveedor");
const { MaestroDeInsumos } = await import("./maestro-de-insumos");
const { conversionDeRecepcion } = await import("@/lib/conversion-de-recepcion");

beforeEach(() => window.history.replaceState(null, "", "/abastecimiento"));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const NADA = { sedes: 0, proveedores: 0, productos: { total: 63, sinConversion: 63 } };
const pintar = (props: Partial<Parameters<typeof ConRecibirProveedor>[0]> = {}) =>
  render(
    <ConRecibirProveedor businessId="b" sedes={[]} {...props}>
      <p>El pedido</p>
    </ConRecibirProveedor>,
  );
const destino = (nombre: string) => screen.getByRole("link", { name: nombre }).getAttribute("href");

describe("La guía de «Recibir proveedor»", () => {
  it("a quien no configura ni recibe no le sale nada nuevo", () => {
    pintar();
    expect(screen.getByText("El pedido")).toBeTruthy();
    expect(screen.queryByText("Recibir proveedor")).toBeNull();
  });

  it("quien configura ve la pestaña sin sedes activas, y cada paso lleva a donde se resuelve", () => {
    pintar({ preparacion: NADA });
    fireEvent.click(screen.getByText("Recibir proveedor"));
    expect(window.location.search).toBe("?ver=recibir");
    expect(destino("Activar una sede")).toBe("/stock?ver=recepcion");
    expect(destino("Agregar proveedor")).toBe("/stock?ver=recepcion");
    expect(destino("Completar productos")).toBe("/stock/maestro?conversion=falta");
    expect(screen.getByText(/Faltan 63 de 63/)).toBeTruthy();
  });

  it("lo resuelto queda como listo", () => {
    pintar({ inicial: "recibir", preparacion: { ...NADA, sedes: 1 } });
    expect(screen.getAllByLabelText("Listo")).toHaveLength(1);
    expect(screen.getByText("1 sede activa.")).toBeTruthy();
  });

  it("con sede, proveedor y algún producto listo, la guía se quita y queda solo el aviso", async () => {
    pintar({
      inicial: "recibir",
      sedes: [{ sede: "1", sedeName: "Florida" }],
      preparacion: { sedes: 1, proveedores: 1, productos: { total: 63, sinConversion: 60 } },
    });
    expect(screen.queryByText("Prepara «Recibir proveedor»")).toBeNull();
    expect(screen.getByText(/A 60 productos les falta/)).toBeTruthy();
    expect(await screen.findByText("Tomar foto de la factura")).toBeTruthy();
  });

  it("si todo está listo pero quien entra no recibe en ninguna sede, se le dice", () => {
    pintar({
      inicial: "recibir",
      preparacion: { sedes: 1, proveedores: 1, productos: { total: 2, sinConversion: 0 } },
    });
    expect(screen.getByText(/tú no recibes en ninguna sede/)).toBeTruthy();
  });
});

const insumo = (d: Partial<InsumoDelMaestro>): InsumoDelMaestro => ({
  id: "1", nombre: "Mantequilla", seccion: null, origen: "PROVEEDOR", modalidad: "MANUAL", unidad: "Porción",
  unidadBodega: null, factor: null, maxAaa: 6, minAaa: 3, maxAa: null, minAa: null, maxA: null, minA: null,
  cantidadPorEntrega: null, frecuenciaDias: null, fechaBase: null, posRef: null, nota: null, habilitado: true,
  orden: 0, unidadCompra: "Paquete", compraEnBodega: true, ...d,
});
const fila = (i: InsumoDelMaestro): InsumoDelMaestroConEntrega => ({
  insumo: i, referencia: `m:${i.id}`, siguienteEntrega: null,
});

describe("Completar cuánto trae cada producto", () => {
  it("la conversión sale igual que en el servidor", () => {
    expect(conversionDeRecepcion(insumo({}))).toBeNull();
    expect(conversionDeRecepcion(insumo({ factor: 20 }))).toBe(20);
    expect(conversionDeRecepcion(insumo({ compraEnBodega: false }))).toBe(1);
    expect(conversionDeRecepcion(insumo({ unidad: "Kilo", unidadCompra: "KILO " }))).toBe(1);
  });

  it("abre solo con los que faltan, guarda el dato sin tocar lo demás y lo saca de la lista", async () => {
    guardarInsumo.mockImplementation(async (_b, i) => ({ ok: true, datos: i }));
    render(
      <MaestroDeInsumos
        businessId="b"
        insumos={[
          fila(insumo({})),
          fila(insumo({ id: "2", nombre: "Vinagre", factor: 4 })),
          fila(insumo({ id: "3", nombre: "Salsa de planta", origen: "PLANTA" })),
        ]}
        categorias={[]}
        sedesDelPos={[]}
        puedeEditar
        faltaConversion
      />,
    );
    expect(screen.queryByText("Vinagre")).toBeNull();
    expect(screen.queryByText("Salsa de planta")).toBeNull();
    expect(screen.getByText("1 paquete de la factura =")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Cuánto trae Mantequilla"), { target: { value: "20" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar Mantequilla" }));
    await waitFor(() => expect(screen.queryByText("Mantequilla")).toBeNull());
    expect(guardarInsumo.mock.calls[0]![1]).toMatchObject({ id: "1", factor: 20, maxAaa: 6, minAaa: 3 });
  });

  it("no guarda un 0", () => {
    render(
      <MaestroDeInsumos businessId="b" insumos={[fila(insumo({}))]} categorias={[]} sedesDelPos={[]} puedeEditar faltaConversion />,
    );
    fireEvent.change(screen.getByLabelText("Cuánto trae Mantequilla"), { target: { value: "0" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar Mantequilla" }));
    expect(guardarInsumo).not.toHaveBeenCalled();
  });
});
