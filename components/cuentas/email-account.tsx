"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Mail, Plug, RefreshCw, Trash2 } from "lucide-react";

import {
  connectEmailAction,
  disconnectChannelAction,
  type ChannelFormState,
} from "@/lib/actions/channels";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { InboxChannel } from "@/types";

const initial: ChannelFormState = {};

/**
 * Conectar el correo del negocio.
 *
 * La clave que se pide es la de aplicacion, no la contrasena de la cuenta, y
 * ese es el punto donde falla todo el mundo la primera vez: Google desactivo
 * el acceso con contrasena normal. Por eso el instructivo esta en la pantalla
 * y no escondido en un enlace.
 */
export function EmailAccount({
  businessId,
  channel,
}: {
  businessId: string;
  channel: InboxChannel | null;
}) {
  const [reconectando, setReconectando] = useState(false);
  const [borrando, startBorrado] = useTransition();
  const [errorBorrado, setErrorBorrado] = useState<string | null>(null);

  const [state, formAction, pending] = useActionState(
    connectEmailAction.bind(null, businessId),
    initial,
  );

  // Al conectar bien, el panel de reconexion se cierra solo: dejarlo abierto
  // con el formulario vacio parece que no guardo.
  const conectado = channel !== null && !reconectando;

  function desconectar() {
    setErrorBorrado(null);
    startBorrado(async () => {
      const r = await disconnectChannelAction(businessId, channel!.id);
      if (r?.error) setErrorBorrado(r.error);
    });
  }

  return (
    <div className="space-y-6">
      {channel && (
        <div className="rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center gap-3 p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Mail className="size-4 text-muted-foreground" aria-hidden />
            </span>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{channel.accountRef}</p>
              <p className="text-xs text-muted-foreground">
                Conectado el{" "}
                {new Date(channel.connectedAt).toLocaleDateString("es-CO", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>

            <Button
              type="button"
              variant={reconectando ? "secondary" : "outline"}
              size="sm"
              onClick={() => setReconectando((v) => !v)}
            >
              {reconectando ? "Cerrar" : "Cambiar clave"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              loading={borrando}
              onClick={desconectar}
            >
              {!borrando && <Trash2 aria-hidden />}
              Desconectar
            </Button>
          </div>

          {errorBorrado && (
            <div className="border-t border-border p-4">
              <Alert variant="error">{errorBorrado}</Alert>
            </div>
          )}
        </div>
      )}

      {!conectado && (
        <form action={formAction} className="space-y-6 rounded-xl border border-border bg-card p-4 sm:p-6">
          {state.error && <Alert variant="error">{state.error}</Alert>}
          {state.savedAt && !state.error && (
            <Alert variant="success">
              Correo conectado. Los mensajes nuevos empiezan a entrar a la bandeja en
              menos de un minuto.
            </Alert>
          )}

          <Field
            label="Direccion de correo"
            htmlFor="address"
            hint="La cuenta desde la que atiendes a tus clientes."
            error={state.fieldErrors?.address}
          >
            <Input
              name="address"
              type="email"
              inputMode="email"
              autoComplete="off"
              placeholder="atencion@tuempresa.com"
              defaultValue={state.values?.address ?? channel?.accountRef ?? ""}
              className="font-mono"
              required
            />
          </Field>

          <Field
            label="Clave de aplicacion"
            htmlFor="appPassword"
            hint="No es la contrasena con la que entras al correo. Puedes pegarla con espacios."
            error={state.fieldErrors?.appPassword}
          >
            <Input
              name="appPassword"
              type="password"
              autoComplete="off"
              placeholder="abcd efgh ijkl mnop"
              className="font-mono"
              required
            />
          </Field>

          <ComoSacarLaClave />

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
            <Button type="submit" loading={pending}>
              {!pending && (channel ? <RefreshCw aria-hidden /> : <Plug aria-hidden />)}
              {pending ? "Comprobando..." : channel ? "Guardar clave nueva" : "Conectar correo"}
            </Button>

            {reconectando && (
              <Button type="button" variant="ghost" onClick={() => setReconectando(false)}>
                Cancelar
              </Button>
            )}
          </div>

          <p className="text-xs text-muted-foreground">
            Comprobamos la cuenta contra el servidor antes de guardarla: si la clave esta
            mal, te lo decimos aqui y no se guarda nada. La clave nunca se muestra despues,
            ni siquiera a ti.
          </p>
        </form>
      )}
    </div>
  );
}

/**
 * El instructivo va en la pantalla, no en un enlace a la ayuda de Google.
 * Es el unico paso del onboarding que la gente no adivina.
 */
function ComoSacarLaClave() {
  const pasos = [
    "Entra a tu cuenta de Google y activa la verificacion en dos pasos, si no la tienes.",
    "Abre myaccount.google.com/apppasswords",
    "Crea una clave nueva, ponle de nombre mezzi.",
    "Copia las 16 letras que te muestra y pegalas arriba.",
  ];

  return (
    <details className="rounded-lg border border-border bg-muted/40 px-4 py-3 [&_summary]:list-none">
      <summary className="cursor-pointer text-sm font-medium">
        Como saco la clave de aplicacion en Gmail
      </summary>

      <ol className="mt-3 space-y-2">
        {pasos.map((paso, i) => (
          <li key={paso} className="flex gap-3 text-sm text-muted-foreground">
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-background text-xs font-medium text-foreground">
              {i + 1}
            </span>
            <span>{paso}</span>
          </li>
        ))}
      </ol>

      <p className="mt-3 flex gap-2 text-xs text-muted-foreground">
        <Check className="size-3.5 shrink-0 translate-y-0.5" aria-hidden />
        <span>
          Si usas Outlook o un correo propio, tambien sirve: pon la direccion y la clave
          que te de tu proveedor.
        </span>
      </p>
    </details>
  );
}
