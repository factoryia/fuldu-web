import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const pedir = vi.fn();
const consultar = vi.fn();
vi.mock("@/lib/actions/lucia", () => ({
  pedirInformeDeStockLuciaAction: (...a: unknown[]) => pedir(...a),
  consultarInformeDeStockLuciaAction: (...a: unknown[]) => consultar(...a),
}));
const error = vi.fn();
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: (...a: unknown[]) => error(...a) } }));

import { InformeDeStockLucia } from "./informe-de-stock-lucia";
import type { EstadoDelInformeDeStockLucia as Estado, InformeDeStockLucia as Informe } from "@/types";

const VACIO = { total: 0, ejemplos: [] };
const INFORME: Informe = {
  hecho: "2026-12-13T15:00:00Z",
  completo: true,
  paginasLeidas: 15,
  lineasDeLucia: 2900,
  productosDeLucia: 2800,
  coinciden: 2100,
  distintos: {
    total: 2,
    ejemplos: [
      { codigo: "2821", nombre: "PROMO NAVIDAD KARSELL MASCARILLA", enMezzi: 41, enLucia: 38 },
      { codigo: "1621", nombre: "KARSEELL MASCARILLA", enMezzi: 10, enLucia: 12 },
    ],
  },
  noEstanEnMezzi: VACIO,
  sinCodigo: VACIO,
  sinStockEnLucia: { total: 603, ejemplos: [{ codigo: "9001", nombre: "LABIAL ROJO", enMezzi: 3, enLucia: null }] },
  repetidos: VACIO,
};
const HECHO: Estado = { enCurso: false, empezo: "2026-12-13T14:58:00Z", informe: INFORME, error: null };
const EN_CURSO: Estado = { enCurso: true, empezo: "2026-12-13T14:58:00Z", informe: null, error: null };

describe("InformeDeStockLucia", () => {
  afterEach(cleanup);
  beforeEach(() => {
    pedir.mockReset();
    consultar.mockReset();
    error.mockReset();
  });

  it("pide la comparacion, espera a que termine y muestra el resultado", async () => {
    pedir.mockResolvedValue({ ok: true, valor: EN_CURSO });
    consultar.mockResolvedValue({ ok: true, valor: HECHO });
    render(<InformeDeStockLucia businessId="b1" inicial={null} cadaMs={10} />);

    fireEvent.click(screen.getByRole("button", { name: /Comparar con Lucia/ }));
    await waitFor(() => expect(screen.getByRole("status")).toBeTruthy());
    expect(pedir).toHaveBeenCalledWith("b1");

    await waitFor(() => expect(screen.getByText(/2\.100 ya tienen en mezzi/)).toBeTruthy());
    expect(consultar).toHaveBeenCalledWith("b1");
    expect(screen.getByText(/Con otro stock: 2/)).toBeTruthy();
    expect(screen.getByText(/Lucia no los devolvio: 603/)).toBeTruthy();
    // Un grupo vacio no se muestra.
    expect(screen.queryByText(/Sin codigo/)).toBeNull();
    expect(screen.getByRole("button", { name: /Comparar otra vez/ })).toBeTruthy();
  });

  it("muestra el ultimo informe al abrir y deja buscar un codigo", () => {
    render(<InformeDeStockLucia businessId="b1" inicial={HECHO} />);
    fireEvent.change(screen.getByLabelText("Buscar un codigo o un producto"), { target: { value: "2821" } });
    expect(screen.getByText("PROMO NAVIDAD KARSELL MASCARILLA")).toBeTruthy();
    expect(screen.queryByText("KARSEELL MASCARILLA")).toBeNull();
    expect(screen.getByText(/Ninguno de este grupo coincide/)).toBeTruthy();
  });

  it("avisa cuando Lucia reporta un stock imposible (un kit)", () => {
    const conKit: Estado = {
      ...HECHO,
      informe: {
        ...INFORME,
        distintos: { total: 1, ejemplos: [{ codigo: "2821", nombre: "PROMO", enMezzi: 41, enLucia: 300_000_000_000_000 }] },
      },
    };
    render(<InformeDeStockLucia businessId="b1" inicial={conKit} />);
    expect(screen.getByText(/stock imposible para 1 productos/)).toBeTruthy();
    expect(screen.getByText(/revisar: parece un kit/)).toBeTruthy();
  });

  it("pinta 200 filas por grupo pero busca entre todas", () => {
    const muchos = Array.from({ length: 450 }, (_, n) => ({ codigo: String(1000 + n), nombre: `PRODUCTO ${n}`, enMezzi: 1, enLucia: 2 }));
    render(<InformeDeStockLucia businessId="b1"
      inicial={{ ...HECHO, informe: { ...INFORME, distintos: { total: 450, ejemplos: muchos } } }} />);
    expect(screen.getByText(/Se muestran 200 de 450/)).toBeTruthy();
    expect(screen.queryByText("PRODUCTO 449")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar un codigo o un producto"), { target: { value: "1449" } });
    expect(screen.getByText("PRODUCTO 449")).toBeTruthy();
  });

  it("avisa si no se leyo todo el catalogo", () => {
    render(<InformeDeStockLucia businessId="b1" inicial={{ ...HECHO, informe: { ...INFORME, completo: false } }} />);
    expect(screen.getByText(/No se alcanzo a leer todo el catalogo/)).toBeTruthy();
  });

  it("si Lucia no deja empezar, lo dice y no queda esperando", async () => {
    pedir.mockResolvedValue({ ok: false, message: "El cruce se hizo hace muy poco." });
    render(<InformeDeStockLucia businessId="b1" inicial={null} />);
    fireEvent.click(screen.getByRole("button", { name: /Comparar con Lucia/ }));
    await waitFor(() => expect(error).toHaveBeenCalledWith("El cruce se hizo hace muy poco."));
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("muestra el error con que termino el cruce", () => {
    render(<InformeDeStockLucia businessId="b1"
      inicial={{ enCurso: false, empezo: "2026-12-13T14:58:00Z", informe: null, error: "Lucia pidio esperar 15 minutos." }} />);
    expect(screen.getByText("Lucia pidio esperar 15 minutos.")).toBeTruthy();
  });

  it("si el servidor se reinicio a mitad del cruce, deja de esperar", async () => {
    consultar.mockResolvedValue({ ok: true, valor: null });
    render(<InformeDeStockLucia businessId="b1" inicial={EN_CURSO} cadaMs={10} />);
    await waitFor(() => expect(screen.getByText(/El servidor se reinicio/)).toBeTruthy());
    expect(screen.queryByRole("status")).toBeNull();
  });
});
