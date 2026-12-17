import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { CustomerType } from "@/types";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/toast", () => ({ toast: vi.fn() }));

// Las acciones son de servidor: se sustituyen por dobles.
const acciones = vi.hoisted(() => ({
  crearTipoAction: vi.fn(),
  actualizarTipoAction: vi.fn(),
  borrarTipoAction: vi.fn(),
}));
vi.mock("@/lib/actions/clientes", () => acciones);

const { TiposDeClienteDialog } = await import("./tipos-de-cliente-dialog");

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  Object.values(acciones).forEach((f) => f.mockReset());
});

const NEGOCIO = "b-1";
const TODO = { crear: true, editar: true, borrar: true };
const MAYORISTA: CustomerType = {
  id: "t-1",
  name: "Mayorista",
  customers: 3,
  createdAt: "2026-11-01T00:00:00Z",
  criteria: "Cliente con autorizacion mayorista vigente. Manifestar intencion de revender no equivale a estar autorizado.",
  mode: "SUGGEST",
};
const DETAL: CustomerType = { id: "t-2", name: "Detal", customers: 0, createdAt: "2026-11-01T00:00:00Z" };

function abrir(tipos: CustomerType[], permisos = TODO) {
  return render(<TiposDeClienteDialog businessId={NEGOCIO} tipos={tipos} permisos={permisos} onClose={() => {}} />);
}

describe("TiposDeClienteDialog: criterio y modo", () => {
  it("la lista dice cual tiene criterio, lo muestra y dice el modo", () => {
    abrir([MAYORISTA, DETAL]);

    expect(screen.getByText(MAYORISTA.criteria!)).toBeTruthy();
    expect(screen.getAllByText("Criterio", { selector: "span" }).length).toBe(1);
    expect(screen.getByText("Sugerencia (con aprobacion)")).toBeTruthy();
    expect(screen.getByText("Manual")).toBeTruthy();
    expect(screen.getByText(/Ninguna sugerencia cambia un tipo ni un precio/)).toBeTruthy();
  });

  it("un tipo de un servidor viejo (sin criterio ni modo) sale manual y sin criterio", () => {
    abrir([DETAL]);

    expect(screen.getByText("Manual")).toBeTruthy();
    expect(screen.queryByText("Criterio", { selector: "span" })).toBeNull();
    expect(screen.queryByText(/Ninguna sugerencia cambia un tipo/)).toBeNull();
  });

  it("un criterio largo se recorta a dos lineas y queda entero en el title", () => {
    const largo = { ...MAYORISTA, criteria: "Autorizado como distribuidor. ".repeat(15).trim() };
    abrir([largo]);

    const p = screen.getByText(largo.criteria);
    expect(p.className).toContain("line-clamp-2");
    expect(p.getAttribute("title")).toBe(largo.criteria);
  });

  it("crear un tipo con criterio y en sugerencia lo pide con esos datos", async () => {
    acciones.crearTipoAction.mockResolvedValue({ ok: true, valor: { ...DETAL, id: "t-9", name: "Distribuidor" } });
    abrir([]);

    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));
    fireEvent.change(screen.getByLabelText("Nombre del tipo"), { target: { value: "Distribuidor" } });
    fireEvent.change(screen.getByLabelText(/Criterio de clasificacion/), {
      target: { value: "Reconocido formalmente como distribuidor." },
    });
    fireEvent.click(screen.getByRole("radio", { name: /Sugerencia/ }));
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));

    await waitFor(() =>
      expect(acciones.crearTipoAction).toHaveBeenCalledWith(NEGOCIO, "Distribuidor", {
        criterio: "Reconocido formalmente como distribuidor.",
        modo: "SUGGEST",
        exigeAutorizacion: false,
      }),
    );
  });

  it("Automatico se ve pero no se puede elegir, y dice por que", () => {
    abrir([]);
    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));

    const auto = screen.getByRole("radio", { name: /Automatico/ }) as HTMLInputElement;
    expect(auto.disabled).toBe(true);
    expect(screen.getByText(/No disponible: asignar un tipo sin que una persona lo apruebe/)).toBeTruthy();
    expect((screen.getByRole("radio", { name: /Manual/ }) as HTMLInputElement).checked).toBe(true);
  });

  it("editar trae lo que tiene y guarda nombre, criterio y modo sin tocar clientes", async () => {
    acciones.actualizarTipoAction.mockResolvedValue({ ok: true, valor: { ...MAYORISTA, mode: "OFF" } });
    abrir([MAYORISTA]);

    fireEvent.click(screen.getByRole("button", { name: "Editar Mayorista" }));
    expect((screen.getByLabelText("Nombre del tipo") as HTMLInputElement).value).toBe("Mayorista");
    expect((screen.getByLabelText(/Criterio de clasificacion/) as HTMLTextAreaElement).value).toBe(MAYORISTA.criteria);
    expect((screen.getByRole("radio", { name: /Sugerencia/ }) as HTMLInputElement).checked).toBe(true);

    fireEvent.click(screen.getByRole("radio", { name: /Manual/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(acciones.actualizarTipoAction).toHaveBeenCalledWith(NEGOCIO, "t-1", {
        nombre: "Mayorista",
        criterio: MAYORISTA.criteria,
        modo: "OFF",
        exigeAutorizacion: false,
      }),
    );
  });

  it("avisa si el criterio decide por dinero o cantidades, sin impedir guardarlo", () => {
    abrir([]);
    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));
    fireEvent.change(screen.getByLabelText("Nombre del tipo"), { target: { value: "Mayorista" } });

    fireEvent.change(screen.getByLabelText(/Criterio de clasificacion/), {
      target: { value: "Quien compre mas de 12 unidades o gaste $2.000.000." },
    });

    expect(screen.getByText(/parece decidir por dinero o por cantidades/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Agregar" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("con mas de 500 caracteres no deja guardar y el contador lo marca", () => {
    abrir([]);
    fireEvent.click(screen.getByRole("button", { name: "Nuevo tipo" }));
    fireEvent.change(screen.getByLabelText("Nombre del tipo"), { target: { value: "Mayorista" } });
    fireEvent.change(screen.getByLabelText(/Criterio de clasificacion/), { target: { value: "x".repeat(501) } });

    expect(screen.getByText("501/500")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Agregar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("si el servidor lo rechaza, dice por que y no cierra el editor", async () => {
    acciones.actualizarTipoAction.mockResolvedValue({
      ok: false,
      mensaje: "La clasificacion automatica todavia no esta disponible: usa manual o sugerencia.",
    });
    abrir([MAYORISTA]);

    fireEvent.click(screen.getByRole("button", { name: "Editar Mayorista" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText(/todavia no esta disponible/)).toBeTruthy();
    expect(screen.getByLabelText("Nombre del tipo")).toBeTruthy();
  });

  it("sin permisos se ve la lista con su criterio y nada mas", () => {
    abrir([MAYORISTA], { crear: false, editar: false, borrar: false });

    expect(screen.getByText(MAYORISTA.criteria!)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Nuevo tipo" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Editar Mayorista" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Eliminar Mayorista" })).toBeNull();
  });

  it("marcar que exige autorizacion lo guarda y la lista lo dice", async () => {
    acciones.actualizarTipoAction.mockResolvedValue({ ok: true, valor: { ...MAYORISTA, requiresAuthorization: true } });
    abrir([MAYORISTA]);

    fireEvent.click(screen.getByRole("button", { name: "Editar Mayorista" }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Exige una autorizacion comercial/ }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(acciones.actualizarTipoAction).toHaveBeenCalledWith(NEGOCIO, "t-1", {
        nombre: "Mayorista",
        criterio: MAYORISTA.criteria,
        modo: "SUGGEST",
        exigeAutorizacion: true,
      }),
    );
    expect(await screen.findByText("Exige autorizacion")).toBeTruthy();
  });
});
