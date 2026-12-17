import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CapacidadesPersonales } from "@/lib/asistentes-personales";
import Page from "./page";

const { getSession, mine, capabilities } = vi.hoisted(() => ({
  getSession: vi.fn(),
  mine: vi.fn(),
  capabilities: vi.fn(),
}));
vi.mock("@/lib/session", () => ({getSession}));
vi.mock("@/lib/api", () => ({
  getBusiness: async () => ({modules: ["PERSONAL_ASSISTANTS"]}),
  BackendError: class extends Error {},
}));
vi.mock("@/lib/asistentes-personales", () => ({
  miAsistente: mine,
  capacidadesPersonales: capabilities,
  herramientasPersonales: async () => ({revision: 1, available: [], selected: []}),
  preferenciasPersonales: async () => ({name: "Mi perfil", responseMode: "AUDIO"}),
  paginaPersonal: vi.fn(),
}));
vi.mock("@/lib/actions/asistentes-personales", () => ({
  guardarAsistentePersonal: vi.fn(),
  guardarAudioDelPlan: vi.fn(),
}));
vi.mock("next/navigation", () => ({useRouter: () => ({refresh: vi.fn()})}));

const actor = {userId: "titular", businessId: "negocio", role: "AGENT"};

beforeEach(() => {
  getSession.mockResolvedValue({user: actor});
  mine.mockResolvedValue({profile: {assistant: {id: "asistente", revision: 1, status: "ACTIVE"}, binding: null}});
  const profile: CapacidadesPersonales = {
    revision: 1,
    capabilities: [
      {capacity: "TEXT", implemented: true, planAllowed: true, configured: true, effective: true, reason: "AVAILABLE"},
      {capacity: "AUDIO", implemented: true, planAllowed: false, configured: true, effective: false, reason: "PLAN_RESTRICTED"},
    ],
    allowedResponseModes: ["TEXT"],
    audioSetting: "UNSET",
  };
  capabilities.mockResolvedValue(profile);
});

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("modalidades del titular", () => {
  it("ofrece solo texto cuando el backend restringe el audio aunque se hubiera guardado AUDIO", async () => {
    render(await Page({searchParams: Promise.resolve({})}));
    expect(screen.getAllByRole("option").map((element) => (element as HTMLOptionElement).value)).toEqual(["TEXT"]);
    expect(screen.getByText(/Tu preferencia anterior se conserva/)).toBeTruthy();
    expect(screen.queryByRole("button", {name: /habilitar notas de voz/i})).toBeNull();
    expect(capabilities).toHaveBeenCalledWith("negocio", "asistente");
  });

  it("mantiene cerradas las capacidades para una sesión de soporte", async () => {
    getSession.mockResolvedValue({user: actor, support: {}});
    render(await Page({searchParams: Promise.resolve({})}));
    expect(screen.getByText(/Tu sesión no tiene acceso/)).toBeTruthy();
    expect(mine).not.toHaveBeenCalled();
    expect(capabilities).not.toHaveBeenCalled();
  });
});
