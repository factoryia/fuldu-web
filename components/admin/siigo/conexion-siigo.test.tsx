import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const conexion = {
  usuario: "api@negocio.co",
  pistaDeLaClave: "****ueba",
  comprobanteId: null,
  vendedorId: null,
  formaDePagoId: null,
  codigoDeEnvio: null,
  completa: false,
  activo: false,
};

const conectar = vi.fn(async () => ({ ok: true, valor: conexion }));
const elegir = vi.fn(async () => ({ ok: true, valor: { ...conexion, completa: true } }));

vi.mock("@/lib/actions/siigo", () => ({
  conectarSiigoAction: (...a: unknown[]) => conectar(...(a as [])),
  elegirEnSiigoAction: (...a: unknown[]) => elegir(...(a as [])),
  encenderSiigoAction: vi.fn(),
  borrarSiigoAction: vi.fn(),
  traerProductosDeSiigoAction: vi.fn(),
  opcionesDeSiigoAction: vi.fn(async () => ({
    ok: true,
    valor: {
      comprobantes: [{ id: 1, nombre: "FV Factura" }],
      vendedores: [{ id: 2, nombre: "Ana" }],
      formasDePago: [{ id: 3, nombre: "Efectivo" }],
    },
  })),
}));

import { ConexionSiigoForm } from "./conexion-siigo";

afterEach(cleanup);

describe("conectar Siigo", () => {
  it("va paso a paso y no deja encender sin elegir", async () => {
    render(<ConexionSiigoForm businessId="n1" actual={null} />);
    expect(screen.queryByText("2. Como se factura")).toBeNull();

    fireEvent.change(screen.getByLabelText("Usuario de API"), { target: { value: "api@negocio.co" } });
    fireEvent.change(screen.getByLabelText("Clave de acceso"), { target: { value: "clave-de-prueba" } });
    fireEvent.click(screen.getByRole("button", { name: "Conectar" }));

    await screen.findByText("2. Como se factura");
    expect(conectar).toHaveBeenCalledWith("n1", "api@negocio.co", "clave-de-prueba");
    expect((screen.getByLabelText("Clave de acceso") as HTMLInputElement).value).toBe("");
    expect(screen.getByRole("button", { name: /Encender/ })).toHaveProperty("disabled", true);

    await screen.findByRole("option", { name: "FV Factura" });
    fireEvent.change(screen.getByLabelText("Tipo de factura"), { target: { value: "1" } });
    fireEvent.change(screen.getByLabelText("Vendedor"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Forma de pago"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(screen.getByRole("button", { name: /Encender/ })).toHaveProperty("disabled", false));
    expect(elegir).toHaveBeenCalledWith("n1", { documentTypeId: 1, sellerId: 2, paymentTypeId: 3, shippingCode: null });
  });
});
