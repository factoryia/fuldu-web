import { Badge } from "@/components/ui/badge";
import { fechaDeEvento } from "@/lib/audit";
import type { DailySummaryExecution } from "@/types";

type Variante = "success" | "danger" | "warning" | "neutral";

const ESTADOS: Record<DailySummaryExecution["status"], { etiqueta: string; variante: Variante }> = {
  SENT: { etiqueta: "Enviado", variante: "success" },
  FAILED: { etiqueta: "Con errores", variante: "danger" },
  SKIPPED: { etiqueta: "No se envio", variante: "warning" },
  PENDING: { etiqueta: "Preparandose", variante: "neutral" },
  GENERATED: { etiqueta: "Enviandose", variante: "neutral" },
  WAITING_CONFIRMATION: { etiqueta: "Esperando confirmacion", variante: "neutral" },
};

/** "2026-10-01" a "01/10/2026" sin pasar por Date: es un dia del negocio, no un instante. */
function dia(yyyyMmDd: string): string {
  const [anio, mes, diaDelMes] = yyyyMmDd.split("-");
  return anio && mes && diaDelMes ? `${diaDelMes}/${mes}/${anio}` : yyyyMmDd;
}

/**
 * Un dia terminado en el que no todos lo recibieron: alguno contesto que no a
 * la pregunta por WhatsApp, o no contesto a tiempo. No es un fallo, pero
 * tampoco "Enviado" a secas.
 */
function terminadoSinTodos(e: DailySummaryExecution): boolean {
  return e.status === "SENT" && e.recipientsSent < e.recipientsTotal;
}

/**
 * A cuantos WhatsApp les acepto la pregunta y despues Meta no se la entrego.
 * No es "no contesto": nunca la vieron (Meta la rechazo despues de aceptarla,
 * por ejemplo por su experimento de mensajes de marketing).
 */
function noEntregadas(e: DailySummaryExecution): number {
  return Math.max(0, e.questionsUndelivered ?? 0);
}

/** "A 1 numero" / "A 2 numeros": la frase de la pregunta que no llego. */
function aQuienNoLeLlego(n: number): string {
  return n === 1 ? "A 1 numero Meta no le entrego" : `A ${n} numeros Meta no les entrego`;
}

function detalle(e: DailySummaryExecution): string {
  switch (e.status) {
    case "SENT": {
      const numeros = e.recipientsTotal === 1 ? "numero" : "numeros";
      if (terminadoSinTodos(e)) {
        return (
          `Lo recibieron ${e.recipientsSent} de ${e.recipientsTotal} ${numeros}; los demas contestaron ` +
          "que no, o no contestaron a tiempo, a la pregunta por WhatsApp."
        );
      }
      // La hora va delante: la de fechaDeEvento ya termina en punto ("6:01 p. m.").
      const cuando = e.sentAt ? `Salio ${fechaDeEvento(e.sentAt)} y lo` : "Lo";
      return `${cuando} recibieron ${e.recipientsSent} de ${e.recipientsTotal} ${numeros}.`;
    }
    case "FAILED": {
      const sinLlegar = noEntregadas(e);
      if (sinLlegar > 0) {
        // Reintentar no arregla una pregunta que Meta rechazo: no se promete.
        return (
          `Lo recibieron ${e.recipientsSent} de ${e.recipientsTotal}. ${aQuienNoLeLlego(sinLlegar)} la ` +
          "pregunta por WhatsApp, y volver a mandarla no lo arregla."
        );
      }
      return (
        `Lo recibieron ${e.recipientsSent} de ${e.recipientsTotal}. Intento ${e.attempts} de ` +
        `${e.maxAttempts}: mientras le queden intentos, se reintenta solo ese mismo dia.`
      );
    }
    case "SKIPPED":
      return "Ese dia no habia nada que enviar.";
    case "WAITING_CONFIRMATION": {
      // Nada fallo todavia: los que faltan tienen la pregunta sin contestar, o
      // dijeron que si y se les esta entregando, o Meta no les entrego la
      // pregunta y se les vuelve a preguntar si escriben hoy. Quien dijo que
      // no ya no cuenta.
      const sinLlegar = noEntregadas(e);
      const esperan = Math.max(0, e.recipientsTotal - e.recipientsSent - sinLlegar);
      const recibieron = e.recipientsSent > 0 ? `Lo recibieron ${e.recipientsSent} de ${e.recipientsTotal}. ` : "";
      const pendientes =
        esperan === 0
          ? ""
          : esperan === 1
            ? "Un numero llevaba mas de 24 horas sin escribirle al asistente: se le pregunto por WhatsApp si lo quiere, y falta que conteste o que le llegue."
            : `${esperan} numeros llevaban mas de 24 horas sin escribirle al asistente: se les pregunto por WhatsApp si lo quieren, y falta que contesten o que les llegue.`;
      const rechazadas =
        sinLlegar === 0
          ? ""
          : `${aQuienNoLeLlego(sinLlegar)} la pregunta por WhatsApp: si le escribe hoy al asistente, se le vuelve a preguntar por mensaje normal.`;
      return `${recibieron}${pendientes}${pendientes && rechazadas ? " " : ""}${rechazadas}`;
    }
    default:
      return `Intento ${e.attempts} de ${e.maxAttempts}, en marcha.`;
  }
}

/**
 * Como le fue al ultimo resumen diario: si salio, a cuantos les llego y, si
 * algo fallo, el error tal como lo anoto el envio.
 *
 * Solo lectura: el resumen sale solo y aqui no hay nada que pulsar. El estado y
 * el error los decide el backend; la pantalla solo los cuenta.
 */
export function UltimoResumenDiario({ ultima }: { ultima: DailySummaryExecution | null }) {
  if (!ultima) {
    return <p className="text-xs text-muted-foreground">Todavia no se ha enviado ningun resumen.</p>;
  }
  const estado = terminadoSinTodos(ultima)
    ? { etiqueta: "Terminado", variante: "neutral" as const }
    : ultima.status === "WAITING_CONFIRMATION" && noEntregadas(ultima) > 0
      ? { etiqueta: "Pregunta no entregada", variante: "warning" as const }
      : (ESTADOS[ultima.status] ?? { etiqueta: ultima.status, variante: "neutral" as const });
  return (
    <div className="space-y-1 rounded-2xl border border-border px-4 py-3">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="font-medium">Ultimo resumen</span>
        <Badge variant={estado.variante}>{estado.etiqueta}</Badge>
        <span className="text-muted-foreground">del {dia(ultima.executionDate)}</span>
      </div>
      <p className="text-xs text-muted-foreground">{detalle(ultima)}</p>
      {ultima.lastError && (
        <p className="text-xs text-muted-foreground">
          <span className="font-medium text-foreground">
            {ultima.status === "SKIPPED" ? "Motivo: " : "Ultimo error: "}
          </span>
          {ultima.lastError}
        </p>
      )}
    </div>
  );
}
