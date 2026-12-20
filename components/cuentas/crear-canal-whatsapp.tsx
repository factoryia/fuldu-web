"use client";

import { useState, type ReactNode } from "react";

import { EnlaceDeConexion } from "@/components/cuentas/enlace-de-conexion";
import { MetaSignupButton } from "@/components/cuentas/meta-signup-button";
import { IntegrationPanel } from "@/components/integracion/integration-panel";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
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
    <Dialog title="Crear canal" onClose={onClose} size="xl">
      {setup.ready && <EnlaceDeConexion businessId={businessId} />}
      {integration && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logos/ycloud.png" alt="" className="h-6 w-auto" />
            <p className="text-sm text-muted-foreground">
              ¿El numero esta en YCloud? Conectalo con la API key de tu cuenta.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setYcloud(true)}>
            Conectar con YCloud
          </Button>
        </div>
      )}
      {!setup.ready ? (
        <Alert variant="info">
          Falta configurar las credenciales de la app de Meta en el servidor. Sin ellas no
          se puede conectar una cuenta de WhatsApp.
        </Alert>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Opcion
            variante="api"
            logo="/logos/whatsapp.svg"
            titulo="API de WhatsApp Business"
            detalle="Para empresas que atienden a clientes a escala desde Chats, con acceso programatico al numero."
          >
            <MetaSignupButton
              businessId={businessId}
              setup={setup}
              modo="api"
              etiqueta="Comience"
              conFlecha
              compacto
              onConnected={onConnected}
              onAmbiguous={onAmbiguous}
            />
          </Opcion>
          <Opcion
            variante="coexistencia"
            logo="/logos/whatsapp-coexist.svg"
            titulo="Coexistencia de la aplicacion WhatsApp Business"
            detalle="Registrate con tu cuenta y numero de WhatsApp Business existentes. El celular sigue funcionando."
          >
            <MetaSignupButton
              businessId={businessId}
              setup={setup}
              modo="coexistencia"
              etiqueta="Comience"
              compacto
              onConnected={onConnected}
              onAmbiguous={onAmbiguous}
            />
          </Opcion>
        </div>
      )}
    </Dialog>
  );
}

function Opcion({
  variante,
  logo,
  titulo,
  detalle,
  children,
}: {
  variante: "api" | "coexistencia";
  logo: string;
  titulo: string;
  detalle: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-border">
      {variante === "api" ? <PortadaApi /> : <PortadaCoexistencia logo={logo} />}
      <div className="flex flex-1 flex-col gap-4 p-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" width={40} height={40} className="size-10 rounded-xl" />
        <div>
          <h3 className="text-sm font-semibold tracking-tight">{titulo}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{detalle}</p>
        </div>
        <div className="mt-auto">{children}</div>
      </div>
    </article>
  );
}

function PortadaApi() {
  return (
    <div className="relative h-40 overflow-hidden bg-muted">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,currentColor_1px,transparent_1px)] bg-size-[14px_14px] text-foreground opacity-[0.07]" />
      <div className="relative flex h-full items-end justify-center gap-2 px-4 pb-5">
        <Chip>Chats</Chip>
        <Chip>Plantillas</Chip>
        <Chip>API</Chip>
      </div>
    </div>
  );
}

function PortadaCoexistencia({ logo }: { logo: string }) {
  return (
    <div className="relative flex h-40 items-center justify-center overflow-hidden bg-muted">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,currentColor_1px,transparent_1px)] bg-size-[14px_14px] text-foreground opacity-[0.05]" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logo}
        alt=""
        width={72}
        height={72}
        className="relative size-18 rounded-2xl"
      />
    </div>
  );
}

function Chip({ children }: { children: string }) {
  return (
    <span className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-[11px] font-medium shadow-sm">
      {children}
    </span>
  );
}
