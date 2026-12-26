import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { ClienteDeTransporte, Contrato, ElementoDeCatalogo, RequisitoDeServicio, Vehiculo } from "@/types";

const guardarCliente = vi.fn();
const guardarContrato = vi.fn();
const guardarRequisito = vi.fn();
const quitarRequisito = vi.fn();
const cambiarVehiculo = vi.fn();
const faltas = vi.fn();
const preguntar = vi.fn();
vi.mock("@/lib/actions/flota", () => ({
  saveClienteDeTransporteAction: (...a: unknown[]) => guardarCliente(...a),
  saveContratoAction: (...a: unknown[]) => guardarContrato(...a),
  saveRequisitoAction: (...a: unknown[]) => guardarRequisito(...a),
  deleteRequisitoAction: (...a: unknown[]) => quitarRequisito(...a),
  cambiarVehiculoDeContratoAction: (...a: unknown[]) => cambiarVehiculo(...a),
  getFaltasAction: (...a: unknown[]) => faltas(...a),
}));
vi.mock("@/lib/confirmar", () => ({ confirmar: (...a: unknown[]) => preguntar(...a) }));

const { ClientesDeFlota } = await import("./clientes");
const { ContratosDeFlota } = await import("./contratos");
const { RequisitosDeFlota } = await import("./requisitos");

const cliente = (id: string, nombre: string, activo = true): ClienteDeTransporte => ({
  id, nombre, activo, tipoDocumento: "NIT", documento: `900.123.45${id}-0`, persona: "JURIDICA", ciudad: "Neiva", direccion: null, telefono: null,
  correo: null, contacto: null, contactoTelefono: null, notas: null,
});
const COLEGIO = cliente("1", "Colegio Uno");
const VIEJO = cliente("2", "Empresa Vieja", false);
const contrato = (id: string, extra: Partial<Contrato> = {}): Contrato => ({
  id, numero: `000${id}`, clienteId: "1", tipo: "ESCOLAR", origen: "Neiva", destino: "Rivera", ruta: null, desde: "2026-02-01", hasta: null,
  horario: null, descripcion: null, observaciones: null, estado: "ACTIVO", vehiculos: [], ...extra,
});
const vehiculo = (id: string, placa: string, estado: Vehiculo["estado"] = "DISPONIBLE") =>
  ({ id, placa, marca: "Renault", linea: "Master", modelo: 2022, estado }) as Vehiculo;
const TODO = { crear: true, editar: true };
const elegir = (label: string, valor: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: valor } });

beforeEach(() => {
  // jsdom no trae showModal.
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  for (const f of [guardarCliente, guardarContrato, guardarRequisito, quitarRequisito, cambiarVehiculo]) f.mockResolvedValue({ ok: true });
  faltas.mockResolvedValue({ ok: true, datos: [] });
  preguntar.mockResolvedValue(true);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Clientes de transporte", () => {
  it("busca por el NIT sin puntos y filtra por estado", () => {
    render(<ClientesDeFlota businessId="b" clientes={[COLEGIO, VIEJO]} puede={TODO} />);
    elegir("Buscar", "9001234520");
    expect(screen.getByText("Empresa Vieja")).toBeTruthy();
    expect(screen.queryByText("Colegio Uno")).toBeNull();
    elegir("Estado", "ACTIVO");
    expect(screen.getByText("Nada coincide con la búsqueda.")).toBeTruthy();
  });

  it("crea uno: la persona sigue al documento y lo vacio va como nada", async () => {
    render(<ClientesDeFlota businessId="b" clientes={[]} puede={TODO} />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar cliente" }));
    elegir("Tipo de documento *", "CEDULA");
    elegir("Número de documento *", "123456");
    elegir("Razón social o nombre *", "Ana");
    fireEvent.submit(screen.getByRole("form", { name: "Cliente" }));
    await waitFor(() =>
      expect(guardarCliente).toHaveBeenCalledWith("b", null, {
        tipoDocumento: "CEDULA", documento: "123456", nombre: "Ana", persona: "NATURAL", ciudad: null, direccion: null, telefono: null,
        correo: null, contacto: null, contactoTelefono: null, notas: null, activo: true,
      }),
    );
  });

  it("desactivar pregunta; activar no", async () => {
    render(<ClientesDeFlota businessId="b" clientes={[COLEGIO, VIEJO]} puede={TODO} />);
    preguntar.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: "Desactivar Colegio Uno" }));
    await waitFor(() => expect(preguntar).toHaveBeenCalledTimes(1));
    expect(guardarCliente).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Activar Empresa Vieja" }));
    await waitFor(() => expect(guardarCliente).toHaveBeenCalledWith("b", "2", expect.objectContaining({ activo: true, nombre: "Empresa Vieja" })));
    expect(preguntar).toHaveBeenCalledTimes(1);
  });

  it("sin permiso solo se mira", () => {
    render(<ClientesDeFlota businessId="b" clientes={[COLEGIO]} puede={{ crear: false, editar: false }} />);
    expect(screen.queryByRole("button", { name: /Agregar|Editar|Desactivar/ })).toBeNull();
  });
});

describe("Contratos", () => {
  const pintar = (contratos: Contrato[], vehiculos: Vehiculo[] | null = [vehiculo("7", "ABC123"), vehiculo("8", "DEF456"), vehiculo("9", "GHI789", "RETIRADO")]) =>
    render(<ContratosDeFlota businessId="b" contratos={contratos} clientes={[COLEGIO, VIEJO]} vehiculos={vehiculos} puede={TODO} />);

  it("dice con quien es y hasta cuando, y busca por el cliente", () => {
    pintar([contrato("1"), contrato("2", { clienteId: "2", estado: "VENCIDO", hasta: "2026-06-30" })]);
    expect(screen.getByText(/Sin fin/)).toBeTruthy();
    elegir("Buscar", "vieja");
    expect(screen.queryByText("0001")).toBeNull();
    expect(within(screen.getByRole("table")).getByText("Vencido")).toBeTruthy();
  });

  it("uno nuevo solo ofrece clientes activos; el que se corrige conserva el suyo", async () => {
    pintar([contrato("2", { clienteId: "2", estado: "VENCIDO", hasta: "2026-06-30" })]);
    fireEvent.click(screen.getByRole("button", { name: "Agregar contrato" }));
    expect(within(screen.getByLabelText("Cliente o contratante *")).queryByText(/Empresa Vieja/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Editar contrato 0002" }));
    elegir("Fecha de fin", "2027-06-30");
    fireEvent.submit(screen.getByRole("form", { name: "Contrato" }));
    await waitFor(() =>
      expect(guardarContrato).toHaveBeenCalledWith("b", "2", expect.objectContaining({ clienteId: "2", hasta: "2027-06-30", estado: "ACTIVO", ruta: null })),
    );
  });

  it("sus vehiculos: que le falta a cada uno, agregar uno que no este retirado y quitar", async () => {
    faltas.mockResolvedValue({
      ok: true,
      datos: [{ vehiculoId: "7", requisito: { id: "r1", exige: "GPS", bloquea: true, mensaje: null } }],
    });
    pintar([contrato("1", { vehiculos: ["7"] })]);
    fireEvent.click(screen.getByRole("button", { name: "Vehículos del contrato 0001" }));
    expect(await screen.findByText("No cumple: GPS activo (cualquiera)")).toBeTruthy();
    expect(within(screen.getByLabelText("Vehículo para agregar")).queryByText(/GHI789|ABC123/)).toBeNull();
    elegir("Vehículo para agregar", "8");
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(cambiarVehiculo).toHaveBeenCalledWith("b", "1", "8", true));
    await waitFor(() => expect(screen.getByRole("button", { name: "Quitar ABC123" })).toHaveProperty("disabled", false));
    fireEvent.click(screen.getByRole("button", { name: "Quitar ABC123" }));
    await waitFor(() => expect(cambiarVehiculo).toHaveBeenCalledWith("b", "1", "7", false));
  });

  it("sin permiso de vehiculos solo dice cuantos son", () => {
    pintar([contrato("1", { vehiculos: ["7", "8"] })], null);
    expect(screen.queryByRole("button", { name: /Vehículos del contrato/ })).toBeNull();
  });
});

describe("Requisitos de servicio", () => {
  const requisito = (id: string, extra: Partial<RequisitoDeServicio>): RequisitoDeServicio => ({
    id, clienteId: null, contratoId: null, tipoServicio: null, exige: "GPS", elementoId: null, bloquea: true, mensaje: null, activo: true, ...extra,
  });
  const CATALOGO = [
    { id: "g1", clase: "GPS", nombre: "GPS fijo", activo: true },
    { id: "c1", clase: "CURSO", nombre: "Manejo defensivo", activo: true },
  ] as ElementoDeCatalogo[];
  const pintar = () =>
    render(
      <RequisitosDeFlota
        businessId="b"
        requisitos={[requisito("1", { clienteId: "1", exige: "GPS_ESPECIFICO", elementoId: "g1" }), requisito("2", { tipoServicio: "ESCOLAR", bloquea: false })]}
        clientes={[COLEGIO, VIEJO]}
        contratos={[contrato("1")]}
        catalogo={CATALOGO}
        puedeEditar
      />,
    );

  it("cada pestana muestra los suyos", () => {
    pintar();
    expect(screen.getByText("GPS fijo")).toBeTruthy();
    expect(screen.queryByText("Advertencia")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Por tipo de servicio" }));
    expect(screen.getByText("Escolar")).toBeTruthy();
    expect(screen.getByText("Advertencia")).toBeTruthy();
    expect(screen.queryByText("GPS fijo")).toBeNull();
  });

  it("agrega uno: solo va el alcance elegido y lo especifico sale de su lista", async () => {
    pintar();
    fireEvent.click(screen.getByRole("button", { name: "Agregar requisito" }));
    elegir("Aplica a", "CONTRATO");
    elegir("Contrato *", "1");
    elegir("Qué se exige", "CURSO_ESPECIFICO");
    expect(within(screen.getByLabelText("Curso *")).queryByText("GPS fijo")).toBeNull();
    elegir("Curso *", "c1");
    elegir("Severidad", "BLOQUEA");
    fireEvent.submit(screen.getByRole("form", { name: "Requisito" }));
    await waitFor(() =>
      expect(guardarRequisito).toHaveBeenCalledWith("b", null, {
        clienteId: null, contratoId: "1", tipoServicio: null, exige: "CURSO_ESPECIFICO", elementoId: "c1", bloquea: true, mensaje: null, activo: true,
      }),
    );
    // Queda en la pestana del que acaba de guardar.
    await waitFor(() => expect(screen.getByRole("tab", { name: "Por contrato" }).getAttribute("aria-selected")).toBe("true"));
  });

  it("no quita sin preguntar", async () => {
    pintar();
    preguntar.mockResolvedValueOnce(false);
    fireEvent.click(screen.getByRole("button", { name: /^Quitar/ }));
    await waitFor(() => expect(preguntar).toHaveBeenCalledTimes(1));
    expect(quitarRequisito).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /^Quitar/ }));
    await waitFor(() => expect(quitarRequisito).toHaveBeenCalledWith("b", "1"));
  });
});
