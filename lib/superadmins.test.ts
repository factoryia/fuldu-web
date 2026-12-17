import { describe, expect, it } from "vitest";

import {
  ACCIONES,
  ACCION_LABEL,
  FILTRO_LABEL,
  esAccionDelHistorial,
  esAlerta,
  operacionesDe,
  quienLoHizo,
} from "./superadmins";
import type { SuperAdmin, SuperAdminActivity } from "@/types";

function cuenta(extra: Partial<SuperAdmin>): SuperAdmin {
  return {
    id: "c1",
    name: "Marta",
    email: "marta@mezzi.app",
    enabled: true,
    status: "ACTIVE",
    createdAt: "2026-09-01T10:00:00Z",
    lastLoginAt: null,
    secondFactor: false,
    self: false,
    ...extra,
  };
}

/**
 * Lo que la pantalla ofrece tiene que ser lo que el backend acepta: un boton
 * que solo sabe fallar ensena una regla que no existe.
 */
describe("que se ofrece con cada cuenta", () => {
  it("la propia nunca se puede desactivar", () => {
    expect(operacionesDe(cuenta({ self: true })).desactivar).toBe(false);
  });

  it("una activa ajena se puede desactivar, y no reactivar", () => {
    expect(operacionesDe(cuenta({}))).toEqual({ desactivar: true, reactivar: false, reenviar: false });
  });

  it("una apagada solo se puede reactivar, aunque tuviera la invitacion pendiente", () => {
    expect(operacionesDe(cuenta({ enabled: false, status: "DISABLED" }))).toEqual({
      desactivar: false,
      reactivar: true,
      reenviar: false,
    });
  });

  it("la invitacion se reenvia pendiente o vencida, nunca a quien ya entro", () => {
    expect(operacionesDe(cuenta({ status: "INVITED" })).reenviar).toBe(true);
    expect(operacionesDe(cuenta({ status: "INVITATION_EXPIRED" })).reenviar).toBe(true);
    expect(operacionesDe(cuenta({ status: "ACTIVE" })).reenviar).toBe(false);
  });
});

describe("el historial", () => {
  const base: SuperAdminActivity = {
    id: "e1",
    action: "SUPER_ADMIN_CREATED",
    actorType: "USUARIO",
    actorUserId: "u1",
    actorName: "Raiz",
    actorEmail: "raiz@mezzi.app",
    actorRef: null,
    targetId: "c1",
    summary: null,
    ip: null,
    occurredAt: "2026-09-24T15:00:00Z",
  };

  it("la cuenta del arranque la firma el proceso, no una persona", () => {
    expect(quienLoHizo({ ...base, actorType: "SISTEMA", actorRef: "arranque", actorName: "x" }))
      .toBe("Arranque inicial");
    expect(quienLoHizo(base)).toBe("Raiz");
  });

  it("lo rechazado y lo negado se marcan aparte", () => {
    expect(esAlerta("SUPER_ADMIN_CHANGE_REJECTED")).toBe(true);
    expect(esAlerta("SUPER_ADMIN_ACCESS_DENIED")).toBe(true);
    expect(esAlerta("SUPER_ADMIN_CREATED")).toBe(false);
  });
});

describe("el filtro del historial", () => {
  it("ofrece todas las acciones, y cada una con su nombre", () => {
    expect([...ACCIONES].sort()).toEqual(Object.keys(ACCION_LABEL).sort());
    for (const a of ACCIONES) expect(FILTRO_LABEL[a]).toBeTruthy();
  });

  it("de la URL solo acepta acciones del historial", () => {
    expect(esAccionDelHistorial("SUPER_ADMIN_CREATED")).toBe(true);
    expect(esAccionDelHistorial("SUPER_ADMIN_ACCESS_DENIED")).toBe(true);
    // Una de negocio existe, pero aqui no tiene nada que buscar.
    expect(esAccionDelHistorial("USER_DEACTIVATED")).toBe(false);
    expect(esAccionDelHistorial("super_admin_created")).toBe(false);
    expect(esAccionDelHistorial("")).toBe(false);
    expect(esAccionDelHistorial(undefined)).toBe(false);
    expect(esAccionDelHistorial(null)).toBe(false);
  });
});
