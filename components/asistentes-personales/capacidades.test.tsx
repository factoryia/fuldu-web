import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { CapacidadesPersonales } from "@/lib/asistentes-personales";
import { CapacidadesDeComunicacion, CapacidadesPersonalesDelPlan } from "./capacidades";

const { write, plan, refresh } = vi.hoisted(() => ({write: vi.fn(), plan: vi.fn(), refresh: vi.fn()}));
vi.mock("next/navigation", () => ({useRouter: () => ({refresh})}));
vi.mock("@/lib/actions/asistentes-personales", () => ({
  guardarAsistentePersonal: write,
  guardarAudioDelPlan: plan,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

const admin = {businessId: "negocio", actorId: "actor", assistantId: "asistente", canEdit: true};
const blocked: CapacidadesPersonales = {
  revision: 7,
  audioSetting: "UNSET",
  capabilities: [
    {capacity: "TEXT", reason: "AVAILABLE", implemented: true, planAllowed: true, configured: true, effective: true},
    {capacity: "AUDIO", reason: "PLAN_RESTRICTED", implemented: true, planAllowed: false, configured: false, effective: false},
    {capacity: "MAKE_CALL", reason: "NOT_IMPLEMENTED", implemented: false, planAllowed: false, configured: false, effective: false},
  ],
  allowedResponseModes: ["TEXT"],
};
const offered: CapacidadesPersonales = {
  ...blocked,
  audioSetting: "ADMIN_DISABLED",
  capabilities: blocked.capabilities.map((it) => it.capacity === "AUDIO"
    ? {...it, planAllowed: true, reason: "INDIVIDUAL_DISABLED"} : it),
};

describe("capacidades de comunicación", () => {
  it("bloquea el único control cuando el plan restringe la voz", () => {
    render(<CapacidadesDeComunicacion profile={blocked} admin={admin} />);
    const toggle = screen.getByRole("button", {name: "Habilitar notas de voz"}) as HTMLButtonElement;
    expect(toggle.disabled).toBe(true);
    expect(screen.getByText("Esta capacidad no está incluida en el plan actual del negocio.")).toBeTruthy();
    expect(screen.getByText("Disponibles como modalidad básica.")).toBeTruthy();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    fireEvent.click(toggle);
    expect(write).not.toHaveBeenCalled();
  });

  it("envía la revisión individual y refresca tras un conflicto", async () => {
    write.mockResolvedValue({conflict: true, error: "Actualiza y vuelve a revisar."});
    render(<CapacidadesDeComunicacion profile={offered} admin={admin} />);
    fireEvent.click(screen.getByRole("button", {name: "Habilitar notas de voz"}));
    await screen.findByText("Actualiza y vuelve a revisar.");
    const [t, actor, assistant, op, data] = write.mock.calls[0];
    expect([t, actor, assistant, op]).toEqual(["negocio", "actor", "asistente", "capabilities"]);
    expect(Object.fromEntries(data)).toEqual({revision: "7", enabled: "true"});
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("muestra al titular el estado sin ofrecer administración", () => {
    render(<CapacidadesDeComunicacion profile={offered} />);
    expect(screen.getByText(/el administrador deshabilitó/i)).toBeTruthy();
    expect(screen.queryByRole("button")).toBeNull();
  });


  it("representa el plan y la concesión inicial habilitados", async () => {
    const active: CapacidadesPersonales = {
      ...offered,
      audioSetting: "DEFAULT",
      allowedResponseModes: ["TEXT", "AUDIO", "AUTO"],
      capabilities: offered.capabilities.map((it) => it.capacity === "AUDIO"
        ? {...it, configured: true, effective: true, reason: "AVAILABLE"} : it),
    };
    write.mockResolvedValue({success: true});
    render(<>
      <CapacidadesDeComunicacion profile={active} admin={admin} />
      <CapacidadesPersonalesDelPlan planId="plan" actorId="actor" current={{enabled: true, revision: 0}} />
    </>);
    expect(screen.getByText(/configuración individual habilitada por defecto/i)).toBeTruthy();
    expect(screen.getByText("Incluidas en el plan")).toBeTruthy();
    expect(screen.getByText(/imágenes, documentos y llamadas aún no están disponibles/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", {name: /se detendrá la recepción/i}));
    fireEvent.click(screen.getByRole("button", {name: "Deshabilitar notas de voz"}));
    await waitFor(() => expect(write).toHaveBeenCalledOnce());
    expect(Object.fromEntries(write.mock.calls[0][4])).toEqual({revision: "7", enabled: "false"});
  });

  it("la acción comercial conserva su revisión y exige confirmar", async () => {
    plan.mockResolvedValue({success: true});
    render(<CapacidadesPersonalesDelPlan planId="plan" actorId="actor" current={{enabled: false, revision: 2}} />);
    const save = screen.getByRole("button", {name: "Autorizar notas de voz en el plan"});
    fireEvent.click(save);
    expect(plan).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", {name: /tendrán notas de voz por defecto/}));
    fireEvent.click(save);
    await waitFor(() => expect(plan).toHaveBeenCalledOnce());
    expect(plan.mock.calls[0].slice(0, 4)).toEqual(["plan", "actor", 2, true]);
  });
});
