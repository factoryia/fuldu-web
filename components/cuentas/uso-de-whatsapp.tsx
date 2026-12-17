import { ExternalLink } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import type { UsoDeWhatsapp, UsoDeWhatsappCanal } from "@/types";

/** Donde el negocio pone su tarjeta. Es de Meta: mezzi no cobra estos mensajes. */
export const PAGOS_EN_META = "https://business.facebook.com/wa/manage/home/";

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
  "septiembre", "octubre", "noviembre", "diciembre"];

function nombreDelMes(mes: string) {
  const [, m] = mes.split("-");
  return MESES[Number(m) - 1] ?? mes;
}

const miles = (n: number) => n.toLocaleString("es-CO");

/**
 * Lo que cobra Meta por WhatsApp, numero por numero.
 *
 * Mezzi es proveedor de tecnologia: cada negocio paga a Meta con su propia
 * tarjeta y mezzi no cobra nada de esto. Esta tarjeta existe para que el
 * negocio sepa, sin abrir el WhatsApp Manager, cuando le va a hacer falta:
 * al mandar plantillas, y al pasar de las 1.000 respuestas gratis del mes.
 *
 * Los numeros son una estimacion desde mezzi (Meta cobra lo entregado y aqui se
 * cuenta lo enviado): sirven para avisar a tiempo, no para conciliar una factura.
 */
export function UsoDeWhatsappPanel({ uso }: { uso: UsoDeWhatsapp }) {
  if (uso.canales.length === 0) return null;
  const sinPago = uso.canales.filter((c) => c.faltaDePagoDesde);

  return (
    <section className="mb-6 space-y-3" aria-labelledby="uso-whatsapp">
      <div>
        <h2 id="uso-whatsapp" className="text-sm font-medium">
          Lo que cobra Meta este mes
        </h2>
        <p className="text-xs text-muted-foreground">
          Las respuestas a tus clientes son gratis hasta {miles(uso.gratisPorMes)} al mes por
          numero. Las plantillas (recordatorios, confirmaciones, campanas) Meta las cobra todas.
          Meta te las cobra directo a la tarjeta de tu cuenta de WhatsApp; mezzi no cobra nada de
          esto.
        </p>
      </div>

      {sinPago.length > 0 && (
        <Alert variant="error" title="Meta esta frenando tus envios por falta de pago">
          Tu cuenta de WhatsApp no tiene un metodo de pago y Meta rechazo un envio. Hasta que lo
          agregues no salen plantillas y, pasadas las {miles(uso.gratisPorMes)} respuestas gratis,
          tampoco las respuestas.{" "}
          <EnlaceAMeta>Agregar metodo de pago en Meta</EnlaceAMeta>
        </Alert>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {uso.canales.map((c) => (
          <Canal key={c.channelId} canal={c} gratis={uso.gratisPorMes} />
        ))}
      </ul>

      {sinPago.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Para enviar plantillas, o para seguir respondiendo despues de las{" "}
          {miles(uso.gratisPorMes)} gratis, tu cuenta de WhatsApp necesita un metodo de pago en
          Meta: WhatsApp Manager → Configuracion de pago.{" "}
          <EnlaceAMeta>Abrir WhatsApp Manager</EnlaceAMeta>
        </p>
      )}
    </section>
  );
}

function Canal({ canal, gratis }: { canal: UsoDeWhatsappCanal; gratis: number }) {
  const porcentaje = Math.min(100, Math.round((canal.respuestas / gratis) * 100));
  const pasado = canal.respuestasCobradas > 0;

  return (
    <li className="rounded-xl border border-border p-4">
      <p className="text-xs text-muted-foreground">
        {canal.numero ?? "Numero de WhatsApp"} · {nombreDelMes(canal.mes)}
      </p>

      <p className="mt-2 text-sm">
        <span className="text-xl font-semibold tabular-nums">{miles(canal.respuestas)}</span>
        <span className="text-muted-foreground"> de {miles(gratis)} respuestas gratis</span>
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Respuestas gratis usadas"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
      >
        <div
          className={cn(
            "h-full rounded-full",
            pasado || canal.cercaDelLimite ? "bg-[var(--warning)]" : "bg-primary",
          )}
          style={{ width: `${Math.max(porcentaje, canal.respuestas ? 2 : 0)}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        {pasado
          ? `Pasaste las gratis: Meta cobra ${miles(canal.respuestasCobradas)} respuestas este mes.`
          : canal.cercaDelLimite
            ? `Te quedan ${miles(canal.gratisRestantes)} gratis. Despues Meta las cobra a tu tarjeta.`
            : `Te quedan ${miles(canal.gratisRestantes)} gratis este mes.`}
      </p>

      <p className="mt-3 border-t border-border pt-3 text-sm">
        <span className="font-semibold tabular-nums">{miles(canal.plantillas)}</span>{" "}
        <span className="text-muted-foreground">
          {canal.plantillas === 1 ? "plantilla enviada" : "plantillas enviadas"} · Meta cobra cada una
        </span>
      </p>
    </li>
  );
}

function EnlaceAMeta({ children }: { children: React.ReactNode }) {
  return (
    <a
      href={PAGOS_EN_META}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 font-medium underline underline-offset-2"
    >
      {children}
      <ExternalLink className="size-3" aria-hidden />
    </a>
  );
}
