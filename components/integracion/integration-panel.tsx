"use client";

import { useActionState, useState } from "react";
import { AlertTriangle, Check, Plug, RefreshCw } from "lucide-react";

import { saveIntegrationAction, type IntegrationState } from "@/lib/actions/integration";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { ChannelPicker } from "./channel-picker";
import { ProviderDocs } from "./provider-docs";
import { WhatsAppChannel } from "./whatsapp-channel";
import { channelOf, optionOf, providerOf } from "@/lib/channels";
import { CHANNEL_LABEL, type ChannelChoice, type Integration } from "@/types";

const initialState: IntegrationState = {};

export function IntegrationPanel({
  business,
  inicial,
}: {
  business: Integration;
  /** Con que opcion abre: "Crear canal" -> YCloud la abre ya en YCloud. */
  inicial?: ChannelChoice;
}) {
  const current = channelOf(business);
  const [choice, setChoice] = useState<ChannelChoice>(inicial ?? current);
  const [confirming, setConfirming] = useState(false);

  const currentProvider = providerOf(current);
  const nextProvider = providerOf(choice);
  const isProviderSwitch = nextProvider !== currentProvider;
  const isModeChange = !isProviderSwitch && choice !== current;
  const mode = isProviderSwitch ? "switch" : isModeChange ? "switch" : "connect";

  const action = saveIntegrationAction.bind(null, mode);
  const [state, formAction, pending] = useActionState(action, initialState);

  const needsCredentials = choice === "OWN_PROVIDER";
  const nothingToDo = !isProviderSwitch && !isModeChange && business.connected && !needsCredentials;

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Alert variant="error">{state.error}</Alert>}
      {state.doneAt && !state.error && (
        <Alert variant="success">Integracion actualizada correctamente.</Alert>
      )}

      <ChannelPicker value={choice} onChange={setChoice} disabled={pending} />

      {isProviderSwitch && (
        <Alert variant="error" title="Esto desconecta tu bandeja actual">
          Vas a pasar de <strong>{CHANNEL_LABEL[current]}</strong> a{" "}
          <strong>{CHANNEL_LABEL[choice]}</strong>. Mientras se completa la nueva conexion
          tu negocio <strong>deja de recibir mensajes</strong>. Tus conversaciones guardadas
          aqui se conservan, pero la cuenta de {CHANNEL_LABEL[current]} no se elimina: si
          ya no la vas a usar, dala de baja tu.
        </Alert>
      )}

      {isModeChange && (
        <Alert variant="info">
          Cambiar entre un número nuevo y el de tu celular no toca tu bandeja: solo
          indica como vas a registrar el numero en Meta.
        </Alert>
      )}

      {needsCredentials && (
        <div className="space-y-4 rounded-xl border border-border bg-muted/40 p-4">
          <p className="text-xs text-muted-foreground">
            Validamos tus credenciales con YCloud antes de guardarlas. Por seguridad no
            mostramos la API key actual: si vuelves a conectar, escribela de nuevo.
          </p>

          <Field label="API key de YCloud" htmlFor="apiKey" error={state.fieldErrors?.apiKey}>
            <Input name="apiKey" type="password" autoComplete="off" className="font-mono" required />
          </Field>

          <Field
            label="Numero de WhatsApp"
            htmlFor="senderPhone"
            hint="Con indicativo del pais."
            error={state.fieldErrors?.senderPhone}
          >
            <Input
              name="senderPhone"
              type="tel"
              placeholder="+573001112233"
              defaultValue={business.provider === "YCLOUD" ? (business.senderRef ?? "") : ""}
              className="font-mono"
              required
            />
          </Field>

          {(!business.connected || isProviderSwitch) && (
            <ProviderDocs docs={optionOf(choice).docs} />
          )}
        </div>
      )}

      <input type="hidden" name="choice" value={choice} />
      <input type="hidden" name="provider" value={nextProvider} />

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        {isProviderSwitch && !confirming ? (
          <Button type="button" variant="destructive" onClick={() => setConfirming(true)}>
            <AlertTriangle aria-hidden />
            Cambiar a {CHANNEL_LABEL[choice]}
          </Button>
        ) : (
          <Button
            type="submit"
            variant={isProviderSwitch ? "destructive" : "primary"}
            loading={pending}
            disabled={nothingToDo && !pending}
          >
            {!pending &&
              (isProviderSwitch ? (
                <AlertTriangle aria-hidden />
              ) : isModeChange ? null : business.connected ? (
                <RefreshCw aria-hidden />
              ) : (
                <Plug aria-hidden />
              ))}
            {pending
              ? "Conectando..."
              : isProviderSwitch
                ? "Si, cambiar y reconectar"
                : isModeChange
                  ? "Guardar modo"
                  : business.connected
                    ? "Reconectar"
                    : "Conectar ahora"}
          </Button>
        )}

        {isProviderSwitch && confirming && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setConfirming(false);
              setChoice(current);
            }}
          >
            Cancelar
          </Button>
        )}

        {nothingToDo && (
          <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
            <Check className="size-4" aria-hidden />
            Tu bandeja esta conectada y funcionando.
          </span>
        )}
      </div>

      {!isProviderSwitch && <WhatsAppChannel integration={business} />}
    </form>
  );
}
