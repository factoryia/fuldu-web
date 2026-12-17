"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Lock } from "lucide-react";

import { pedirLosChatsAction, type AccesoState } from "@/lib/actions/conversaciones-soporte";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import type { ConversationAccess } from "@/types";

const initial: AccesoState = {};

/**
 * Lo que soporte ve en lugar de la bandeja mientras no tenga permiso.
 *
 * <h3>Explica por que, no solo que no</h3>
 *
 * Una pantalla que dijera "no tienes acceso" dejaria a quien la lee sin saber si
 * es un fallo, un permiso mal configurado o una decision. Es lo tercero, y es
 * deliberado: las conversaciones son del cliente y las abre el cliente.
 *
 * <h3>Nada de esto es la barrera</h3>
 *
 * El backend corta {@code /api/inbox} entero mientras no haya permiso. Esta
 * pantalla es lo que se lee cuando esa barrera actua, y el boton para pedir que
 * se levante.
 */
export function ChatsBajoPermiso({
  negocio,
  permiso,
}: {
  negocio: string;
  /** Lo pedido, si ya se pidio. Null cuando todavia no se ha pedido nada. */
  permiso: ConversationAccess | null;
}) {
  const [state, formAction, pending] = useActionState(pedirLosChatsAction, initial);

  const esperando = permiso?.pending ?? false;
  useRefrescoMientrasEspera(esperando || Boolean(state.savedAt));

  return (
    <div className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg space-y-5 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted">
          {esperando ? (
            <Clock className="size-5 text-subtle" strokeWidth={1.7} aria-hidden />
          ) : (
            <Lock className="size-5 text-subtle" strokeWidth={1.7} aria-hidden />
          )}
        </div>

        {esperando ? (
          <>
            <h1 className="text-base font-medium">Esperando a que {negocio} autorice</h1>
            <p className="text-sm text-muted-foreground">
              Le pediste acceso a las conversaciones y todavia no ha contestado. Le
              llego un aviso dentro de la plataforma y por correo. Esta pantalla se
              actualiza sola en cuanto decida.
            </p>
            {permiso?.reason && (
              <p className="text-xs text-subtle">Le dijiste: {permiso.reason}</p>
            )}
          </>
        ) : (
          <>
            <h1 className="text-base font-medium">
              Las conversaciones las abre {negocio}
            </h1>
            <p className="text-sm text-muted-foreground">
              Entrar a revisar la cuenta de un cliente no es lo mismo que leer lo que
              sus clientes le escriben. Para eso hace falta que el dueno lo autorice, y
              el permiso dura solo un rato de esta sesion.
            </p>

            <form action={formAction} className="space-y-3 text-left">
              {state.error && <Alert variant="error">{state.error}</Alert>}

              <Field
                label="Para que las necesitas"
                htmlFor="reason"
                hint="Lo lee el dueno antes de decidir, y queda en su registro."
                error={state.fieldErrors?.reason}
              >
                <textarea
                  id="reason"
                  name="reason"
                  rows={3}
                  minLength={5}
                  maxLength={500}
                  required
                  placeholder="Ejemplo: ver como quedo el hilo del cliente que reclamo, para saber por que el agente contesto eso."
                  defaultValue={state.values?.reason ?? ""}
                  disabled={pending}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
                />
              </Field>

              <Button type="submit" disabled={pending} className="w-full">
                {pending ? "Pidiendo..." : "Solicitar acceso a las conversaciones"}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Mientras se espera respuesta, la pantalla se refresca sola.
 *
 * <h3>Por que un sondeo y no algo mejor</h3>
 *
 * Porque lo mejor que hay -el canal de eventos- esta cerrado para las sesiones
 * de soporte, y abrirlo para esto habria significado exponer el WebSocket a
 * cambio de ahorrar una peticion cada diez segundos en una pantalla que se mira
 * un minuto. El sondeo vive solo aqui y solo mientras hay algo que esperar: en
 * cuanto el dueno decide, la pantalla cambia y esto deja de correr.
 *
 * {@code router.refresh()} y no una llamada propia: lo que tiene que
 * recalcularse es la pantalla entera -la banda de arriba tambien cambia de
 * "esperando" a "autorizados"- y eso lo hace el servidor.
 */
function useRefrescoMientrasEspera(activo: boolean) {
  const router = useRouter();
  const [intentos, setIntentos] = useState(0);

  useEffect(() => {
    if (!activo) return;

    // Un tope: si nadie contesta en cinco minutos, se deja de preguntar. La
    // sesion caduca sola de todas formas, y una pestana olvidada no tiene por
    // que seguir llamando al servidor toda la tarde.
    if (intentos >= 30) return;

    const id = setTimeout(() => {
      setIntentos((n) => n + 1);
      router.refresh();
    }, 10_000);

    return () => clearTimeout(id);
  }, [activo, intentos, router]);
}
