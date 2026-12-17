"use server";

import { revalidatePath } from "next/cache";

import {
  BackendError,
  archivePlan,
  createPlan,
  restorePlan,
  updatePlan,
} from "@/lib/api";
import { PLAN_PERIODS, type PlanInput, type PlanPeriod, type ProductModule } from "@/types";

/**
 * El catalogo de planes, desde el panel de plataforma.
 *
 * <b>Ninguna accion comprueba permisos aqui.</b> El backend responde 403 a
 * quien no sea SUPER_ADMIN, y esa es la reja de verdad: una comprobacion en
 * este archivo solo evitaria una peticion, no protegeria nada. Lo mismo que
 * hace `plataforma.ts`.
 *
 * <b>No hay borrado.</b> "Eliminar" un plan es retirarlo del catalogo, y eso es
 * lo que hace {@link archivePlanAction}: la fila se queda y los negocios que lo
 * tienen conservan su plan. No existe endpoint de borrado fisico al que llamar
 * aunque alguien quisiera.
 */

const RUTA = "/superadmin/planes";

/** Las cuatro que existen. Se valida contra ellas antes de salir a la red. */
const MODULOS: ProductModule[] = ["PQRS", "VACANCIES", "AGENDA", "CATALOG"];

export interface PlanFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  savedAt?: number;
}

export interface PlanActionState {
  ok: boolean;
  message?: string;
}

/**
 * El precio como lo escribe la gente, a centavos.
 *
 * "$99.000", "99.000" y "99000" son todos noventa y nueve mil pesos. Se quitan
 * los separadores y se multiplica por cien: en Colombia el punto separa miles,
 * y leer "99.000" como noventa y nueve pesos seria un desastre silencioso.
 * Misma regla que ya usa el catalogo de productos.
 */
function centavos(valor: string): number | "invalido" {
  const limpio = valor.trim();
  if (limpio === "") return "invalido";

  const digitos = limpio.replace(/[^0-9]/g, "");
  if (digitos === "") return "invalido";

  const pesos = Number(digitos);
  return Number.isSafeInteger(pesos * 100) ? pesos * 100 : "invalido";
}

/**
 * Lo que exige el backend, comprobado antes de salir a la red.
 *
 * Se repite a proposito. El backend sigue siendo la autoridad y rechaza igual
 * lo que no cumpla; lo que gana comprobarlo aqui es DONDE se lee el error: bajo
 * el campo que falla y no en un aviso generico arriba del formulario. Es el
 * mismo criterio que en `vacantes.ts`.
 */
function validar(formData: FormData): {
  values: Record<string, string>;
  fieldErrors: Record<string, string>;
  input: PlanInput;
} {
  const values = {
    title: String(formData.get("title") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    priceCents: String(formData.get("priceCents") ?? "").trim(),
    period: String(formData.get("period") ?? "").trim(),
    maxAgents: String(formData.get("maxAgents") ?? "").trim(),
  };

  const fieldErrors: Record<string, string> = {};

  if (!values.title) fieldErrors.title = "Ponle un titulo al plan.";
  else if (values.title.length > 80) fieldErrors.title = "Maximo 80 caracteres.";

  if (values.description.length > 500) {
    fieldErrors.description = "Maximo 500 caracteres.";
  }

  const precio = centavos(values.priceCents);
  if (precio === "invalido") {
    fieldErrors.priceCents = "Escribe solo el numero, por ejemplo 99.000. Un plan gratis es 0.";
  }

  // El periodo llega de un <select> con estas cuatro opciones, pero un formulario
  // se puede enviar a mano: si no es una de ellas, se para aqui en vez de dejar
  // que el backend conteste un 400 que la pantalla no sabria colocar.
  const periodo = PLAN_PERIODS.find((p) => p === values.period);
  if (!periodo) fieldErrors.period = "Elige un periodo.";

  // Vacio es "sin tope", que es valido y distinto de cero: un plan con tope cero
  // no seria un plan, seria uno que nadie puede usar.
  let tope: number | null = null;
  if (values.maxAgents !== "") {
    const n = Number(values.maxAgents);
    if (!Number.isInteger(n) || n < 1) {
      fieldErrors.maxAgents = "Debe ser un entero de 1 en adelante, o dejalo vacio para ilimitado.";
    } else {
      tope = n;
    }
  }

  // Se filtran los que no son modulos antes de mandarlos. No es la defensa
  // -esa es la del backend, que los valida contra el enum- sino no gastar un
  // viaje en algo que ya se sabe que va a fallar.
  const marcados = formData.getAll("modules").map(String);
  const modules = MODULOS.filter((m) => marcados.includes(m));

  return {
    values,
    fieldErrors,
    input: {
      title: values.title,
      description: values.description || null,
      priceCents: precio === "invalido" ? 0 : precio,
      period: (periodo ?? "MONTHLY") as PlanPeriod,
      modules,
      maxAgents: tope,
    },
  };
}

export async function createPlanAction(
  _prev: PlanFormState,
  formData: FormData,
): Promise<PlanFormState> {
  const { values, fieldErrors, input } = validar(formData);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await createPlan(input);
  } catch (e) {
    // El backend escribe sus mensajes para que se lean -"ya existe un plan
    // activo con el titulo X"-, asi que se muestran tal cual.
    return {
      error: e instanceof BackendError ? e.message : "No se pudo crear el plan.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

export async function updatePlanAction(
  planId: string,
  _prev: PlanFormState,
  formData: FormData,
): Promise<PlanFormState> {
  const { values, fieldErrors, input } = validar(formData);
  if (Object.keys(fieldErrors).length > 0) return { fieldErrors, values };

  try {
    await updatePlan(planId, input);
  } catch (e) {
    return {
      error: e instanceof BackendError ? e.message : "No se pudo guardar el plan.",
      values,
    };
  }

  revalidatePath(RUTA);
  return { savedAt: Date.now() };
}

/**
 * Retira el plan del catalogo.
 *
 * No borra nada: los negocios que lo tienen conservan su plan, sus modulos y su
 * tope. Lo unico que cambia es que deja de poder elegirse para asignaciones
 * nuevas. Por eso la pantalla lo confirma antes: afecta a lo que se le puede
 * ofrecer a un cliente, aunque no rompa a ninguno.
 */
export async function archivePlanAction(planId: string): Promise<PlanActionState> {
  try {
    await archivePlan(planId);
  } catch (e) {
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo desactivar el plan.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true };
}

export async function restorePlanAction(planId: string): Promise<PlanActionState> {
  try {
    await restorePlan(planId);
  } catch (e) {
    // 409 cuando otro plan activo le tomo el titulo mientras estaba retirado.
    // El mensaje del backend ya lo dice con nombre y apellido.
    return {
      ok: false,
      message: e instanceof BackendError ? e.message : "No se pudo reactivar el plan.",
    };
  }
  revalidatePath(RUTA);
  return { ok: true };
}
