import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { FilaLucia, ImportacionLucia } from "@/lib/catalogo-lucia";

const filas = vi.fn();
const confirmar = vi.fn();
const importacion = vi.fn();
const ausentes = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  filasLuciaAction: (...a: unknown[]) => filas(...a),
  confirmarLuciaAction: (...a: unknown[]) => confirmar(...a),
  importacionLuciaAction: (...a: unknown[]) => importacion(...a),
  descartarLuciaAction: vi.fn(),
  ausentesLuciaAction: (...a: unknown[]) => ausentes(...a),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { VistaDeImportacion } = await import("./vista-de-importacion");

const exportada = (numero: number, id: number, nombre: string, codigo: string | null) => ({
  numero,
  id,
  codigo,
  codigoDeBarras: null,
  nombre,
  precioCentavos: 4_500_000,
  costoCentavos: null,
  unidad: "unidad",
  categoria: "CREMAS",
  marca: "VIVE BEAUTY",
  paraVenta: true,
  estado: null,
  crudos: {},
  errores: [],
  avisos: [],
});

const candidato = (productId: string, sku: string, titulo: string) => ({
  productId,
  sku,
  titulo,
  marca: "VIVE BEAUTY",
  categoria: "CREMAS",
  precioCentavos: 4_500_000,
  costoCentavos: null,
  disponible: true,
  publicado: true,
  vinculado: false,
  coincide: ["codigo", "nombre", "marca"],
  difiere: ["precio"],
});

const segura: FilaLucia = {
  numero: 2,
  luciaId: 500,
  clase: "SEGURA_CODIGO",
  propuesto: "p-crema",
  fila: exportada(2, 500, "CREMA KARITE", "CR-1"),
  candidatos: [candidato("p-crema", "CR-1", "Crema Karite")],
  motivos: ["Codigo CR-1 unico en el archivo e igual al SKU de mezzi"],
  cambios: [{ campo: "precio", antes: "$ 45.000", despues: "$ 49.900" }],
  advertencias: [],
  skuNuevo: null,
  resultado: null,
  detalle: null,
  productId: null,
  aplicadaEn: null,
};

const revision: FilaLucia = {
  ...segura,
  numero: 3,
  luciaId: 1799,
  clase: "REVISION",
  propuesto: null,
  fila: exportada(3, 1799, "PERFUME CAPILAR SARA URIBE", null),
  candidatos: [candidato("p-a", "x1", "Perfume capilar"), candidato("p-b", "x2", "Perfume capilar")],
  motivos: ["Hay 2 productos posibles en mezzi."],
  cambios: [],
};

const previa = (modo: "CONCILIACION" | "SINCRONIZACION"): ImportacionLucia => ({
  id: "imp-1",
  businessId: "b",
  empresa: "4",
  modo,
  estado: "PREVISTA",
  archivo: "productos_20261104132340.xlsx",
  huella: "a".repeat(64),
  creadaPor: "u1",
  creadaEn: "2026-11-05T15:00:00Z",
  confirmadaPor: null,
  confirmadaEn: null,
  reclamadaHasta: null,
  terminadaEn: null,
  filasLeidas: 2,
  resumen: { leidas: 2, validas: 2, invalidas: 0, vacias: 0, SEGURA_CODIGO: 1, REVISION: 1, conCambios: 1, ausentes: 0 },
  decisiones: null,
  resultado: null,
  error: null,
});

function responderFilas() {
  filas.mockImplementation(async (_b: string, _i: string, filtro: { clase?: string }) => ({
    ok: true,
    valor: { elementos: filtro.clase === "REVISION" ? [revision] : [segura], pagina: 0, tamano: 25, total: 1 },
  }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("VistaDeImportacion (catalogo desde Lucia)", () => {
  it("muestra Lucia y mezzi lado a lado y confirma sin la segura que se desmarco", async () => {
    responderFilas();
    confirmar.mockResolvedValue({ ok: true, valor: { ...previa("CONCILIACION"), estado: "APLICADA", resultado: {} } });
    render(<VistaDeImportacion businessId="b" inicial={previa("CONCILIACION")} puedeCambiarCostos onCerrar={vi.fn()} />);

    const fila = await screen.findByRole("article", { name: "Fila 2" });
    expect(within(fila).getAllByText("CREMA KARITE").length).toBe(2);
    expect(within(fila).getByText("Crema Karite")).toBeTruthy();
    expect(within(fila).getAllByLabelText("coincide").length).toBeGreaterThan(0);
    expect(within(fila).getByLabelText("no coincide")).toBeTruthy();
    expect(within(fila).getByText("$ 49.900")).toBeTruthy();

    const vincular = within(fila).getByRole("checkbox", { name: "Vincular con este producto" }) as HTMLInputElement;
    expect(vincular.checked).toBe(true);
    fireEvent.click(vincular);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    const decisiones = confirmar.mock.calls[0]![2];
    expect(decisiones.aprobarSeguras).toBe(true);
    expect(decisiones.noAprobar).toEqual([2]);
    expect(decisiones.crearNuevos).toBe(false);
  });

  it("en revision se elige un candidato a mano; en la conciliacion no se ofrece crear", async () => {
    responderFilas();
    confirmar.mockResolvedValue({ ok: true, valor: { ...previa("CONCILIACION"), estado: "APLICADA", resultado: {} } });
    render(<VistaDeImportacion businessId="b" inicial={previa("CONCILIACION")} puedeCambiarCostos onCerrar={vi.fn()} />);
    await screen.findByRole("article", { name: "Fila 2" });

    fireEvent.click(screen.getByRole("tab", { name: /Revisar/ }));
    const fila = await screen.findByRole("article", { name: "Fila 3" });
    expect(within(fila).queryByText("Crear como producto nuevo")).toBeNull();
    const radios = within(fila).getAllByRole("radio", { name: "Vincular con este" });
    expect(radios.length).toBe(2);
    fireEvent.click(radios[1]!);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar" }));

    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1));
    expect(confirmar.mock.calls[0]![2].vincular).toEqual({ 3: "p-b" });
  });

  it("en la sincronizacion una fila en revision se puede crear como nueva", async () => {
    responderFilas();
    render(<VistaDeImportacion businessId="b" inicial={previa("SINCRONIZACION")} puedeCambiarCostos onCerrar={vi.fn()} />);
    await screen.findByRole("article", { name: "Fila 2" });
    fireEvent.click(screen.getByRole("tab", { name: /Revisar/ }));
    const fila = await screen.findByRole("article", { name: "Fila 3" });
    expect(within(fila).getByText("Crear como producto nuevo")).toBeTruthy();
  });

  it("una importacion aplicada se ve sin controles y con su resultado", async () => {
    filas.mockResolvedValue({
      ok: true,
      valor: { elementos: [{ ...segura, resultado: "VINCULADA", detalle: "Vinculado." }], pagina: 0, tamano: 25, total: 1 },
    });
    const aplicada: ImportacionLucia = {
      ...previa("CONCILIACION"),
      estado: "APLICADA",
      resultado: { VINCULADA: 1, PENDIENTE_REVISION: 1, ausenciasNuevas: 0, ausenciasQueSiguen: 0 },
    };
    render(<VistaDeImportacion businessId="b" inicial={aplicada} puedeCambiarCostos onCerrar={vi.fn()} />);
    const fila = await screen.findByRole("article", { name: "Fila 2" });
    expect(within(fila).queryByRole("checkbox")).toBeNull();
    expect(within(fila).getByText("Vinculado")).toBeTruthy();
    expect(filas.mock.calls[0]![2]).toMatchObject({ resultado: "VINCULADA" });
    expect(screen.queryByRole("button", { name: "Confirmar" })).toBeNull();
  });

  it("mientras se aplica pregunta al servidor hasta que termina", async () => {
    filas.mockResolvedValue({ ok: true, valor: { elementos: [], pagina: 0, tamano: 25, total: 0 } });
    const aplicando: ImportacionLucia = {
      ...previa("SINCRONIZACION"),
      estado: "APLICANDO",
      reclamadaHasta: new Date(Date.now() + 120_000).toISOString(),
    };
    importacion.mockResolvedValue({
      ok: true,
      valor: { ...aplicando, estado: "APLICADA", resultado: { CREADA: 2, ausenciasNuevas: 0, ausenciasQueSiguen: 0 } },
    });
    render(<VistaDeImportacion businessId="b" inicial={aplicando} puedeCambiarCostos onCerrar={vi.fn()} />);
    expect(screen.getByText(/Aplicando en el servidor/)).toBeTruthy();
    await waitFor(() => expect(screen.getByText("Listo")).toBeTruthy(), { timeout: 6000 });
    expect(importacion).toHaveBeenCalled();
  });

  it("avisa cuantos productos no se podrian facturar en Lucia (codigo vacio o repetido alla)", async () => {
    responderFilas();
    const conAviso = previa("SINCRONIZACION");
    conAviso.resumen = { ...conAviso.resumen, sinCodigoParaFacturar: 7 };
    render(<VistaDeImportacion businessId="b" inicial={conAviso} puedeCambiarCostos onCerrar={vi.fn()} />);
    expect(screen.getByText(/7 productos no tienen en Lucia un codigo unico/)).toBeTruthy();
  });

  it("sin permiso de costos lo dice antes de confirmar", async () => {
    responderFilas();
    render(<VistaDeImportacion businessId="b" inicial={previa("SINCRONIZACION")} puedeCambiarCostos={false}
                               onCerrar={vi.fn()} />);
    expect(screen.getByText(/no te deja cambiar costos/)).toBeTruthy();
  });
});
