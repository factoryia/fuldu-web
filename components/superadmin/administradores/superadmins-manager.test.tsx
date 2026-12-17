import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SuperAdmin, SuperAdminRoster } from "@/types";

// Las acciones son de servidor: aqui se prueba lo que la pantalla les manda y
// como ensena lo que contestan, no el viaje al backend.
const crear = vi.fn();
const cambiar = vi.fn();
vi.mock("@/lib/actions/superadmins", () => ({
  createSuperAdminAction: (...args: unknown[]) => crear(...args),
  changeSuperAdminAction: (...args: unknown[]) => cambiar(...args),
}));

const { SuperAdminsManager } = await import("./superadmins-manager");

const YO = "11111111-1111-1111-1111-111111111111";
const MARTA = "22222222-2222-2222-2222-222222222222";
const ANA = "33333333-3333-3333-3333-333333333333";
const LUIS = "44444444-4444-4444-4444-444444444444";

function cuenta(id: string, nombre: string, extra: Partial<SuperAdmin> = {}): SuperAdmin {
  return {
    id,
    name: nombre,
    email: `${nombre.toLowerCase()}@mezzi.app`,
    enabled: true,
    status: "ACTIVE",
    createdAt: "2026-09-01T10:00:00Z",
    lastLoginAt: null,
    secondFactor: false,
    self: false,
    ...extra,
  };
}

function roster(extra: Partial<SuperAdminRoster> = {}): SuperAdminRoster {
  return {
    items: [
      cuenta(YO, "Raiz", { self: true, secondFactor: true, lastLoginAt: new Date().toISOString() }),
      cuenta(MARTA, "Marta"),
      cuenta(ANA, "Ana", { status: "INVITED" }),
      cuenta(LUIS, "Luis", { enabled: false, status: "DISABLED" }),
    ],
    confirmationNeedsCode: false,
    ...extra,
  };
}

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  crear.mockReset();
  cambiar.mockReset();
});

afterEach(() => cleanup());

/** La tabla de escritorio: la lista de movil repite las mismas filas. */
function fila(nombre: string): HTMLElement {
  const tabla = screen.getByRole("table");
  const celda = within(tabla).getByText(nombre);
  return celda.closest("tr") as HTMLElement;
}

/**
 * La pantalla de superadministradores.
 *
 * Lo que se vigila es que no ofrezca nada que el backend vaya a rechazar -la
 * regla de verdad esta alli- y que ninguna operacion salga sin la contrasena
 * de quien actua.
 */
describe("las cuentas de superadministrador", () => {
  it("a uno mismo no se le ofrece desactivarse", () => {
    render(<SuperAdminsManager roster={roster()} />);

    const mia = fila("Raiz");
    expect(within(mia).queryByRole("button", { name: /Desactivar/ })).toBeNull();
    expect(within(mia).getByText("Tu cuenta")).toBeTruthy();
    expect(within(fila("Marta")).getByRole("button", { name: /Desactivar a Marta/ })).toBeTruthy();
  });

  it("a una desactivada se le ofrece reactivar y no desactivar", () => {
    render(<SuperAdminsManager roster={roster()} />);

    const luis = fila("Luis");
    expect(within(luis).getByRole("button", { name: /Reactivar a Luis/ })).toBeTruthy();
    expect(within(luis).queryByRole("button", { name: /Desactivar/ })).toBeNull();
    expect(within(luis).getByText("Desactivada")).toBeTruthy();
  });

  it("reenviar la invitacion solo aparece mientras esta pendiente", () => {
    render(<SuperAdminsManager roster={roster()} />);

    expect(within(fila("Ana")).getByRole("button", { name: /Reenviar invitacion/ })).toBeTruthy();
    expect(within(fila("Marta")).queryByRole("button", { name: /Reenviar invitacion/ })).toBeNull();
    expect(within(fila("Luis")).queryByRole("button", { name: /Reenviar invitacion/ })).toBeNull();
  });

  it("desactivar pide la contrasena y la manda con la cuenta correcta", async () => {
    cambiar.mockResolvedValue({ doneAt: Date.now() });
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(within(fila("Marta")).getByRole("button", { name: /Desactivar a Marta/ }));
    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText(/sus sesiones abiertas dejan de valer/)).toBeTruthy();

    const clave = within(dialogo).getByLabelText("Tu contrasena") as HTMLInputElement;
    expect(clave.type).toBe("password");
    expect(clave.required).toBe(true);
    expect(within(dialogo).queryByLabelText("Codigo de verificacion")).toBeNull();

    fireEvent.change(clave, { target: { value: "mi-clave" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Si, desactivar" }));

    await waitFor(() => expect(cambiar).toHaveBeenCalledTimes(1));
    const [operacion, id, , datos] = cambiar.mock.calls[0] as [string, string, unknown, FormData];
    expect(operacion).toBe("deactivate");
    expect(id).toBe(MARTA);
    expect(datos.get("password")).toBe("mi-clave");

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("reactivar avisa, antes de confirmar, de que vuelve sin su contrasena de antes", () => {
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(within(fila("Luis")).getByRole("button", { name: /Reactivar a Luis/ }));

    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText(/no con su contrasena de antes/)).toBeTruthy();
    expect(within(dialogo).getByText(/luis@mezzi\.app/)).toBeTruthy();
  });

  it("si la confirmacion no vale, lo dice junto al campo y no cierra", async () => {
    cambiar.mockResolvedValue({
      fieldErrors: { password: "No pudimos confirmar que eres tu." },
    });
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(within(fila("Luis")).getByRole("button", { name: /Reactivar a Luis/ }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText("Tu contrasena"), { target: { value: "mala" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Si, reactivar" }));

    await waitFor(() =>
      expect(screen.getByText("No pudimos confirmar que eres tu.")).toBeTruthy(),
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("una regla del backend se ensena tal cual, sin cerrar el dialogo", async () => {
    cambiar.mockResolvedValue({
      error: "La plataforma se quedaria sin ningun superadministrador activo.",
    });
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(within(fila("Marta")).getByRole("button", { name: /Desactivar a Marta/ }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText("Tu contrasena"), { target: { value: "x" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Si, desactivar" }));

    await waitFor(() =>
      expect(screen.getByText(/se quedaria sin ningun superadministrador activo/)).toBeTruthy(),
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("con dos pasos encendidos, el dialogo pide tambien el codigo", () => {
    render(<SuperAdminsManager roster={roster({ confirmationNeedsCode: true })} />);

    fireEvent.click(within(fila("Marta")).getByRole("button", { name: /Desactivar a Marta/ }));

    const codigo = within(screen.getByRole("dialog")).getByLabelText(
      "Codigo de verificacion",
    ) as HTMLInputElement;
    expect(codigo.required).toBe(true);
  });

  it("el alta avisa del alcance, pide la contrasena propia y no la de la cuenta nueva", async () => {
    crear.mockResolvedValue({ savedAt: Date.now(), invitedEmail: "nueva@mezzi.app" });
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo superadministrador/ }));
    const dialogo = screen.getByRole("dialog");
    expect(within(dialogo).getByText(/Acceso a toda la plataforma/)).toBeTruthy();
    // Una sola contrasena en el formulario: la de quien crea.
    expect(dialogo.querySelectorAll('input[type="password"]').length).toBe(1);

    fireEvent.change(within(dialogo).getByLabelText("Nombre"), { target: { value: "Nueva" } });
    fireEvent.change(within(dialogo).getByLabelText("Correo"), {
      target: { value: "nueva@mezzi.app" },
    });
    fireEvent.change(within(dialogo).getByLabelText("Tu contrasena"), {
      target: { value: "mi-clave" },
    });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Crear y enviar invitacion" }));

    await waitFor(() => expect(crear).toHaveBeenCalledTimes(1));
    const datos = crear.mock.calls[0][1] as FormData;
    expect(datos.get("name")).toBe("Nueva");
    expect(datos.get("email")).toBe("nueva@mezzi.app");
    expect(datos.get("password")).toBe("mi-clave");
    expect(datos.get("role")).toBeNull();

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("un correo que ya tiene cuenta se dice junto al correo", async () => {
    crear.mockResolvedValue({
      fieldErrors: { email: "Ya existe un usuario con el email: dueno@panaderia.co" },
      values: { name: "Colado", email: "dueno@panaderia.co" },
    });
    render(<SuperAdminsManager roster={roster()} />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo superadministrador/ }));
    const dialogo = screen.getByRole("dialog");
    fireEvent.change(within(dialogo).getByLabelText("Nombre"), { target: { value: "Colado" } });
    fireEvent.change(within(dialogo).getByLabelText("Correo"), {
      target: { value: "dueno@panaderia.co" },
    });
    fireEvent.change(within(dialogo).getByLabelText("Tu contrasena"), { target: { value: "x" } });
    fireEvent.click(within(dialogo).getByRole("button", { name: "Crear y enviar invitacion" }));

    await waitFor(() =>
      expect(screen.getByText(/Ya existe un usuario con el email/)).toBeTruthy(),
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
