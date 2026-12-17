"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { connectMetaNumberAction } from "@/lib/actions/meta";
import { formatWhatsApp } from "@/lib/format";
import type { MetaNumberCandidate } from "@/types";

/**
 * Los numeros de la cuenta de WhatsApp Business que todavia no son canal,
 * con un boton por numero.
 *
 * Existe porque el dialogo de Meta no siempre dice que numero se conecto, y
 * cuando la cuenta tiene varios, el servidor no elige por el negocio: vincula
 * la cuenta, para aqui, y lista los candidatos. Cada boton lleva el id de
 * Meta de SU numero. No hay "el primero", ni un indice de la lista, ni un
 * numero elegido por defecto: se conecta exactamente el que se pulsa.
 */
export function NumerosDisponibles({
  businessId,
  candidatos,
  coexistence,
  destacado = false,
  onConectado,
  onError,
}: {
  businessId: string;
  candidatos: MetaNumberCandidate[];
  /** Si la plataforma ofrece coexistencia: es el valor inicial de la casilla. */
  coexistence: boolean;
  /** true justo despues de que el dialogo dejara la eleccion pendiente. */
  destacado?: boolean;
  onConectado?: () => void;
  onError?: (mensaje: string) => void;
}) {
  const [coexistencia, setCoexistencia] = useState(coexistence);
  const libres = candidatos.filter((c) => c.channelId === null);

  if (libres.length === 0) return null;

  return (
    <section
      data-testid="numeros-disponibles"
      className={`overflow-hidden rounded-xl border bg-card ${destacado ? "border-primary" : "border-border"}`}
    >
      <div className="px-5 py-4">
        <p className="text-sm font-semibold">Numeros disponibles en la cuenta</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {destacado
            ? "La cuenta tiene varios numeros y el dialogo no dijo cual conectar. Elige el numero: solo ese se conecta."
            : "Numeros de tu cuenta de WhatsApp Business que todavia no estan conectados."}
        </p>
        <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <input
            id="coexistencia-del-numero"
            type="checkbox"
            checked={coexistencia}
            onChange={(e) => setCoexistencia(e.target.checked)}
            className="size-3.5"
          />
          El numero ya esta en la app de WhatsApp Business (coexistencia)
        </label>
      </div>
      <ul className="border-t border-border">
        {libres.map((c) => (
          <li
            key={c.phoneNumberId}
            data-testid={`candidato-${c.phoneNumberId}`}
            className="flex items-center justify-between gap-3 border-b border-border px-5 py-3 last:border-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-medium tabular-nums tracking-tight">
                {c.displayNumber ? formatWhatsApp(c.displayNumber) : "Sin numero"}
              </p>
              {c.verifiedName && (
                <p className="mt-0.5 truncate text-xs text-foreground">{c.verifiedName}</p>
              )}
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                ID {c.phoneNumberId}
              </p>
            </div>
            <ConectarNumero
              businessId={businessId}
              phoneNumberId={c.phoneNumberId}
              coexistence={coexistencia}
              onConectado={onConectado}
              onError={onError}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Conecta UN numero: el suyo, por su id. */
function ConectarNumero({
  businessId,
  phoneNumberId,
  coexistence,
  onConectado,
  onError,
}: {
  businessId: string;
  phoneNumberId: string;
  coexistence: boolean;
  onConectado?: () => void;
  onError?: (mensaje: string) => void;
}) {
  const [pendiente, iniciar] = useTransition();

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={pendiente}
      data-phone-number-id={phoneNumberId}
      aria-label={`Conectar el numero ${phoneNumberId}`}
      onClick={() =>
        iniciar(async () => {
          const r = await connectMetaNumberAction(businessId, { phoneNumberId, coexistence });
          if (r.error) onError?.(r.error);
          else onConectado?.();
        })
      }
    >
      {pendiente && <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden />}
      Conectar
    </Button>
  );
}
