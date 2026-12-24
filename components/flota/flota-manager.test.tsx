import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AvisoDeFlota, DocumentoDeFlota, Vehiculo } from "@/types";

const guardar = vi.fn();
const listar = vi.fn();
const agregar = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/flota", () => ({
  saveFichaAction: (...a: unknown[]) => guardar(...a),
  getDocumentosAction: (...a: unknown[]) => listar(...a),
  addDocumentoAction: (...a: unknown[]) => agregar(...a),
  deleteDocumentoAction: (...a: unknown[]) => quitar(...a),
  getArchivoAction: vi.fn(),
}));

const { FlotaManager } = await import("./flota-manager");

const vehiculo = (id: string, placa: string, extra: Partial<Vehiculo> = {}): Vehiculo => ({
  id, placa, numeroInterno: null, marca: "Renault", linea: null, modelo: 2022, clase: null, color: null, combustible: null,
  pasajeros: 16, numeroMotor: null, numeroChasis: null, propiedad: "PROPIO", propietario: null, propietarioDocumento: null,
  kilometraje: 10, estado: "DISPONIBLE", notas: null, ...extra,
});
const SOAT: DocumentoDeFlota = {
  id: "d1", tipo: "SOAT", etiqueta: "SOAT", numero: null, entidad: null, expedido: null, vence: "2027-01-10",
  archivoNombre: null, conArchivo: false,
};
const AVISO: AvisoDeFlota = {
  dueno: "VEHICULO", duenoId: "1", duenoNombre: "ABC123", tipo: "SOAT", documento: "SOAT", vence: null, dias: null, estado: "FALTA",
};

function pintar(props: Partial<Parameters<typeof FlotaManager>[0]> = {}) {
  render(
    <FlotaManager
      businessId="b1"
      lista={{ dueno: "VEHICULO", fichas: [vehiculo("1", "ABC123"), vehiculo("2", "DEF456", { estado: "RETIRADO" })] }}
      avisos={[AVISO]}
      puedeCrear
      puedeEditar
      {...props}
    />,
  );
}

beforeEach(() => {
  // jsdom no trae showModal.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  listar.mockResolvedValue({ ok: true, datos: [SOAT] });
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("FlotaManager", () => {
  it("muestra lo pendiente de cada uno y esconde los retirados hasta que se piden o se buscan", () => {
    pintar();
    expect(screen.getByText("SOAT: falta")).toBeTruthy();
    expect(screen.queryByText("DEF456")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "def" } });
    expect(screen.getByText("DEF456")).toBeTruthy();
    expect(screen.queryByText("ABC123")).toBeNull();
  });

  it("sin permiso de crear ni de editar, solo consulta", async () => {
    pintar({ puedeCrear: false, puedeEditar: false, abrirId: "1" });
    expect(screen.queryByText("Nuevo vehículo")).toBeNull();
    expect(screen.queryByLabelText("Editar ABC123")).toBeNull();
    await screen.findByText(/Vence 10/);
    expect(screen.queryByText("Agregar documento")).toBeNull();
    expect(screen.queryByLabelText("Quitar SOAT")).toBeNull();
  });

  it("al editar manda la ficha completa, con los numeros como numeros y lo vacio como null", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { id: "1" } });
    pintar();
    fireEvent.click(screen.getByLabelText("Editar ABC123"));
    fireEvent.change(screen.getByLabelText("Kilometraje *"), { target: { value: "500" } });
    fireEvent.submit(document.getElementById("flota-ficha")!);
    await waitFor(() => expect(guardar).toHaveBeenCalled());
    // Sin el id, que va en la ruta.
    const cuerpo: Partial<Vehiculo> = vehiculo("1", "ABC123", { kilometraje: 500 });
    delete cuerpo.id;
    expect(guardar).toHaveBeenCalledWith("b1", "VEHICULO", "1", cuerpo);
  });

  it("si el backend la rechaza, se ve por que y el formulario sigue abierto", async () => {
    guardar.mockResolvedValue({ ok: false, message: "Ya hay un vehiculo con la placa ABC123." });
    pintar();
    fireEvent.click(screen.getByText("Nuevo vehículo"));
    fireEvent.submit(document.getElementById("flota-ficha")!);
    expect(await screen.findByText("Ya hay un vehiculo con la placa ABC123.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("agrega un documento sin salir, y quitar pide confirmar", async () => {
    agregar.mockResolvedValue({ ok: true, datos: { ...SOAT, id: "d2", vence: "2028-01-10" } });
    quitar.mockResolvedValue({ ok: true, datos: undefined });
    pintar({ abrirId: "1" });
    await screen.findByText(/Vence 10/);

    fireEvent.click(screen.getByText("Agregar documento"));
    expect((screen.getByLabelText("Vence *") as HTMLInputElement).required).toBe(true);
    fireEvent.submit(screen.getByRole("form", { name: "Nuevo documento" }));
    expect(await screen.findByText("Anterior")).toBeTruthy();

    const viejo = screen.getByText("Anterior").closest("li")!;
    fireEvent.click(within(viejo).getByLabelText("Quitar SOAT"));
    expect(quitar).not.toHaveBeenCalled();
    fireEvent.click(within(viejo).getByText("Quitar"));
    await waitFor(() => expect(quitar).toHaveBeenCalledWith("b1", "VEHICULO", "d1"));
    await waitFor(() => expect(screen.queryByText("Anterior")).toBeNull());
  });
});
