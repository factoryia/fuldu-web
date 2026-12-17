import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PromotionReview } from "@/lib/admin/promociones";
import { RevisionDePromocion } from "./revision-de-promocion";

// El Dialog usa showModal, que jsdom no trae.
HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) {
  this.setAttribute("open", "");
};
HTMLDialogElement.prototype.close ??= function close(this: HTMLDialogElement) {
  this.removeAttribute("open");
};

afterEach(cleanup);

const REVISION: PromotionReview = {
  review: "h".repeat(64),
  version: "v".repeat(64),
  requiresDecision: true,
  counts: { total: 3, free: 1, compatible: 1, conflicting: 1, notApplicable: 0 },
  rows: [
    { productId: "a", title: "Crema A", sku: "A", imageUrl: null, priceCents: 1_000_000, kind: "FREE", isNew: true, reason: null, others: [] },
    {
      productId: "b",
      title: "Crema B",
      sku: "B",
      imageUrl: null,
      priceCents: 1_000_000,
      kind: "COMPATIBLE",
      isNew: true,
      reason: null,
      others: [{ id: "m", own: false, name: "Mayoristas", active: true, startsOn: null, endsOn: null, audienceAll: false, overlaps: false }],
    },
    {
      productId: "c",
      title: "Crema C",
      sku: "C",
      imageUrl: null,
      priceCents: 1_000_000,
      kind: "CONFLICT",
      isNew: true,
      reason: null,
      others: [{ id: "p", own: true, name: "Propia 20", active: true, startsOn: null, endsOn: null, audienceAll: true, overlaps: true }],
    },
  ],
  replacements: [{ promotionId: "p", productId: "c" }],
  warnings: [],
};

describe("Revision de una promocion", () => {
  it("no deja confirmar sin elegir A o B ni sin aceptar las condiciones; luego manda la eleccion", () => {
    const confirmar = vi.fn();
    render(
      <RevisionDePromocion
        revision={REVISION}
        activa
        pideAceptar
        guardando={false}
        onConfirmar={confirmar}
        onCerrar={() => {}}
      />,
    );
    const boton = screen.getByRole("button", { name: "Confirmar y guardar" });
    expect((boton as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText(/Se cruza con Propia 20/)).toBeTruthy();
    expect(screen.getByText(/Convive con Mayoristas/)).toBeTruthy();

    fireEvent.click(screen.getByLabelText(/B\. Reemplazar sus promociones/));
    expect((boton as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/Acepto que esta promocion/));
    expect((boton as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText(/1 promocion se reemplaza/)).toBeTruthy();

    fireEvent.click(boton);
    expect(confirmar).toHaveBeenCalledWith(
      { conflictos: "REPLACE", excluirCompatibles: false, excluirNoAplicables: true },
      true,
    );
  });

  it("guardada desactivada no obliga a decidir y explica que se decide al activarla", () => {
    render(
      <RevisionDePromocion
        revision={{ ...REVISION, requiresDecision: false }}
        activa={false}
        pideAceptar={false}
        guardando={false}
        onConfirmar={() => {}}
        onCerrar={() => {}}
      />,
    );
    expect((screen.getByRole("button", { name: "Confirmar y guardar" }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByText(/puedes decidirlo al activarla/)).toBeTruthy();
    expect(screen.queryByLabelText(/A\. Dejarlos fuera/)).toBeNull();
  });
});
