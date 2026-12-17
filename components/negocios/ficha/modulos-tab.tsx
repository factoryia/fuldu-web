"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ModulePicker } from "@/components/negocio/module-picker";
import { setModulesAction } from "@/lib/actions/plataforma";
import { seControlaAparte } from "@/lib/modulos";
import type { DispatchStatus } from "@/lib/admin/reglas-de-despacho";
import type { CustomerTypeClassificationStatus, ProductModule } from "@/types";

import { ClasificacionInteligenteCard } from "./clasificacion-inteligente-card";
import { DespachoPorDestinoCard } from "./despacho-por-destino-card";

/**
 * Que modulos tiene contratados el negocio.
 *
 * Se reutiliza el {@link ModulePicker} del asistente: son las mismas cuatro
 * casillas con las mismas explicaciones, y una segunda lista escrita aqui
 * acabaria describiendo los modulos de otra forma que la que ve el cliente.
 *
 * <b>Se guarda con un boton, no al marcar.</b> Apagar un modulo le quita esas
 * pantallas a todo el equipo del negocio de golpe -y desde el guardia del
 * backend, tambien le cierra sus endpoints-, asi que no puede ocurrir por un
 * clic de paso. El boton solo se enciende cuando de verdad cambio algo.
 */
export function ModulosTab({
  businessId,
  actuales: todos,
  clasificacion,
  despacho,
}: {
  businessId: string;
  actuales: ProductModule[];
  /** El estado de la clasificacion inteligente, o un mensaje si no se pudo leer. */
  clasificacion?: CustomerTypeClassificationStatus | string;
  /** La autorizacion de la asignacion por destino (V305), o un mensaje si no se pudo leer. */
  despacho?: DispatchStatus | string;
}) {
  // La lista solo maneja los modulos sin interruptor propio: la clasificacion
  // inteligente va en su tarjeta y el backend la conserva al guardar la lista.
  const actuales = todos.filter((m) => !seControlaAparte(m));
  const [seleccion, setSeleccion] = useState<ProductModule[]>(actuales);
  const [guardando, guardar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const cambio = !mismosModulos(seleccion, actuales);

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">Modulos del producto</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Deciden que pantallas existen para todo el equipo del negocio. Apagar uno
          tambien cierra su parte de la API: no es solo esconder el menu. Los chats,
          los agentes y las plantillas son el nucleo y no se apagan.
        </p>

        <div className="mt-4">
          <ModulePicker
            incluirPlataforma
            selected={seleccion}
            onChange={(siguiente) => {
              setSeleccion(siguiente);
              setGuardado(false);
              setError(null);
            }}
            disabled={guardando}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
          {guardado && !cambio && (
            <span className="flex items-center gap-1.5 text-xs text-[var(--success)]">
              <Check className="size-3.5" aria-hidden />
              Guardado
            </span>
          )}

          {cambio && !guardando && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSeleccion(actuales);
                setError(null);
              }}
            >
              Descartar
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            disabled={!cambio || guardando}
            onClick={() =>
              guardar(async () => {
                const r = await setModulesAction(businessId, seleccion);
                if (r.error) {
                  setError(r.error);
                  return;
                }
                setError(null);
                setGuardado(true);
              })
            }
          >
            {guardando && <Loader2 className="mr-2 size-3.5 animate-spin" aria-hidden />}
            Guardar cambios
          </Button>
        </div>

        {/*
          Con titulo propio y el motivo debajo: el mensaje del backend -"Error
          interno. Referencia: 1JDOLM"- no dice por si solo que el cambio no se
          aplico, y sin eso soporte no sabe si tiene que volver a intentarlo.
        */}
        {error && (
          <Alert variant="error" title="No se guardaron los cambios" className="mt-3">
            {error}
          </Alert>
        )}
      </section>

      {clasificacion !== undefined && (
        <ClasificacionInteligenteCard businessId={businessId} inicial={clasificacion} />
      )}

      {despacho !== undefined && <DespachoPorDestinoCard businessId={businessId} inicial={despacho} />}

      <p className="px-1 text-xs text-subtle">
        El cambio queda en el registro del negocio, firmado como soporte de la
        plataforma. El dueno puede verlo desde sus Ajustes.
      </p>
    </div>
  );
}

/**
 * Si dos listas de modulos son la misma, sin importar el orden.
 *
 * Comparar el orden dejaria el boton encendido despues de marcar y desmarcar la
 * misma casilla, que es como se acaba mandando un cambio que no cambia nada.
 */
function mismosModulos(a: readonly ProductModule[], b: readonly ProductModule[]): boolean {
  return a.length === b.length && a.every((m) => b.includes(m));
}
