"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  bloquearFecha,
  desbloquearFecha,
  saveReglasDeReserva,
  saveSemana,
} from "@/lib/api";
import type { DiaDeHorario } from "@/types";

export interface HorarioState {
  error?: string;
  guardadoAt?: number;
}

const DIAS = [
  "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY",
] as const;

/**
 * Guarda la semana entera.
 *
 * Se manda completa y no solo los dias abiertos porque el backend reemplaza:
 * un dia que no viaje queda cerrado. Es lo unico que hace que apagar el
 * domingo funcione de verdad.
 */
export async function guardarSemanaAction(
  businessId: string,
  _prev: HorarioState,
  formData: FormData,
): Promise<HorarioState> {
  const dias: DiaDeHorario[] = [];

  for (const dia of DIAS) {
    if (formData.get(`abierto-${dia}`) !== "on") continue;

    const abre = String(formData.get(`abre-${dia}`) ?? "").trim();
    const cierra = String(formData.get(`cierra-${dia}`) ?? "").trim();
    if (!abre || !cierra) {
      return { error: "Falta la hora de apertura o de cierre en algun dia marcado." };
    }
    dias.push({ dia, abre, cierra });
  }

  try {
    await saveSemana(businessId, dias);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo guardar el horario. Intenta de nuevo." };
  }

  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}

export async function bloquearAction(
  businessId: string,
  _prev: HorarioState,
  formData: FormData,
): Promise<HorarioState> {
  const fecha = String(formData.get("fecha") ?? "").trim();
  if (!fecha) return { error: "Elige la fecha." };

  const tipo = formData.get("tipo") === "NO_BOOKINGS" ? "NO_BOOKINGS" : "CLOSED";
  const motivo = String(formData.get("motivo") ?? "").trim();

  try {
    await bloquearFecha(businessId, { fecha, tipo, motivo: motivo || null });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo bloquear esa fecha." };
  }

  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}

export async function desbloquearAction(
  businessId: string,
  fecha: string,
): Promise<HorarioState> {
  try {
    await desbloquearFecha(businessId, fecha);
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudo quitar ese bloqueo." };
  }
  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}

/** Un numero entero o null si el campo quedo vacio; undefined si no es numero. */
function enteroOpcional(v: FormDataEntryValue | null): number | null | undefined {
  const texto = String(v ?? "").trim();
  if (!texto) return null;
  const n = Number(texto);
  return Number.isInteger(n) ? n : undefined;
}

/**
 * Guarda los limites de reserva. Cada campo vacio es "sin limite": asi se
 * quita una regla, borrando el numero, sin un interruptor aparte.
 */
export async function guardarReglasAction(
  businessId: string,
  _prev: HorarioState,
  formData: FormData,
): Promise<HorarioState> {
  const corte = formData.get("conCorte") === "on"
    ? String(formData.get("lastBookingTime") ?? "").trim() || null
    : null;
  // La de cada dia, solo si se pidio "distinta por dia"; vacia = usa la general.
  const sameDayLimits: Record<string, string> = {};
  if (corte && formData.get("conPorDia") === "on") {
    for (const dia of ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"]) {
      const hora = String(formData.get(`limite_${dia}`) ?? "").trim();
      if (hora) sameDayLimits[dia] = hora;
    }
  }
  const dias = enteroOpcional(formData.get("maxDaysAhead"));
  const personas = enteroOpcional(formData.get("maxPartySize"));

  if (dias === undefined || (dias !== null && (dias < 0 || dias > 366))) {
    return { error: "Los dias de anticipacion van de 0 a 366." };
  }
  if (personas === undefined || (personas !== null && (personas < 1 || personas > 100))) {
    return { error: "El maximo de personas va de 1 a 100." };
  }

  try {
    await saveReglasDeReserva(businessId, {
      lastBookingTime: corte,
      maxDaysAhead: dias,
      maxPartySize: personas,
      sameDayLimits,
    });
  } catch (e) {
    if (e instanceof BackendError) return { error: e.message };
    return { error: "No se pudieron guardar las reglas. Intenta de nuevo." };
  }

  revalidatePath("/reservas");
  return { guardadoAt: Date.now() };
}
