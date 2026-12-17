import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import type { NoteEntry } from "@/types";

import { NotesFeed } from "./notes-feed";

afterEach(cleanup);

const HOY = new Date().toISOString();

const CLASICA: NoteEntry = {
  id: "n1",
  conversationId: "c1",
  conversationName: "Guillermo Viracacha",
  content: "El asistente paso esta conversacion a una persona.\nMotivo: quiere detalles",
  authorType: "AI",
  authorId: null,
  createdAt: HOY,
};

const CON_FICHA: NoteEntry = {
  id: "n2",
  conversationId: "c2",
  conversationName: "Marcela Ruiz",
  content: "El asistente vio intencion comercial en esta conversacion.",
  authorType: "AI",
  authorId: null,
  createdAt: HOY,
  tags: [
    { id: "t1", name: "Prospecto", color: "#5b3df5", aiEnabled: true, source: "AI" },
    { id: "t2", name: "Reclamo", color: "#b3372b", aiEnabled: true, source: "USER" },
  ],
  reason: "Quiere invertir y pregunta por el minimo",
  amount: "$500.000.000 (dijo: medio mil millones)",
  actions: ["Llamarlo hoy", "Pedirle el plazo"],
};

describe("NotesFeed", () => {
  it("la nota con ficha ensena persona, etiquetas, motivo, dinero y acciones", () => {
    render(<NotesFeed notes={[CON_FICHA]} teamNames={{}} />);

    expect(screen.getByText("Marcela Ruiz")).toBeTruthy();
    expect(screen.getByText("Etiquetas asignadas por la IA")).toBeTruthy();
    expect(screen.getByText("Etiquetas asignadas por el usuario")).toBeTruthy();
    expect(screen.getByText("Quiere invertir y pregunta por el minimo")).toBeTruthy();
    expect(screen.getByText("$500.000.000 (dijo: medio mil millones)")).toBeTruthy();
    expect(screen.getByText("Llamarlo hoy")).toBeTruthy();
  });

  it("las dos listas de etiquetas no se mezclan", () => {
    const { container } = render(<NotesFeed notes={[CON_FICHA]} teamNames={{}} />);

    const titulos = Array.from(container.querySelectorAll("p")).map((p) => p.textContent);
    const iIa = titulos.indexOf("Etiquetas asignadas por la IA");
    const iUsuario = titulos.indexOf("Etiquetas asignadas por el usuario");

    const enLaLista = (desde: number) =>
      Array.from(
        container.querySelectorAll("ul")[desde === iIa ? 1 : 2].querySelectorAll("li"),
      ).map((li) => li.textContent);

    expect(enLaLista(iIa)).toEqual(["Prospecto"]);
    expect(enLaLista(iUsuario)).toEqual(["Reclamo"]);
  });

  it("una nota sin ficha se pinta como siempre: su texto y quien la escribio", () => {
    const { container } = render(<NotesFeed notes={[CLASICA]} teamNames={{}} />);

    expect(container.textContent).toContain("Motivo: quiere detalles");
    expect(container.textContent).toContain("Chat con Guillermo Viracacha");
    expect(screen.queryByText("Etiquetas asignadas por la IA")).toBeNull();
    expect(screen.queryByText("Dinero disponible del cliente")).toBeNull();
  });

  it("con ficha y sin dinero se dice que no lo dijo, en vez de un cero inventado", () => {
    render(
      <NotesFeed
        notes={[{ ...CON_FICHA, amount: null, actions: [] }]}
        teamNames={{}}
      />,
    );

    expect(screen.getByText("No lo dijo")).toBeTruthy();
    expect(screen.queryByText("Acciones posibles")).toBeNull();
  });

  it("una etiqueta sin origen no se cuela en ninguna de las dos listas", () => {
    render(
      <NotesFeed
        notes={[
          {
            ...CON_FICHA,
            tags: [{ id: "t3", name: "Antigua", color: "#0e7490" }],
          },
        ]}
        teamNames={{}}
      />,
    );

    expect(screen.queryByText("Etiquetas asignadas por la IA")).toBeNull();
    expect(screen.queryByText("Etiquetas asignadas por el usuario")).toBeNull();
    expect(screen.getByText("Etiquetas sin origen registrado")).toBeTruthy();
  });

  it("la etiqueta que pone el sistema tras la simulacion va en su propia lista", () => {
    render(
      <NotesFeed
        notes={[
          {
            ...CON_FICHA,
            tags: [{ id: "t4", name: "Crear patrimonio", color: "#5b3df5", source: "SYSTEM" }],
          },
        ]}
        teamNames={{}}
      />,
    );

    expect(screen.getByText("Etiquetas asignadas por el sistema")).toBeTruthy();
    expect(screen.queryByText("Etiquetas asignadas por la IA")).toBeNull();
    expect(screen.queryByText("Etiquetas sin origen registrado")).toBeNull();
  });
});
