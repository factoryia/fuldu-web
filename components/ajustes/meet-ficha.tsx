"use client";

import Link from "next/link";
import { useTransition } from "react";
import { ArrowRight, ChevronLeft } from "lucide-react";

import { activarMeetAction, desactivarMeetAction } from "@/lib/actions/meet";
import { FICHA_MEET, INFO_MEET } from "@/lib/complementos";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LogoComplemento } from "@/components/ajustes/logo-complemento";

const CALENDARIO_HREF = "/ajustes/complementos/calendario?app=google";

/**
 * Google Meet: el unico complemento que se enciende en vez de conectarse.
 *
 * La ficha es la misma piel que Gmail o Calendar —atras, logo, capacidades,
 * informacion— porque si no, parece un recorte: dos avisos y un enlace
 * "Desactivar" en una pagina vacia. El tramite sigue siendo uno: un interruptor,
 * sin dialogo de Google.
 */
export function MeetFicha({
  businessId,
  activo,
  calendarioConectado,
  calendarioListo,
  calendarioEmail,
  calendarioNombre,
}: {
  businessId: string;
  activo: boolean;
  calendarioConectado: boolean;
  calendarioListo: boolean;
  calendarioEmail: string | null;
  calendarioNombre: string | null;
}) {
  const [pendiente, startTransition] = useTransition();
  const conectadoSinElegir = calendarioConectado && !calendarioListo;
  const texto = FICHA_MEET;

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href="/ajustes/complementos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Complementos
      </Link>

      <div className="mt-8">
        <LogoComplemento src="/logos/channels/google-meet.svg" alt="" size={56} />
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{texto.nombre}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{texto.subtitulo}</p>
          {activo && calendarioEmail && (
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {calendarioNombre ? `${calendarioNombre} · ` : ""}
              {calendarioEmail}
            </p>
          )}
        </div>

        {activo ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            loading={pendiente}
            disabled={pendiente}
            onClick={() =>
              startTransition(async () => {
                const r = await desactivarMeetAction(businessId);
                if (r.error) toast.error(r.error);
                else toast.success("Apagado. Las citas nuevas iran sin videollamada.");
              })
            }
          >
            Desactivar
          </Button>
        ) : (
          <Button
            type="button"
            className="rounded-full"
            loading={pendiente}
            disabled={pendiente || !calendarioListo}
            onClick={() =>
              startTransition(async () => {
                const r = await activarMeetAction(businessId);
                if (r.error) toast.error(r.error);
                else toast.success("Activo. Cada cita nueva llevara su enlace de Meet.");
              })
            }
          >
            Activar
          </Button>
        )}
      </div>

      {!calendarioListo && (
        <div className="mt-6">
          <Alert variant="warning">
            {conectadoSinElegir ? (
              <>
                Tienes Google Calendar conectado, pero falta{" "}
                <Link href={CALENDARIO_HREF} className="underline underline-offset-2">
                  elegir en que calendario
                </Link>{" "}
                se crean las citas. La sala de Meet va dentro de ese evento.
              </>
            ) : (
              <>
                Primero conecta{" "}
                <Link href={CALENDARIO_HREF} className="underline underline-offset-2">
                  Google Calendar
                </Link>
                : sin evento no hay donde poner la sala.
              </>
            )}
          </Alert>
        </div>
      )}

      {calendarioListo && (
        <section className="mt-8">
          <h2 className="text-sm font-medium">Donde se crea la sala</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Dentro del evento, en el calendario que ya elegiste.
          </p>
          <Link
            href={CALENDARIO_HREF}
            className="mt-3 flex items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm transition-colors hover:bg-muted/70"
          >
            <LogoComplemento src="/logos/channels/google-calendar.svg" alt="" size={32} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">
                {calendarioNombre ?? "Google Calendar"}
              </span>
              {calendarioEmail && (
                <span className="block truncate text-xs text-muted-foreground">
                  {calendarioEmail}
                </span>
              )}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {activo ? "En uso" : "Listo"}
            </span>
          </Link>
        </section>
      )}

      <ul className="mt-8 space-y-2 rounded-2xl bg-muted/60 p-3 sm:p-4">
        {texto.capacidades.map((linea) => (
          <li
            key={linea}
            className="flex items-center gap-3 rounded-full bg-background px-4 py-3 text-sm shadow-sm ring-1 ring-border/60"
          >
            <span className="min-w-0 flex-1 leading-snug">{linea}</span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm text-muted-foreground">{texto.descripcion}</p>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Aplicacion</h2>
        <div className="mt-3 flex items-center gap-2.5">
          <LogoComplemento src="/logos/channels/google-meet.svg" size={22} />
          <span className="text-sm">{texto.aplicacion}</span>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-sm font-medium">Informacion</h2>
        <dl className="mt-3 divide-y divide-border border-t border-border text-sm">
          <Info fila="Funcionalidades" valor={INFO_MEET.funcionalidades} />
          <Info fila="Depende de" valor={INFO_MEET.depende} />
          <Info fila="Categoria" valor={INFO_MEET.categoria} />
          <Info fila="Desarrollador" valor={INFO_MEET.desarrollador} />
          <Info fila="Version" valor={INFO_MEET.version} />
        </dl>
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{texto.aviso}</p>
      </section>
    </div>
  );
}

function Info({ fila, valor }: { fila: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3">
      <dt className="text-muted-foreground">{fila}</dt>
      <dd className="text-right">{valor}</dd>
    </div>
  );
}
