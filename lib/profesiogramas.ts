import type { EstadoDeLaConsulta, EstadoDeVersion, ExamenDeProfesiograma, TipoDeEvaluacion } from "@/types";

/** Los tipos de evaluacion de una orden, como los elige la auxiliar. */
export const TIPOS_DE_EVALUACION: { id: TipoDeEvaluacion; label: string }[] = [
  { id: "INGRESO", label: "Ingreso" },
  { id: "PERIODICO", label: "Periódico" },
  { id: "EGRESO", label: "Egreso / retiro" },
  { id: "POST_INCAPACIDAD", label: "Post incapacidad" },
  { id: "CAMBIO_DE_CARGO", label: "Cambio de cargo" },
];

export const NOMBRE_DEL_TIPO: Record<TipoDeEvaluacion, string> = {
  INGRESO: "Ingreso",
  PERIODICO: "Periódico",
  EGRESO: "Egreso",
  POST_INCAPACIDAD: "Post incapacidad",
  CAMBIO_DE_CARGO: "Cambio de cargo",
  OTRO: "Sin tipo",
};

export const ESTADO_DE_VERSION: Record<EstadoDeVersion, { label: string; variant: "neutral" | "success" | "warning" | "danger" }> = {
  PROCESSING: { label: "Por leer", variant: "neutral" },
  REVIEW_REQUIRED: { label: "Por revisar", variant: "warning" },
  VALIDATED_ACTIVE: { label: "Validado", variant: "success" },
  INACTIVE: { label: "Reemplazado", variant: "neutral" },
  FAILED: { label: "No se pudo leer", variant: "danger" },
};

export const ESTADO_DE_CONSULTA: Record<EstadoDeLaConsulta, { label: string; variant: "success" | "warning" | "error" }> = {
  PENDIENTE_DE_CONFIRMACION: { label: "Listo para confirmar", variant: "success" },
  FUENTE_NO_VERIFICADA: { label: "Falta comprobar la intranet", variant: "warning" },
  REQUIERE_REVISION: { label: "Falta que lo validen", variant: "error" },
  EMPRESA_INACTIVA: { label: "Ya no se usa este profesiograma", variant: "error" },
  CARGO_NO_ENCONTRADO: { label: "Ese cargo no está en el profesiograma", variant: "warning" },
  SIN_EXAMENES_PARA_EL_TIPO: { label: "No dice exámenes para este tipo", variant: "warning" },
  TIPO_NO_RECONOCIDO: { label: "No se entiende el tipo de evaluación", variant: "error" },
};

/** "PERFIL B12 (encabezado B11)", o el extracto si viene de un PDF. */
export function fuenteDelDato(x: ExamenDeProfesiograma): string {
  if (x.celda) {
    return `${x.hoja ?? ""} ${x.celda}${x.celdaEncabezado ? ` · encabezado ${x.celdaEncabezado}` : ""}`.trim();
  }
  return x.extracto ? `texto: «${x.extracto}»` : "sin ubicación";
}

export const fechaCorta = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" })
    : "—";
