import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioPrivado, SuperficiePrivada } from "./privacidad";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("privacidad del historial personal", () => {
  it("libera la URL temporal al cambiar de conversación", async () => {
    const createObjectURL = vi.fn(() => "blob:audio-sintetico");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", class extends URL {
      static createObjectURL = createObjectURL;
      static revokeObjectURL = revokeObjectURL;
    });
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => Uint8Array.of(1).buffer,
    }));

    const audio = render(<AudioPrivado url="/nota-sintetica" mime="audio/wav" />);
    fireEvent.click(screen.getByRole("button", {name: "Cargar nota de voz"}));
    await screen.findByRole("button", {name: "Cerrar audio"});
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    audio.unmount();
    expect(revokeObjectURL).toHaveBeenCalledExactlyOnceWith("blob:audio-sintetico");
  });

  it("oculta el contenido privado al abandonar la página", () => {
    const view = render(<SuperficiePrivada><p>Marca de historial sintético</p></SuperficiePrivada>);
    const container = view.container.firstElementChild;
    expect(container?.hasAttribute("hidden")).toBe(false);
    fireEvent(window, new Event("pagehide"));
    expect(container?.hasAttribute("hidden")).toBe(true);
  });
});
