import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AsignacionMensual, OpcionesDeServicio, PuntoDeRevision, Servicio } from "@/types";

const guardar = vi.fn();
const revisar = vi.fn();
const cancelar = vi.fn();
const guardarMensual = vi.fn();
const revisarMensual = vi.fn();
const regenerar = vi.fn();
const quitar = vi.fn();
const iniciar = vi.fn();
const finalizar = vi.fn();
const preguntar = vi.fn();
vi.mock("@/lib/actions/programacion", () => ({
  saveServicioAction: (...a: unknown[]) => guardar(...a),
  revisarServicioAction: (...a: unknown[]) => revisar(...a),
  cancelarServicioAction: (...a: unknown[]) => cancelar(...a),
  saveMensualAction: (...a: unknown[]) => guardarMensual(...a),
  revisarMensualAction: (...a: unknown[]) => revisarMensual(...a),
  regenerarMensualAction: (...a: unknown[]) => regenerar(...a),
  deleteMensualAction: (...a: unknown[]) => quitar(...a),
  iniciarServicioAction: (...a: unknown[]) => iniciar(...a),
  finalizarServicioAction: (...a: unknown[]) => finalizar(...a),
}));
vi.mock("@/lib/confirmar", () => ({ confirmar: (...a: unknown[]) => preguntar(...a) }));
vi.mock("@/components/flota/firma", () => ({
  Firma: ({ onFirma }: { onFirma: (b: Blob) => void }) => (
    <button type="button" onClick={() => onFirma(new Blob(["png"], { type: "image/png" }))}>
      Firmar
    </button>
  ),
}));

const { ProgramacionDeFlota } = await import("./programacion");
const { MensualesDeFlota } = await import("./mensuales");
const { MisServicios } = await import("./mis-servicios");
const { ServicioDetalle } = await import("./servicio-detalle");
const { rangoDeServicios } = await import("@/lib/programacion");

const HOY = "2026-12-24";
const contrato = (id: string, vehiculos: string[] = []): OpcionesDeServicio["contratos"][number] => ({
  id, vehiculos, numero: `000${id}`, tipo: "ESCOLAR", cliente: "Colegio Uno", clienteDocumento: "900", origen: "Neiva", destino: "Rivera", ruta: "Por la 45",
  desde: "2026-02-01", hasta: null, horario: null,
});
const OPCIONES: OpcionesDeServicio = {
  contratos: [contrato("1", ["v2"]), contrato("2")],
  vehiculos: [{ id: "v1", placa: "ABC123", numeroInterno: null, nombre: "Renault" }, { id: "v2", placa: "DEF456", numeroInterno: null, nombre: "Renault" }],
  conductores: [{ id: "c1", nombre: "Ana", documento: "1" }, { id: "c2", nombre: "Luis", documento: "2" }],
};
const MENSUAL: AsignacionMensual = {
  id: "m1", contratoId: "1", vehiculoId: "v2", conductorId: "c1", mes: "2026-12-01", dias: [1, 3], horaSalida: "06:00:00", horaFin: null, sinFestivos: true, notas: null,
};
const servicio = (id: string, extra: Partial<Servicio> = {}): Servicio => ({
  id, numero: `SRV-${id}`, estado: "ASIGNADO", contratoId: "1", contrato: "0001", cliente: "Colegio Uno", contacto: "Rosa", contactoTelefono: "3001234567",
  fecha: HOY, horaSalida: "07:00:00", horaFin: "08:00:00", origen: "Neiva", origenDireccion: null, destino: "Rivera", destinoDireccion: null, ruta: null,
  pasajeros: null, pasajerosDescripcion: null, observaciones: null, vehiculo: OPCIONES.vehiculos[0], conductor: OPCIONES.conductores[0], mensualId: null,
  preoperacional: null, inicio: null, cierre: null, ...extra,
});
const PREOPERACIONAL = { id: "p1", fecha: HOY, resultado: "APTO" as const, kilometraje: 41_000 };
const TODO = { crear: true, editar: true };
const elegir = (label: string, valor: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: valor } });
const boton = (name: string) => screen.getByRole("button", { name }) as HTMLButtonElement;
const punto = (mensaje: string, bloquea: boolean): PuntoDeRevision => ({ mensaje, bloquea, cumple: false });

function programacion(servicios: Servicio[] = [], mensuales: AsignacionMensual[] = [], puede = TODO) {
  render(
    <ProgramacionDeFlota businessId="b" servicios={servicios} opciones={OPCIONES} mensuales={mensuales} desde={HOY} hasta="2026-12-31" hoy={HOY} puede={puede} />,
  );
}
function detalle(s: Servicio, extra: { puedeMover?: boolean; puedeRepetir?: boolean } = {}) {
  render(<ServicioDetalle businessId="b" servicio={s} hoy={HOY} puedeMover puedeRepetir={false} verPreoperacional={false} {...extra} />);
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  for (const f of [guardar, cancelar, iniciar, finalizar]) f.mockResolvedValue({ ok: true });
  for (const f of [revisar, revisarMensual]) f.mockResolvedValue({ ok: true, datos: [] });
  for (const f of [guardarMensual, regenerar, quitar]) f.mockResolvedValue({ ok: true, datos: { servicios: 3 } });
  preguntar.mockResolvedValue(true);
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Programación", () => {
  it("agrupa por día, cuenta lo de hoy y filtra por estado y contrato", () => {
    programacion([
      servicio("1"),
      servicio("2", { estado: "PLANIFICADO", vehiculo: null, conductor: null }),
      servicio("3", { estado: "CANCELADO" }),
      servicio("4", { fecha: "2026-12-28", contratoId: "9", contrato: "VIEJO" }),
    ]);
    expect(screen.getByText("Hoy", { selector: "dt" }).nextSibling?.textContent).toBe("2");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(2);
    expect(screen.getByText("Sin vehículo")).toBeTruthy();
    // El cancelado ya no se toca.
    expect(screen.queryByRole("button", { name: "Editar SRV-3" })).toBeNull();
    elegir("Estado", "ASIGNADO");
    elegir("Contrato", "9");
    expect(screen.getAllByRole("link").map((l) => l.textContent)).toEqual(["SRV-4"]);
  });

  it("sin permiso solo se mira; cancelar pregunta antes", async () => {
    programacion([servicio("1")], [], { crear: false, editar: false });
    expect(screen.queryByRole("button", { name: /Editar|Cancelar|Planificar/ })).toBeNull();
    cleanup();

    preguntar.mockResolvedValueOnce(false);
    programacion([servicio("1")]);
    fireEvent.click(boton("Cancelar SRV-1"));
    await waitFor(() => expect(preguntar).toHaveBeenCalled());
    expect(cancelar).not.toHaveBeenCalled();
    fireEvent.click(boton("Cancelar SRV-1"));
    await waitFor(() => expect(cancelar).toHaveBeenCalledWith("b", "1"));
  });

  it("el contrato trae su ruta, y su asignación del mes el vehículo y el conductor", async () => {
    programacion([], [MENSUAL]);
    fireEvent.click(screen.getAllByRole("button", { name: "Planificar servicio" })[0]);
    elegir("Contrato *", "1");
    expect((screen.getByLabelText("Ciudad de origen *") as HTMLInputElement).value).toBe("Neiva");
    expect((screen.getByLabelText("Vehículo") as HTMLSelectElement).value).toBe("v2");
    expect(within(screen.getByRole("group", { name: "Vehículos del contrato" })).getAllByRole("option")).toHaveLength(1);
    elegir("Hora de salida *", "07:00");
    elegir("Cantidad", "12");
    fireEvent.submit(screen.getByRole("form", { name: "Servicio" }));
    await waitFor(() =>
      expect(guardar).toHaveBeenCalledWith("b", null, {
        contratoId: "1", fecha: HOY, horaSalida: "07:00", horaFin: null, origen: "Neiva", origenDireccion: null, destino: "Rivera", destinoDireccion: null,
        ruta: "Por la 45", pasajeros: 12, pasajerosDescripcion: null, observaciones: null, vehiculoId: "v2", conductorId: "c1", acepta: false,
      }),
    );
  });

  it("lo que bloquea no se puede guardar; lo que advierte pide confirmarlo, y otro cambio lo vuelve a pedir", async () => {
    revisar.mockResolvedValueOnce({ ok: true, datos: [punto("Sin GPS", true)] });
    revisar.mockResolvedValue({ ok: true, datos: [punto("Sin tag", false)] });
    programacion([servicio("1")]);
    fireEvent.click(boton("Editar SRV-1"));
    elegir("Vehículo", "v2");
    await screen.findByText("Sin GPS");
    expect(boton("Guardar cambios").disabled).toBe(true);
    expect(screen.queryByRole("checkbox")).toBeNull();

    elegir("Conductor", "c2");
    await screen.findByText("Sin tag");
    expect(boton("Guardar cambios").disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(boton("Guardar cambios").disabled).toBe(false);
    elegir("Hora de fin", "09:00");
    await screen.findByText("Sin tag");
    expect(boton("Guardar cambios").disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.submit(screen.getByRole("form", { name: "Servicio" }));
    await waitFor(() => expect(guardar.mock.calls[0][2]).toMatchObject({ vehiculoId: "v2", conductorId: "c2", horaFin: "09:00", acepta: true }));
  });

  it("corregir solo una nota no obliga a aceptar nada", async () => {
    revisar.mockResolvedValue({ ok: true, datos: [punto("Sin GPS", true)] });
    programacion([servicio("1")]);
    fireEvent.click(boton("Editar SRV-1"));
    await screen.findByText("Sin GPS");
    expect(boton("Guardar cambios").disabled).toBe(false);
  });

  it("las fechas de la dirección se quedan dentro de lo que se puede pedir", () => {
    expect(rangoDeServicios({}, HOY)).toEqual({ desde: HOY, hasta: "2026-12-31" });
    expect(rangoDeServicios({ desde: "2026-01-01", hasta: "2030-01-01" }, HOY)).toEqual({ desde: "2026-01-01", hasta: "2026-04-03" });
    expect(rangoDeServicios({ desde: "2026-01-01", hasta: "2025-01-01" }, HOY).hasta).toBe("2026-01-01");
    expect(rangoDeServicios({ desde: "2026-99-99" }, HOY).desde).toBe(HOY);
  });
});

describe("Asignación mensual", () => {
  const abrir = () => render(<MensualesDeFlota businessId="b" asignaciones={[MENSUAL]} opciones={OPCIONES} hoy={HOY} puede={TODO} />);

  it("se ve por mes, se regenera y se quita", async () => {
    abrir();
    expect(screen.getByText("L X")).toBeTruthy();
    fireEvent.click(boton("Generar servicios de DEF456 en 0001"));
    await waitFor(() => expect(regenerar).toHaveBeenCalledWith("b", "m1"));
    await waitFor(() => expect(boton("Quitar DEF456 en 0001").disabled).toBe(false));
    fireEvent.click(boton("Quitar DEF456 en 0001"));
    await waitFor(() => expect(quitar).toHaveBeenCalledWith("b", "m1"));
    fireEvent.click(boton("Mes siguiente"));
    expect(screen.getByText("enero de 2027")).toBeTruthy();
    expect(screen.getByText("No hay asignaciones en este mes.")).toBeTruthy();
    fireEvent.click(boton("Mes actual"));
    expect(screen.getByText("L X")).toBeTruthy();
  });

  it("una nueva va de lunes a viernes, a las 8 y sin festivos, si no se dice otra cosa", async () => {
    abrir();
    fireEvent.click(boton("Mes siguiente"));
    fireEvent.click(boton("Asignar por el mes"));
    const form = screen.getByRole("form", { name: "Asignación mensual" });
    fireEvent.change(within(form).getByLabelText("Contrato *"), { target: { value: "2" } });
    elegir("Vehículo *", "v1");
    fireEvent.click(boton("Viernes"));
    fireEvent.click(boton("Sábado"));
    fireEvent.submit(form);
    await waitFor(() =>
      expect(guardarMensual).toHaveBeenCalledWith("b", null, {
        contratoId: "2", vehiculoId: "v1", conductorId: null, mes: "2027-01-01", dias: [1, 2, 3, 4, 6], horaSalida: "08:00", horaFin: null, sinFestivos: true,
        notas: null, acepta: false,
      }),
    );
  });
});

describe("El viaje del conductor", () => {
  it("la agenda separa lo de hoy, y no pierde uno de ayer sin cerrar", () => {
    render(
      <MisServicios
        hoy={HOY}
        agenda={{
          conductor: "Ana",
          servicios: [
            servicio("1", { fecha: "2026-12-23", estado: "EN_CURSO" }),
            servicio("2", { fecha: "2026-12-23", estado: "COMPLETADO" }),
            servicio("3"),
            servicio("4", { fecha: "2026-12-25" }),
            servicio("5", { fecha: "2026-12-29" }),
          ],
        }}
      />,
    );
    const de = (grupo: string) => within(screen.getByRole("region", { name: grupo })).getAllByRole("link").map((l) => l.getAttribute("href"));
    expect(de("Pendientes de antes")).toEqual(["/flota/servicios/1"]);
    expect(de("Hoy")).toEqual(["/flota/servicios/3"]);
    expect(de("Mañana")).toEqual(["/flota/servicios/4"]);
    expect(de("Próximos")).toEqual(["/flota/servicios/5"]);
  });

  it("sin ficha de conductor dice qué falta", () => {
    render(<MisServicios hoy={HOY} agenda={{ conductor: null, servicios: [] }} />);
    expect(screen.getByText("Tu cuenta no está en la lista de conductores")).toBeTruthy();
  });

  it("cada momento tiene su botón, y no apto no lo tiene", () => {
    const hay = (rol: "button" | "link", name: string) => screen.queryByRole(rol, { name }) != null;
    detalle(servicio("1", { fecha: "2026-12-25" }));
    expect(hay("link", "Hacer preoperacional")).toBe(false);
    cleanup();
    detalle(servicio("1"));
    expect(hay("link", "Hacer preoperacional")).toBe(true);
    cleanup();
    const noApto = servicio("1", { preoperacional: { ...PREOPERACIONAL, resultado: "NO_APTO" } });
    detalle(noApto);
    expect(screen.getByText("Vehículo no apto")).toBeTruthy();
    expect(hay("button", "Iniciar servicio") || hay("link", "Hacer otro preoperacional")).toBe(false);
    cleanup();
    detalle(noApto, { puedeRepetir: true });
    expect(hay("link", "Hacer otro preoperacional")).toBe(true);
    cleanup();
    detalle(servicio("1", { preoperacional: PREOPERACIONAL }), { puedeMover: false });
    expect(hay("button", "Iniciar servicio")).toBe(false);
  });

  it("inicia con el kilometraje del preoperacional", async () => {
    detalle(servicio("1", { preoperacional: PREOPERACIONAL }));
    fireEvent.click(boton("Iniciar servicio"));
    elegir("Tipo de combustible *", "DIESEL");
    fireEvent.submit(screen.getByRole("form", { name: "Iniciar servicio" }));
    await waitFor(() => expect(iniciar).toHaveBeenCalledWith("b", "1", { kilometraje: 41_000, combustible: "DIESEL", notas: null }));
  });

  it("no se finaliza sin la firma de quien recibe", async () => {
    detalle(servicio("1", { estado: "EN_CURSO", inicio: { cuando: "2026-12-24T12:00:00Z", kilometraje: 41_000, combustible: "DIESEL", notas: null } }));
    fireEvent.click(boton("Finalizar servicio"));
    elegir("Kilometraje final *", "41100");
    elegir("Nombre de quien recibe *", "Rosa");
    elegir("Documento de quien recibe *", "555");
    const form = screen.getByRole("form", { name: "Finalizar servicio" });
    fireEvent.submit(form);
    expect(screen.getByText("Falta la firma de quien recibe.")).toBeTruthy();
    fireEvent.click(boton("Firmar"));
    fireEvent.submit(form);
    await waitFor(() => expect(finalizar).toHaveBeenCalled());
    expect(finalizar.mock.calls[0][2]).toEqual({
      kilometraje: 41_100, galones: null, origen: "Neiva", origenDetalle: null, destino: "Rivera", destinoDetalle: null, recibe: "Rosa", recibeDocumento: "555", notas: null,
    });
    expect(finalizar.mock.calls[0][3]).toBeInstanceOf(Blob);
  });
});
