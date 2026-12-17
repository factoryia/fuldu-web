import { afterEach, describe, expect, it, vi } from "vitest";

import type { Permission } from "@/lib/permissions";
import type { Session } from "@/types";

/**
 * La puerta de una pantalla: sin el permiso, a /sin-acceso.
 *
 * Antes mandaba a la bandeja sin decir nada, y solo la usaban las pantallas
 * del nucleo: las de cada modulo solo escondian el icono del menu.
 */
let usuario: Session | null = null;
let permisosDelServidor: string[] = [];

class Redirigido extends Error {
  constructor(readonly a: string) {
    super(`redirect ${a}`);
  }
}

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: (a: string) => {
    throw new Redirigido(a);
  },
}));
vi.mock("@/lib/session", () => ({ getUser: async () => usuario }));
let meFalla = false;
vi.mock("@/lib/api", () => ({
  getMe: async () => {
    if (meFalla) throw new Error("caido");
    return { permissions: permisosDelServidor };
  },
}));

afterEach(() => {
  usuario = null;
  permisosDelServidor = [];
  meFalla = false;
  vi.resetModules();
});

async function puerta(...permisos: [Permission, ...Permission[]]) {
  // getAccess usa cache() de React: un modulo nuevo por prueba.
  const { requirePage } = await import("@/lib/access");
  return requirePage(...permisos);
}

function sesion(role: Session["role"]): Session {
  return { userId: "u1", email: "quien@a.com", name: "Quien", role, businessId: "b1" };
}

describe("requirePage", () => {
  it("un asesor sin el permiso va a /sin-acceso", async () => {
    usuario = sesion("AGENT");
    permisosDelServidor = ["GET_EQUIPO", "POST_PQRS", "PUT_PQRS"];

    await expect(puerta("GET_PQRS")).rejects.toMatchObject({ a: "/sin-acceso" });
  });

  it("un asesor con el permiso entra y recibe su acceso", async () => {
    usuario = sesion("AGENT");
    permisosDelServidor = ["GET_PQRS", "GET_SEDES", "VIEW_TIENDA"];

    await expect(puerta("GET_PQRS")).resolves.toEqual({
      role: "AGENT",
      permissions: ["GET_PQRS", "GET_SEDES"],
    });
  });

  it("con varios, alcanza con uno", async () => {
    usuario = sesion("AGENT");
    permisosDelServidor = ["GET_PEDIDOS"];

    await expect(puerta("GET_PRODUCTOS", "GET_PEDIDOS")).resolves.toMatchObject({ role: "AGENT" });
  });

  it("un paquete vacio no recibe nada, y si no se pudo leer tampoco se inventa nada", async () => {
    usuario = sesion("AGENT");
    permisosDelServidor = [];
    await expect(puerta("GET_CHATS")).rejects.toMatchObject({ a: "/sin-acceso" });

    vi.resetModules();
    meFalla = true;
    await expect(puerta("GET_CHATS")).rejects.toMatchObject({ a: "/sin-acceso" });
  });

  it("el dueno y el super admin entran sin preguntar permisos", async () => {
    usuario = sesion("BUSINESS_OWNER");
    await expect(puerta("GET_VACANTES")).resolves.toMatchObject({ role: "BUSINESS_OWNER" });

    vi.resetModules();
    usuario = sesion("SUPER_ADMIN");
    await expect(puerta("GET_PRODUCTOS")).resolves.toMatchObject({ role: "SUPER_ADMIN" });
  });

  it("sin sesion no entra", async () => {
    await expect(puerta("GET_SEDES")).rejects.toMatchObject({ a: "/sin-acceso" });
  });
});
