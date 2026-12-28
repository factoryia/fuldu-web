"use client";

import { useState } from "react";
import { FileText, Flag, MessageCircle, Play } from "lucide-react";

import { fechaCorta, fechaYHora, miles, RESULTADO, whatsappCon } from "@/lib/flota";
import { COMBUSTIBLE_DE_SERVICIO, ESTADO_SERVICIO, fechaLarga, horario, lugar, pasoDe } from "@/lib/programacion";
import { FinalizarServicio, IniciarServicio } from "@/components/flota/viaje";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import type { Servicio } from "@/types";

type Dato = readonly [string, React.ReactNode];

function Tarjeta({ titulo, datos, children }: { titulo: string; datos: readonly Dato[]; children?: React.ReactNode }) {
  return (
    <section aria-label={titulo} className="rounded-xl border border-border bg-card p-4">
      <h3 className="mb-3 text-sm font-semibold">{titulo}</h3>
      <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[9rem_1fr]">
        {datos
          .filter(([, valor]) => valor != null && valor !== "")
          .map(([que, valor]) => (
            <div key={que} className="sm:contents">
              <dt className="text-muted-foreground">{que}</dt>
              <dd className="break-words">{valor}</dd>
            </div>
          ))}
      </dl>
      {children}
    </section>
  );
}

/** Un servicio de principio a fin, con el boton de lo que sigue siempre a la vista. */
export function ServicioDetalle({
  businessId,
  servicio: s,
  hoy,
  puedeMover,
  puedeRepetir,
  verPreoperacional,
}: {
  businessId: string;
  servicio: Servicio;
  hoy: string;
  /** Hacer el preoperacional, iniciar y finalizar. */
  puedeMover: boolean;
  /** Volver a inspeccionar uno que quedo no apto: solo quien programa. */
  puedeRepetir: boolean;
  /** Si puede abrir el preoperacional completo. */
  verPreoperacional: boolean;
}) {
  const [abierto, setAbierto] = useState<"iniciar" | "finalizar" | null>(null);
  const paso = pasoDe(s, hoy);
  const { preoperacional: p, inicio, cierre } = s;
  const inspeccion = `/flota/servicios/${s.id}/preoperacional`;

  const siguiente = !puedeMover ? null : paso === "PREOPERACIONAL" ? (
    <ButtonLink href={inspeccion} className="h-12 w-full text-base">
      Hacer preoperacional
    </ButtonLink>
  ) : paso === "INICIAR" ? (
    <Button className="h-12 w-full text-base" onClick={() => setAbierto("iniciar")}>
      <Play aria-hidden />
      Iniciar servicio
    </Button>
  ) : paso === "FINALIZAR" ? (
    <Button className="h-12 w-full text-base" onClick={() => setAbierto("finalizar")}>
      <Flag aria-hidden />
      Finalizar servicio
    </Button>
  ) : paso === "NO_APTO" && puedeRepetir ? (
    <ButtonLink href={inspeccion} variant="outline" className="h-12 w-full text-base">
      Hacer otro preoperacional
    </ButtonLink>
  ) : null;

  return (
    <article aria-label={`Servicio ${s.numero}`} className="mx-auto w-full max-w-2xl space-y-4">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="text-lg font-semibold tabular-nums">{s.numero}</h2>
        <Badge variant={ESTADO_SERVICIO[s.estado].variant}>{ESTADO_SERVICIO[s.estado].label}</Badge>
      </header>

      {paso === "SIN_ASIGNAR" && <Alert variant="warning">Falta asignarle vehículo y conductor.</Alert>}
      {paso === "TODAVIA_NO" && <Alert>El preoperacional y el inicio se hacen el día del servicio.</Alert>}
      {paso === "NO_APTO" && (
        <Alert variant="error" title="Vehículo no apto">
          Este vehículo no puede salir. Habla con quien programa para que lo cambie.
        </Alert>
      )}

      <Tarjeta
        titulo="Servicio"
        datos={[
          ["Fecha", <span key="f" className="inline-block first-letter:uppercase">{fechaLarga(s.fecha)}</span>],
          ["Horario", horario(s)],
          ["Origen", lugar(s.origen, s.origenDireccion)],
          ["Destino", lugar(s.destino, s.destinoDireccion)],
          ["Ruta", s.ruta],
          ["Vehículo", s.vehiculo && `${s.vehiculo.placa} · ${s.vehiculo.nombre}`],
          ["Conductor", s.conductor?.nombre],
          ["Pasajeros", [s.pasajeros, s.pasajerosDescripcion].filter(Boolean).join(" · ")],
          ["Observaciones", s.observaciones],
        ]}
      />

      <Tarjeta
        titulo="Cliente"
        datos={[
          ["Contrato", `${s.contrato} · ${s.cliente}`],
          ["Contacto", s.contacto],
          ["Teléfono", s.contactoTelefono && <a key="t" className="underline" href={`tel:${s.contactoTelefono}`}>{s.contactoTelefono}</a>],
        ]}
      >
        {s.contactoTelefono && (
          <a
            href={whatsappCon(`Hola, le escribo por el servicio ${s.numero} del ${fechaCorta(s.fecha)}.`, s.contactoTelefono)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium underline"
          >
            <MessageCircle className="size-4" aria-hidden />
            Escribir por WhatsApp
          </a>
        )}
      </Tarjeta>

      {p && (
        <Tarjeta
          titulo="Preoperacional"
          datos={[
            ["Resultado", <Badge key="r" variant={RESULTADO[p.resultado].variant}>{RESULTADO[p.resultado].label}</Badge>],
            ["Fecha", fechaCorta(p.fecha)],
            ["Kilometraje", p.kilometraje != null && `${miles(p.kilometraje)} km`],
          ]}
        >
          {verPreoperacional && (
            <ButtonLink href={`/flota/preoperacionales/${p.id}`} variant="outline" size="sm" className="mt-3">
              Ver completo
            </ButtonLink>
          )}
        </Tarjeta>
      )}

      {inicio && (
        <Tarjeta
          titulo="Inicio"
          datos={[
            ["Salió", fechaYHora(inicio.cuando)],
            ["Kilometraje", `${miles(inicio.kilometraje)} km`],
            ["Combustible", COMBUSTIBLE_DE_SERVICIO[inicio.combustible]],
            ["Notas", inicio.notas],
          ]}
        />
      )}

      {cierre && inicio && (
        <Tarjeta
          titulo="Confirmación"
          datos={[
            ["Terminó", fechaYHora(cierre.cuando)],
            ["Kilometraje", `${miles(cierre.kilometraje)} km (recorrió ${miles(cierre.kilometraje - inicio.kilometraje)} km)`],
            ["Galones", cierre.galones],
            ["Origen", lugar(cierre.origen, cierre.origenDetalle)],
            ["Destino", lugar(cierre.destino, cierre.destinoDetalle)],
            ["Recibió", `${cierre.recibe} · ${cierre.recibeDocumento}`],
            ["Observaciones", cierre.notas],
          ]}
        >
          <a
            href={`/api/flota/servicios/${s.id}/confirmacion`}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium underline"
          >
            <FileText className="size-4" aria-hidden />
            Confirmación firmada en PDF
          </a>
        </Tarjeta>
      )}

      {siguiente && <div className="sticky bottom-0 -mx-1 bg-background px-1 py-3">{siguiente}</div>}
      {abierto === "iniciar" && <IniciarServicio businessId={businessId} servicio={s} onCerrar={() => setAbierto(null)} />}
      {abierto === "finalizar" && <FinalizarServicio businessId={businessId} servicio={s} onCerrar={() => setAbierto(null)} />}
    </article>
  );
}
