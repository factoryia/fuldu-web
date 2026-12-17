import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AssistantTool } from "@/types";

// La accion de servidor no existe en jsdom: se sustituye por un doble.
const cambiar = vi.fn();
vi.mock("@/lib/actions/asistente-herramientas", () => ({
  cambiarHerramienta: (...args: unknown[]) => cambiar(...args),
}));

const { HerramientasDelAsistente } = await import("./herramientas-del-asistente");

afterEach(() => {
  cleanup();
  cambiar.mockReset();
});

const NEGOCIO = "b1";

const CORREO: AssistantTool = {
  key: "consultar_correo",
  label: "Leer el correo del negocio",
  description: "Busca y lee los correos de los buzones conectados.",
  enabled: true,
  soloDelEquipo: true,
};
const CITA: AssistantTool = {
  key: "agendar_cita",
  label: "Agendar una cita",
  description: "Aparta dia y hora dentro de tu horario de atencion.",
  enabled: false,
  soloDelEquipo: false,
};

function pintar(herramientas: AssistantTool[]) {
  render(
    <HerramientasDelAsistente businessId={NEGOCIO} iniciales={herramientas} />,
  );
}

/** El interruptor de una herramienta, buscado como lo leeria un lector de pantalla. */
function interruptor(nombre: RegExp): HTMLElement {
  return screen.getByRole("switch", { name: nombre });
}

describe("las herramientas del asistente", () => {
  it("ensena lo que manda el servidor, con su estado", () => {
    pintar([CORREO, CITA]);

    expect(screen.getByText("Leer el correo del negocio")).toBeTruthy();
    expect(
      screen.getByText("Busca y lee los correos de los buzones conectados."),
    ).toBeTruthy();
    expect(
      interruptor(/Deshabilitar Leer el correo/).getAttribute("aria-checked"),
    ).toBe("true");
    expect(
      interruptor(/Habilitar Agendar una cita/).getAttribute("aria-checked"),
    ).toBe("false");
  });

  it("avisa de las que entran a datos internos", () => {
    pintar([CORREO, CITA]);

    // Solo una: la de agendar no toca nada interno, y marcarlas todas dejaria
    // de distinguir nada.
    expect(screen.getAllByText("Entra a datos internos del negocio.").length).toBe(1);
  });

  it("apagar una manda la clave tecnica, no el nombre visible", async () => {
    cambiar.mockResolvedValue({ herramienta: { ...CORREO, enabled: false } });
    pintar([CORREO]);

    fireEvent.click(interruptor(/Deshabilitar/));

    await waitFor(() =>
      expect(cambiar).toHaveBeenCalledWith(NEGOCIO, "consultar_correo", false),
    );
  });

  it("pinta lo que devolvio el servidor, no lo que se pidio", async () => {
    // El servidor contesta que sigue encendida. Puede pasar -otra pestana la
    // volvio a encender- y la pantalla tiene que decir la verdad.
    cambiar.mockResolvedValue({ herramienta: { ...CORREO, enabled: true } });
    pintar([CORREO]);

    fireEvent.click(interruptor(/Deshabilitar/));

    await waitFor(() => expect(cambiar).toHaveBeenCalled());
    expect(interruptor(/Deshabilitar/).getAttribute("aria-checked")).toBe("true");
  });

  it("si falla, la herramienta se queda como estaba y se dice por que", async () => {
    cambiar.mockResolvedValue({ error: "No se pudo deshabilitar esa herramienta." });
    pintar([CORREO]);

    fireEvent.click(interruptor(/Deshabilitar/));

    await waitFor(() =>
      expect(screen.getByText("No se pudo deshabilitar esa herramienta.")).toBeTruthy(),
    );
    expect(interruptor(/Deshabilitar/).getAttribute("aria-checked")).toBe("true");
  });

  it("empiezan plegadas, una por herramienta, con su estado a la vista", () => {
    pintar([CORREO, CITA]);

    // Una fila plegable por herramienta, y ninguna abierta al llegar: es lo
    // que acorta la pagina.
    const filas = document.querySelectorAll("details");
    expect(filas.length).toBe(2);
    filas.forEach((f) => expect(f.open).toBe(false));

    // El estado se lee en la fila cerrada, sin tener que abrirla.
    const [correo, cita] = Array.from(filas).map((f) => f.querySelector("summary")!);
    expect(correo.textContent).toContain("Leer el correo del negocio");
    expect(correo.textContent).toContain("Activa");
    expect(cita.textContent).toContain("Apagada");
  });

  it("cada una se abre y se cierra por separado", () => {
    pintar([CORREO, CITA]);
    const [correo, cita] = Array.from(document.querySelectorAll("details"));

    // Clic en la fila: se despliega. Otro clic: se contrae.
    fireEvent.click(correo.querySelector("summary")!);
    expect(correo.open).toBe(true);
    fireEvent.click(cita.querySelector("summary")!);
    // Abrir la segunda no cierra la primera: no es un acordeon exclusivo.
    expect(correo.open).toBe(true);
    expect(cita.open).toBe(true);

    fireEvent.click(correo.querySelector("summary")!);
    expect(correo.open).toBe(false);
    expect(cita.open).toBe(true);
  });

  it("el estado de la fila cerrada sigue al servidor al cambiarla", async () => {
    cambiar.mockResolvedValue({ herramienta: { ...CORREO, enabled: false } });
    pintar([CORREO]);

    fireEvent.click(interruptor(/Deshabilitar/));

    await waitFor(() =>
      expect(document.querySelector("summary")!.textContent).toContain("Apagada"),
    );
  });

  it("sin herramientas no ensena una lista vacia", () => {
    pintar([]);

    expect(screen.getByText("Sin herramientas todavia")).toBeTruthy();
  });

  it("una herramienta sin copia se ensena igual, con su nombre", () => {
    // El backend puede mandar una recien escrita a la que nadie le puso
    // todavia la linea explicativa. Esconderla seria dejarla encendida sin que
    // el dueno pueda apagarla.
    pintar([{ ...CITA, description: "" }]);

    expect(screen.getByText("Agendar una cita")).toBeTruthy();
    expect(interruptor(/Habilitar Agendar una cita/)).toBeTruthy();
  });
});
