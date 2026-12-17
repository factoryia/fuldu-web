import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const registrar = vi.fn();
vi.mock("@/lib/actions/inventario", () => ({
  registrarOperacionAction: (...args: unknown[]) => registrar(...args),
}));

const { OperacionDialog } = await import("./operacion-dialog");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const PRODUCTO = { id: "p1", title: "Crema corporal", stockQuantity: 10, unitShort: "und" };

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  registrar.mockReset();
});

afterEach(cleanup);

describe("Registrar un movimiento", () => {
  it("antes de confirmar se ve lo que hay y lo que va a quedar, en los tres tipos", () => {
    render(<OperacionDialog businessId={NEGOCIO} producto={PRODUCTO} onClose={() => {}} />);
    expect(screen.getByTestId("stock-actual").textContent).toBe("10");
    fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "5" } });
    expect(screen.getByTestId("stock-esperado").textContent).toBe("15");

    fireEvent.click(screen.getByRole("radio", { name: "Salida" }));
    expect(screen.getByTestId("stock-esperado").textContent).toBe("5");

    fireEvent.click(screen.getByRole("radio", { name: "Conteo" }));
    fireEvent.change(screen.getByLabelText("Cantidad contada"), { target: { value: "7" } });
    expect(screen.getByTestId("stock-esperado").textContent).toBe("7");
  });

  it("una salida mayor que lo que hay no se puede confirmar", () => {
    render(<OperacionDialog businessId={NEGOCIO} producto={PRODUCTO} tipoInicial="SALIDA" onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "11" } });
    expect(screen.getByText(/Solo hay 10/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Registrar salida" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("manda causa, nota y, en un conteo, el stock que se veia; cierra al quedar", async () => {
    registrar.mockResolvedValue({
      ok: true,
      valor: { productId: "p1", before: 10, after: 8, repeated: false, occurredAt: "2026-11-18T10:00:00Z" },
    });
    const onClose = vi.fn();
    const onCambio = vi.fn();
    render(
      <OperacionDialog businessId={NEGOCIO} producto={PRODUCTO} tipoInicial="SALIDA" onClose={onClose} onCambio={onCambio} />,
    );
    fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Motivo"), { target: { value: "DAMAGE" } });
    fireEvent.change(screen.getByLabelText("Observaciones"), { target: { value: " se cayeron " } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar salida" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(registrar).toHaveBeenCalledWith(
      NEGOCIO,
      { type: "SALIDA", productId: "p1", quantity: 2, cause: "DAMAGE", note: "se cayeron", seenStock: null, locationId: null },
      expect.any(String),
    );
    expect(onCambio).toHaveBeenCalledWith(expect.objectContaining({ after: 8 }));
  });

  it("un conteo manda lo que se veia, y si el stock cambio lo dice sin cerrar", async () => {
    registrar.mockResolvedValue({ ok: false, code: "STOCK_CAMBIADO", message: "El stock cambio mientras lo revisabas" });
    const onClose = vi.fn();
    const onCambio = vi.fn();
    render(
      <OperacionDialog businessId={NEGOCIO} producto={PRODUCTO} tipoInicial="CONTEO" onClose={onClose} onCambio={onCambio} />,
    );
    fireEvent.change(screen.getByLabelText("Cantidad contada"), { target: { value: "9" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar conteo" }));

    expect(await screen.findByText(/El stock cambio/)).toBeTruthy();
    expect(registrar.mock.calls[0][1]).toMatchObject({ type: "CONTEO", quantity: 9, seenStock: 10 });
    expect(onClose).not.toHaveBeenCalled();
    expect(onCambio).toHaveBeenCalledWith(null);
  });

  it("un conflicto de la base se reintenta con la MISMA llave; un rechazo, con otra", async () => {
    registrar.mockResolvedValueOnce({ ok: false, code: "CONFLICTO_CONCURRENTE", message: "Otra operacion" });
    registrar.mockResolvedValueOnce({ ok: false, code: "STOCK_INSUFICIENTE", message: "Solo hay 1" });
    registrar.mockResolvedValueOnce({ ok: false, code: "STOCK_INSUFICIENTE", message: "Solo hay 1" });
    render(<OperacionDialog businessId={NEGOCIO} producto={PRODUCTO} onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Cantidad"), { target: { value: "1" } });
    const boton = screen.getByRole("button", { name: "Registrar entrada" });

    fireEvent.click(boton);
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((boton as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(boton);
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(2));
    await waitFor(() => expect((boton as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(boton);
    await waitFor(() => expect(registrar).toHaveBeenCalledTimes(3));

    const [primera, segunda, tercera] = registrar.mock.calls.map((c) => c[2]);
    expect(segunda).toBe(primera);
    expect(tercera).not.toBe(segunda);
  });

  it("sin control de stock solo se puede contar: es como se empieza", () => {
    render(
      <OperacionDialog businessId={NEGOCIO} producto={{ ...PRODUCTO, stockQuantity: null }} onClose={() => {}} />,
    );
    expect(screen.getByRole("heading", { name: "Empezar a llevar el stock" })).toBeTruthy();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByTestId("stock-actual").textContent).toBe("Sin control");
    fireEvent.change(screen.getByLabelText("Cantidad contada"), { target: { value: "4" } });
    expect(screen.getByTestId("stock-esperado").textContent).toBe("4");
  });
});
