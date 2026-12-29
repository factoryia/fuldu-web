import { notFound } from "next/navigation";

import { ClientesDeFlota } from "@/components/flota/clientes";
import { ContratosDeFlota } from "@/components/flota/contratos";
import { FlotaManager } from "@/components/flota/flota-manager";
import { MantenimientosDeFlota } from "@/components/flota/mantenimientos";
import { ListasDeFlota } from "@/components/flota/listas";
import { MarcoDeFlota } from "@/components/flota/marco";
import { MensualesDeFlota } from "@/components/flota/mensuales";
import { MisServicios } from "@/components/flota/mis-servicios";
import { ProgramacionDeFlota } from "@/components/flota/programacion";
import { RequisitosDeFlota } from "@/components/flota/requisitos";
import { ServicioDetalle } from "@/components/flota/servicio-detalle";
import { Vencimientos } from "@/components/flota/vencimientos";
import { PerfilDeFlota } from "@/components/flota/perfil";
import { conductorAsignable, vehiculoAsignable } from "@/lib/flota";
import type { AsignacionDeFlota, AsignacionMensual, OpcionesDeServicio, Servicio, AvisoDeFlota, AvisoDeMantenimiento, ClienteDeTransporte, Conductor, Contrato, DocumentoDeFlota, ElementoDeCatalogo, EquipoDeFlota, Mantenimiento, RequisitoDeServicio, Vehiculo } from "@/types";

export const metadata = { title: "Flota (demo)" };

const vehiculo = (id: string, placa: string, extra: Partial<Vehiculo> = {}): Vehiculo => ({
  id, placa, numeroInterno: id, marca: "Renault", linea: "Master", modelo: 2022, clase: "Microbús", color: "Blanco", combustible: "Diésel",
  pasajeros: 16, numeroMotor: null, numeroChasis: null, propiedad: "PROPIO", propietario: null, propietarioDocumento: null, kilometraje: 48200,
  estado: "DISPONIBLE", notas: null, version: null, servicio: null, uso: "EMPRESA", numeroSerie: null, cilindraje: null,
  carroceria: null, ejes: null, pesoBruto: null, capacidadCarga: null, licenciaTransito: null, licenciaTransitoFecha: null, fechaMatricula: null,
  organismoTransito: null, empresaAfiliada: null, empresaAfiliadaNit: null, ...extra,
});
const conductor = (id: string, nombres: string, apellidos: string, extra: Partial<Conductor> = {}): Conductor => ({
  id, tipoDocumento: "CC", documento: `1000000${id}`, nombres, apellidos, telefono: "3000000000", correo: null, direccion: null, ciudad: "Neiva",
  fechaNacimiento: null, eps: null, arl: null, contactoEmergencia: null, telefonoEmergencia: null, fechaIngreso: null, estado: "ACTIVO", notas: null, ...extra,
});
const VEHICULOS = [vehiculo("1", "ABC123", {
  version: "Techo alto", servicio: "PUBLICO", cilindraje: 2300, carroceria: "Van", ejes: 2, pesoBruto: 3500, capacidadCarga: 1000, numeroMotor: "M9T-000000",
  numeroChasis: "93Y-000000", licenciaTransito: "10000000", licenciaTransitoFecha: "2022-03-01", fechaMatricula: "2022-02-20", organismoTransito: "Secretaría de Tránsito de Neiva",
  propiedad: "AFILIADO", propietario: "Propietario de Ejemplo", empresaAfiliada: "Convenio de Ejemplo", empresaAfiliadaNit: "900.000.000-0", notas: "Silla auxiliar atrás.",
}), vehiculo("2", "DEF456", { estado: "EN_SERVICIO", marca: "Mercedes-Benz", linea: "Sprinter" }), vehiculo("3", "GHI789", { estado: "MANTENIMIENTO" }), vehiculo("4", "JKL012", { estado: "RETIRADO" })];
const CONDUCTORES = [conductor("11", "Ana", "Ejemplo"), conductor("12", "Luis", "De Prueba"), conductor("13", "Marta", "Demo", { estado: "INACTIVO" })];
const AVISOS: AvisoDeFlota[] = [
  { dueno: "VEHICULO", duenoId: "1", duenoNombre: "ABC123", tipo: "REVISION_TECNICOMECANICA", documento: "Revisión técnico-mecánica", vence: "2026-12-20", dias: -4, estado: "VENCIDO" },
  { dueno: "VEHICULO", duenoId: "3", duenoNombre: "GHI789", tipo: "SOAT", documento: "SOAT", vence: null, dias: null, estado: "FALTA" },
  { dueno: "CONDUCTOR", duenoId: "12", duenoNombre: "Luis De Prueba", tipo: "LICENCIA_CONDUCCION", documento: "Licencia de conducción", vence: "2026-12-24", dias: 0, estado: "POR_VENCER" },
  { dueno: "VEHICULO", duenoId: "2", duenoNombre: "DEF456", tipo: "SOAT", documento: "SOAT", vence: "2027-01-10", dias: 17, estado: "POR_VENCER" },
];
const documento = (id: string, duenoId: string, tipo: DocumentoDeFlota["tipo"], etiqueta: string, vence: string | null, extra: Partial<DocumentoDeFlota> = {}): DocumentoDeFlota => ({
  id, duenoId, tipo, etiqueta, vence, numero: "000123", entidad: "Entidad de ejemplo", expedido: null, archivoNombre: null, conArchivo: true, cobertura: null, notas: null,
  categoriasLicencia: [], categoria: null, ...extra,
});
const HOY = "2026-12-24";
const DOCUMENTOS = [
  documento("d1", "1", "SOAT", "SOAT", "2027-08-10"), documento("d0", "1", "SOAT", "SOAT", "2026-08-10"),
  documento("d2", "1", "REVISION_TECNICOMECANICA", "Revisión técnico-mecánica", "2026-12-20"),
  documento("d3", "1", "POLIZA_CONTRACTUAL", "Póliza contractual", "2027-01-12", { cobertura: 500_000_000 }),
  documento("d4", "2", "SOAT", "SOAT", "2027-01-10"), documento("d5", "2", "REVISION_TECNICOMECANICA", "Revisión técnico-mecánica", "2027-06-01"),
  documento("d6", "11", "LICENCIA_CONDUCCION", "Licencia de conducción", "2028-05-01", { categoriasLicencia: ["B1", "C1"], categoria: "DOCUMENTOS_PERSONALES" }),
  documento("d7", "11", "CURSO_SEGURIDAD_VIAL", "Curso de seguridad vial", "2027-01-05", { categoria: "CURSOS" }),
  documento("d8", "12", "LICENCIA_CONDUCCION", "Licencia de conducción", "2026-12-24", { categoriasLicencia: ["C2"], categoria: "DOCUMENTOS_PERSONALES" }),
];
const ASIGNACIONES: AsignacionDeFlota[] = [
  { id: "a1", vehiculoId: "1", conductorId: "11", desde: "2026-11-01", hasta: null, notas: "Turno de la mañana" },
  { id: "a2", vehiculoId: "1", conductorId: "12", desde: "2026-06-01", hasta: "2026-10-31", notas: null },
];

const mantenimiento = (id: string, vehiculoId: string, tipo: Mantenimiento["tipo"], fecha: string, extra: Partial<Mantenimiento> = {}): Mantenimiento => ({
  id, vehiculoId, tipo, fecha, kilometraje: null, costo: null, taller: null, observaciones: null, proximaFecha: null, proximoKilometraje: null, ...extra,
});
const MANTENIMIENTOS = [
  mantenimiento("m1", "1", "REVISION_PREVENTIVA", "2026-11-10", { proximaFecha: "2027-01-10", taller: "Taller de ejemplo", costo: 120_000 }),
  mantenimiento("m2", "1", "CAMBIO_ACEITE", "2026-07-02", { kilometraje: 43_000, proximoKilometraje: 48_000, costo: 350_000, observaciones: "Aceite sintético y filtro" }),
  mantenimiento("m3", "2", "FRENOS", "2026-10-15", { kilometraje: 47_000, costo: 480_000, taller: "Taller de ejemplo" }),
];
const elemento = (id: string, clase: ElementoDeCatalogo["clase"], nombre: string, orden: number, meses: number | null = null): ElementoDeCatalogo => ({
  id, clase, nombre, orden, meses, codigo: null, descripcion: null, conCarne: false, activo: true,
});
const CATALOGO = [
  elemento("c1", "CURSO", "Curso básico", 1),
  elemento("c2", "CURSO", "Manejo defensivo", 2, 12),
  elemento("c3", "CURSO", "Sustancias peligrosas", 3, 24),
  elemento("c4", "GPS", "GPS fijo instalado", 1),
  elemento("c5", "COMBUSTIBLE", "Chip RFID", 1),
];
const EQUIPOS: EquipoDeFlota[] = [
  {
    vehiculoId: "1", clase: "GPS", tiene: "SI", tipoId: "c4", estado: "ACTIVO", numero: "350000000000001", desde: "2026-02-01", observaciones: null,
    proveedor: "Rastreo de ejemplo", plataforma: "rastreo.example", placaAsociada: null, cuenta: null, centroCosto: null, combustible: null, limiteMensual: null, limiteTanqueo: null,
  },
  {
    vehiculoId: "1", clase: "COMBUSTIBLE", tiene: "SI", tipoId: "c5", estado: "EN_TRAMITE", numero: "TAG-001", desde: null, observaciones: null,
    proveedor: null, plataforma: null, placaAsociada: "ABC123", cuenta: "Cuenta de ejemplo", centroCosto: null, combustible: "DIESEL", limiteMensual: 2_000_000, limiteTanqueo: 300_000,
  },
];
const AVISOS_DE_MANTENIMIENTO: AvisoDeMantenimiento[] = [
  { vehiculoId: "1", placa: "ABC123", mantenimientoId: "m2", tipo: "CAMBIO_ACEITE", mantenimiento: "Cambio de aceite", proximaFecha: null, proximoKilometraje: 48_000, dias: null, kilometros: -200, estado: "VENCIDO" },
  { vehiculoId: "1", placa: "ABC123", mantenimientoId: "m1", tipo: "REVISION_PREVENTIVA", mantenimiento: "Revisión preventiva", proximaFecha: "2027-01-10", proximoKilometraje: null, dias: 17, kilometros: null, estado: "PROXIMO" },
];

const cliente = (id: string, nombre: string, extra: Partial<ClienteDeTransporte> = {}): ClienteDeTransporte => ({
  id, nombre, tipoDocumento: "NIT", documento: `900.000.00${id}-0`, persona: "JURIDICA", ciudad: "Neiva", direccion: "Calle 1 # 2-3", telefono: null,
  correo: null, contacto: "Contacto de Ejemplo", contactoTelefono: "3000000000", notas: null, activo: true, ...extra,
});
const CLIENTES = [cliente("1", "Colegio de Ejemplo"), cliente("2", "Empresa de Ejemplo S.A.S."), cliente("3", "Persona de Ejemplo", { tipoDocumento: "CEDULA", persona: "NATURAL", activo: false })];
const contrato = (id: string, clienteId: string, tipo: Contrato["tipo"], extra: Partial<Contrato> = {}): Contrato => ({
  id, clienteId, tipo, numero: `000${id}`, origen: "Neiva", destino: "Rivera", ruta: null, desde: "2026-02-01", hasta: "2026-12-31", horario: "Lunes a viernes, 6:00 a. m.",
  descripcion: null, observaciones: null, estado: "ACTIVO", vehiculos: [], ...extra,
});
const CONTRATOS = [contrato("1", "1", "ESCOLAR", { vehiculos: ["1", "2"] }), contrato("2", "2", "EMPRESARIAL", { hasta: null, destino: "Bogotá" }), contrato("3", "3", "TURISMO", { hasta: "2026-06-30", estado: "VENCIDO" })];
const requisito = (id: string, extra: Partial<RequisitoDeServicio>): RequisitoDeServicio => ({
  id, clienteId: null, contratoId: null, tipoServicio: null, exige: "GPS", elementoId: null, bloquea: true, mensaje: null, activo: true, ...extra,
});
const REQUISITOS = [
  requisito("1", { clienteId: "1", exige: "GPS_ESPECIFICO", elementoId: "c4", mensaje: "El colegio pide GPS fijo" }),
  requisito("2", { clienteId: "2", exige: "CURSO_ESPECIFICO", elementoId: "c2", bloquea: false }),
  requisito("3", { tipoServicio: "ESCOLAR" }),
];

const OPCIONES: OpcionesDeServicio = {
  contratos: CONTRATOS.slice(0, 2).map((c, i) => ({
    ...c, cliente: CLIENTES[i].nombre, clienteDocumento: CLIENTES[i].documento,
  })),
  vehiculos: VEHICULOS.slice(0, 3).map((v) => ({ id: v.id, placa: v.placa, numeroInterno: v.numeroInterno, nombre: `${v.marca} ${v.linea} ${v.modelo}` })),
  conductores: CONDUCTORES.slice(0, 2).map((c) => ({ id: c.id, nombre: `${c.nombres} ${c.apellidos}`, documento: c.documento })),
};
const servicio = (n: number, fecha: string, extra: Partial<Servicio> = {}): Servicio => ({
  id: `s${n}`, numero: `SRV-2026-000${n}`, estado: "ASIGNADO", contratoId: "1", contrato: "0001", cliente: "Colegio de Ejemplo", contacto: "Contacto de Ejemplo",
  contactoTelefono: "3000000000", fecha, horaSalida: "06:00:00", horaFin: "07:30:00", origen: "Neiva", origenDireccion: "Calle 1 # 2-3", destino: "Rivera",
  destinoDireccion: "Portería principal", ruta: "Por la vía al sur", pasajeros: 14, pasajerosDescripcion: "Estudiantes de primaria", observaciones: null,
  vehiculo: OPCIONES.vehiculos[0], conductor: OPCIONES.conductores[0], mensualId: "m1", preoperacional: null, inicio: null, cierre: null, ...extra,
});
const PREOPERACIONAL: Servicio["preoperacional"] = { id: "p1", fecha: HOY, resultado: "APTO", kilometraje: 48_200 };
const INICIO: Servicio["inicio"] = { cuando: "2026-12-24T11:05:00Z", kilometraje: 48_200, combustible: "DIESEL", notas: null };
const SERVICIOS = [
  servicio(1, HOY, {
    estado: "COMPLETADO", preoperacional: PREOPERACIONAL, inicio: INICIO,
    cierre: {
      cuando: "2026-12-24T12:40:00Z", kilometraje: 48_231, galones: 1.5, origen: "Neiva", origenDetalle: null, destino: "Rivera", destinoDetalle: "Portería principal",
      recibe: "Persona de Ejemplo", recibeDocumento: "1000000", notas: "Sin novedad",
    },
  }),
  servicio(2, HOY, { horaSalida: "12:30:00", horaFin: "14:00:00", estado: "EN_CURSO", preoperacional: PREOPERACIONAL, inicio: INICIO, origen: "Rivera", destino: "Neiva" }),
  servicio(3, HOY, { horaSalida: "16:00:00", horaFin: null, mensualId: null, contratoId: "2", contrato: "0002", cliente: "Empresa de Ejemplo S.A.S.", destino: "Bogotá", vehiculo: OPCIONES.vehiculos[1], conductor: OPCIONES.conductores[1] }),
  servicio(4, "2026-12-28", { horaSalida: "22:00:00", horaFin: "02:00:00", mensualId: null, estado: "PLANIFICADO", vehiculo: null, conductor: null, pasajeros: null }),
  servicio(5, "2026-12-29"),
  servicio(6, "2026-12-30", { estado: "CANCELADO" }),
];
const MENSUALES: AsignacionMensual[] = [
  { id: "m1", contratoId: "1", vehiculoId: "1", conductorId: "11", mes: "2026-12-01", dias: [1, 2, 3, 4, 5], horaSalida: "06:00:00", horaFin: "07:30:00", sinFestivos: true, notas: "Ruta de la mañana" },
  { id: "m2", contratoId: "2", vehiculoId: "2", conductorId: null, mes: "2026-12-01", dias: [6, 7], horaSalida: "08:00:00", horaFin: null, sinFestivos: false, notas: null },
];

/**
 * La flota con datos inventados y sin backend. En produccion no existe.
 *
 *   /dev/flota-demo                      vencimientos
 *   /dev/flota-demo?vista=vehiculos      la lista de vehiculos
 *   /dev/flota-demo?vista=conductores    la de conductores
 *   /dev/flota-demo?vista=vehiculo       la ficha de un vehiculo
 *   /dev/flota-demo?vista=conductor      la de un conductor
 *   /dev/flota-demo?vista=listas         los cursos, tipos de GPS y medios de combustible
 *   /dev/flota-demo?vista=mantenimiento  el mantenimiento de toda la flota
 *   /dev/flota-demo?vista=clientes       quien contrata (tambien contratos y requisitos)
 *   /dev/flota-demo?vista=programacion   los servicios (tambien mensual, mis-servicios y servicio)
 */
export default async function FlotaDemoPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vista } = await searchParams;
  const comun = { businessId: "demo", avisos: AVISOS, documentos: DOCUMENTOS, hoy: HOY, puedeCrear: true, puedeEditar: true };
  const perfil = { businessId: "demo", hoy: HOY, fotos: [], asignaciones: ASIGNACIONES, puedeEditar: true, puedeAsignar: true };
  return (
    <div className="flex h-dvh">
      <MarcoDeFlota vehiculos conductores contratos programacion misServicios={false} error={null}>
        {vista === "vehiculos" ? (
          <FlotaManager {...comun} lista={{ dueno: "VEHICULO", fichas: VEHICULOS }} />
        ) : vista === "conductores" ? (
          <FlotaManager {...comun} lista={{ dueno: "CONDUCTOR", fichas: CONDUCTORES }} />
        ) : vista === "vehiculo" ? (
          <PerfilDeFlota
            {...perfil}
            catalogo={CATALOGO}
            ficha={{
              dueno: "VEHICULO",
              datos: VEHICULOS[0],
              mantenimientos: MANTENIMIENTOS.filter((m) => m.vehiculoId === "1"),
              avisosDeMantenimiento: AVISOS_DE_MANTENIMIENTO,
              equipos: EQUIPOS,
            }}
            documentos={DOCUMENTOS.filter((d) => d.duenoId === "1")}
            asignables={CONDUCTORES.map(conductorAsignable)}
          />
        ) : vista === "conductor" ? (
          <PerfilDeFlota
            {...perfil}
            catalogo={CATALOGO}
            ficha={{ dueno: "CONDUCTOR", datos: CONDUCTORES[0] }}
            documentos={DOCUMENTOS.filter((d) => d.duenoId === "11")}
            asignables={VEHICULOS.map(vehiculoAsignable)}
          />
        ) : vista === "listas" ? (
          <ListasDeFlota businessId="demo" catalogo={CATALOGO} puede={{ vehiculos: true, conductores: true }} />
        ) : vista === "mantenimiento" ? (
          <MantenimientosDeFlota
            businessId="demo"
            vehiculos={VEHICULOS}
            mantenimientos={MANTENIMIENTOS}
            avisos={AVISOS_DE_MANTENIMIENTO}
            hoy={HOY}
            puedeEditar
          />
        ) : vista === "programacion" ? (
          <ProgramacionDeFlota
            businessId="demo"
            servicios={SERVICIOS}
            opciones={OPCIONES}
            mensuales={MENSUALES}
            desde={HOY}
            hasta="2026-12-31"
            hoy={HOY}
            puede={{ crear: true, editar: true }}
          />
        ) : vista === "mensual" ? (
          <MensualesDeFlota businessId="demo" asignaciones={MENSUALES} opciones={OPCIONES} hoy={HOY} puede={{ crear: true, editar: true }} />
        ) : vista === "mis-servicios" ? (
          <MisServicios agenda={{ conductor: "Ana Ejemplo", servicios: SERVICIOS.filter((s) => s.conductor?.id === "11" && s.estado !== "CANCELADO") }} hoy={HOY} />
        ) : vista === "servicio" ? (
          <ServicioDetalle businessId="demo" servicio={SERVICIOS[1]} hoy={HOY} puedeMover puedeRepetir verPreoperacional />
        ) : vista === "clientes" ? (
          <ClientesDeFlota businessId="demo" clientes={CLIENTES} puede={{ crear: true, editar: true }} />
        ) : vista === "contratos" ? (
          <ContratosDeFlota businessId="demo" contratos={CONTRATOS} clientes={CLIENTES} vehiculos={VEHICULOS} puede={{ crear: true, editar: true }} />
        ) : vista === "requisitos" ? (
          <RequisitosDeFlota businessId="demo" requisitos={REQUISITOS} clientes={CLIENTES} contratos={CONTRATOS} catalogo={CATALOGO} puedeEditar />
        ) : (
          <Vencimientos avisos={AVISOS} />
        )}
      </MarcoDeFlota>
    </div>
  );
}
