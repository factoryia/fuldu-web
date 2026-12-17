import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ShippingRate } from "@/types";

const guardar = vi.fn();
vi.mock("@/lib/actions/envios", () => ({
  guardarTarifasAction: (...args: unknown[]) => guardar(...args),
}));

const toastOk = vi.fn();
const toastError = vi.fn();
vi.mock("@/lib/toast", () => ({
  toast: { success: (...a: unknown[]) => toastOk(...a), error: (...a: unknown[]) => toastError(...a) },
}));

const { EnviosAdmin } = await import("./envios-admin");

const NEGOCIO = "b0000000-0000-0000-0000-000000000001";
const TARIFAS: ShippingRate[] = [
  { id: "t1", municipality: "Villavicencio", department: "Meta", amountCents: 880_000, weightOperator: "ANY", weightGrams: 0 },
];

/** Villavicencio por peso: menos de 2 kg $8.000, desde 2 kg $12.000. */
const POR_PESO: ShippingRate[] = [
  { id: "p1", municipality: "Villavicencio", department: "Meta", amountCents: 800_000, weightOperator: "LT", weightGrams: 2_000 },
  { id: "p2", municipality: "Villavicencio", department: "Meta", amountCents: 1_200_000, weightOperator: "GE", weightGrams: 2_000 },
];

beforeEach(() => {
  guardar.mockReset();
  toastOk.mockReset();
  toastError.mockReset();
});

afterEach(() => {
  cleanup();
});

/** Tienda > Envios: la tabla con la que el agente calcula el envio de los pedidos del chat. */
describe("EnviosAdmin", () => {
  it("muestra las tarifas guardadas en pesos", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    expect(screen.getByLabelText("Municipio de la fila 1")).toHaveProperty("value", "Villavicencio");
    expect(screen.getByLabelText("Departamento de la fila 1")).toHaveProperty("value", "Meta");
    expect(screen.getByLabelText("Valor del envio de la fila 1")).toHaveProperty("value", "8.800");
  });

  it("agrega una fila y guarda la tabla entera en centavos", async () => {
    guardar.mockResolvedValue({
      ok: true,
      tarifas: [
        ...TARIFAS,
        { id: "t2", municipality: "Bogotá", department: null, amountCents: 1_200_000, weightOperator: "ANY", weightGrams: 0 },
      ],
    });
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    fireEvent.click(screen.getByRole("button", { name: /Agregar municipio/ }));
    fireEvent.change(screen.getByLabelText("Municipio de la fila 2"), { target: { value: "Bogotá" } });
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 2"), { target: { value: "12.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith(NEGOCIO, [
      { municipality: "Villavicencio", department: "Meta", amountCents: 880_000, weightOperator: "ANY", weightGrams: 0 },
      { municipality: "Bogotá", department: null, amountCents: 1_200_000, weightOperator: "ANY", weightGrams: 0 },
    ]);
    await waitFor(() => expect(toastOk).toHaveBeenCalledWith("Se guardaron 2 tarifas de envio"));
  });

  it("muestra las reglas por peso guardadas y como se cobra cada tramo", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={POR_PESO} puedeEditar />);
    expect(screen.getByLabelText("Condicion de peso de la fila 1")).toHaveProperty("value", "LT");
    expect(screen.getByLabelText("Peso en kilos de la fila 1")).toHaveProperty("value", "2");
    expect(screen.getByLabelText("Condicion de peso de la fila 2")).toHaveProperty("value", "GE");
    const resumen = screen.getByRole("region", { name: "Asi se cobra por peso" });
    expect(resumen.textContent).toContain("Menos de 2 kg");
    expect(resumen.textContent).toContain("Desde 2 kg");
    expect(resumen.textContent).toMatch(/12\.000/);
  });

  it("crea varias reglas para un municipio y las guarda con su condicion en gramos", async () => {
    guardar.mockResolvedValue({ ok: true, tarifas: POR_PESO });
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    // La de Villavicencio pasa a ser "< 2 kg" y se agrega la que la completa.
    fireEvent.change(screen.getByLabelText("Condicion de peso de la fila 1"), { target: { value: "LT" } });
    fireEvent.change(screen.getByLabelText("Peso en kilos de la fila 1"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 1"), { target: { value: "8.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar otra regla de peso para la fila 1" }));
    expect(screen.getByLabelText("Municipio de la fila 2")).toHaveProperty("value", "Villavicencio");
    expect(screen.getByLabelText("Condicion de peso de la fila 2")).toHaveProperty("value", "GE");
    expect(screen.getByLabelText("Peso en kilos de la fila 2")).toHaveProperty("value", "2");
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 2"), { target: { value: "12.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith(NEGOCIO, [
      { municipality: "Villavicencio", department: "Meta", amountCents: 800_000, weightOperator: "LT", weightGrams: 2_000 },
      { municipality: "Villavicencio", department: "Meta", amountCents: 1_200_000, weightOperator: "GE", weightGrams: 2_000 },
    ]);
  });

  it("edita el limite de una regla y elimina otra", async () => {
    guardar.mockResolvedValue({ ok: true, tarifas: POR_PESO.slice(0, 1) });
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={POR_PESO} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Peso en kilos de la fila 1"), { target: { value: "2,5" } });
    fireEvent.click(screen.getByRole("button", { name: "Quitar la fila 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));

    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith(NEGOCIO, [
      { municipality: "Villavicencio", department: "Meta", amountCents: 800_000, weightOperator: "LT", weightGrams: 2_500 },
    ]);
  });

  it("avisa de un peso sin tarifa antes de guardar, sin impedirlo", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={POR_PESO} puedeEditar />);
    fireEvent.click(screen.getByRole("button", { name: "Quitar la fila 2" }));
    expect(screen.getByText("Revisa antes de guardar")).toBeTruthy();
    expect(screen.getByText(/desde 2 kg no tiene tarifa; esos pedidos quedan con el envio por confirmar/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Guardar tarifas" })).toHaveProperty("disabled", false);
  });

  it("no guarda reglas que se cruzan y dice por que", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={POR_PESO} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Condicion de peso de la fila 1"), { target: { value: "LE" } });
    fireEvent.change(screen.getByLabelText("Peso en kilos de la fila 1"), { target: { value: "5" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));
    expect(guardar).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith("Revisa las filas marcadas antes de guardar.");
    expect(screen.getByText(/se cruzan: un pedido de 2 kg a 5 kg cumple las dos/)).toBeTruthy();
  });

  it("volver a 'cualquier peso' limpia el peso de la fila", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={POR_PESO} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Condicion de peso de la fila 1"), { target: { value: "ANY" } });
    expect(screen.queryByLabelText("Peso en kilos de la fila 1")).toBeNull();
  });

  it("no guarda con una fila mala y dice cual", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 1"), { target: { value: "ocho mil" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));
    expect(guardar).not.toHaveBeenCalled();
    expect(screen.getByText("Escribe el valor en pesos, por ejemplo 8.800.")).toBeTruthy();
  });

  it("pega una lista y la suma a la tabla; lo que no entiende lo avisa", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Lista de tarifas"), {
      target: { value: "Acacias, Meta, 12.500\nCiudades capitales: 18.500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Agregar a la tabla" }));
    expect(screen.getByLabelText("Municipio de la fila 2")).toHaveProperty("value", "Acacias");
    expect(screen.getByText("Estas lineas no se entendieron")).toBeTruthy();
  });

  it("muestra el motivo del backend si rechaza el cambio", async () => {
    guardar.mockResolvedValue({ ok: false, message: "Villavicencio, Meta esta dos veces." });
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 1"), { target: { value: "9.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));
    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Villavicencio, Meta esta dos veces."));
  });

  it("las condiciones de una zona guardada se ven abiertas, y se editan y guardan con la tabla", async () => {
    const zona: ShippingRate = {
      id: "z1", municipality: "Villavicencio", department: "Meta", amountCents: null, weightOperator: "ANY",
      weightGrams: 0, freeFromCents: 5_000_000, zone: "Fuera del perimetro urbano", zoneCriteria: "Fuera del perimetro",
      surchargeCents: 1_500_000, deliveryTime: null, cardOnDelivery: true, qrOnDelivery: true, active: true,
    };
    guardar.mockResolvedValue({ ok: true, tarifas: [zona] });
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={[zona]} puedeEditar />);
    expect(screen.getByLabelText("Zona de la fila 1")).toHaveProperty("value", "Fuera del perimetro urbano");
    expect(screen.getByLabelText("Adicional de la zona de la fila 1")).toHaveProperty("value", "15.000");
    expect(screen.getByLabelText("Valor del envio de la fila 1")).toHaveProperty("placeholder", "Por definir");
    fireEvent.change(screen.getByLabelText("Tiempo de entrega de la fila 1"), { target: { value: "Dos dias" } });
    fireEvent.click(screen.getByLabelText("QR contra entrega, fila 1"));
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1));
    expect(guardar).toHaveBeenCalledWith(NEGOCIO, [
      {
        municipality: "Villavicencio", department: "Meta", amountCents: null, weightOperator: "ANY", weightGrams: 0,
        freeFromCents: 5_000_000, zone: "Fuera del perimetro urbano", zoneCriteria: "Fuera del perimetro",
        surchargeCents: 1_500_000, deliveryTime: "Dos dias", cardOnDelivery: true,
      },
    ]);
  });

  it("agregar otra zona copia el municipio y abre sus condiciones; mezclar con una tarifa sin zona no se guarda", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar />);
    expect(screen.queryByLabelText("Zona de la fila 1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Agregar otra zona para la fila 1" }));
    expect(screen.getByLabelText("Municipio de la fila 2")).toHaveProperty("value", "Villavicencio");
    fireEvent.change(screen.getByLabelText("Zona de la fila 2"), { target: { value: "Fuera del perimetro urbano" } });
    fireEvent.change(screen.getByLabelText("Valor del envio de la fila 2"), { target: { value: "15.000" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar tarifas" }));
    expect(guardar).not.toHaveBeenCalled();
    expect(screen.getByText(/tarifas sin zona y tarifas por zona/)).toBeTruthy();
  });

  it("sin permiso se ve pero no se edita", () => {
    render(<EnviosAdmin businessId={NEGOCIO} tarifas={TARIFAS} puedeEditar={false} />);
    expect(screen.getByText("Solo lectura")).toBeTruthy();
    expect(screen.getByLabelText("Municipio de la fila 1")).toHaveProperty("disabled", true);
    expect(screen.queryByRole("button", { name: "Guardar tarifas" })).toBeNull();
  });
});
