import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CANAL_A, etiqueta, hilo } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

/**
 * Archivar desde el menu de la cabecera de un chat.
 *
 * Las acciones de servidor no existen en jsdom: se sustituyen por dobles, y
 * lo que se prueba es que se llama, con que, y que pregunta antes.
 */
const archivar = vi.fn();
vi.mock("@/lib/actions/inbox", () => ({
  clearConversationAction: vi.fn(),
  deleteConversationAction: vi.fn(),
  releaseConversationAction: vi.fn(),
  renameContactAction: vi.fn(),
  setPriorityAction: vi.fn(),
  takeConversationAction: vi.fn(),
  toggleResolvedAction: (...args: unknown[]) => archivar(...args),
}));
vi.mock("@/lib/actions/estilo", () => ({ aprenderDeLaConversacion: vi.fn() }));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));

const { ConversationMenu } = await import("./conversation-menu");

beforeEach(() => {
  archivar.mockReset();
  archivar.mockResolvedValue({ ok: true });
});

afterEach(cleanup);

function pintar(conversation: Conversation) {
  render(
    <ConversationMenu conversation={conversation} currentUserId="u1" canDelete businessId={null} />,
  );
  fireEvent.click(screen.getByLabelText("Mas acciones"));
}

const botonArchivar = () => screen.getByRole("menuitem", { name: "Archivar" });

describe("ConversationMenu: archivar", () => {
  it("sin etiquetas protegidas archiva directo, como siempre", async () => {
    const c = hilo(CANAL_A, "+573001112233", { tags: [etiqueta("t1", "Consulta")] });
    pintar(c);

    fireEvent.click(botonArchivar());

    await waitFor(() => expect(archivar).toHaveBeenCalledWith(c.id, true));
    expect(screen.queryByText("Archivar esta conversacion")).toBeNull();
  });

  it("con una etiqueta No archivar pregunta antes y nombra la que se va a quitar", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [etiqueta("t1", "Consulta"), etiqueta("t2", "Seguimiento", { noArchive: true })],
    });
    pintar(c);

    fireEvent.click(botonArchivar());

    // En el acto: ya se sabia, no hay nada que esperar del servidor.
    expect(screen.getByText("Archivar esta conversacion")).toBeTruthy();
    expect(screen.getByText("Seguimiento")).toBeTruthy();
    // Solo la protegida: la etiqueta normal no se quita y no se nombra.
    expect(screen.queryByText("Consulta")).toBeNull();
    expect((screen.getByRole("button", { name: "Si, archivar" }) as HTMLButtonElement).disabled)
      .toBe(false);
    expect(archivar).not.toHaveBeenCalled();
  });

  it("cancelar no archiva ni quita nada", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [etiqueta("t2", "Lead caliente", { noArchive: true })],
    });
    pintar(c);
    fireEvent.click(botonArchivar());
    await screen.findByText("Archivar esta conversacion");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(archivar).not.toHaveBeenCalled();
    expect(screen.queryByText("Archivar esta conversacion")).toBeNull();
    expect(botonArchivar()).toBeTruthy();
  });

  it("confirmar archiva pidiendo quitar las etiquetas protegidas", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [
        etiqueta("t2", "Seguimiento", { noArchive: true }),
        etiqueta("t3", "Lead caliente", { noArchive: true }),
      ],
    });
    pintar(c);
    fireEvent.click(botonArchivar());
    await screen.findByText("Archivar esta conversacion");

    fireEvent.click(screen.getByRole("button", { name: "Si, archivar" }));

    await waitFor(() => expect(archivar).toHaveBeenCalledWith(c.id, true, true));
  });

  it("si el servidor avisa que esta protegida, pregunta igual", async () => {
    // La pantalla no sabia de ninguna: la etiqueta se marco despues de cargarla.
    archivar.mockResolvedValueOnce({ ok: false, message: "protegida", protegida: true });
    const c = hilo(CANAL_A, "+573001112233", { tags: [] });
    pintar(c);

    fireEvent.click(botonArchivar());

    expect(await screen.findByText("Archivar esta conversacion")).toBeTruthy();
    expect(archivar).toHaveBeenCalledWith(c.id, true);
    expect(screen.queryByText("protegida")).toBeNull();

    // Se espera a que termine la peticion que trajo la pregunta: mientras
    // tanto el boton dice "Archivando..." y no deja confirmar dos veces.
    fireEvent.click(await screen.findByRole("button", { name: "Si, archivar" }));
    await waitFor(() => expect(archivar).toHaveBeenLastCalledWith(c.id, true, true));
  });

  it("un chat archivado se reabre sin preguntar nada", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      status: "RESOLVED",
      tags: [etiqueta("t2", "Seguimiento", { noArchive: true })],
    });
    pintar(c);

    fireEvent.click(screen.getByRole("menuitem", { name: "Reabrir" }));

    await waitFor(() => expect(archivar).toHaveBeenCalledWith(c.id, false));
    expect(screen.queryByText("Archivar esta conversacion")).toBeNull();
  });
});
