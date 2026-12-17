import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Vinculacion } from "./vinculacion";
import { CopiarComando } from "./privacidad";
import { ModuloAsistentesPersonales } from "./plataforma";

const { write, refresh, platform } = vi.hoisted(() => ({ write: vi.fn(), refresh: vi.fn(), platform: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/lib/actions/asistentes-personales", () => ({
  guardarAsistentePersonal: write,
  guardarModuloPersonal: platform,
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

describe("configuración de asistentes personales", () => {
  it("presenta las consecuencias y traslada en una sola operación con ambas revisiones", async () => {
    write.mockResolvedValueOnce({conflict: true, error: "Revisa el traslado."});
    render(<Vinculacion businessId="b" actorId="u" assistantId="a" revision={4} titular="Titular de prueba"
      lineas={[{id: "linea", label: "Línea de prueba"}]}
      legacy={[{id: "old", revision: 2, phone: "+15550123456", enabled: false, label: null}]} />);
    const submit = screen.getByRole("button", {name: "Trasladar acceso"}) as HTMLButtonElement;
    expect(submit.disabled).toBe(true);
    fireEvent.change(screen.getByRole("combobox", {name: /Número del asistente general/}), {target: {value: "old"}});
    fireEvent.change(screen.getByRole("combobox", {name: /Línea empresarial receptora/}), {target: {value: "linea"}});
    const consent = screen.getByRole("checkbox", {name: /todas las líneas del negocio.*conservará esa suspensión/}) as HTMLInputElement;
    expect(consent.checked).toBe(false);
    fireEvent.click(consent);
    fireEvent.click(submit);
    await screen.findByText("Revisa el traslado.");
    expect(write).toHaveBeenCalledTimes(1);
    const [business, actor, assistant, op, payload] = write.mock.calls[0];
    expect([business, actor, assistant, op]).toEqual(["b", "u", "a", "traslado"]);
    expect(Object.fromEntries(payload)).toEqual({revision: "4", legacy: "old:2:false", channelId: "linea"});
    expect(refresh).toHaveBeenCalledOnce();
    expect(consent.checked).toBe(false);
  });

  it("conserva los datos de supervisión y exige confirmación para apagar el módulo", async () => {
    platform.mockResolvedValueOnce({success: true, enabled: false});
    render(<ModuloAsistentesPersonales businessId="b" actorId="u" enabled operations={[]} />);
    expect(screen.getByText("El negocio aún no tiene asistentes personales.")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", {name: /los números trasladados seguirán sin acceso general/}));
    fireEvent.click(screen.getByRole("button", {name: "Deshabilitar módulo"}));
    await waitFor(() => expect(platform).toHaveBeenCalledOnce());
    expect(platform.mock.calls[0].slice(0, 3)).toEqual(["b", "u", false]);
  });

  it("copiar el comando no llama a ninguna escritura", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<CopiarComando command="CONFIRMAR identificador-de-prueba" />);
    fireEvent.click(screen.getByRole("button", {name: "Copiar confirmación"}));
    expect(await screen.findByText("Comando copiado.")).toBeTruthy();
    expect(writeText).toHaveBeenCalledWith("CONFIRMAR identificador-de-prueba");
    expect(write).not.toHaveBeenCalled();
    expect(platform).not.toHaveBeenCalled();
  });
});
