import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Integration, MetaSetup } from "@/types";

vi.mock("@/lib/actions/integration", () => ({ saveIntegrationAction: vi.fn(async () => ({})) }));
vi.mock("@/components/cuentas/meta-signup-button", () => ({ MetaSignupButton: ({ modo, etiqueta }: { modo: string; etiqueta: string }) => (
    <button type="button" data-modo={modo}>{etiqueta}</button>
  ),
}));

vi.mock("@/lib/actions/asistente", () => ({ preguntarAlAsistente: vi.fn() }));

vi.mock("@/lib/actions/conexion", () => ({ crearEnlaceDeConexionAction: vi.fn(), conectarConEnlaceAction: vi.fn() }));

const { CrearCanalWhatsApp } = await import("./crear-canal-whatsapp");

const setup: MetaSetup = { ready: true, appId: "1", configId: "2", apiVersion: "v23.0", coexistence: true };
const pachamama = {
  id: "b",
  name: "Pachamama",
  provider: "META",
  connected: true,
  senderRef: null,
  webhookUrl: "https://api.mezzi.app/api/webhooks/ycloud",
  consoleUrl: "https://business.facebook.com",
  channelPending: false,
} as unknown as Integration;

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => cleanup());

describe("Crear canal: YCloud (Pachamama, 28-oct-2026)", () => {
  it("un negocio que esta en Meta puede pasar a YCloud con su API key", () => {
    render(
      <CrearCanalWhatsApp businessId="b" setup={setup} integration={pachamama}
        onClose={vi.fn()} onConnected={vi.fn()} onAmbiguous={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Conectar con YCloud" }));

    expect(screen.getByText("API key de YCloud")).toBeTruthy();
    expect(screen.getByText(/el agente contestaria dos veces/)).toBeTruthy();
  });

  it("sin la integracion no se ofrece YCloud", () => {
    render(<CrearCanalWhatsApp businessId="b" setup={setup} onClose={vi.fn()} onConnected={vi.fn()} onAmbiguous={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Conectar con YCloud" })).toBeNull();
  });
});

it("pregunta por el numero con palabras del negocio y cada respuesta abre su camino", () => {
  render(<CrearCanalWhatsApp businessId="b" setup={setup} integration={pachamama} onClose={vi.fn()} onConnected={vi.fn()} onAmbiguous={vi.fn()} />);

  expect(screen.getByText("¿Qué número vas a conectar?")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Conectar número nuevo" }).dataset.modo).toBe("api");
  expect(screen.getByRole("button", { name: "Conectar el de mi celular" }).dataset.modo).toBe("coexistencia");
  expect(document.body.textContent).not.toMatch(/coexist|API de WhatsApp/i);
});
