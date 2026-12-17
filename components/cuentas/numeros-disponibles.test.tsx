import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { MetaNumberCandidate } from "@/types";

import { NumerosDisponibles } from "./numeros-disponibles";

/**
 * Elegir un numero entre varios: se conecta exactamente el que se pulsa.
 *
 * Es la mitad de pantalla de la regla de la Tarea 5. Cuando la cuenta tiene
 * varios numeros y el dialogo no dijo cual, el servidor no elige y la
 * pantalla tampoco: cada boton lleva el id de Meta de su fila, y ni el
 * primero de la lista ni un indice deciden nada.
 */

const conectados: { phoneNumberId: string; coexistence: boolean }[] = [];

vi.mock("@/lib/actions/meta", () => ({
  connectMetaNumberAction: async (_negocio: string, datos: { phoneNumberId: string; coexistence: boolean }) => {
    conectados.push(datos);
    return { displayNumber: "+57 321 000 0002" };
  },
}));

afterEach(() => {
  cleanup();
  conectados.length = 0;
});

const A: MetaNumberCandidate = {
  phoneNumberId: "111111111111111",
  displayNumber: "+57 311 000 0001",
  verifiedName: "MvL",
  channelId: "canal-a",
};
const B: MetaNumberCandidate = {
  phoneNumberId: "222222222222222",
  displayNumber: "+57 321 000 0002",
  verifiedName: "MvL",
  channelId: null,
};
const C: MetaNumberCandidate = {
  phoneNumberId: "333333333333333",
  displayNumber: null,
  verifiedName: null,
  channelId: null,
};

describe("NumerosDisponibles", () => {
  it("lista solo los numeros que todavia no son canal, cada uno con su id", () => {
    render(<NumerosDisponibles businessId="negocio" candidatos={[A, B, C]} coexistence />);

    expect(screen.queryByTestId(`candidato-${A.phoneNumberId}`)).toBeNull();
    expect(screen.getByTestId(`candidato-${B.phoneNumberId}`).textContent).toContain(B.phoneNumberId);
    expect(screen.getByTestId(`candidato-${C.phoneNumberId}`).textContent).toContain("Sin numero");

    const botones = screen.getAllByRole("button", { name: /Conectar el numero/ });
    expect(botones.map((b) => b.getAttribute("data-phone-number-id"))).toEqual([
      B.phoneNumberId,
      C.phoneNumberId,
    ]);
  });

  it("pulsar Conectar en un numero manda SU phoneNumberId, no el primero de la lista", async () => {
    const onConectado = vi.fn();
    render(
      <NumerosDisponibles
        businessId="negocio"
        candidatos={[A, B, C]}
        coexistence
        onConectado={onConectado}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: `Conectar el numero ${C.phoneNumberId}` }));

    await waitFor(() => expect(onConectado).toHaveBeenCalledTimes(1));
    expect(conectados).toEqual([{ phoneNumberId: C.phoneNumberId, coexistence: true }]);
  });

  it("la casilla de coexistencia viaja con el numero elegido", async () => {
    render(<NumerosDisponibles businessId="negocio" candidatos={[B]} coexistence />);

    fireEvent.click(screen.getByLabelText(/coexistencia/));
    fireEvent.click(screen.getByRole("button", { name: `Conectar el numero ${B.phoneNumberId}` }));

    await waitFor(() => expect(conectados).toHaveLength(1));
    expect(conectados[0]).toEqual({ phoneNumberId: B.phoneNumberId, coexistence: false });
  });

  it("sin numeros libres no muestra nada", () => {
    const { container } = render(
      <NumerosDisponibles businessId="negocio" candidatos={[A]} coexistence />,
    );

    expect(container.querySelector("[data-testid='numeros-disponibles']")).toBeNull();
  });
});
