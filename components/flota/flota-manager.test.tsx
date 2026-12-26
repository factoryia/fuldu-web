import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AvisoDeFlota, DocumentoDeFlota, Vehiculo } from "@/types";

const guardar = vi.fn();
const corregir = vi.fn();
const asignar = vi.fn();
const ir = vi.fn();
const agregar = vi.fn();
const quitar = vi.fn();
vi.mock("@/lib/actions/flota", () => ({
  saveFichaAction: (...a: unknown[]) => guardar(...a),
  updateDocumentoAction: (...a: unknown[]) => corregir(...a),
  asignarAction: (...a: unknown[]) => asignar(...a),
  terminarAsignacionAction: vi.fn(),
  addDocumentoAction: (...a: unknown[]) => agregar(...a),
  deleteDocumentoAction: (...a: unknown[]) => quitar(...a),
  getArchivoAction: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: ir }) }));

const { FlotaManager } = await import("./flota-manager");
const { PerfilDeFlota } = await import("./perfil");

const vehiculo = (id: string, placa: string, extra: Partial<Vehiculo> = {}): Vehiculo => ({
  id, placa, numeroInterno: "7", marca: "Renault", linea: "Master", modelo: 2022, clase: null, color: null, combustible: null,
  pasajeros: 16, numeroMotor: null, numeroChasis: null, propiedad: "PROPIO", propietario: null, propietarioDocumento: null,
  kilometraje: 10, estado: "DISPONIBLE", notas: null, version: null, servicio: null, uso: "EMPRESA", numeroSerie: null, cilindraje: null,
  carroceria: null, ejes: null, pesoBruto: null, capacidadCarga: null, licenciaTransito: null, licenciaTransitoFecha: null, fechaMatricula: null,
  organismoTransito: null, empresaAfiliada: null, empresaAfiliadaNit: null, ...extra,
});
const SOAT: DocumentoDeFlota = {
  duenoId: "1", cobertura: null, notas: null, categoriasLicencia: [], categoria: null, id: "d1", tipo: "SOAT", etiqueta: "SOAT", numero: null, entidad: null, expedido: null, vence: "2027-01-10",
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
      documentos={[]}
      hoy="2026-12-26"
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
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function pintarPerfil(props: Partial<Parameters<typeof PerfilDeFlota>[0]> = {}) {
  render(
    <PerfilDeFlota
      businessId="b1"
      ficha={{ dueno: "VEHICULO", datos: vehiculo("1", "ABC123"), mantenimientos: [], avisosDeMantenimiento: [], equipos: [] }}
      catalogo={[]}
      documentos={[SOAT, { ...SOAT, id: "d2", vence: "2028-01-10" }]}
      fotos={[]}
      asignaciones={[]}
      asignables={[
        { id: "c1", nombre: "Ana Prueba", detalle: "CC 1", activo: true },
        { id: "c2", nombre: "Luis Inactivo", detalle: "CC 2", activo: false },
      ]}
      hoy="2026-12-26"
      puedeEditar
      puedeAsignar
      {...props}
    />,
  );
}

const enviar = () => fireEvent.submit(document.getElementById("flota-ficha")!);
const escribir = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("FlotaManager", () => {
  it("cuenta la flota, muestra lo que falta y esconde los retirados hasta que se piden o se buscan", () => {
    pintar({ avisos: [AVISO, { ...AVISO, tipo: "TARJETA_OPERACION", documento: "Tarjeta de operación" }] });
    expect(screen.getByText("Total").nextSibling?.textContent).toBe("1");
    // El SOAT tiene su columna; lo demas sale bajo la placa.
    expect(screen.queryByText("SOAT: falta")).toBeNull();
    expect(screen.getByText("Tarjeta de operación: falta")).toBeTruthy();
    expect(screen.getByText("ABC123").closest("a")?.getAttribute("href")).toBe("/flota/vehiculos/1");
    expect(screen.queryByText("DEF456")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "def" } });
    expect(screen.getByText("DEF456")).toBeTruthy();
    expect(screen.queryByText("ABC123")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Estado"), { target: { value: "RETIRADO" } });
    expect(screen.getByText("DEF456")).toBeTruthy();
  });

  it("sin permiso de crear ni de editar, solo consulta", () => {
    pintar({ puedeCrear: false, puedeEditar: false });
    expect(screen.queryByText("Agregar vehículo")).toBeNull();
    expect(screen.queryByLabelText("Editar ABC123")).toBeNull();
  });

  it("al editar manda la ficha completa, con los numeros como numeros y lo vacio como null", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { id: "1" } });
    pintar();
    fireEvent.click(screen.getByLabelText("Editar ABC123"));
    escribir("Kilometraje *", "500");
    enviar();
    await waitFor(() => expect(guardar).toHaveBeenCalled());
    // Sin el id, que va en la ruta.
    const cuerpo: Partial<Vehiculo> = vehiculo("1", "ABC123", { kilometraje: 500 });
    delete cuerpo.id;
    expect(guardar).toHaveBeenCalledWith("b1", "VEHICULO", "1", cuerpo);
    expect(ir).not.toHaveBeenCalled();
  });

  it("lo que falta en otra pestana la abre, y el afiliado pide su empresa", async () => {
    guardar.mockResolvedValue({ ok: true, datos: { id: "9" } });
    pintar();
    fireEvent.click(screen.getByText("Agregar vehículo"));
    escribir("Placa *", "XYZ987");
    escribir("N° Móvil *", "12");
    escribir("Marca *", "Toyota");
    escribir("Modelo *", "Hiace");
    expect(screen.queryByLabelText("Empresa afiliada *")).toBeNull();
    escribir("Tipo de propiedad", "AFILIADO");
    enviar();
    expect(guardar).not.toHaveBeenCalled();
    expect(screen.getByRole("tab", { name: "Legales" }).getAttribute("aria-selected")).toBe("true");
    escribir("Empresa afiliada *", "Convenio");
    escribir("NIT de la empresa *", "900.1-7");
    enviar();
    await waitFor(() => expect(ir).toHaveBeenCalledWith("/flota/vehiculos/9"));
    expect(guardar.mock.calls[0][3]).toMatchObject({ placa: "XYZ987", empresaAfiliada: "Convenio", combustible: "Gasolina", ejes: null });
  });

  it("si el backend la rechaza, se ve por que y el formulario sigue abierto", async () => {
    guardar.mockResolvedValue({ ok: false, message: "Ya hay un vehiculo con la placa ABC123." });
    pintar();
    fireEvent.click(screen.getByLabelText("Editar ABC123"));
    enviar();
    expect(await screen.findByText("Ya hay un vehiculo con la placa ABC123.")).toBeTruthy();
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});

describe("PerfilDeFlota", () => {
  it("sin permisos no ofrece cambiar nada, y sin ver conductores no dice quien lo maneja", () => {
    pintarPerfil({ puedeEditar: false, puedeAsignar: false, asignaciones: null });
    for (const t of ["Editar datos", "Agregar documento", "Asignar", "Subir", "Conductor asignado"]) expect(screen.queryByText(t)).toBeNull();
    expect(screen.queryByLabelText("Quitar SOAT")).toBeNull();
  });

  it("el anterior queda marcado, y quitar pide confirmar", async () => {
    quitar.mockResolvedValue({ ok: true, datos: undefined });
    pintarPerfil();
    const viejo = screen.getByText("Anterior").closest("li")!;
    fireEvent.click(within(viejo).getByLabelText("Quitar SOAT"));
    expect(quitar).not.toHaveBeenCalled();
    fireEvent.click(within(viejo).getByText("Quitar"));
    await waitFor(() => expect(quitar).toHaveBeenCalledWith("b1", "VEHICULO", "d1"));
  });

  it("agrega un documento con archivo y corrige los datos de otro", async () => {
    agregar.mockResolvedValue({ ok: true, datos: SOAT });
    corregir.mockResolvedValue({ ok: true, datos: SOAT });
    pintarPerfil({ documentos: [{ ...SOAT, tipo: "POLIZA_CONTRACTUAL", etiqueta: "Póliza contractual", cobertura: 100 }] });
    fireEvent.click(screen.getByText("Agregar documento"));
    expect((screen.getByLabelText("Fecha de vencimiento *") as HTMLInputElement).required).toBe(true);
    expect(screen.getByLabelText("Archivo")).toBeTruthy();
    fireEvent.submit(screen.getByRole("form", { name: "Documento" }));
    await waitFor(() => expect(agregar).toHaveBeenCalled());
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    fireEvent.click(screen.getByLabelText("Editar Póliza contractual"));
    escribir("Monto de cobertura ($)", "250");
    fireEvent.submit(screen.getByRole("form", { name: "Documento" }));
    await waitFor(() =>
      expect(corregir).toHaveBeenCalledWith("b1", "VEHICULO", "d1", {
        tipo: "POLIZA_CONTRACTUAL", nombre: null, numero: null, entidad: null, expedido: null, vence: "2027-01-10", cobertura: 250,
        notas: null, categoriasLicencia: [], categoria: null,
      }),
    );
  });

  it("asigna solo a conductores activos, desde hoy si no se dice otra cosa", async () => {
    asignar.mockResolvedValue({ ok: true, datos: undefined });
    pintarPerfil();
    fireEvent.click(screen.getByText("Asignar"));
    expect(screen.queryByText(/Luis Inactivo/)).toBeNull();
    escribir("Conductor", "c1");
    fireEvent.submit(screen.getByRole("form", { name: "Asignar" }));
    await waitFor(() => expect(asignar).toHaveBeenCalledWith("b1", { vehiculoId: "1", conductorId: "c1", desde: "2026-12-26", notas: null }));
  });
});
