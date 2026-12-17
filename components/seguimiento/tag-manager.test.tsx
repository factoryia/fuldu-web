import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { Tag } from "@/types";

// Las acciones de servidor no existen en jsdom: se sustituyen por dobles.
const toggle = vi.fn();
const toggleFiltro = vi.fn();
const toggleNoArchivar = vi.fn();
const guardarCriterio = vi.fn();
vi.mock("@/lib/actions/tags", () => ({
  createTagAction: vi.fn(),
  deleteTagAction: vi.fn(),
  saveTagCriteriaAction: (...args: unknown[]) => guardarCriterio(...args),
  toggleTagAiAction: (...args: unknown[]) => toggle(...args),
  toggleTagFilterAction: (...args: unknown[]) => toggleFiltro(...args),
  toggleTagNoArchiveAction: (...args: unknown[]) => toggleNoArchivar(...args),
}));

const { CreateTagForm, TagManager } = await import("./tag-manager");

// jsdom no trae showModal: el Dialog lo llama al montarse.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  toggle.mockReset();
  toggleFiltro.mockReset();
  toggleNoArchivar.mockReset();
  guardarCriterio.mockReset();
});

const PRESTADA: Tag = {
  id: "t1",
  name: "Prospecto",
  color: "#5b3df5",
  aiEnabled: true,
  inboxFilter: true,
  noArchive: true,
};
const RETIRADA: Tag = {
  id: "t2",
  name: "Cliente VIP",
  color: "#7c3aed",
  aiEnabled: false,
  inboxFilter: false,
  noArchive: false,
};

/** Las tres casillas de una fila: la del agente, la del filtro y la de No archivar. */
function casillasDe(container: HTMLElement, fila: number) {
  const todas = container.querySelectorAll<HTMLInputElement>("input[type='checkbox']");
  return { ia: todas[fila * 3], filtro: todas[fila * 3 + 1], noArchivar: todas[fila * 3 + 2] };
}

describe("TagManager", () => {
  it("el dueno ve marcada la que usa el agente y sin marcar la que no", () => {
    const { container } = render(
      <TagManager tags={[PRESTADA, RETIRADA]} canManage />,
    );

    // Tres casillas por etiqueta: la del agente, la del filtro y No archivar.
    expect(container.querySelectorAll("input[type='checkbox']").length).toBe(6);
    expect(casillasDe(container, 0).ia.checked).toBe(true);
    expect(casillasDe(container, 1).ia.checked).toBe(false);
  });

  it("el dueno ve cual esta puesta como filtro de la bandeja", () => {
    const { container } = render(
      <TagManager tags={[PRESTADA, RETIRADA]} canManage />,
    );

    expect(casillasDe(container, 0).filtro.checked).toBe(true);
    expect(casillasDe(container, 1).filtro.checked).toBe(false);
  });

  it("marcar la casilla del filtro lo pide con el id de esa etiqueta", () => {
    const { container } = render(<TagManager tags={[RETIRADA]} canManage />);

    fireEvent.click(casillasDe(container, 0).filtro);

    expect(toggleFiltro).toHaveBeenCalledWith(RETIRADA.id, true);
    // Y no se toca la otra decision: son dos propiedades distintas.
    expect(toggle).not.toHaveBeenCalled();
  });

  it("una etiqueta sin el dato del filtro no sale como filtro", () => {
    // Un servidor que aun no manda inboxFilter es uno en el que la bandeja
    // solo tenia "Todos": asumir que si la pondria en la barra sola.
    const { container } = render(
      <TagManager tags={[{ id: "t3", name: "Vieja", color: "#0e7490" }]} canManage />,
    );

    expect(casillasDe(container, 0).filtro.checked).toBe(false);
  });

  it("quien no gestiona etiquetas no puede cambiarlas ni borrarlas", () => {
    const { container } = render(
      <TagManager tags={[PRESTADA, RETIRADA]} canManage={false} />,
    );

    expect(container.querySelectorAll("input[type='checkbox']").length).toBe(0);
    expect(container.querySelector("button")).toBeNull();
    // Pero si ve cual usa el agente: es lo que explica por que aparecen solas.
    expect(screen.getAllByText("IA").length).toBe(1);
    // Y cual sale como filtro en la bandeja, que es lo que explica los botones.
    expect(screen.getAllByText("Filtro").length).toBe(1);
    // Y cual no se archiva: es lo que explica por que esos chats siguen ahi.
    expect(screen.getAllByText("No archivar").length).toBe(1);
  });

  it("una etiqueta sin el dato se asume prestada: es como se comportaba antes", () => {
    const { container } = render(
      <TagManager tags={[{ id: "t3", name: "Vieja", color: "#0e7490" }]} canManage />,
    );

    expect(casillasDe(container, 0).ia.checked).toBe(true);
  });

  it("el dueno ve cual esta marcada como No archivar", () => {
    const { container } = render(
      <TagManager tags={[PRESTADA, RETIRADA]} canManage />,
    );

    expect(casillasDe(container, 0).noArchivar.checked).toBe(true);
    expect(casillasDe(container, 1).noArchivar.checked).toBe(false);
  });

  it("marcar No archivar lo pide con el id de esa etiqueta y nada mas", () => {
    const { container } = render(<TagManager tags={[RETIRADA]} canManage />);

    fireEvent.click(casillasDe(container, 0).noArchivar);

    expect(toggleNoArchivar).toHaveBeenCalledWith(RETIRADA.id, true);
    expect(toggle).not.toHaveBeenCalled();
    expect(toggleFiltro).not.toHaveBeenCalled();
  });

  it("desmarcar No archivar lo pide apagado", () => {
    const { container } = render(<TagManager tags={[PRESTADA]} canManage />);

    fireEvent.click(casillasDe(container, 0).noArchivar);

    expect(toggleNoArchivar).toHaveBeenCalledWith(PRESTADA.id, false);
  });

  it("una etiqueta sin el dato no sale como No archivar: se archivaba como siempre", () => {
    const { container } = render(
      <TagManager tags={[{ id: "t3", name: "Vieja", color: "#0e7490" }]} canManage />,
    );

    expect(casillasDe(container, 0).noArchivar.checked).toBe(false);
  });

  it("explica que significa No archivar", () => {
    render(<TagManager tags={[RETIRADA]} canManage />);

    expect(screen.getByText(/se quedan en la bandeja aunque el agente los de por terminados/))
      .toBeTruthy();
  });
});

const LEAD: Tag = {
  id: "t4",
  name: "Lead caliente",
  color: "#b3372b",
  aiEnabled: true,
  inboxFilter: false,
  noArchive: true,
  aiCriteria: "Cuando pida como pagar o quiera finalizar su pedido. No basta con preguntar precios.",
};

describe("TagManager: criterio de clasificacion", () => {
  it("una etiqueta con criterio lo ensena, para el dueno y para el equipo", () => {
    for (const canManage of [true, false]) {
      render(<TagManager tags={[LEAD, RETIRADA]} canManage={canManage} />);

      expect(screen.getByText(LEAD.aiCriteria!)).toBeTruthy();
      // La marca sale solo en la que tiene criterio.
      expect(screen.getAllByText("Criterio", { selector: "span" }).length).toBe(1);
      cleanup();
    }
  });

  it("quien no gestiona etiquetas ve el criterio pero no puede editarlo", () => {
    const { container } = render(<TagManager tags={[LEAD]} canManage={false} />);

    expect(screen.getByText(LEAD.aiCriteria!)).toBeTruthy();
    expect(container.querySelector("button")).toBeNull();
  });

  it("un criterio largo se recorta a dos lineas y el texto entero queda en el title", () => {
    const largo = { ...LEAD, aiCriteria: "Cuando pida como pagar. ".repeat(20).trim() };
    render(<TagManager tags={[largo]} canManage />);

    const p = screen.getByText(largo.aiCriteria);
    expect(p.className).toContain("line-clamp-2");
    expect(p.className).toContain("break-words");
    expect(p.getAttribute("title")).toBe(largo.aiCriteria);
  });

  it("el dueno edita el criterio sin tocar las casillas", async () => {
    guardarCriterio.mockResolvedValue({ ok: true });
    render(<TagManager tags={[LEAD]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Lead caliente" }));
    const campo = screen.getByLabelText(/Criterio de clasificacion/) as HTMLTextAreaElement;
    expect(campo.value).toBe(LEAD.aiCriteria);

    fireEvent.change(campo, { target: { value: "Cuando pida el numero de cuenta." } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() =>
      expect(guardarCriterio).toHaveBeenCalledWith(LEAD.id, "Cuando pida el numero de cuenta."),
    );
    expect(toggle).not.toHaveBeenCalled();
    expect(toggleNoArchivar).not.toHaveBeenCalled();
  });

  it("escribe un criterio en una etiqueta que no tenia", async () => {
    guardarCriterio.mockResolvedValue({ ok: true });
    render(<TagManager tags={[PRESTADA]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Prospecto" }));
    const campo = screen.getByLabelText(/Criterio de clasificacion/) as HTMLTextAreaElement;
    expect(campo.value).toBe("");
    fireEvent.change(campo, { target: { value: "Cuando pregunte por montos." } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(guardarCriterio).toHaveBeenCalledWith(PRESTADA.id, "Cuando pregunte por montos."));
  });

  it("quitar el criterio lo pide en blanco", async () => {
    guardarCriterio.mockResolvedValue({ ok: true });
    render(<TagManager tags={[LEAD]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Lead caliente" }));
    fireEvent.click(screen.getByRole("button", { name: "Quitar criterio" }));

    await waitFor(() => expect(guardarCriterio).toHaveBeenCalledWith(LEAD.id, ""));
  });

  it("si el servidor lo rechaza, el dialogo sigue abierto y dice por que", async () => {
    guardarCriterio.mockResolvedValue({ ok: false, message: "El criterio no puede pasar de 500 caracteres" });
    render(<TagManager tags={[LEAD]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Lead caliente" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByText("El criterio no puede pasar de 500 caracteres")).toBeTruthy();
    expect(screen.getByLabelText(/Criterio de clasificacion/)).toBeTruthy();
  });

  it("con mas de 500 caracteres no deja guardar y el contador lo marca", () => {
    render(<TagManager tags={[LEAD]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Lead caliente" }));
    fireEvent.change(screen.getByLabelText(/Criterio de clasificacion/), { target: { value: "x".repeat(501) } });

    expect(screen.getByText("501/500")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Guardar" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("con la IA apagada avisa que el criterio queda guardado para cuando se la preste", () => {
    render(<TagManager tags={[{ ...RETIRADA, aiCriteria: "Solo si compro tres veces." }]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Cliente VIP" }));

    expect(screen.getByText(/el criterio queda guardado y lo usara/)).toBeTruthy();
  });

  it("en Necesita persona avisa que el agente no lee su criterio", () => {
    render(<TagManager tags={[{ id: "t9", name: "Necesita persona", color: "#ef5155", aiEnabled: false }]} canManage />);

    fireEvent.click(screen.getByRole("button", { name: "Criterio de Necesita persona" }));

    expect(screen.getByText(/la pone el traspaso a una persona/)).toBeTruthy();
  });

  it("avisa cuando los criterios que lee el agente pasan del tope por conversacion", () => {
    const muchas: Tag[] = Array.from({ length: 9 }, (_, i) => ({
      id: `m${i}`,
      name: `Etiqueta ${i}`,
      color: "#5b3df5",
      aiEnabled: true,
      aiCriteria: "x".repeat(500),
    }));

    render(<TagManager tags={muchas} canManage />);

    expect(screen.getByText(/suman 4\.500 caracteres/)).toBeTruthy();
  });

  it("no avisa del tope si las que pasan son de etiquetas que el agente no lee", () => {
    const retiradas: Tag[] = Array.from({ length: 9 }, (_, i) => ({
      id: `r${i}`,
      name: `Retirada ${i}`,
      color: "#5b3df5",
      aiEnabled: false,
      aiCriteria: "x".repeat(500),
    }));

    render(<TagManager tags={retiradas} canManage />);

    expect(screen.queryByText(/suman .* caracteres/)).toBeNull();
  });
});

describe("CreateTagForm", () => {
  it("al crear se elige si la pone el agente (marcado por defecto) y se puede escribir el criterio", () => {
    render(<CreateTagForm />);

    fireEvent.click(screen.getByRole("button", { name: "Nueva etiqueta" }));

    const ia = screen.getByRole("checkbox", { name: /La pone el agente/ }) as HTMLInputElement;
    expect(ia.checked).toBe(true);
    expect(ia.name).toBe("aiEnabled");
    const criterio = screen.getByLabelText(/Criterio de clasificacion/) as HTMLTextAreaElement;
    expect(criterio.name).toBe("aiCriteria");
    expect(screen.getByText(/Describe en que situaciones el agente debe asignar esta etiqueta/)).toBeTruthy();
  });
});
