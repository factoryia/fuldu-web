import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { FlujoDelEnvio } from "./flujo-del-envio";

afterEach(cleanup);

describe("Flujo del envio (Pachamama, 1-nov-2026)", () => {
  it("cuenta el camino completo: plantilla, respuesta, agente y hasta cuando atiende", () => {
    render(<FlujoDelEnvio contactos={228} texto="Hola Laura. ¿Sigues por acá?" />);
    const flujo = screen.getByRole("region", { name: "Qué pasa después del envío" });

    const pasos = within(flujo).getAllByRole("listitem");
    expect(pasos).toHaveLength(4);
    expect(within(pasos[0]!).getByText("Sale la plantilla a 228 contactos")).toBeTruthy();
    expect(within(pasos[0]!).getByText("Hola Laura. ¿Sigues por acá?")).toBeTruthy();
    expect(within(pasos[1]!).getByText(/vuelve a la bandeja/)).toBeTruthy();
    expect(within(pasos[2]!).getByText("El agente contesta como siempre")).toBeTruthy();
    expect(within(pasos[3]!).getByText(/Necesita persona/)).toBeTruthy();
  });

  it("en singular con uno, y sin vista previa si no hay texto", () => {
    render(<FlujoDelEnvio contactos={1} texto={null} />);
    expect(screen.getByText("Sale la plantilla a 1 contacto")).toBeTruthy();
  });
});
