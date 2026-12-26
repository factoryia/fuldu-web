import type {
  AvisoDeFlota,
  Conductor,
  DocumentoDeFlota,
  DuenoDeDocumento,
  TipoDeDocumentoDeFlota,
  Vehiculo,
} from "@/types";

/** Como se llama y como se pinta cada cosa de la flota. Las reglas (que vence, que falta) son del backend. */

export const ESTADO_VEHICULO: Record<Vehiculo["estado"], string> = {
  DISPONIBLE: "Disponible",
  EN_SERVICIO: "En servicio",
  MANTENIMIENTO: "En mantenimiento",
  SUSPENDIDO: "Suspendido",
  RETIRADO: "Retirado",
};

export const ESTADO_CONDUCTOR: Record<Conductor["estado"], string> = {
  ACTIVO: "Activo",
  SUSPENDIDO: "Suspendido",
  INACTIVO: "Inactivo",
};

export const PROPIEDAD: Record<Vehiculo["propiedad"], string> = {
  PROPIO: "Propio",
  AFILIADO: "Afiliado",
  TERCERO: "De un tercero",
};

export const TIPO_DOCUMENTO: Record<Conductor["tipoDocumento"], string> = {
  CC: "Cédula de ciudadanía",
  CE: "Cédula de extranjería",
  PPT: "Permiso por protección temporal",
  PA: "Pasaporte",
};

/** Los documentos de cada quien; `vence` es si el backend exige la fecha de vencimiento. */
export const DOCUMENTOS: Record<
  DuenoDeDocumento,
  readonly { tipo: TipoDeDocumentoDeFlota; label: string; vence: boolean }[]
> = {
  VEHICULO: [
    { tipo: "SOAT", label: "SOAT", vence: true },
    { tipo: "REVISION_TECNICOMECANICA", label: "Revisión técnico-mecánica", vence: true },
    { tipo: "TARJETA_OPERACION", label: "Tarjeta de operación", vence: true },
    { tipo: "POLIZA_CONTRACTUAL", label: "Póliza contractual", vence: true },
    { tipo: "POLIZA_EXTRACONTRACTUAL", label: "Póliza extracontractual", vence: true },
    { tipo: "LICENCIA_TRANSITO", label: "Licencia de tránsito", vence: false },
    { tipo: "OTRO", label: "Otro", vence: false },
  ],
  CONDUCTOR: [
    { tipo: "LICENCIA_CONDUCCION", label: "Licencia de conducción", vence: true },
    { tipo: "EXAMEN_MEDICO", label: "Examen médico", vence: true },
    { tipo: "CURSO_SEGURIDAD_VIAL", label: "Curso de seguridad vial", vence: false },
    { tipo: "CEDULA", label: "Documento de identidad", vence: false },
    { tipo: "OTRO", label: "Otro", vence: false },
  ],
};

/** "10 ene 2027". La fecha viene sin hora: se lee en UTC para que no se corra un dia. */
export function fechaCorta(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** "Venció hace 3 días", "Vence hoy", "Vence en 1 día", "Falta". */
export function cuando(aviso: Pick<AvisoDeFlota, "dias">): string {
  if (aviso.dias == null) return "Falta";
  const n = Math.abs(aviso.dias);
  const plazo = `${n} ${n === 1 ? "día" : "días"}`;
  if (aviso.dias < 0) return `Venció hace ${plazo}`;
  return aviso.dias === 0 ? "Vence hoy" : `Vence en ${plazo}`;
}

/** Los avisos de cada ficha, en el orden en que llegan (lo mas urgente primero). */
export function avisosPorDueno(avisos: readonly AvisoDeFlota[]): Map<string, AvisoDeFlota[]> {
  const mapa = new Map<string, AvisoDeFlota[]>();
  for (const a of avisos) mapa.set(a.duenoId, [...(mapa.get(a.duenoId) ?? []), a]);
  return mapa;
}

/**
 * Los documentos que ya tienen uno que vence mas tarde: el SOAT del ano pasado
 * se conserva, pero no se cuenta como vencido.
 */
export function reemplazados(documentos: readonly DocumentoDeFlota[]): Set<string> {
  const viejos = new Set<string>();
  const vigente = new Map<string, DocumentoDeFlota>();
  for (const d of documentos) {
    if (!d.vence) continue;
    const clave = d.etiqueta.toLowerCase();
    const otro = vigente.get(clave);
    if (!otro) vigente.set(clave, d);
    else if (d.vence > otro.vence!) {
      viejos.add(otro.id);
      vigente.set(clave, d);
    } else viejos.add(d.id);
  }
  return viejos;
}
