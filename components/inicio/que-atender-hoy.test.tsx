import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { QueAtenderHoy, enLista } from "./que-atender-hoy";

afterEach(cleanup);

const AVISO = {
  id: "pedidos-pendientes",
  nivel: "media" as const,
  titulo: "2 pedidos sin pagar hace mas de 24 horas",
  texto: "Suman $ 30.000: no es una deuda.",
  href: "/admin/pedidos?estado=PENDING",
  accion: "Ver pendientes",
};

describe("QueAtenderHoy", () => {
  it("enumera como se habla", () => {
    expect(enLista(["los chats"])).toBe("los chats");
    expect(enLista(["los chats", "los pedidos", "las PQRS"])).toBe("los chats, los pedidos y las PQRS");
  });

  it("cada aviso lleva a su pantalla", () => {
    render(<QueAtenderHoy datos={{ avisos: [AVISO], revisado: ["los pedidos"], sinRevisar: [] }} />);

    expect(screen.getByText("Necesita tu atencion")).toBeTruthy();
    expect(screen.getByRole("link", { name: /2 pedidos sin pagar/ }).getAttribute("href")).toBe(
      "/admin/pedidos?estado=PENDING",
    );
    expect(screen.queryByText("Todo en orden.")).toBeNull();
  });

  it("vacio dice todo en orden sobre lo que reviso, y aparte lo que no pudo revisar", () => {
    render(
      <QueAtenderHoy datos={{ avisos: [], revisado: ["los chats", "las PQRS"], sinRevisar: ["los pedidos"] }} />,
    );

    expect(screen.getByText("Todo en orden.")).toBeTruthy();
    expect(screen.getByText("Revisamos los chats y las PQRS: no hay nada pendiente.")).toBeTruthy();
    expect(screen.getByText("No pudimos revisar los pedidos en este momento.")).toBeTruthy();
  });

  it("si no pudo revisar nada no afirma que todo esta en orden", () => {
    render(<QueAtenderHoy datos={{ avisos: [], revisado: [], sinRevisar: ["los chats"] }} />);

    expect(screen.queryByText("Todo en orden.")).toBeNull();
    expect(screen.getByText("No pudimos revisar los chats en este momento.")).toBeTruthy();
  });
});
