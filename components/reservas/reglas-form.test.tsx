import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ReglasDeReserva } from "@/types";

// La accion es de servidor: aqui se prueba la pantalla, no el viaje al backend.
const guardar = vi.fn();
vi.mock("@/lib/actions/horario", () => ({
  guardarReglasAction: (...args: unknown[]) => guardar(...args),
}));

const { ReglasForm } = await import("./reglas-form");

afterEach(() => {
  cleanup();
  guardar.mockReset();
});

const SIN_LIMITES: ReglasDeReserva = {
  lastBookingTime: null,
  maxDaysAhead: null,
  maxPartySize: null,
};

const PACHAMAMA: ReglasDeReserva = {
  lastBookingTime: "19:00",
  maxDaysAhead: 45,
  maxPartySize: 30,
};

function pintar(reglas: ReglasDeReserva) {
  return render(<ReglasForm businessId="b1" reglas={reglas} />);
}

function casilla(nombre: RegExp): HTMLInputElement {
  return screen.getByRole("checkbox", { name: nombre }) as HTMLInputElement;
}

function campo(etiqueta: RegExp): HTMLInputElement {
  return screen.getByLabelText(etiqueta) as HTMLInputElement;
}

describe("ReglasForm", () => {
  it("sin limites: la hora limite esta apagada y los numeros vacios", () => {
    pintar(SIN_LIMITES);

    expect(casilla(/hora límite para reservar el mismo día/i).checked).toBe(false);
    expect(screen.getByText("Sin límite")).toBeTruthy();
    expect(campo(/anticipacion maxima/i).value).toBe("");
    expect(campo(/maximo por reserva/i).value).toBe("");
  });

  it("muestra las reglas guardadas", () => {
    pintar(PACHAMAMA);

    expect(casilla(/hora límite para reservar el mismo día/i).checked).toBe(true);
    expect(campo(/hora límite general/i).value).toBe("19:00");
    expect(campo(/anticipacion maxima/i).value).toBe("45");
    expect(campo(/maximo por reserva/i).value).toBe("30");
  });

  it("al marcar la hora de corte aparece el campo y viaja en el formulario", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    pintar(SIN_LIMITES);

    fireEvent.click(casilla(/hora límite para reservar el mismo día/i));
    expect(campo(/hora límite general/i).value).toBe("19:00");

    fireEvent.change(campo(/maximo por reserva/i), { target: { value: "30" } });
    fireEvent.click(screen.getByRole("button", { name: /guardar reglas/i }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const formData = guardar.mock.calls[0][2] as FormData;
    expect(formData.get("conCorte")).toBe("on");
    expect(formData.get("lastBookingTime")).toBe("19:00");
    expect(formData.get("maxPartySize")).toBe("30");
    expect(formData.get("maxDaysAhead")).toBe("");
  });

  it("RES-HL la hora limite distinta por dia viaja por dia; vacio usa la general", async () => {
    guardar.mockResolvedValue({ guardadoAt: 1 });
    pintar({ ...PACHAMAMA, sameDayLimits: { FRIDAY: "20:00" } });

    expect(casilla(/distinta por día/i).checked).toBe(true);
    expect(campo(/hora límite del viernes/i).value).toBe("20:00");
    fireEvent.change(campo(/hora límite del sábado/i), { target: { value: "20:30" } });
    fireEvent.click(screen.getByRole("button", { name: /guardar reglas/i }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    const formData = guardar.mock.calls[0][2] as FormData;
    expect(formData.get("conPorDia")).toBe("on");
    expect(formData.get("limite_FRIDAY")).toBe("20:00");
    expect(formData.get("limite_SATURDAY")).toBe("20:30");
    expect(formData.get("limite_MONDAY")).toBe("");
  });
});
