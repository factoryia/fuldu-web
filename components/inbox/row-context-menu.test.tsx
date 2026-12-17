import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CANAL_A, etiqueta, hilo } from "@/lib/pruebas/bandeja";
import type { Conversation } from "@/types";

/** Archivar desde el clic derecho sobre una fila de la bandeja. */
const archivar = vi.fn();
vi.mock("@/lib/actions/inbox", () => ({
  clearConversationAction: vi.fn(),
  deleteConversationAction: vi.fn(),
  releaseConversationAction: vi.fn(),
  takeConversationAction: vi.fn(),
  toggleResolvedAction: (...args: unknown[]) => archivar(...args),
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/inbox",
  useSearchParams: () => new URLSearchParams(),
}));

const { RowContextMenu } = await import("./row-context-menu");

const cerrar = vi.fn();

beforeEach(() => {
  archivar.mockReset();
  archivar.mockResolvedValue({ ok: true });
  cerrar.mockReset();
});

afterEach(cleanup);

function pintar(conversation: Conversation) {
  render(
    <RowContextMenu
      conversation={conversation}
      currentUserId="u1"
      canDelete={false}
      at={{ x: 10, y: 10 }}
      onClose={cerrar}
    />,
  );
}

const botonArchivar = () => screen.getByRole("menuitem", { name: "Archivar" });

describe("RowContextMenu: archivar", () => {
  it("sin etiquetas protegidas archiva directo y cierra el menu", async () => {
    const c = hilo(CANAL_A, "+573001112233", { tags: [etiqueta("t1", "Consulta")] });
    pintar(c);

    fireEvent.click(botonArchivar());

    await waitFor(() => expect(cerrar).toHaveBeenCalled());
    expect(archivar).toHaveBeenCalledWith(c.id, true);
  });

  it("con etiquetas No archivar pregunta, las nombra, y no archiva hasta confirmar", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [
        etiqueta("t1", "Consulta"),
        etiqueta("t2", "Seguimiento", { noArchive: true }),
        etiqueta("t3", "Lead caliente", { noArchive: true }),
      ],
    });
    pintar(c);

    fireEvent.click(botonArchivar());

    expect(await screen.findByText("Archivar esta conversacion")).toBeTruthy();
    expect(screen.getByText("Seguimiento")).toBeTruthy();
    expect(screen.getByText("Lead caliente")).toBeTruthy();
    expect(screen.queryByText("Consulta")).toBeNull();
    expect(archivar).not.toHaveBeenCalled();
    expect(cerrar).not.toHaveBeenCalled();
  });

  it("cancelar vuelve a las opciones sin archivar ni cerrar", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [etiqueta("t2", "Seguimiento", { noArchive: true })],
    });
    pintar(c);
    fireEvent.click(botonArchivar());
    await screen.findByText("Archivar esta conversacion");

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(archivar).not.toHaveBeenCalled();
    expect(cerrar).not.toHaveBeenCalled();
    expect(botonArchivar()).toBeTruthy();
  });

  it("confirmar archiva quitando las protegidas y cierra el menu", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [etiqueta("t2", "Seguimiento", { noArchive: true })],
    });
    pintar(c);
    fireEvent.click(botonArchivar());
    await screen.findByText("Archivar esta conversacion");

    fireEvent.click(screen.getByRole("button", { name: "Si, archivar" }));

    await waitFor(() => expect(cerrar).toHaveBeenCalled());
    expect(archivar).toHaveBeenCalledWith(c.id, true, true);
  });

  it("si el servidor avisa que esta protegida, pregunta en vez de cerrar", async () => {
    archivar.mockResolvedValueOnce({ ok: false, message: "protegida", protegida: true });
    const c = hilo(CANAL_A, "+573001112233", { tags: [] });
    pintar(c);

    fireEvent.click(botonArchivar());

    expect(await screen.findByText("Archivar esta conversacion")).toBeTruthy();
    expect(cerrar).not.toHaveBeenCalled();
    expect(archivar).toHaveBeenCalledWith(c.id, true);
    fireEvent.click(await screen.findByRole("button", { name: "Si, archivar" }));
    await waitFor(() => expect(archivar).toHaveBeenLastCalledWith(c.id, true, true));
  });

  it("si archivar falla despues de confirmar, lo dice sin cerrar el menu", async () => {
    const c = hilo(CANAL_A, "+573001112233", {
      tags: [etiqueta("t2", "Seguimiento", { noArchive: true })],
    });
    pintar(c);
    fireEvent.click(botonArchivar());
    await screen.findByText("Archivar esta conversacion");
    archivar.mockResolvedValueOnce({ ok: false, message: "No se pudo contactar el servidor" });

    fireEvent.click(screen.getByRole("button", { name: "Si, archivar" }));

    expect(await screen.findByText("No se pudo contactar el servidor")).toBeTruthy();
    expect(cerrar).not.toHaveBeenCalled();
  });
});
