import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import type { HashtagsDeExclusionState } from "@/lib/actions/comentarios";
import type { ExcludedHashtags } from "@/types";

/**
 * El modal de los hashtags de exclusion: se edita en borrador, se guarda
 * entero, no repite el mismo hashtag escrito distinto y respeta el solo lectura.
 */
const guardar = vi.fn<(b: string, h: string[]) => Promise<HashtagsDeExclusionState>>();
const success = vi.fn();
const error = vi.fn();

vi.mock("@/lib/actions/comentarios", () => ({
  guardarHashtagsDeExclusionAction: (b: string, h: string[]) => guardar(b, h),
}));
vi.mock("@/lib/toast", () => ({
  toast: {
    success: (m: string) => success(m),
    error: (m: string) => error(m),
    info: vi.fn(),
  },
}));

const { HashtagsDeExclusion, llaveDeHashtag } = await import("./hashtags-de-exclusion");

beforeAll(() => {
  // jsdom no trae showModal.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const GUARDADOS: ExcludedHashtags = {
  hashtags: [{ hashtag: "#sinagente", key: "sinagente", createdAt: null }],
  max: 50,
  closed: 0,
};

function abrir(inicial: ExcludedHashtags | null = GUARDADOS, puedeEditar = true) {
  render(<HashtagsDeExclusion businessId="b1" inicial={inicial} puedeEditar={puedeEditar} />);
  fireEvent.click(screen.getByRole("button", { name: /Hashtags de exclusion/ }));
}

function escribir(texto: string) {
  const campo = screen.getByLabelText("Nuevo hashtag de exclusion");
  fireEvent.change(campo, { target: { value: texto } });
  fireEvent.keyDown(campo, { key: "Enter" });
}

function lista() {
  return within(screen.getByRole("list", { name: "Hashtags de exclusion" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);
}

describe("la llave de un hashtag", () => {
  it("compara como el servidor: sin #, sin mayusculas, sin tildes y en NFKC", () => {
    expect(llaveDeHashtag("#SinAgente")).toBe("sinagente");
    expect(llaveDeHashtag("sinagente")).toBe("sinagente");
    expect(llaveDeHashtag("#S\u00cdNAGENTE")).toBe("sinagente");
    expect(llaveDeHashtag("\uff03\uff33inagente")).toBe("sinagente");
    expect(llaveDeHashtag("#promo_2026")).toBe("promo_2026");
  });

  it("rechaza lo que no es un hashtag", () => {
    expect(llaveDeHashtag("#")).toBeNull();
    expect(llaveDeHashtag("#con espacio")).toBeNull();
    expect(llaveDeHashtag("#con-guion")).toBeNull();
    expect(llaveDeHashtag("#" + "a".repeat(101))).toBeNull();
  });
});

describe("el modal de hashtags de exclusion", () => {
  it("ensena lo guardado y anade con Enter, sin repetir el mismo escrito distinto", () => {
    abrir();
    expect(lista()).toEqual(["#sinagente"]);

    escribir("#SinAgente");
    escribir("sorteo");
    escribir("#Familia, #privado");

    expect(lista()).toEqual(["#sinagente", "#sorteo", "#Familia", "#privado"]);
    expect(screen.getByText(/4 de 50/)).toBeTruthy();
  });

  it("dice cual ya estaba en la lista en vez de repetirlo", () => {
    abrir();
    escribir("#SinAgente");

    expect(screen.getByRole("status").textContent).toBe("Ya estaba en la lista: #SinAgente (es #sinagente).");
    expect(lista()).toEqual(["#sinagente"]);
    expect(screen.getByRole("dialog", { name: "Hashtags que desactivan el agente" })).toBeTruthy();
  });

  it("no anade lo que no es valido y dice por que", () => {
    abrir();
    escribir("#con-guion");

    expect(screen.getByRole("alert").textContent).toContain("no es un hashtag valido");
    expect(lista()).toEqual(["#sinagente"]);
  });

  it("no pasa del maximo", () => {
    abrir({ ...GUARDADOS, max: 2 });
    escribir("#uno");
    escribir("#dos");

    expect(screen.getByRole("alert").textContent).toContain("Como mucho 2");
    expect(lista()).toEqual(["#sinagente", "#uno"]);
  });

  it("guarda la lista entera y se cierra con lo que confirma el servidor", async () => {
    guardar.mockResolvedValueOnce({
      hashtags: {
        hashtags: [
          { hashtag: "#sinagente", key: "sinagente", createdAt: null },
          { hashtag: "#sorteo", key: "sorteo", createdAt: null },
        ],
        max: 50,
        closed: 3,
      },
    });
    abrir();
    escribir("#sorteo");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    });

    expect(guardar).toHaveBeenCalledWith("b1", ["#sinagente", "#sorteo"]);
    await waitFor(() => expect(success).toHaveBeenCalled());
    expect(success.mock.calls[0][0]).toContain("3 comentarios pendientes quedan para una persona");
    expect(screen.queryByRole("list", { name: "Hashtags de exclusion" })).toBeNull();
    expect(screen.getByRole("button", { name: /Hashtags de exclusion/ }).textContent).toContain("2");
  });

  it("si el servidor la rechaza, se queda abierto con el motivo y no cambia lo guardado", async () => {
    guardar.mockResolvedValueOnce({ error: "\"x-y\" no es un hashtag valido" });
    abrir();
    fireEvent.click(within(screen.getByRole("list", { name: "Hashtags de exclusion" })).getByRole("button", {
      name: "Quitar",
    }));

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    });

    expect(guardar).toHaveBeenCalledWith("b1", []);
    await waitFor(() => expect(error).toHaveBeenCalled());
    expect(screen.getByRole("alert").textContent).toContain("no es un hashtag valido");
    expect(screen.getByRole("button", { name: /Hashtags de exclusion/ }).textContent).toContain("1");
  });

  it("no guarda con texto escrito sin anadir", async () => {
    abrir();
    fireEvent.change(screen.getByLabelText("Nuevo hashtag de exclusion"), { target: { value: "#olvidado" } });
    // Guardar sigue deshabilitado mientras no haya cambios en la lista.
    escribir("#nuevo");
    fireEvent.change(screen.getByLabelText("Nuevo hashtag de exclusion"), { target: { value: "#olvidado" } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    });

    expect(guardar).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toContain("Pulsa Anadir");
  });

  it("sin permiso se ven pero no se pueden cambiar", () => {
    abrir(GUARDADOS, false);

    expect(lista()).toEqual(["#sinagente"]);
    expect(screen.queryByLabelText("Nuevo hashtag de exclusion")).toBeNull();
    expect(screen.queryByRole("button", { name: "Quitar" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Guardar" })).toBeNull();
    expect(screen.getByText("No tienes permiso para cambiarlos.")).toBeTruthy();
  });

  it("sin nada guardado (o sin poder leerlo) arranca vacio y lo explica", () => {
    abrir(null);
    expect(screen.getByText(/Ningun hashtag de exclusion/)).toBeTruthy();
  });
});
