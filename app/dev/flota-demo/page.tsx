import { notFound } from "next/navigation";

import { FlotaManager } from "@/components/flota/flota-manager";
import { MarcoDeFlota } from "@/components/flota/marco";
import { Vencimientos } from "@/components/flota/vencimientos";
import type { AvisoDeFlota, Conductor, Vehiculo } from "@/types";

export const metadata = { title: "Flota (demo)" };

const vehiculo = (id: string, placa: string, extra: Partial<Vehiculo> = {}): Vehiculo => ({
  id, placa, numeroInterno: id, marca: "Renault", linea: "Master", modelo: 2022, clase: "Microbús", color: "Blanco", combustible: "Diésel",
  pasajeros: 16, numeroMotor: null, numeroChasis: null, propiedad: "PROPIO", propietario: null, propietarioDocumento: null, kilometraje: 48200,
  estado: "DISPONIBLE", notas: null, ...extra,
});
const conductor = (id: string, nombres: string, apellidos: string, extra: Partial<Conductor> = {}): Conductor => ({
  id, tipoDocumento: "CC", documento: `1000000${id}`, nombres, apellidos, telefono: "3000000000", correo: null, direccion: null, ciudad: "Neiva",
  fechaNacimiento: null, eps: null, arl: null, contactoEmergencia: null, telefonoEmergencia: null, fechaIngreso: null, estado: "ACTIVO", notas: null, ...extra,
});
const VEHICULOS = [vehiculo("1", "ABC123"), vehiculo("2", "DEF456", { estado: "EN_SERVICIO", marca: "Mercedes-Benz", linea: "Sprinter" }), vehiculo("3", "GHI789", { estado: "MANTENIMIENTO" }), vehiculo("4", "JKL012", { estado: "RETIRADO" })];
const CONDUCTORES = [conductor("11", "Ana", "Ejemplo"), conductor("12", "Luis", "De Prueba"), conductor("13", "Marta", "Demo", { estado: "INACTIVO" })];
const AVISOS: AvisoDeFlota[] = [
  { dueno: "VEHICULO", duenoId: "1", duenoNombre: "ABC123", tipo: "REVISION_TECNICOMECANICA", documento: "Revisión técnico-mecánica", vence: "2026-12-20", dias: -4, estado: "VENCIDO" },
  { dueno: "VEHICULO", duenoId: "3", duenoNombre: "GHI789", tipo: "SOAT", documento: "SOAT", vence: null, dias: null, estado: "FALTA" },
  { dueno: "CONDUCTOR", duenoId: "12", duenoNombre: "Luis De Prueba", tipo: "LICENCIA_CONDUCCION", documento: "Licencia de conducción", vence: "2026-12-24", dias: 0, estado: "POR_VENCER" },
  { dueno: "VEHICULO", duenoId: "2", duenoNombre: "DEF456", tipo: "SOAT", documento: "SOAT", vence: "2027-01-10", dias: 17, estado: "POR_VENCER" },
];

/**
 * La flota con datos inventados y sin backend. En produccion no existe.
 *
 *   /dev/flota-demo                      vencimientos
 *   /dev/flota-demo?vista=vehiculos      la lista de vehiculos
 *   /dev/flota-demo?vista=conductores    la de conductores
 */
export default async function FlotaDemoPage({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { vista } = await searchParams;
  const comun = { businessId: "demo", avisos: AVISOS, puedeCrear: true, puedeEditar: true };
  return (
    <div className="flex h-dvh">
      <MarcoDeFlota vehiculos conductores error={null}>
        {vista === "vehiculos" ? (
          <FlotaManager {...comun} lista={{ dueno: "VEHICULO", fichas: VEHICULOS }} />
        ) : vista === "conductores" ? (
          <FlotaManager {...comun} lista={{ dueno: "CONDUCTOR", fichas: CONDUCTORES }} />
        ) : (
          <Vencimientos avisos={AVISOS} />
        )}
      </MarcoDeFlota>
    </div>
  );
}
