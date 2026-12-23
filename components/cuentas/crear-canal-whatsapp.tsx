"use client";

import { useState, type ReactNode } from "react";

import { EnlaceDeConexion } from "@/components/cuentas/enlace-de-conexion";
import { MetaSignupButton } from "@/components/cuentas/meta-signup-button";
import { IntegrationPanel } from "@/components/integracion/integration-panel";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { NUMERO_DEL_CELULAR, NUMERO_NUEVO } from "@/lib/channels";
import type { Integration, MetaSetup } from "@/types";

/**
 * Elegir como se conecta el numero: Cloud API o coexistencia con el celular.
 *
 * Es el mismo cruce que pone Meta al crear un canal. Las dos opciones abren
 * el Embedded Signup; cambia el `featureType` que se le manda.
 *
 * Y YCloud, con la API key de la cuenta del negocio (Pachamama, 28 oct 2026).
 * Antes solo se llegaba a YCloud desde la tarjeta de un numero de YCloud ya
 * conectado: un negocio que estaba en Meta no tenia por donde pasarse.
 */
export function CrearCanalWhatsApp({
  businessId,
  setup,
  onClose,
  onConnected,
  onAmbiguous,
  integration,
  enYcloud = false,
}: {
  businessId: string;
  setup: MetaSetup;
  /** Sin ella no se ofrece YCloud. */
  integration?: Integration;
  /** Abre ya en el formulario de YCloud. */
  enYcloud?: boolean;
  onClose: () => void;
  onConnected: () => void;
  /** La cuenta tiene varios numeros y hay que elegir cual: se cierra y se eligen fuera. */
  onAmbiguous: () => void;
}) {
  const [ycloud, setYcloud] = useState(enYcloud);

  if (ycloud && integration) {
    return (
      <Dialog title="Conectar con YCloud" onClose={onClose} size="xl">
        <div className="w-full space-y-4">
          <Alert variant="info">
            Si este mismo numero ya esta conectado aqui por Meta, pulsa primero{" "}
            <strong>Desconectar</strong> en su fila: conectado por los dos
            caminos, el agente contestaria dos veces.
          </Alert>
          <IntegrationPanel business={integration} inicial="OWN_PROVIDER" />
          <Button variant="secondary" onClick={() => setYcloud(false)}>
            Volver
          </Button>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog title="Conecta tu WhatsApp" onClose={onClose} size="xl">
      {!setup.ready ? (
        <Alert variant="info">
          Falta configurar las credenciales de la app de Meta en el servidor. Sin ellas no
          se puede conectar una cuenta de WhatsApp.
        </Alert>
      ) : (
        <>
          <p className="mb-3 text-base font-medium">¿Qué número vas a conectar?</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Opcion logo="/logos/whatsapp.svg" {...NUMERO_NUEVO}>
              <MetaSignupButton
                businessId={businessId}
                setup={setup}
                modo="api"
                etiqueta="Conectar número nuevo"
                compacto
                onConnected={onConnected}
                onAmbiguous={onAmbiguous}
              />
            </Opcion>
            <Opcion
              logo="/logos/whatsapp-coexist.svg"
              {...NUMERO_DEL_CELULAR}
              nota="¿Lo tienes en el WhatsApp normal? Pásalo primero a la app WhatsApp Business."
            >
              <MetaSignupButton
                businessId={businessId}
                setup={setup}
                modo="coexistencia"
                etiqueta="Conectar el de mi celular"
                compacto
                onConnected={onConnected}
                onAmbiguous={onAmbiguous}
              />
            </Opcion>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">
            Se abre una ventana de Facebook: entra con la cuenta que administra tu empresa.
          </p>
        </>
      )}
      {setup.ready && (
        <div className="mt-4">
          <EnlaceDeConexion businessId={businessId} />
        </div>
      )}
      {integration && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
          <p className="text-sm">
            <span className="font-medium">¿Tu número ya está en YCloud?</span>{" "}
            <span className="text-muted-foreground">Conéctalo con la API key de esa cuenta.</span>
          </p>
          <Button variant="secondary" onClick={() => setYcloud(true)}>
            Conectar con YCloud
          </Button>
        </div>
      )}
    </Dialog>
  );
}

function Opcion({
  logo,
  titulo,
  detalle,
  nota,
  children,
}: {
  logo: string;
  titulo: string;
  detalle: string;
  nota?: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border p-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo} alt="" width={40} height={40} className="size-10 rounded-xl" />
      <div>
        <h3 className="text-base font-semibold tracking-tight">{titulo}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{detalle}</p>
        {nota && <p className="mt-2 text-xs text-muted-foreground">{nota}</p>}
      </div>
      <div className="mt-auto">{children}</div>
    </article>
  );
}
