"use client";

import { useRouter } from "next/navigation";

import { MetaSignupButton } from "@/components/cuentas/meta-signup-button";
import type { MetaSetup } from "@/types";

/**
 * El ultimo tramo del alta cuando el negocio eligio WhatsApp con Meta.
 *
 * Va aparte del paso del canal porque no es un formulario: la conexion ocurre
 * en una ventana de Meta y termina cuando esa ventana termina, no cuando se
 * pulsa "Continuar". Meterlo en el mismo paso obligaria a fingir un envio que
 * no existe.
 *
 * Al terminar se avanza con router.refresh() antes del push: el paso siguiente
 * lee el estado del negocio desde el servidor, y sin refrescar leeria el de
 * antes de conectar y diria que falta la bandeja.
 */
export function MetaConnectStep({
  businessId,
  setup,
  modo,
}: {
  businessId: string;
  setup: MetaSetup;
  /** Lo elegido en el paso anterior: sin el, el numero del celular entraba como nuevo. */
  modo: "api" | "coexistencia";
}) {
  const router = useRouter();

  return (
    <MetaSignupButton
      businessId={businessId}
      setup={setup}
      modo={modo}
      onConnected={() => {
        router.refresh();
        router.push("/onboarding/listo");
      }}
    />
  );
}
