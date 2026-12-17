import Link from "next/link";
import { Bot, CalendarDays, Clock, Inbox, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Los numeros del dia, en una sola franja.
 *
 * Una franja y no cuatro cajas: son datos de la misma pregunta ("como va
 * hoy"), y verlos juntos es lo que permite leerlos de un vistazo. Cada uno
 * lleva a donde se actua sobre el.
 */
export function Hoy({
  esperan,
  citas,
  conAgenda,
  resueltoPorIa,
  primeraRespuesta,
  periodo,
}: {
  esperan: number;
  citas: number;
  conAgenda: boolean;
  /** Porcentaje de respuestas que dio la IA en el periodo; null sin datos. */
  resueltoPorIa: number | null;
  primeraRespuesta: string;
  periodo: number;
}) {
  const cifras: {
    Icono: LucideIcon;
    etiqueta: string;
    valor: string;
    detalle: string;
    href: string;
    alerta?: boolean;
  }[] = [
    {
      Icono: Inbox,
      etiqueta: "Esperan respuesta",
      valor: String(esperan),
      detalle: esperan === 0 ? "nadie espera" : esperan === 1 ? "chat sin leer" : "chats sin leer",
      href: "/inbox",
      alerta: esperan > 0,
    },
    ...(conAgenda
      ? [
          {
            Icono: CalendarDays,
            etiqueta: "Citas de hoy",
            valor: String(citas),
            detalle: citas === 0 ? "sin citas" : "en tu agenda",
            href: "/agenda",
          },
        ]
      : []),
    {
      Icono: Bot,
      etiqueta: "Contesto la IA",
      valor: resueltoPorIa === null ? "—" : `${resueltoPorIa}%`,
      detalle: `de las respuestas, ${periodo} dias`,
      href: `/analitica?dias=${periodo}`,
    },
    {
      Icono: Clock,
      etiqueta: "Primera respuesta",
      valor: primeraRespuesta,
      detalle: `tiempo tipico, ${periodo} dias`,
      href: `/analitica?dias=${periodo}`,
    },
  ];

  return (
    // gap-px sobre el color del borde: los separadores salen solos, en la
    // disposicion que sea, sin calcular cual celda lleva borde a que lado.
    <dl
      className={cn(
        "grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2",
        cifras.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3",
      )}
    >
      {cifras.map((c) => (
        <Link
          key={c.etiqueta}
          href={c.href}
          className="flex items-start gap-3 bg-card px-5 py-4 transition-colors hover:bg-muted/50"
        >
          <span
            className={cn(
              "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg",
              c.alerta ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
            )}
          >
            <c.Icono className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <dt className="text-xs text-muted-foreground">{c.etiqueta}</dt>
            <dd className="mt-0.5 text-2xl font-semibold leading-none tabular-nums tracking-tight">{c.valor}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{c.detalle}</dd>
          </span>
        </Link>
      ))}
    </dl>
  );
}
