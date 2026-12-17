"use client";

import { useState, useTransition } from "react";
import { CircleCheck, XCircle } from "lucide-react";

import {
  cancelarIntervencionAction,
  finalizarIntervencionAction,
} from "@/lib/actions/soporte";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { SupportAppointment } from "@/types";

/**
 * Cerrar un mantenimiento desde el panel de plataforma.
 *
 * <h3>Las dos formas de que termine, y no son la misma</h3>
 *
 * <b>Finalizar</b> dice que el trabajo se hizo: la cita queda finalizada, la
 * solicitud tambien y al cliente le llega que terminamos. <b>Cancelar</b> dice
 * que no se va a hacer: la solicitud vuelve a la cola para que se le ponga otra
 * fecha, y el cliente recibe otro aviso distinto. Confundirlas le contaria al
 * cliente algo que no paso.
 *
 * <h3>Por que hace falta aqui, si desde dentro ya se cierra</h3>
 *
 * Porque no todo mantenimiento se cierra desde dentro. A una sesion se le puede
 * acabar el tiempo: el acceso cae y nadie dijo nada sobre el trabajo, asi que la
 * cita se queda en curso. Sin esta pantalla esa cita no tenia salida.
 *
 * <b>Si queda alguien dentro, el backend lo saca antes.</b> Una cita cerrada con
 * una sesion viva es el estado que no puede existir, y por eso las dos acciones
 * pasan por la misma puerta que retira el acceso primero.
 */
export function CerrarIntervencion({ cita }: { cita: SupportAppointment }) {
  const [pidiendo, setPidiendo] = useState<"finalizar" | "cancelar" | null>(null);
  const [enCurso, empezar] = useTransition();
  const [error, setError] = useState<string | undefined>();

  function ejecutar(que: "finalizar" | "cancelar") {
    empezar(async () => {
      const r = que === "finalizar"
        ? await finalizarIntervencionAction(cita.id)
        : await cancelarIntervencionAction(cita.id);

      setError(r.error);
      if (!r.error) {
        setPidiendo(null);
        toast(que === "finalizar"
          ? "Mantenimiento finalizado."
          : "Mantenimiento cancelado. La solicitud vuelve a la cola.", "success");
      }
    });
  }

  return (
    <>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => setPidiendo("finalizar")}>
          <CircleCheck aria-hidden />
          Finalizar mantenimiento
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setPidiendo("cancelar")}>
          <XCircle aria-hidden />
          Cancelar
        </Button>
      </div>

      {pidiendo && (
        <Dialog
          title={pidiendo === "finalizar"
            ? "Finalizar el mantenimiento"
            : "Cancelar el mantenimiento"}
          description={pidiendo === "finalizar"
            ? "Vas a dar este mantenimiento por hecho."
            : "Vas a dar este mantenimiento por no hecho."}
          onClose={() => setPidiendo(null)}
        >
          <div className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            {pidiendo === "finalizar" ? (
              <Alert variant="warning" title="Esto no se deshace">
                La cita y la solicitud quedan finalizadas, y al cliente le llega que
                terminamos. Para volver a entrar habria que agendar otro mantenimiento.
              </Alert>
            ) : (
              <Alert variant="warning" title="La solicitud vuelve a la cola">
                El problema del cliente sigue ahi: la solicitud se reabre para que se le
                ponga otra fecha, y el recibe el aviso de que lo cancelamos.
              </Alert>
            )}

            <p className="text-sm text-muted-foreground">
              Si alguien de soporte sigue dentro del negocio, su sesion se cierra primero.
            </p>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPidiendo(null)}
                disabled={enCurso}
              >
                Volver
              </Button>
              <Button type="button" onClick={() => ejecutar(pidiendo)} disabled={enCurso}>
                {enCurso
                  ? "Guardando..."
                  : pidiendo === "finalizar"
                    ? "Finalizar mantenimiento"
                    : "Cancelar mantenimiento"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}
