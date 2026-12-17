import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PlatformAssistantTool } from "@/types";

// La accion de servidor no existe en jsdom: se sustituye por un doble.
const guardar = vi.fn();
vi.mock("@/lib/actions/plataforma", () => ({
  setAssistantToolsAction: (...args: unknown[]) => guardar(...args),
}));

const { HerramientasTab } = await import("./herramientas-tab");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";

const CORREO: PlatformAssistantTool = {
  key: "consultar_correo",
  label: "Leer el correo del negocio",
  description: "Busca y lee los correos de los buzones conectados.",
  allowed: true,
  enabled: true,
  soloDelEquipo: true,
};
const CITA: PlatformAssistantTool = {
  key: "agendar_cita",
  label: "Agendar una cita",
  description: "Aparta dia y hora dentro de tu horario de atencion.",
  allowed: false,
  enabled: true,
  soloDelEquipo: false,
};

function pintar(herramientas: PlatformAssistantTool[]) {
  render(<HerramientasTab businessId={NEGOCIO} iniciales={herramientas} />);
}

function casilla(nombre: RegExp): HTMLInputElement {
  return screen.getByRole("checkbox", { name: nombre }) as HTMLInputElement;
}

function botonGuardar(): HTMLButtonElement {
  return screen.getByRole("button", { name: /Guardar cambios/ }) as HTMLButtonElement;
}

/**
 * La mitad de arriba de la jerarquia, vista desde la ficha del negocio.
 *
 * Lo que se vigila aqui es que la pantalla no decida nada por su cuenta: pinta
 * lo que manda el servidor, manda el conjunto completo con un boton explicito
 * -retirar una herramienta puede quitarle al cliente algo que estaba usando- y
 * repinta con lo que quedo guardado, no con lo que se pidio.
 */
describe("las herramientas que vende la plataforma", () => {
  it("ensena todas, marcadas segun lo que ya se vendio", () => {
    pintar([CORREO, CITA]);

    expect(casilla(/Leer el correo del negocio/).checked).toBe(true);
    expect(casilla(/Agendar una cita/).checked).toBe(false);
    expect(
      screen.getByText("Busca y lee los correos de los buzones conectados."),
    ).toBeTruthy();
  });

  it("dice aparte lo que eligio el dueno, que no es lo que decide esta pantalla", () => {
    // Vendida pero apagada por el dueno: retirarla no le cambia nada hoy, y eso
    // es lo que decide si hay que avisarle antes de guardar.
    pintar([{ ...CORREO, allowed: true, enabled: false }]);

    expect(screen.getByText(/El dueno la tiene apagada/)).toBeTruthy();
  });

  it("marca las que entran a datos internos del negocio", () => {
    pintar([CORREO, CITA]);

    expect(screen.getByText("Datos internos")).toBeTruthy();
  });

  /*
    El limite del alcance. Desmarcar una compartida -agendar, PQRS, pasar a una
    persona- se la quita al asistente interno y NO al agente que atiende
    clientes, que arma su lista por otro camino. Sin esto en la pantalla, quien
    quiera cortarle "agendar" a un cliente marcaria la casilla, leeria
    "Guardado" y el agente seguiria agendando.
  */
  it("avisa de que esto no cambia el agente que atiende clientes", () => {
    pintar([CORREO, CITA]);

    expect(screen.getByText(/No cambia el agente que/)).toBeTruthy();
  });

  it("distingue fila por fila a quien alcanza quitarla", () => {
    pintar([CORREO, CITA]);

    // CITA no es soloDelEquipo: la usa tambien el agente de clientes.
    expect(screen.getByText("Tambien el agente de clientes")).toBeTruthy();
    // Y CORREO si lo es: esa se quita del todo.
    expect(screen.getByText("Datos internos")).toBeTruthy();
  });

  it("no guarda hasta que se pulsa el boton", () => {
    pintar([CORREO, CITA]);

    fireEvent.click(casilla(/Agendar una cita/));

    expect(guardar).not.toHaveBeenCalled();
    expect(casilla(/Agendar una cita/).checked).toBe(true);
  });

  it("el boton esta apagado mientras no cambie nada", () => {
    pintar([CORREO, CITA]);

    expect(botonGuardar().disabled).toBe(true);

    fireEvent.click(casilla(/Agendar una cita/));
    expect(botonGuardar().disabled).toBe(false);

    // Marcar y desmarcar la misma casilla no es un cambio: mandarlo seria un
    // evento en la bitacora de algo que nadie hizo.
    fireEvent.click(casilla(/Agendar una cita/));
    expect(botonGuardar().disabled).toBe(true);
  });

  it("manda el conjunto completo, no solo lo que cambio", async () => {
    guardar.mockResolvedValue({
      savedAt: 1,
      herramientas: [CORREO, { ...CITA, allowed: true }],
    });
    pintar([CORREO, CITA]);

    fireEvent.click(casilla(/Agendar una cita/));
    fireEvent.click(botonGuardar());

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const [negocio, claves] = guardar.mock.calls[0];
    expect(negocio).toBe(NEGOCIO);
    expect([...(claves as string[])].sort()).toEqual([
      "agendar_cita",
      "consultar_correo",
    ]);
  });

  it("repinta lo que devolvio el servidor, no lo que se pidio", async () => {
    // El servidor dice que el correo quedo retirado aunque se mando marcado.
    guardar.mockResolvedValue({
      savedAt: 1,
      herramientas: [{ ...CORREO, allowed: false }, { ...CITA, allowed: true }],
    });
    pintar([CORREO, CITA]);

    fireEvent.click(casilla(/Agendar una cita/));
    fireEvent.click(botonGuardar());

    await waitFor(() =>
      expect(casilla(/Leer el correo del negocio/).checked).toBe(false),
    );
    expect(casilla(/Agendar una cita/).checked).toBe(true);
  });

  it("el motivo del backend se ensena tal cual y las casillas no mienten", async () => {
    guardar.mockResolvedValue({ error: "Esa herramienta no aplica a este negocio." });
    pintar([CORREO, CITA]);

    fireEvent.click(casilla(/Agendar una cita/));
    fireEvent.click(botonGuardar());

    await waitFor(() =>
      expect(
        screen.getByText("Esa herramienta no aplica a este negocio."),
      ).toBeTruthy(),
    );
    expect(screen.queryByText("Guardado")).toBeNull();
  });

  it("descartar devuelve la seleccion a lo que hay guardado", () => {
    pintar([CORREO, CITA]);

    fireEvent.click(casilla(/Agendar una cita/));
    fireEvent.click(screen.getByRole("button", { name: /Descartar/ }));

    expect(casilla(/Agendar una cita/).checked).toBe(false);
    expect(botonGuardar().disabled).toBe(true);
  });

  it("sin herramientas que apliquen no dibuja un formulario vacio", () => {
    pintar([]);

    expect(screen.getByText(/Sin herramientas para este negocio/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Guardar cambios/ })).toBeNull();
  });
});
