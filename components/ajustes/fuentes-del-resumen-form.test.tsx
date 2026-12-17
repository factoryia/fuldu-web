import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { DailySummarySources } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/resumen-diario", () => ({
  saveDailySummarySourcesAction: (...args: unknown[]) => guardar(...args),
}));

const { FuentesDelResumenForm } = await import("./fuentes-del-resumen-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const NEGOCIO = "b1";

const MBL: DailySummarySources = {
  sources: [
    { key: "AGENDA", name: "Agenda", description: "Las citas del dia.", available: true, requiredModule: "AGENDA" },
    { key: "NOTES", name: "Notas internas", description: "Las notas que el equipo dejo en las conversaciones.", available: true, requiredModule: null },
    { key: "CONVERSATION_HISTORY", name: "Historial de conversaciones", description: "Las conversaciones del dia con los clientes.", available: true, requiredModule: null },
    { key: "PQRS", name: "PQRS", description: "Las peticiones, quejas, reclamos y sugerencias registradas.", available: false, requiredModule: "PQRS" },
    { key: "RESERVATIONS", name: "Reservas", description: "Las reservas del dia.", available: false, requiredModule: "RESERVATIONS" },
  ],
  selectedSources: ["NOTES"],
};

function pintar(fuentes: DailySummarySources = MBL) {
  return render(<FuentesDelResumenForm businessId={NEGOCIO} fuentes={fuentes} />);
}

function fuente(nombre: RegExp): HTMLInputElement {
  return screen.getByRole("checkbox", { name: nombre }) as HTMLInputElement;
}

function pulsarGuardar() {
  fireEvent.click(screen.getByRole("button", { name: /Guardar informacion incluida/ }));
}

async function loQueSeMando(llamada = 0): Promise<FormData> {
  await waitFor(() => expect(guardar).toHaveBeenCalledTimes(llamada + 1));
  const [negocio, , datos] = guardar.mock.calls[llamada] as [string, unknown, FormData];
  expect(negocio).toBe(NEGOCIO);
  return datos;
}

describe("lo que se ensena al cargar", () => {
  it("solo las fuentes disponibles, con su nombre y su explicacion, y las elegidas marcadas", () => {
    pintar();

    expect(fuente(/Agenda/).checked).toBe(false);
    expect(fuente(/Notas internas/).checked).toBe(true);
    expect(fuente(/Historial de conversaciones/).checked).toBe(false);
    expect(screen.getByText("Las citas del dia.")).toBeTruthy();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
  });

  it("las que el negocio no tiene no se ofrecen", () => {
    pintar();

    expect(screen.queryByRole("checkbox", { name: /PQRS/ })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: /Reservas/ })).toBeNull();
    expect(screen.queryByText(/peticiones, quejas/)).toBeNull();
  });

  it("sin ninguna disponible, lo dice y no hay nada que marcar", () => {
    pintar({
      sources: MBL.sources.map((f) => ({ ...f, available: false })),
      selectedSources: [],
    });

    expect(screen.getByText("Sin informacion para elegir")).toBeTruthy();
    expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
  });
});

describe("guardar", () => {
  it("marcar y desmarcar una a una, y se mandan todas las marcadas", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.click(fuente(/Agenda/));
    fireEvent.click(fuente(/Historial de conversaciones/));
    fireEvent.click(fuente(/Notas internas/));
    expect(fuente(/Notas internas/).checked).toBe(false);
    expect(fuente(/Agenda/).checked).toBe(true);
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("sources")).toEqual(["AGENDA", "CONVERSATION_HISTORY"]);
    expect(await screen.findByText("Guardado.")).toBeTruthy();
    expect(fuente(/Agenda/).checked, "despues de guardar se ve lo guardado").toBe(true);
  });

  it("se puede guardar sin ninguna", async () => {
    guardar.mockResolvedValue({ savedAt: 1 });
    pintar();

    fireEvent.click(fuente(/Notas internas/));
    pulsarGuardar();

    expect((await loQueSeMando()).getAll("sources")).toEqual([]);
  });

  it("si el servidor no guardo, lo dice y lo marcado sigue para reintentar", async () => {
    guardar.mockResolvedValueOnce({
      error: "PQRS no esta disponible para este negocio: necesita su modulo encendido.",
    });
    pintar();

    fireEvent.click(fuente(/Agenda/));
    pulsarGuardar();

    expect(await screen.findByText(/no esta disponible para este negocio/)).toBeTruthy();
    expect(screen.queryByText("Guardado.")).toBeNull();
    expect(fuente(/Agenda/).checked).toBe(true);

    guardar.mockResolvedValueOnce({ savedAt: 2 });
    pulsarGuardar();
    expect((await loQueSeMando(1)).getAll("sources")).toEqual(["AGENDA", "NOTES"]);
  });
});

describe("cuando cambian las disponibles", () => {
  it("una que se vuelve disponible aparece sin marcar, y lo que se llevaba marcado se queda", () => {
    const { rerender } = pintar();
    fireEvent.click(fuente(/Agenda/));

    rerender(
      <FuentesDelResumenForm
        businessId={NEGOCIO}
        fuentes={{
          ...MBL,
          sources: MBL.sources.map((f) => (f.key === "PQRS" ? { ...f, available: true } : f)),
        }}
      />,
    );

    expect(fuente(/PQRS/).checked).toBe(false);
    expect(fuente(/Agenda/).checked).toBe(true);
    expect(fuente(/Notas internas/).checked).toBe(true);
  });
});
