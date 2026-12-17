"use client";

import { useState, useTransition } from "react";
import { PauseCircle, PlayCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/negocios/status-badge";
import { setStatusAction } from "@/lib/actions/plataforma";
import { toast } from "@/lib/toast";
import type { BusinessStatus } from "@/types";

/**
 * Cortarle el servicio a un negocio, y devolverselo.
 *
 * <h3>Un boton, no un interruptor de dos posiciones</h3>
 *
 * Solo se ofrece la accion contraria al estado en el que esta: un negocio
 * activo se puede suspender y uno suspendido se puede reactivar, y nada mas.
 * Un selector con los tres estados habria dejado a la vista PENDING, que lo
 * pone el sistema al dar de alta o al cambiar de proveedor y que el backend
 * rechaza: ofrecer algo que va a responder 400 no es una opcion, es una trampa.
 *
 * <h3>Suspender se confirma; reactivar no</h3>
 *
 * No es una asimetria por descuido. Suspender corta el servicio de un cliente
 * que no esta delante y no se entera hasta que lo nota: el dialogo dice que
 * pasa y que no pasa antes de causarlo. Reactivar devuelve el servicio, que es
 * lo que se esperaria de un clic accidental en ese boton, asi que pedir
 * confirmacion solo anadiria un paso a la operacion que arregla las cosas.
 *
 * <h3>Un negocio sin canal no se puede reactivar</h3>
 *
 * La regla es del dominio y aqui no se repite: se manda la peticion y se
 * muestra el mensaje del backend, que explica que falta. Escribir la condicion
 * tambien en esta pantalla seria tener dos sitios donde arreglarla el dia que
 * cambie, y el segundo es el que se olvida.
 */
export function EstadoCard({
  businessId,
  status,
}: {
  businessId: string;
  status: BusinessStatus;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [cambiando, cambiar] = useTransition();

  const suspendido = status === "SUSPENDED";

  function aplicar(siguiente: BusinessStatus) {
    cambiar(async () => {
      const r = await setStatusAction(businessId, siguiente);
      setConfirmando(false);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      toast.success(
        siguiente === "SUSPENDED"
          ? "El negocio queda suspendido. Deja de recibir y de enviar mensajes."
          : "El negocio vuelve a estar activo.",
      );
    });
  }

  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="flex flex-wrap items-center gap-2 text-sm font-medium">
            Estado del servicio
            <StatusBadge status={status} />
          </h2>
          <p className="mt-1 max-w-prose text-xs text-muted-foreground">
            {suspendido
              ? "Hoy no recibe ni envia mensajes. Su equipo, sus conversaciones y su configuracion siguen intactos: reactivarlo devuelve la cuenta tal como estaba."
              : status === "PENDING"
                ? "Todavia no ha conectado ninguna bandeja, asi que no le entra nada. Suspenderlo corta ademas cualquier envio hasta que se reactive."
                : "Recibe y envia con normalidad. Suspenderlo corta el servicio hasta que se reactive; no borra nada."}
          </p>
        </div>

        {suspendido ? (
          <Button
            type="button"
            size="sm"
            loading={cambiando}
            onClick={() => aplicar("ACTIVE")}
          >
            <PlayCircle aria-hidden />
            Reactivar negocio
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmando(true)}
          >
            <PauseCircle aria-hidden />
            Suspender negocio
          </Button>
        )}
      </div>

      {confirmando && (
        <Dialog
          title="Suspender este negocio?"
          description="El negocio dejara de tener acceso al servicio hasta que sea reactivado."
          onClose={() => setConfirmando(false)}
        >
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Deja de recibir mensajes y su equipo no puede responder por ningun canal.
              No se borra nada: las conversaciones, los canales, el plan y las cuentas
              del equipo se conservan enteros, y reactivarlo devuelve la cuenta tal como
              estaba.
            </p>
            <p className="text-sm text-muted-foreground">
              El cambio queda en el registro del negocio, firmado como soporte de la
              plataforma. El dueno puede verlo desde sus Ajustes.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmando(false)}
                disabled={cambiando}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                loading={cambiando}
                onClick={() => aplicar("SUSPENDED")}
              >
                Si, suspender
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
