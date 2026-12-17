import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ProductoDeMezzi, RevisionDeTraslado } from "@/lib/conciliacion-lucia";

const revisar = vi.fn();
const trasladar = vi.fn();
vi.mock("@/lib/actions/catalogo-lucia", () => ({
  revisarTrasladoConciliacionLuciaAction: (...a: unknown[]) => revisar(...a),
  trasladarConciliacionLuciaAction: (...a: unknown[]) => trasladar(...a),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const { CorregirVinculo } = await import("./corregir-vinculo");

const producto = (id: string, titulo: string, stock: number | null): ProductoDeMezzi => ({
  id,
  sku: id.toUpperCase(),
  titulo,
  marca: "TBS",
  categoria: "CUERPO",
  precioCentavos: 5_000_000,
  publicado: true,
  disponible: true,
  fotos: 1,
  stock,
  enUbicaciones: stock ?? 0,
  historico: false,
});

const revision = (cambios: Partial<RevisionDeTraslado> = {}): RevisionDeTraslado => ({
  vinculo: null,
  origen: producto("gel", "Gel de ducha (generico)", 8),
  destino: producto("gel-bueno", "Gel de ducha Coco 250 ml", null),
  evaluacion: null,
  bloqueos: [],
  avisos: ["Las 8 unidades de \"Gel de ducha (generico)\" se quedan en ese producto: el inventario no se mueve."],
  intacto: [],
  estadoAntes: "SIN_VINCULO",
  estadoDespues: "VALIDA",
  huella: "e".repeat(64),
  ...cambios,
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("CorregirVinculo", () => {
  it("revisa por SKU, dice que el inventario no se mueve y pide motivo antes de corregir", async () => {
    revisar.mockResolvedValue({ ok: true, valor: revision() });
    trasladar.mockResolvedValue({ ok: true, valor: { escritura: "HECHA", evento: {} } });
    const hecho = vi.fn();
    render(<CorregirVinculo businessId="b1" empresa="4" luciaId={903} onHecho={hecho} onCerrar={() => {}} />);

    fireEvent.change(screen.getByRole("textbox", { name: /SKU del producto correcto/ }), {
      target: { value: "GEL-BUENO" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    await waitFor(() => expect(revisar).toHaveBeenCalledWith("b1", "4", 903, { sku: "GEL-BUENO" }, false));
    expect(await screen.findByText(/el inventario no se mueve/, undefined, { timeout: 4000 })).toBeTruthy();
    expect(screen.getByText("hoy: Sin vinculo")).toBeTruthy();
    expect(screen.getByText("despues: Identificado")).toBeTruthy();

    const corregir = (await screen.findByRole("button", { name: "Corregir vinculo" })) as HTMLButtonElement;
    expect(corregir.disabled).toBe(true);
    fireEvent.change(screen.getByRole("textbox", { name: /Por que se corrige/ }), {
      target: { value: "Estaba en el generico" },
    });
    await waitFor(() => expect(corregir.disabled).toBe(false));
    fireEvent.click(corregir);
    await waitFor(() =>
      expect(trasladar).toHaveBeenCalledWith("b1", "4", 903, expect.objectContaining({
        destino: "gel-bueno",
        huella: "e".repeat(64),
        motivo: "Estaba en el generico",
      })),
    );
    await waitFor(() => expect(hecho).toHaveBeenCalledWith(expect.stringContaining("El inventario no se movio")));
  });

  it("con bloqueos no ofrece corregir", async () => {
    revisar.mockResolvedValue({
      ok: true,
      valor: revision({ bloqueos: [{ codigo: "DESTINO_VINCULADO", mensaje: "Ese producto ya tiene otro vinculo de Lucia." }] }),
    });
    render(<CorregirVinculo businessId="b1" empresa="4" luciaId={903} onHecho={() => {}} onCerrar={() => {}} />);
    fireEvent.change(screen.getByRole("textbox", { name: /SKU del producto correcto/ }), { target: { value: "X" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    expect(await screen.findByText(/ya tiene otro vinculo/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Corregir vinculo" })).toBeNull();
    expect(trasladar).not.toHaveBeenCalled();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("si solo frenan los nombres, la persona confirma que es el mismo articulo y se corrige con esa confirmacion", async () => {
    revisar
      .mockResolvedValueOnce({
        ok: true,
        valor: revision({
          bloqueos: [{ codigo: "VARIANTE", mensaje: "El destino y la referencia son generico y variante." }],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        valor: revision({ avisos: ["Una persona confirmo que es el mismo articulo aunque los nombres no coinciden."] }),
      });
    trasladar.mockResolvedValue({ ok: true, valor: { escritura: "HECHA", evento: {} } });
    render(<CorregirVinculo businessId="b1" empresa="4" luciaId={20520} onHecho={() => {}} onCerrar={() => {}} />);
    fireEvent.change(screen.getByRole("textbox", { name: /SKU del producto correcto/ }), { target: { value: "S" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));

    const casilla = await screen.findByRole("checkbox", { name: /es el mismo articulo/ });
    expect(screen.queryByRole("button", { name: "Corregir vinculo" })).toBeNull();
    fireEvent.click(casilla);
    await waitFor(() => expect(revisar).toHaveBeenLastCalledWith("b1", "4", 20520, { sku: "S" }, true));

    const corregir = (await screen.findByRole("button", { name: "Corregir vinculo" })) as HTMLButtonElement;
    fireEvent.change(screen.getByRole("textbox", { name: /Por que se corrige/ }), { target: { value: "Mismo shampoo" } });
    await waitFor(() => expect(corregir.disabled).toBe(false));
    fireEvent.click(corregir);
    await waitFor(() =>
      expect(trasladar).toHaveBeenCalledWith("b1", "4", 20520, expect.objectContaining({ mismoArticulo: true })),
    );
  });

  it("con otros bloqueos ademas de los nombres no se ofrece confirmar", async () => {
    revisar.mockResolvedValue({
      ok: true,
      valor: revision({
        bloqueos: [
          { codigo: "VARIANTE", mensaje: "Generico y variante." },
          { codigo: "DESTINO_VINCULADO", mensaje: "Ese producto ya tiene otro vinculo de Lucia." },
        ],
      }),
    });
    render(<CorregirVinculo businessId="b1" empresa="4" luciaId={903} onHecho={() => {}} onCerrar={() => {}} />);
    fireEvent.change(screen.getByRole("textbox", { name: /SKU del producto correcto/ }), { target: { value: "X" } });
    fireEvent.click(screen.getByRole("button", { name: "Revisar" }));
    expect(await screen.findByText(/ya tiene otro vinculo/)).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
  });
});
