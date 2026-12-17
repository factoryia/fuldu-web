"use client";

import { useState, useTransition } from "react";
import { AtSign, ChevronDown, MapPin, MessageCircle, Phone, UserRound, Mail } from "lucide-react";

import {
  attachPqrsEmailAction,
  changePqrsStatusAction,
  resendPqrsNotificationAction,
} from "@/lib/actions/pqrs";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PQRS_REPORTER_LABEL,
  PQRS_SOURCE_LABEL,
  PQRS_STATUS_LABEL,
  type PqrsCase,
} from "@/types";
import { PqrsAttachments } from "./pqrs-attachments";
import { TONO_ESTADO, TONO_TIPO, fechaCorta, siguientesEstados } from "./estado";

/**
 * Los casos, uno por fila, con el detalle desplegable debajo.
 *
 * Debajo y no en un dialogo, por lo mismo que en la agenda: un dialogo tapa la
 * lista justo cuando lo que se quiere es comparar este caso con los de al lado.
 */
export function PqrsList({ cases, businessId }: { cases: PqrsCase[]; businessId: string }) {
  const [abierto, setAbierto] = useState<string | null>(null);

  return (
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {cases.map((caso) => (
        <li key={caso.id}>
          <button
            type="button"
            onClick={() => setAbierto(abierto === caso.id ? null : caso.id)}
            aria-expanded={abierto === caso.id}
            className="flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-accent/50"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                {/* El ticket va primero: es lo que el cliente dice por telefono. */}
                <span className="font-mono text-xs tabular-nums text-muted-foreground">
                  {caso.ticketNumber}
                </span>
                <Badge variant={TONO_TIPO[caso.type]}>{caso.typeLabel}</Badge>
                <Badge variant={TONO_ESTADO[caso.status]}>
                  {PQRS_STATUS_LABEL[caso.status]}
                </Badge>
                {caso.moduleLabel && <Badge>{caso.moduleLabel}</Badge>}
                {caso.conversationId && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"
                    title="Lo registro un agente desde una conversacion"
                  >
                    <MessageCircle className="size-3" aria-hidden />
                    desde el chat
                  </span>
                )}
              </div>

              <p className={cn("text-sm", !caso.open && "opacity-70")}>{caso.subject}</p>
              <p className="truncate text-xs text-muted-foreground">
                {caso.anonymous ? "Anonimo" : caso.customerName} · {fechaCorta(caso.createdAt)}
              </p>
            </div>

            <ChevronDown
              className={cn(
                "size-4 shrink-0 text-muted-foreground transition-transform",
                abierto === caso.id && "rotate-180",
              )}
              aria-hidden
            />
          </button>

          {abierto === caso.id && <Detalle caso={caso} businessId={businessId} />}
        </li>
      ))}
    </ul>
  );
}

function Detalle({ caso, businessId }: { caso: PqrsCase; businessId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [reenviando, startReenvio] = useTransition();
  const [reenviado, setReenviado] = useState(false);

  function reenviar() {
    setError(null);
    setReenviado(false);
    startReenvio(async () => {
      const r = await resendPqrsNotificationAction(businessId, caso.id);
      if (r.ok) setReenviado(true);
      else setError(r.message);
    });
  }

  function mover(estado: (typeof caso)["status"]) {
    setError(null);
    startTransition(async () => {
      const r = await changePqrsStatusAction(businessId, caso.id, estado);
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <div className="space-y-4 border-t border-border bg-muted/30 px-4 py-4">
      <p className="whitespace-pre-wrap text-sm">{caso.description}</p>

      <dl className="grid gap-x-6 gap-y-1.5 text-xs sm:grid-cols-2">
        <Dato icon={UserRound} label="Reporta">
          {PQRS_REPORTER_LABEL[caso.reporter]}
          {caso.anonymous && " (anonimo)"}
        </Dato>
        <Dato icon={Phone} label="Telefono">
          {caso.customerPhone}
        </Dato>
        {caso.customerCity && (
          <Dato icon={MapPin} label="Ciudad">
            {caso.customerCity}
          </Dato>
        )}
        <Dato icon={AtSign} label="Correo">
          {caso.customerEmail ?? <span className="text-muted-foreground">sin correo</span>}
        </Dato>
      </dl>

      <p className="text-[11px] text-muted-foreground">
        Entro por {PQRS_SOURCE_LABEL[caso.source]}
        {caso.resolvedAt && ` · cerrado el ${fechaCorta(caso.resolvedAt)}`}
      </p>

      {/*
        Lo que prueba una queja casi nunca esta escrito: es la foto del plato o
        el pantallazo del cobro. Solo los casos que salieron de un chat pueden
        tenerlo, asi que a los demas ni se les pregunta.
      */}
      {caso.conversationId && (
        <PqrsAttachments businessId={businessId} caseId={caso.id} />
      )}

      {/*
        El correo se puede completar a mano porque el camino normal -el cliente
        responde al acuse con el suyo- no siempre ocurre: a veces lo dice por
        telefono. Sin esto, el unico arreglo seria registrar el caso otra vez y
        el cliente acabaria con dos tickets del mismo lio.
      */}
      {!caso.customerEmail && <AnotarCorreo businessId={businessId} caseId={caso.id} />}

      {error && <p className="text-xs text-destructive">{error}</p>}
      {reenviado && (
        <p className="text-xs text-[var(--success)]">
          Correo reenviado al area, con los archivos del chat.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {/*
          El aviso sale una sola vez, al registrar. Esto lo manda de nuevo con
          todo lo que el cliente dejo en el chat: sirve para los casos que
          salieron sin archivos y para los que el area no recibio.
        */}
        <Button variant="outline" size="sm" loading={reenviando} onClick={reenviar}>
          <Mail aria-hidden />
          Reenviar correo
        </Button>
        {siguientesEstados(caso.status).map((estado) => (
          <Button
            key={estado}
            variant="outline"
            size="sm"
            loading={pending}
            onClick={() => mover(estado)}
          >
            {estado === "ABIERTA" ? "Reabrir" : PQRS_STATUS_LABEL[estado]}
          </Button>
        ))}
      </div>
    </div>
  );
}

function AnotarCorreo({ businessId, caseId }: { businessId: string; caseId: string }) {
  const [valor, setValor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function guardar() {
    if (!valor.trim()) return;
    setError(null);
    startTransition(async () => {
      const r = await attachPqrsEmailAction(businessId, caseId, valor.trim());
      if (r.ok) setValor("");
      else setError(r.message);
    });
  }

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="email"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          placeholder="correo@delcliente.com"
          aria-label="Correo del cliente"
          className="h-9 max-w-xs"
        />
        <Button size="sm" variant="outline" loading={pending} onClick={guardar}>
          Anadir correo
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

function Dato({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Icon className="size-3 shrink-0 text-muted-foreground" aria-hidden />
      <dt className="text-muted-foreground">{label}:</dt>
      <dd className="min-w-0 truncate">{children}</dd>
    </div>
  );
}
