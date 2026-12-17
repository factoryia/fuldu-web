import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { SocialComment } from "@/types";

/**
 * Lo que no se sabe si salio, en el hilo de una publicacion.
 *
 * Un DM o una respuesta INCIERTA no es un error ni un pendiente normal: puede
 * haberle llegado a la persona o no, y mezzi no lo reintenta. La pantalla
 * tiene que ensenarlo aparte, dejar marcarlo como revisado sin mandar nada y
 * pedir una confirmacion a proposito antes de escribirle otra vez.
 */
const marcarRevisado = vi.fn(async () => ({}));
const escribirAlInterno = vi.fn(async () => ({}));

vi.mock("@/lib/actions/comentarios", () => ({
  escribirAlInternoAction: (...args: unknown[]) => escribirAlInterno(...(args as [])),
  responderComentarioAction: vi.fn(async () => ({})),
  sugerirComentarioAction: vi.fn(async () => ({})),
  marcarRevisadoAction: (...args: unknown[]) => marcarRevisado(...(args as [])),
  importarComentariosAction: vi.fn(async () => ({})),
}));

const { HiloDeComentarios } = await import("./hilo-de-comentarios");

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function comentario(cambios: Partial<SocialComment> = {}): SocialComment {
  return {
    id: "c1",
    provider: "INSTAGRAM",
    authorName: "ana.g",
    text: "info",
    fromBusiness: false,
    pending: true,
    reply: null,
    createdAt: new Date().toISOString(),
    answeredAt: null,
    privateReply: null,
    privateReplyAt: null,
    canWritePrivately: true,
    autoStatus: null,
    autoIntent: null,
    autoReason: null,
    autoKeyword: null,
    autoError: null,
    ...cambios,
  };
}

function pintar(comentarios: SocialComment[], puedeResponder = true) {
  return render(
    <HiloDeComentarios
      businessId="b1"
      postRef="REEL1"
      comentarios={comentarios}
      puedeResponder={puedeResponder}
    />,
  );
}

describe("lo que no se sabe si salio", () => {
  it("se ve aparte, con el motivo, y se puede marcar revisado sin mandar nada", async () => {
    pintar([
      comentario({
        autoStatus: "INCIERTO",
        autoError: "No se sabe si salio el mensaje directo (Meta no respondio a tiempo).",
        dmStatus: "INCIERTO",
        needsReview: true,
        dmNeedsConfirmation: true,
      }),
    ]);

    expect(screen.getAllByRole("alert").length).toBe(1);
    expect(screen.getAllByText("Sin confirmar").length).toBeGreaterThan(0);
    expect(screen.getByText(/Meta no respondio a tiempo/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ya lo revise en Instagram" }));
    await waitFor(() => expect(marcarRevisado).toHaveBeenCalledWith("b1", "REEL1", "c1"));
    expect(escribirAlInterno).not.toHaveBeenCalled();
  });

  it("ya revisado: sigue diciendo que no se sabe, pero sin el boton", () => {
    pintar([
      comentario({
        autoStatus: "INCIERTO",
        dmStatus: "INCIERTO",
        needsReview: false,
        reviewedAt: new Date().toISOString(),
      }),
    ]);

    expect(screen.getByText("Revisado")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Ya lo revise en Instagram" })).toBeNull();
  });

  it("lo que mando una persona y no se confirmo tambien se avisa", () => {
    pintar([comentario({ manualDmStatus: "INCIERTO", needsReview: true })]);
    expect(screen.getByText(/Un mensaje privado que se mando desde aqui no se sabe si salio/)).toBeTruthy();
  });
});

describe("el filtro Por revisar", () => {
  it("aparece con su cuenta cuando hay algo, y filtra aunque este contestado", () => {
    pintar([
      comentario({ id: "c1", authorName: "pendiente" }),
      comentario({
        id: "c2",
        authorName: "incierto",
        pending: false,
        answeredAt: new Date().toISOString(),
        reply: "Gracias!",
        autoStatus: "INCIERTO",
        needsReview: true,
      }),
    ]);

    const filtro = screen.getByRole("button", { name: /Por revisar/ });
    expect(filtro.textContent).toContain("1");
    fireEvent.click(filtro);
    expect(screen.getAllByText("incierto").length).toBeGreaterThan(0);
    expect(screen.queryByText("pendiente")).toBeNull();
  });

  it("sin nada por revisar no aparece", () => {
    pintar([comentario()]);
    expect(screen.queryByRole("button", { name: /Por revisar/ })).toBeNull();
  });
});

describe("escribir otra vez a quien quiza ya le llego", () => {
  it("pide marcar a proposito que ya se reviso antes de dejar enviar", () => {
    pintar([
      comentario({
        autoStatus: "INCIERTO",
        dmStatus: "INCIERTO",
        needsReview: true,
        dmNeedsConfirmation: true,
      }),
    ]);

    fireEvent.click(screen.getByRole("button", { name: "Al interno" }));
    fireEvent.change(screen.getByPlaceholderText("Tu mensaje, privado para esta persona"), {
      target: { value: "Hola, soy Mauricio" },
    });
    const enviar = screen.getByRole("button", { name: "Enviar por privado" }) as HTMLButtonElement;
    expect(screen.getByText("Confirma antes de enviar")).toBeTruthy();
    expect(enviar.disabled).toBe(true);

    fireEvent.click(screen.getByRole("checkbox"));
    expect(enviar.disabled).toBe(false);
  });

  it("sin nada pendiente de confirmar no pide nada", () => {
    pintar([comentario()]);
    fireEvent.click(screen.getByRole("button", { name: "Al interno" }));
    fireEvent.change(screen.getByPlaceholderText("Tu mensaje, privado para esta persona"), {
      target: { value: "Hola" },
    });
    expect(screen.queryByText("Confirma antes de enviar")).toBeNull();
    expect((screen.getByRole("button", { name: "Enviar por privado" }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("quien escribio por privado", () => {
  it("distingue el DM automatico del de una persona", () => {
    const { unmount } = pintar([
      comentario({
        privateReply: "Hola!",
        privateReplyAt: new Date().toISOString(),
        privateReplyBy: "AUTO",
        canWritePrivately: false,
        autoStatus: "INCIERTO",
      }),
    ]);
    expect(screen.getByText("Se le escribio por privado (automatico)")).toBeTruthy();
    unmount();

    pintar([
      comentario({
        privateReply: "Hola, soy Mauricio",
        privateReplyAt: new Date().toISOString(),
        privateReplyBy: "MANUAL",
        canWritePrivately: false,
        autoStatus: "OMITIDO",
      }),
    ]);
    expect(screen.getByText("Se le escribio por privado (una persona)")).toBeTruthy();
  });
});

describe("el agente apagado en la publicacion", () => {
  it("un comentario EXCLUIDO dice por que, sin alarma, y se puede contestar a mano", () => {
    pintar([
      comentario({
        autoStatus: "EXCLUIDO",
        autoReason: "Agente desactivado en esta publicacion.",
      }),
    ]);

    expect(
      screen.getByText("Sin respuesta automatica: Agente desactivado en esta publicacion."),
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByText("Sin confirmar")).toBeNull();
  });

  it("con el DM ya enviado y la publica cerrada, dice que se contesto y que en publico no", () => {
    pintar([
      comentario({
        autoStatus: "RESPONDIDO",
        autoKeyword: "INFO",
        autoError: "No se contesto en publico: Agente desactivado en esta publicacion.",
        privateReply: "Hola, te escribo por aqui",
        privateReplyAt: new Date().toISOString(),
        privateReplyBy: "AUTO",
        dmStatus: "ENVIADO",
        publicStatus: "EXCLUIDO",
      }),
    ]);

    expect(
      screen.getByText(
        "Contestado automaticamente con la clave INFO. No se contesto en publico: Agente desactivado en esta publicacion.",
      ),
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
