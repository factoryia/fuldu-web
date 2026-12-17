import { DIAS, horarioLegible, problemaDeLaFranja } from "@/lib/campanas";
import type {
  CampaignDay,
  CampaignSchedule,
  PlatformCampaignAction,
  PlatformCampaignBusiness,
  PlatformCampaignScope,
  PlatformCampaignSettings,
  Weekday,
} from "@/types";

/**
 * Las reglas del panel de campanas de la plataforma (/superadmin/campanas),
 * aparte para poder probarlas sin pintar nada. Sin "use client": tambien se usan
 * en el servidor.
 *
 * El backend vuelve a validar todo: aqui solo se evita mandar lo que ya se sabe
 * que va a rechazar y se explica, antes de guardar, que va a pasar.
 */

export const ACCION_DE_CAMPANAS: Record<PlatformCampaignAction, string> = {
  TEMPLATE_CAMPAIGNS_SENDING_ENABLED: "Encendio los envios",
  TEMPLATE_CAMPAIGNS_SENDING_DISABLED: "Apago los envios",
  TEMPLATE_CAMPAIGNS_BUSINESSES_CHANGED: "Cambio los negocios habilitados",
  TEMPLATE_CAMPAIGNS_LIMIT_CHANGED: "Cambio el horario limite",
};

/** Una fila del editor del limite. */
export interface FilaDelLimite {
  activo: boolean;
  desde: string;
  hasta: string;
}

export type FilasDelLimite = Record<Weekday, FilaDelLimite>;

/** Lo que el superadministrador tiene en pantalla, sin guardar. */
export interface Borrador {
  envios: boolean;
  alcance: PlatformCampaignScope;
  negocios: PlatformCampaignBusiness[];
  filas: FilasDelLimite;
}

/** Las filas de un horario: los dias que no estan, apagados con la franja del techo para empezar. */
export function filasDe(horario: CampaignSchedule, techo: CampaignSchedule): FilasDelLimite {
  const filas = {} as FilasDelLimite;
  for (const d of DIAS) {
    const dia = horario.days.find((x) => x.day === d.id);
    const tope = techo.days.find((x) => x.day === d.id);
    filas[d.id] = dia
      ? { activo: true, desde: dia.from, hasta: dia.to }
      : { activo: false, desde: tope?.from ?? "08:00", hasta: tope?.to ?? "17:00" };
  }
  return filas;
}

export function borradorDe(s: PlatformCampaignSettings): Borrador {
  return {
    envios: s.sendingEnabled,
    alcance: s.scope,
    negocios: s.scope === "ALL" ? [] : s.businesses,
    filas: filasDe(s.limit, s.ceiling),
  };
}

/** Los dias que envian, en el orden de la semana. */
export function diasDelLimite(filas: FilasDelLimite): CampaignDay[] {
  return DIAS.filter((d) => filas[d.id].activo).map((d) => ({
    day: d.id,
    from: filas[d.id].desde,
    to: filas[d.id].hasta,
  }));
}

/**
 * Lo que falla del limite, por dia, contra el techo legal. El techo manda: un
 * dia que la ley no permite no se puede encender, y una franja no puede
 * empezar antes ni terminar despues de la suya.
 */
export function problemasDelLimite(
  filas: FilasDelLimite,
  techo: CampaignSchedule,
): { porDia: Partial<Record<Weekday, string>>; ninguno: boolean } {
  const porDia: Partial<Record<Weekday, string>> = {};
  for (const d of DIAS) {
    const f = filas[d.id];
    if (!f.activo) continue;
    const tope = techo.days.find((x) => x.day === d.id);
    if (!tope) {
      porDia[d.id] = "La Ley 2300 no permite enviar ese dia";
      continue;
    }
    const p = problemaDeLaFranja(f.desde, f.hasta);
    if (p) porDia[d.id] = p;
    else if (f.desde < tope.from || f.hasta > tope.to) {
      porDia[d.id] = `La Ley 2300 permite de ${tope.from} a ${tope.to}`;
    }
  }
  return { porDia, ninguno: DIAS.every((d) => !filas[d.id].activo) };
}

export function sinTerminar(n: PlatformCampaignBusiness): number {
  return n.campaigns.scheduled + n.campaigns.running + n.campaigns.paused;
}

/** "1 campana" / "3 campanas". */
export function campanas(n: number): string {
  return `${n} ${n === 1 ? "campana" : "campanas"}`;
}

function alcanceLegible(alcance: PlatformCampaignScope, negocios: number): string {
  if (alcance === "ALL") return "todos los negocios";
  if (negocios === 0) return "ningun negocio";
  return negocios === 1 ? "1 negocio elegido" : `${negocios} negocios elegidos`;
}

function nombres(lista: PlatformCampaignBusiness[]): string {
  return lista.map((n) => n.name).join(", ");
}

/** Los negocios que reciben envios con esa configuracion, entre los que se conocen con campanas. */
function conCampanasQueQuedan(
  alcance: PlatformCampaignScope,
  elegidos: PlatformCampaignBusiness[],
  todosConCampanas: PlatformCampaignBusiness[],
): PlatformCampaignBusiness[] {
  if (alcance === "ALL") return todosConCampanas;
  const ids = new Set(elegidos.map((n) => n.id));
  return todosConCampanas.filter((n) => ids.has(n.id));
}

/**
 * Que cambia y que pasa si se guarda, en frases para el dialogo de
 * confirmacion. `lineas` es el antes y el despues; `avisos`, las consecuencias
 * sobre las campanas que ya existen. `riesgo` pide una confirmacion explicita
 * aparte: encender los envios o abrirlos a todos los negocios.
 */
export function resumenDelCambio(
  antes: PlatformCampaignSettings,
  despues: Borrador,
): { hayCambios: boolean; lineas: string[]; avisos: string[]; riesgo: boolean } {
  const lineas: string[] = [];
  const avisos: string[] = [];

  // Todos los negocios con campanas sin terminar que se conocen, sin repetir.
  const porId = new Map<string, PlatformCampaignBusiness>();
  for (const n of [...antes.businesses, ...antes.withCampaignsElsewhere, ...despues.negocios]) {
    if (sinTerminar(n) > 0 && !porId.has(n.id)) porId.set(n.id, n);
  }
  const conCampanas = [...porId.values()];
  const recibianAntes = antes.sendingEnabled ? conCampanasQueQuedan(antes.scope, antes.businesses, conCampanas) : [];
  const recibenDespues = despues.envios ? conCampanasQueQuedan(despues.alcance, despues.negocios, conCampanas) : [];

  if (antes.sendingEnabled !== despues.envios) {
    lineas.push(despues.envios ? "Envios: apagados → encendidos" : "Envios: encendidos → apagados");
  }

  const antesIds = new Set(antes.scope === "ALL" ? [] : antes.businesses.map((n) => n.id));
  const despuesIds = new Set(despues.alcance === "ALL" ? [] : despues.negocios.map((n) => n.id));
  const entran = despues.alcance === "ALL" ? [] : despues.negocios.filter((n) => !antesIds.has(n.id));
  const salen = antes.scope === "ALL" ? [] : antes.businesses.filter((n) => !despuesIds.has(n.id));
  if (antes.scope !== despues.alcance || entran.length > 0 || salen.length > 0) {
    lineas.push(
      `Negocios: ${alcanceLegible(antes.scope, antes.businesses.length)} → ` +
        alcanceLegible(despues.alcance, despues.negocios.length),
    );
    if (entran.length > 0) lineas.push(`Entran: ${nombres(entran)}`);
    if (salen.length > 0) lineas.push(`Salen: ${nombres(salen)}`);
  }

  const limiteNuevo: CampaignSchedule = { days: diasDelLimite(despues.filas), skipHolidays: true, timeZone: antes.limit.timeZone };
  const antesTexto = horarioLegible(antes.limit).join(" · ");
  const despuesTexto = horarioLegible(limiteNuevo).join(" · ");
  const limiteCambia = antesTexto !== despuesTexto;
  if (limiteCambia) lineas.push(`Horario limite: ${antesTexto} → ${despuesTexto}`);

  // Consecuencias.
  if (!antes.sendingEnabled && despues.envios) {
    avisos.push(
      recibenDespues.length > 0
        ? `Las campanas programadas o en marcha de ${nombres(recibenDespues)} empiezan a enviar en la siguiente ` +
            "vuelta del trabajador (unos 10 segundos), dentro de su horario."
        : "Desde ahora, las campanas que confirmen los negocios habilitados empezaran a enviar dentro de su horario.",
    );
  }
  if (antes.sendingEnabled && !despues.envios) {
    const total = recibianAntes.reduce((s, n) => s + sinTerminar(n), 0);
    avisos.push(
      (total > 0 ? `${campanas(total)} sin terminar dejan de enviar. ` : "Ninguna campana inicia envios nuevos. ") +
        "No se pausan ni se cancelan: al volver a encender siguen donde iban. Un mensaje que ya estaba saliendo " +
        "(como mucho uno por servidor) termina.",
    );
  }
  if (despues.alcance === "ALL" && antes.scope !== "ALL") {
    avisos.push(
      "Todos los negocios de la plataforma, tambien los que se registren despues, podran confirmar campanas y " +
        "recibir envios. Hazlo solo si la plataforma ya cumple los terminos de uso y el consentimiento para todos.",
    );
  }
  if (despues.envios || antes.sendingEnabled) {
    const quedanIds = new Set(
      conCampanasQueQuedan(despues.alcance, despues.negocios, conCampanas).map((n) => n.id),
    );
    const pierden = conCampanasQueQuedan(antes.scope, antes.businesses, conCampanas).filter((n) => !quedanIds.has(n.id));
    for (const n of pierden) {
      avisos.push(
        `${n.name} tiene ${campanas(sinTerminar(n))} sin terminar: no se cancelan, dejan de enviar y no se pueden ` +
          "reanudar ni confirmar nuevas hasta volver a habilitarlo.",
      );
    }
  } else {
    // Con los envios apagados antes y despues, quitar un negocio solo le impide confirmar y reanudar.
    for (const n of salen.filter((x) => sinTerminar(x) > 0)) {
      avisos.push(`${n.name} tiene ${campanas(sinTerminar(n))} sin terminar: no podra reanudarlas ni confirmar nuevas.`);
    }
  }
  if (limiteCambia) {
    avisos.push(
      "Las campanas en marcha respetan el horario nuevo desde su siguiente envio. Si a una campana no le queda " +
        "ninguna hora dentro del limite, espera sin enviar.",
    );
  }

  return {
    hayCambios: lineas.length > 0,
    lineas,
    avisos,
    riesgo: (!antes.sendingEnabled && despues.envios) || (despues.alcance === "ALL" && antes.scope !== "ALL"),
  };
}
