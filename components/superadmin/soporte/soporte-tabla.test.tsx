import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { SupportQueueRow } from "@/types";
import { SoporteTabla } from "./soporte-tabla";

afterEach(() => cleanup());

function fila(id: string, nombre: string, evidenceCount: number): SupportQueueRow {
  return {
    request: {
      id,
      businessId: `b-${id}`,
      businessName: nombre,
      requesterUserId: "u1",
      requesterName: null,
      description: `El problema de ${nombre}`,
      status: "SOLICITADA",
      open: true,
      scheduledAt: null,
      durationMin: null,
      createdAt: "2026-09-24T12:00:00Z",
      updatedAt: "2026-09-24T12:00:00Z",
    },
    business: { id: `b-${id}`, name: nombre, slug: nombre.toLowerCase(), status: "ACTIVE" },
    appointment: null,
    evidenceCount,
  };
}

describe("el tablero de soporte", () => {
  it("marca las solicitudes que traen imagenes, y cuantas", () => {
    render(<SoporteTabla filas={[fila("r1", "Asados", 3), fila("r2", "Panaderia", 1)]} />);

    // Una vez en la vista de movil y otra en la de escritorio: las dos estan en
    // el documento y el CSS decide cual se ve.
    expect(screen.getAllByText("3 imagenes adjuntas")).toHaveLength(2);
    expect(screen.getAllByText("1 imagen adjunta")).toHaveLength(2);
  });

  it("no pinta nada en las que no traen ninguna: es lo normal", () => {
    render(<SoporteTabla filas={[fila("r1", "Asados", 0)]} />);

    expect(screen.queryByText(/imagen/)).toBeNull();
  });
});
