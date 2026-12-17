import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { SupportEvidence } from "@/types";

// La accion es de servidor: aqui se prueba que la pantalla la llama y que hace
// con lo que vuelve, no el viaje al backend.
const recargar = vi.fn();
vi.mock("@/lib/actions/soporte", () => ({
  evidenciasDeSoporteAction: (...args: unknown[]) => recargar(...args),
}));

const { EvidenciasSolicitud } = await import("./evidencias-solicitud");

const SOLICITUD = "r1";

beforeEach(() => {
  // jsdom no implementa el modal nativo.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  };
  recargar.mockReset();
});

afterEach(() => cleanup());

function evidencia(nombre: string, firma = "a"): SupportEvidence {
  return {
    id: `id-${nombre}`,
    fileName: nombre,
    contentType: "image/png",
    sizeBytes: 2048,
    url: `https://bucket.s3.amazonaws.com/negocio/soporte/${nombre}?firma=${firma}`,
    createdAt: "2026-09-24T12:00:00Z",
  };
}

const TRES = [evidencia("uno.png"), evidencia("dos.png"), evidencia("tres.png")];

function pintar(total: number, iniciales: SupportEvidence[] | null) {
  render(<EvidenciasSolicitud requestId={SOLICITUD} total={total} iniciales={iniciales} />);
}

function miniatura(nombre: string) {
  return screen.getByRole("button", { name: `Ver ${nombre} en grande` });
}

/** El titulo del visor: el nombre de la imagen que se esta viendo. */
function viendo(): string | null {
  return document.querySelector("dialog h2")?.textContent ?? null;
}

describe("en el detalle", () => {
  it("una solicitud sin imagenes lo dice, y no ofrece nada que abrir", () => {
    pintar(0, []);

    expect(screen.getByText("El cliente no adjunto imagenes.")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("con una imagen, ensena su miniatura", () => {
    pintar(1, [evidencia("error.png")]);

    expect(screen.getByText("1 imagen adjunta")).toBeTruthy();
    expect(miniatura("error.png")).toBeTruthy();
    expect(screen.getByRole("img", { name: "error.png" }).getAttribute("src")).toContain("firma=a");
  });

  it("con varias, todas en su orden", () => {
    pintar(3, TRES);

    expect(screen.getByText("3 imagenes adjuntas")).toBeTruthy();
    expect(screen.getAllByRole("img").map((i) => i.getAttribute("alt"))).toEqual([
      "uno.png",
      "dos.png",
      "tres.png",
    ]);
  });

  it("mientras carga, la miniatura espera; si falla, lo dice", () => {
    pintar(1, [evidencia("error.png")]);
    const boton = miniatura("error.png");
    expect(boton.className).toContain("animate-pulse");

    fireEvent.error(screen.getByRole("img", { name: "error.png" }));

    expect(screen.getByText("No cargo")).toBeTruthy();
    expect(miniatura("error.png").className).not.toContain("animate-pulse");
  });

  it("si cargo, deja de esperar", () => {
    pintar(1, [evidencia("error.png")]);

    fireEvent.load(screen.getByRole("img", { name: "error.png" }));

    expect(miniatura("error.png").className).not.toContain("animate-pulse");
  });

  it("una imagen que el almacen no pudo firmar sale como fallida, sin enlace roto", () => {
    pintar(1, [{ ...evidencia("sin-firma.png"), url: null }]);

    expect(screen.getByText("No cargo")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("si la lista no se pudo cargar", () => {
  it("lo dice con cuantas eran, y reintentar las trae", async () => {
    recargar.mockResolvedValue({ evidencias: [evidencia("uno.png", "nueva"), evidencia("dos.png", "nueva")] });
    pintar(2, null);

    expect(screen.getByText("No se pudieron cargar las 2 imagenes que adjunto el cliente.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Reintentar/ }));

    await waitFor(() => expect(miniatura("dos.png")).toBeTruthy());
    expect(recargar).toHaveBeenCalledWith(SOLICITUD);
  });

  it("si reintentar tambien falla, lo dice y deja volver a intentarlo", async () => {
    recargar.mockResolvedValue({ error: "No se pudieron cargar las imagenes. Intenta de nuevo." });
    pintar(2, null);

    fireEvent.click(screen.getByRole("button", { name: /Reintentar/ }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Reintentar/ })).toBeTruthy();
  });
});

describe("el visor", () => {
  it("abre la imagen pulsada, en grande, con su posicion", () => {
    pintar(3, TRES);

    fireEvent.click(miniatura("dos.png"));

    expect(viendo()).toBe("dos.png");
    expect(screen.getByText(/Imagen 2 de 3/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Abrir el original/ }).getAttribute("href"))
      .toBe(TRES[1].url);
  });

  it("pasa de una a otra con los botones, sin dar la vuelta al final", () => {
    pintar(3, TRES);
    fireEvent.click(miniatura("dos.png"));

    fireEvent.click(screen.getByRole("button", { name: "Imagen siguiente" }));
    expect(viendo()).toBe("tres.png");
    expect((screen.getByRole("button", { name: "Imagen siguiente" }) as HTMLButtonElement).disabled)
      .toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    fireEvent.click(screen.getByRole("button", { name: "Imagen anterior" }));
    expect(viendo()).toBe("uno.png");
    expect((screen.getByRole("button", { name: "Imagen anterior" }) as HTMLButtonElement).disabled)
      .toBe(true);
  });

  it("y con las flechas del teclado", () => {
    pintar(3, TRES);
    fireEvent.click(miniatura("uno.png"));

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    });
    expect(viendo()).toBe("dos.png");

    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    });
    expect(viendo()).toBe("uno.png");
  });

  it("con una sola imagen no ofrece pasar a otra", () => {
    pintar(1, [evidencia("error.png")]);
    fireEvent.click(miniatura("error.png"));

    expect(screen.queryByRole("button", { name: "Imagen siguiente" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Imagen anterior" })).toBeNull();
  });

  it("se cierra y vuelve a la lista", () => {
    pintar(3, TRES);
    fireEvent.click(miniatura("dos.png"));

    fireEvent.click(screen.getByRole("button", { name: "Cerrar" }));

    expect(viendo()).toBeNull();
    expect(miniatura("dos.png")).toBeTruthy();
  });

  it("mientras la imagen grande carga lo dice, y al cargar deja de decirlo", () => {
    pintar(1, [evidencia("error.png")]);
    fireEvent.click(miniatura("error.png"));
    const grande = screen.getAllByRole("img", { name: "error.png" }).at(-1) as HTMLImageElement;

    expect(screen.getByRole("status").textContent).toBe("Cargando imagen...");

    fireEvent.load(grande);

    expect(screen.queryByRole("status")).toBeNull();
  });

  it("si el enlace caduco, ofrece volver a pedirlo y con el nuevo vuelve a verse", async () => {
    recargar.mockResolvedValue({ evidencias: [evidencia("error.png", "nueva")] });
    pintar(1, [evidencia("error.png")]);
    fireEvent.click(miniatura("error.png"));

    fireEvent.error(screen.getAllByRole("img", { name: "error.png" }).at(-1) as HTMLImageElement);
    expect(screen.getByText(/No se pudo cargar esta imagen/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Volver a cargar/ }));

    await waitFor(() =>
      expect(
        screen.getAllByRole("img", { name: "error.png" }).every((i) =>
          i.getAttribute("src")?.includes("firma=nueva"),
        ),
      ).toBe(true),
    );
    expect(recargar).toHaveBeenCalledWith(SOLICITUD);
    expect(viendo()).toBe("error.png");
  });
});
