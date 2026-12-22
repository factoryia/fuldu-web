import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ProductoParaEnviar } from "@/lib/api";

const searchProductsAction = vi.fn();
const sendProductsAction = vi.fn();
vi.mock("@/lib/actions/inbox", () => ({ searchProductsAction, sendProductsAction }));

const { ProductPicker, MAXIMO_POR_ENVIO } = await import("./product-picker");

function producto(n: number, extra: Partial<ProductoParaEnviar> = {}): ProductoParaEnviar {
  return {
    id: `p${n}`,
    nombre: `Nevecon ${n} Puertas`,
    precio: "4.299.000",
    precioAnterior: null,
    disponible: true,
    porConfirmar: false,
    marca: null,
    foto: null,
    enlace: null,
    ...extra,
  };
}

beforeEach(() => {
  searchProductsAction.mockReset();
  sendProductsAction.mockReset();
  searchProductsAction.mockResolvedValue({ ok: true, productos: [producto(1), producto(2)] });
});

afterEach(cleanup);

async function abrir(props: { disabled?: boolean } = {}) {
  render(<ProductPicker conversationId="c1" {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Enviar productos del catalogo" }));
  await screen.findByText("Nevecon 1 Puertas");
}

describe("enviar productos del catalogo desde el chat", () => {
  it("al abrir lista el catalogo y al escribir busca con la busqueda del agente", async () => {
    await abrir();
    expect(searchProductsAction).toHaveBeenCalledWith("c1", "", 0);

    vi.useFakeTimers();
    try {
      fireEvent.change(screen.getByLabelText("Buscar en el catalogo"), {
        target: { value: "nevecon" },
      });
      fireEvent.change(screen.getByLabelText("Buscar en el catalogo"), {
        target: { value: "nevecon dos" },
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(400);
      });
    } finally {
      vi.useRealTimers();
    }
    // Una sola busqueda despues de la pausa, con lo ultimo que se escribio.
    expect(searchProductsAction).toHaveBeenCalledTimes(2);
    expect(searchProductsAction).toHaveBeenLastCalledWith("c1", "nevecon dos", 0);
  });

  it("elige varios, dice cuantos y los manda juntos", async () => {
    sendProductsAction.mockResolvedValue({ ok: true });
    await abrir();

    expect(screen.getByText(/la conversacion pasa a ti y el agente deja de contestarla/)).toBeTruthy();
    const boton = screen.getByRole("button", { name: /Elige productos/ }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);

    const casillas = screen.getAllByRole("checkbox");
    fireEvent.click(casillas[0]);
    fireEvent.click(casillas[1]);
    fireEvent.click(screen.getByRole("button", { name: "Enviar 2 productos" }));

    await waitFor(() => expect(sendProductsAction).toHaveBeenCalledWith("c1", ["p1", "p2"]));
    // Enviado, se cierra.
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("si el envio falla, lo dice y no se cierra", async () => {
    sendProductsAction.mockResolvedValue({
      ok: false,
      message: "Uno de los productos no existe en tu tienda o no esta publicado.",
    });
    await abrir();

    fireEvent.click(screen.getAllByRole("checkbox")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Enviar 1 producto" }));

    expect(await screen.findByText(/no esta publicado/)).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it(`no deja elegir mas de ${MAXIMO_POR_ENVIO}`, async () => {
    searchProductsAction.mockResolvedValue({
      ok: true,
      productos: Array.from({ length: MAXIMO_POR_ENVIO + 1 }, (_, i) => producto(i)),
    });
    await abrir();

    screen.getAllByRole("checkbox").forEach((c) => fireEvent.click(c));

    expect(screen.getByRole("button", { name: `Enviar ${MAXIMO_POR_ENVIO} productos` })).toBeTruthy();
    expect(screen.getByText(/hasta 10 productos/)).toBeTruthy();
  });

  it("en modo nota no se abre", () => {
    render(<ProductPicker conversationId="c1" disabled />);
    const boton = screen.getByRole("button", { name: "Enviar productos del catalogo" }) as HTMLButtonElement;
    expect(boton.disabled).toBe(true);
  });
});
