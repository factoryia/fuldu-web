"use client";

import { useActionState, useState } from "react";

import { saveChannelAction, type StepState } from "@/lib/actions/onboarding";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthDialog } from "@/components/auth/auth-dialog";
import { AuthField } from "@/components/auth/auth-field";
import { PasswordInput } from "@/components/auth/password-input";
import { authControl } from "@/components/auth/control";
import { ChoiceCards } from "@/components/onboarding/choice-cards";
import { CopyField } from "@/components/integracion/copy-field";
import { CHANNEL_OPTIONS, usaDialogoDeMeta } from "@/lib/channels";
import type { ChannelChoice, Setup } from "@/types";

const initialState: StepState = {};

/**
 * Las tres formas de conectar WhatsApp. Las opciones (logo, texto y docs)
 * viven en lib/channels.ts para que Integracion y este paso no se desalineen.
 */
export function ChannelForm({ setup }: { setup: Setup }) {
  const [state, formAction, pending] = useActionState(saveChannelAction, initialState);
  const [choice, setChoice] = useState<ChannelChoice | null>(setup.channel);

  /*
    Las credenciales viven en un modal y no debajo de las tarjetas.

    Desplegadas ahi estiraban la card hasta obligar a hacer scroll, justo en el
    paso donde hay que copiar una URL a otra pestana y volver. En un modal el
    paso conserva su forma y lo que se pide queda aislado de lo que ya se
    eligio.

    No hay estado de "abierto": el modal esta abierto exactamente mientras la
    opcion elegida sea la que necesita credenciales. Cerrarlo deshace la
    eleccion, que es lo que significa echarse atras. Dos estados para la misma
    verdad se acaban contradiciendo.
  */
  const pideCredenciales = choice === "OWN_PROVIDER";

  // Con Meta este boton no conecta nada: solo guarda la eleccion y lleva al
  // paso donde se abre la ventana de Meta. Decir "Conectar" aqui prometeria
  // algo que no pasa todavia.
  const soloContinua = choice != null && usaDialogoDeMeta(choice);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      <ChoiceCards
        name="choice"
        options={CHANNEL_OPTIONS}
        value={choice}
        onChange={(v) => setChoice(v as ChannelChoice)}
        columns={3}
        disabled={pending}
      />

      <AuthButton
        loading={pending}
        loadingLabel={soloContinua ? "Un momento..." : "Conectando..."}
        disabled={!choice}
      >
        {soloContinua ? "Continuar" : "Conectar WhatsApp"}
      </AuthButton>

      {pideCredenciales && (
        // Dentro del <form> a proposito: aunque el modal se pinte en el top
        // layer, sus campos pertenecen a este formulario por el arbol del DOM y
        // viajan en el mismo envio.
        <AuthDialog
          title="Conecta tu cuenta de YCloud"
          description="Necesitamos tu API key y tu numero. Las validamos contra YCloud antes de guardarlas."
          // Cerrar es echarse atras: la eleccion se deshace. Devolverla a lo
          // que hubiera guardado no serviria, porque si coincidiera con lo que
          // esta elegido React no re-renderizaria y el modal quedaria montado
          // pero invisible, sin forma de volver a abrirlo.
          onClose={() => setChoice(null)}
        >
          {/*
            `min-w-0` en el fieldset: los navegadores le aplican
            `min-width: min-content`, y la URL del webhook no tiene espacios
            donde partirse, asi que el fieldset se negaba a encoger y se salia
            del modal. Es la misma razon por la que un <fieldset> rompe layouts
            de flex con contenido largo.
          */}
          <fieldset disabled={pending} className="flex min-w-0 flex-col gap-5">
            <legend className="sr-only">Datos de tu proveedor</legend>

            {/*
              La URL va primero: hay que pegarla en el panel del proveedor ANTES
              de que los mensajes empiecen a llegar. Debajo de los campos seria
              el paso que todo el mundo se salta y luego no entiende por que no
              entra nada.
            */}
            <div className="space-y-1.5">
              <p className="text-xs text-auth-subtle">
                1. Pega esta direccion en tu proveedor como URL de webhook:
              </p>
              <CopyField label="URL de webhook" value={setup.ownWebhookUrl} />
            </div>

            <div className="space-y-4">
              <p className="text-xs text-auth-subtle">2. Trae tus credenciales:</p>

              <AuthField label="Tu API key" htmlFor="apiKey" error={state.fieldErrors?.apiKey}>
                <PasswordInput name="apiKey" autoComplete="off" className="font-mono" />
              </AuthField>

              <AuthField
                label="Tu numero de WhatsApp"
                htmlFor="senderPhone"
                hint="Con indicativo del pais."
                error={state.fieldErrors?.senderPhone}
              >
                <Input
                  name="senderPhone"
                  type="tel"
                  inputMode="tel"
                  placeholder="+573001112233"
                  defaultValue={setup.senderRef ?? ""}
                  className={`${authControl} font-mono`}
                />
              </AuthField>
            </div>

            <AuthButton loading={pending} loadingLabel="Validando tu cuenta...">
              Conectar WhatsApp
            </AuthButton>
          </fieldset>
        </AuthDialog>
      )}
    </form>
  );
}
