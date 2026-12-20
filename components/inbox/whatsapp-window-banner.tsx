"use client";

import { AlertTriangle, Clock, FileText, Smartphone } from "lucide-react";

import {
  estadoVentanaWhatsApp,
  minutosRestantesVentana,
} from "@/lib/whatsapp-window";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/types";

/**
 * Aviso de la ventana gratis de WhatsApp encima de la caja de respuesta.
 *
 * Sin esto, quien abre un chat viejo solo se entera al fallar el envio. Con
 * el, ve con tiempo (3 h) que se cierra, y cuando ya cerro sabe las dos
 * formas de seguir: plantilla en Mezzi o el celular de WhatsApp Business.
 */
export function WhatsAppWindowBanner({ conversation }: { conversation: Conversation }) {
  const estado = estadoVentanaWhatsApp(conversation);
  if (estado == null || estado === "abierta") return null;

  const minutos = minutosRestantesVentana(conversation);
  const horas = minutos != null ? Math.max(1, Math.ceil(minutos / 60)) : null;

  if (estado === "por_cerrar") {
    return (
      <div
        className={cn(
          "mb-3 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3",
          "dark:border-amber-900/50 dark:bg-amber-950/40",
        )}
        role="status"
      >
        <Clock className="mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-400" strokeWidth={1.8} aria-hidden />
        <div className="min-w-0 text-[13px] leading-snug">
          <p className="font-semibold text-amber-950 dark:text-amber-100">
            WhatsApp se cierra en menos de {horas === 1 ? "1 hora" : `${horas} horas`}
          </p>
          <p className="mt-0.5 text-amber-900/80 dark:text-amber-200/80">
            Pasadas las 24 horas ya no podras escribir texto libre desde fuldu.
            Contesta ahora, o despues usa una plantilla aqui o escribele desde el
            celular de WhatsApp Business.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "mb-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3",
        "dark:border-red-900/50 dark:bg-red-950/40",
      )}
      role="status"
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-red-700 dark:text-red-400" strokeWidth={1.8} aria-hidden />
      <div className="min-w-0 text-[13px] leading-snug">
        <p className="font-semibold text-red-950 dark:text-red-100">
          Ya no puedes contestar con un mensaje libre desde fuldu
        </p>
        <p className="mt-1.5 text-red-900/80 dark:text-red-200/80">
          Pasaron las 24 horas. Tienes dos formas de escribirle:
        </p>
        <ul className="mt-1.5 space-y-1 text-red-900/90 dark:text-red-100/90">
          <li className="flex items-start gap-1.5">
            <FileText className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} aria-hidden />
            <span>
              Una <span className="font-medium">plantilla</span> desde fuldu
            </span>
          </li>
          <li className="flex items-start gap-1.5">
            <Smartphone className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.8} aria-hidden />
            <span>
              Directo desde el <span className="font-medium">celular</span> donde
              esta WhatsApp Business
            </span>
          </li>
        </ul>
      </div>
    </div>
  );
}
