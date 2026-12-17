import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * Las acciones de servidor de las cuentas de superadministrador.
 *
 * Una accion de servidor se puede llamar desde fuera con los argumentos que se
 * quiera, sin pasar por la pantalla. Lo que se defiende aqui es que no arme
 * URLs con lo que le llegue, que no salga nada sin contrasena y que la
 * contrasena no vuelva nunca en la respuesta.
 */
const crearApi = vi.fn();
const cambiarApi = vi.fn();
const revalidar = vi.fn();

vi.mock("next/cache", () => ({ revalidatePath: (...a: unknown[]) => revalidar(...a) }));
vi.mock("@/lib/api", () => {
  class BackendError extends Error {
    constructor(
      readonly status: number,
      readonly code: string,
      message: string,
    ) {
      super(message);
    }
  }
  return {
    BackendError,
    createSuperAdmin: (...a: unknown[]) => crearApi(...a),
    changeSuperAdmin: (...a: unknown[]) => cambiarApi(...a),
  };
});

const { createSuperAdminAction, changeSuperAdminAction } = await import("./superadmins");
const { BackendError } = await import("@/lib/api");

afterEach(() => {
  crearApi.mockReset();
  cambiarApi.mockReset();
  revalidar.mockReset();
});

const MARTA = "22222222-2222-2222-2222-222222222222";

function formulario(campos: Record<string, string>): FormData {
  const datos = new FormData();
  for (const [k, v] of Object.entries(campos)) datos.set(k, v);
  return datos;
}

describe("cambiar una cuenta", () => {
  it("una operacion que no existe no llega al backend", async () => {
    const r = await changeSuperAdminAction(
      "../../businesses" as never, MARTA, {}, formulario({ password: "x" }));

    expect(r.error).toBeTruthy();
    expect(cambiarApi).not.toHaveBeenCalled();
  });

  it("un id que no es un id tampoco: no se arma una ruta con el", async () => {
    const r = await changeSuperAdminAction(
      "deactivate", "../x/../../plans", {}, formulario({ password: "x" }));

    expect(r.error).toBeTruthy();
    expect(cambiarApi).not.toHaveBeenCalled();
  });

  it("sin contrasena no sale nada", async () => {
    const r = await changeSuperAdminAction("deactivate", MARTA, {}, formulario({}));

    expect(r.fieldErrors?.password).toBeTruthy();
    expect(cambiarApi).not.toHaveBeenCalled();
  });

  it("con todo, manda la operacion, la cuenta y la confirmacion, y refresca la pantalla", async () => {
    cambiarApi.mockResolvedValue(undefined);

    const r = await changeSuperAdminAction(
      "reactivate", MARTA, {}, formulario({ password: "mi-clave", code: " 123456 " }));

    expect(r.doneAt).toBeTruthy();
    expect(cambiarApi).toHaveBeenCalledWith("reactivate", MARTA, { password: "mi-clave", code: "123456" });
    expect(revalidar).toHaveBeenCalledWith("/superadmin/administradores");
  });

  it("si la confirmacion no vale, lo dice en el campo de la contrasena", async () => {
    cambiarApi.mockRejectedValue(new BackendError(403, "reauthentication_failed", "No pudimos confirmar."));

    const r = await changeSuperAdminAction("deactivate", MARTA, {}, formulario({ password: "mala" }));

    expect(r.fieldErrors?.password).toBe("No pudimos confirmar.");
    expect(revalidar).not.toHaveBeenCalled();
  });

  it("un 401 se explica: casi siempre es que a quien mira lo acaban de desactivar", async () => {
    cambiarApi.mockRejectedValue(new BackendError(401, "http_401", "Error inesperado"));

    const r = await changeSuperAdminAction("deactivate", MARTA, {}, formulario({ password: "x" }));

    expect(r.error).toMatch(/sesion ya no es valida/);
  });
});

describe("crear una cuenta", () => {
  const completo = { name: "Ana", email: "Ana@Mezzi.App", password: "secreta-de-verdad" };

  it("la contrasena nunca vuelve en la respuesta, falle lo que falle", async () => {
    crearApi.mockRejectedValue(new BackendError(409, "conflict", "Ya existe un usuario con el email"));

    const r = await createSuperAdminAction({}, formulario(completo));

    expect(JSON.stringify(r)).not.toContain("secreta-de-verdad");
    expect(r.fieldErrors?.email).toMatch(/Ya existe/);
    expect(r.values).toEqual({ name: "Ana", email: "Ana@Mezzi.App" });
  });

  it("sin nombre, correo o contrasena no sale nada", async () => {
    const r = await createSuperAdminAction({}, formulario({ name: " ", email: "no-es", password: "" }));

    expect(Object.keys(r.fieldErrors ?? {}).sort()).toEqual(["email", "name", "password"]);
    expect(crearApi).not.toHaveBeenCalled();
  });

  it("no manda nada que no sea nombre, correo y confirmacion, aunque el formulario traiga mas", async () => {
    crearApi.mockResolvedValue({});

    const r = await createSuperAdminAction(
      {}, formulario({ ...completo, role: "BUSINESS_OWNER", businessId: "n1" }));

    expect(r.invitedEmail).toBe("ana@mezzi.app");
    expect(crearApi).toHaveBeenCalledWith({
      name: "Ana", email: "Ana@Mezzi.App", password: "secreta-de-verdad", code: undefined,
    });
  });
});
