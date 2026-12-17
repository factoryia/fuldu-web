"use client";

import { useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, LogIn } from "lucide-react";

import {
  continuarSoporteAction,
  entrarComoSoporteAction,
  finalizarSoporteDesdePlataformaAction,
  type EntrarState,
} from "@/lib/actions/soporte";
import { toast } from "@/lib/toast";
import { useCuentaAtras } from "@/lib/cuenta-atras";
import { fechaLarga } from "@/lib/soporte";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import type { OpenSupportSession, SupportAppointment } from "@/types";

const initial: EntrarState = {};

/**
 * Entra al panel del negocio con una sesion temporal de soporte.
 *
 * <h3>Tres situaciones, tres pantallas</h3>
 *
 * <ol>
 *   <li><b>Sin sesion</b>: se abre la atencion. Dialogo con el motivo, que es
 *       obligatorio.</li>
 *   <li><b>Con la sesion de ESTA cita</b>: se continua. Se ensena el tiempo que
 *       queda y el motivo que ya se escribio, y al lado esta el boton que
 *       termina la atencion.</li>
 *   <li><b>Con otra sesion en pie</b> —de otro cliente, o de otra cita de este
 *       mismo— se dice cual y se ofrece finalizarla.</li>
 * </ol>
 *
 * Lo que separa la segunda de la tercera es la cita, no el negocio: un cliente
 * tiene varias atenciones a lo largo del tiempo y compararlas por negocio las
 * confundiria todas en una.
 *
 * <h3>Lo que esta pantalla tiene que dejar clarisimo</h3>
 *
 * Que no se entra como el dueno. El dialogo dice a que negocio se va, con que
 * cita, quien responde por ella y —sobre todo— que se entra en solo lectura y
 * que el dueno se entera. Un boton que solo dijera "Entrar" invitaria a pensar
 * que uno se convierte en el cliente, que es justo lo que no pasa.
 *
 * <h3>Por que pide un motivo escrito, y solo la primera vez</h3>
 *
 * Porque ese texto sale en la bitacora que el cliente puede leer. No es un campo
 * administrativo: es la frase con la que le explicamos por que entramos. Por eso
 * es obligatorio al empezar —y por eso el aviso lo dice antes de escribirlo— y
 * por eso NO se vuelve a pedir al continuar: dos explicaciones de una misma
 * intervencion son dos versiones de lo mismo, y el cliente no tiene forma de
 * saber cual vale.
 *
 * <b>Nada de esto es la barrera.</b> El backend comprueba la cita, el negocio y
 * el nivel de acceso por su cuenta, y rechaza cualquier escritura mientras la
 * sesion sea de solo lectura. Esto es la explicacion, no la reja.
 */
export function EntrarComoSoporte({
  requestId,
  businessId,
  businessName,
  cita,
  responsable,
  abierta,
  sesionAbierta,
}: {
  requestId: string;
  businessId: string;
  businessName: string;
  /** La cita en pie. Sin ella no se entra, y el backend lo rechaza igual. */
  cita: SupportAppointment | null;
  /** Quien responde por el mantenimiento. Puede no ser quien entra. */
  responsable: string | null;
  /** Si la solicitud sigue viva. */
  abierta: boolean;
  /** La sesion que quien mira tiene abierta ahora, en este negocio o en otro. */
  sesionAbierta: OpenSupportSession | null;
}) {
  const [pedido, setPedido] = useState(false);
  const [state, formAction, pending] = useActionState(
    entrarComoSoporteAction.bind(null, requestId),
    initial,
  );

  const [enCurso, startTransicion] = useTransition();
  const [errorSuelto, setErrorSuelto] = useState<string | undefined>();
  const router = useRouter();

  /*
    Lo que decide que ofrece esta pantalla es la CITA, no el negocio.

    Una sesion viva de este mismo mantenimiento se continua: es la misma
    atencion, con su reloj y su motivo ya escritos. Cualquier otra estorba -da
    igual que sea de otro cliente o de otra cita del mismo- porque el contexto
    del navegador guarda uno solo, y lo unico que se puede hacer con ella es
    finalizarla.

    Compararlo por negocio, como se hacia antes, confundia dos atenciones
    distintas del mismo cliente en una sola.
  */
  const laDeEstaCita =
    sesionAbierta !== null && cita !== null && sesionAbierta.appointmentId === cita.id;
  const otraEnPie = sesionAbierta !== null && !laDeEstaCita;

  function finalizarLaOtra() {
    if (!sesionAbierta) return;
    startTransicion(async () => {
      const r = await finalizarSoporteDesdePlataformaAction(sesionAbierta.id);
      setErrorSuelto(r.error);
      if (!r.error) toast("Sesion finalizada. Ya puedes entrar aqui.", "success");
    });
  }

  function continuar() {
    startTransicion(async () => {
      // Solo vuelve si algo fallo: cuando sale bien, la accion redirige al
      // panel del negocio y este componente ya no existe.
      const r = await continuarSoporteAction(requestId);
      setErrorSuelto(r?.error);

      /*
        Y si fallo, se relee el estado del servidor.

        Lo que se ve aqui es una foto tomada al cargar la pagina, y el fallo mas
        probable es justo que haya dejado de ser verdad: la sesion vencio -el
        mantenimiento se acabo- o alguien la cerro desde otra pestana. Sin este
        refresco, la pantalla seguiria ofreciendo "continuar" una sesion que ya
        no existe, y el mismo error saldria una y otra vez.
      */
      if (r?.error) router.refresh();
    });
  }

  /*
    No hay marca de exito que mirar, al reves que en AgendarSoporte: cuando la
    accion sale bien no vuelve, redirige al panel del negocio. Lo unico que
    cierra este dialogo es la navegacion o el propio usuario.
  */

  if (!abierta) {
    return (
      <Button variant="outline" disabled title="Esta solicitud ya esta cerrada">
        <LogIn aria-hidden />
        Sin nada que atender
      </Button>
    );
  }

  if (!cita) {
    return (
      <Button
        variant="outline"
        disabled
        title="Agenda el mantenimiento antes de entrar: el negocio tiene que saber cuando"
      >
        <LogIn aria-hidden />
        Agenda antes de entrar
      </Button>
    );
  }

  /*
    La atencion de esta cita sigue en pie: se continua, no se vuelve a empezar.

    Es el caso normal de un mantenimiento de una hora al que se entra y del que
    se sale varias veces. No se pide motivo -ya esta escrito, y se ensena- y no
    se promete tiempo nuevo: el que se ve es el que queda de la misma sesion.

    Al lado va la unica accion que la termina, con su nombre: es lo que antes
    hacia el boton de salir sin decirlo.
  */
  if (laDeEstaCita && sesionAbierta) {
    return (
      <div className="flex flex-col items-end gap-2">
        <SoporteEnCurso sesion={sesionAbierta} />

        {errorSuelto && <span className="text-xs text-destructive">{errorSuelto}</span>}

        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={finalizarLaOtra} disabled={enCurso}>
            <CircleCheck aria-hidden />
            Finalizar soporte
          </Button>
          <Button onClick={continuar} disabled={enCurso}>
            <LogIn aria-hidden />
            {enCurso ? "Volviendo..." : "Continuar soporte"}
          </Button>
        </div>
      </div>
    );
  }

  /*
    Hay otra atencion en pie: se dice cual y se ofrece terminarla.

    Antes esto era un error rojo que aparecia DESPUES de rellenar el motivo, y
    sin nada que pulsar. El aviso va aqui, antes de escribir nada, y con el boton
    que lo resuelve al lado.
  */
  if (otraEnPie && sesionAbierta) {
    return (
      <div className="flex flex-col items-end gap-2">
        <div className="max-w-sm text-right text-xs text-muted-foreground">
          {sesionAbierta.businessId === businessId ? (
            <>
              Tienes una sesion abierta para otro mantenimiento de{" "}
              <strong>{sesionAbierta.businessName}</strong>. Solo se atiende una a la vez.
            </>
          ) : (
            <>
              Tienes una sesion abierta en <strong>{sesionAbierta.businessName}</strong>.
              Solo se puede estar en un negocio a la vez.
            </>
          )}
        </div>
        {errorSuelto && <span className="text-xs text-destructive">{errorSuelto}</span>}
        <Button variant="outline" onClick={finalizarLaOtra} disabled={enCurso}>
          <CircleCheck aria-hidden />
          {enCurso
            ? "Finalizando..."
            : `Finalizar la sesion de ${sesionAbierta.businessName}`}
        </Button>
      </div>
    );
  }

  return (
    <>
      <Button onClick={() => setPedido(true)}>
        <LogIn aria-hidden />
        Entrar como soporte
      </Button>

      {pedido && (
        <Dialog
          title="Entrar como soporte"
          description="Vas a abrir una sesion temporal en el panel de este negocio."
          onClose={() => setPedido(false)}
          size="lg"
        >
          <form action={formAction} className="space-y-4">
            {state.error && <Alert variant="error">{state.error}</Alert>}

            <div className="rounded-lg border border-border bg-muted/40 p-4">
              <dl className="grid gap-3 sm:grid-cols-2">
                <Dato etiqueta="Negocio" valor={businessName} />
                <Dato etiqueta="Mantenimiento" valor={fechaLarga(cita.scheduledAt)} />
                <Dato etiqueta="Responsable" valor={responsable ?? "Sin asignar"} />
                <Dato etiqueta="Plan" valor={cita.description} />
              </dl>
            </div>

            {/*
              La advertencia va ANTES del campo y no debajo del boton: lo que
              cambia lo que uno escribe es saber quien lo va a leer.
            */}
            <Alert variant="warning" title="Sigues siendo tu">
              No entras como el dueno: todo lo que hagas queda a tu nombre en el registro
              del negocio, y al dueno le llega un aviso de que entraste.
            </Alert>

            <Alert variant="info" title="Solo lectura">
              Puedes mirar la configuracion del negocio y no cambiar nada. Las
              conversaciones con sus clientes no se abren en este modo. La sesion dura
              lo que dure el mantenimiento agendado y se cierra sola al terminar.
            </Alert>

            <Field
              label="A que entras"
              htmlFor="reason"
              hint="Lo va a leer el cliente en su registro de actividad. Escribelo para el."
              error={state.fieldErrors?.reason}
            >
              <textarea
                id="reason"
                name="reason"
                rows={3}
                minLength={5}
                maxLength={500}
                required
                placeholder="Ejemplo: revisar por que el agente no contesta los mensajes de WhatsApp."
                defaultValue={state.values?.reason ?? ""}
                disabled={pending}
                autoFocus
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
              />
            </Field>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPedido(false)}
                disabled={pending}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? "Entrando..." : "Entrar en solo lectura"}
              </Button>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

/**
 * Lo que se ve cuando la atencion ya esta en marcha.
 *
 * Contesta las tres preguntas de quien vuelve: donde estoy metido, cuanto me
 * queda y con que motivo entre. El tiempo se cuenta contra el mismo
 * {@code expiresAt} que pinta la banda de dentro del negocio -mismo gancho, un
 * solo reloj-, asi que salir y volver no lo reinicia ni aqui ni alli.
 */
function SoporteEnCurso({ sesion }: { sesion: OpenSupportSession }) {
  const restante = useCuentaAtras(sesion.expiresAt);

  return (
    <div className="max-w-sm space-y-1 rounded-lg border border-border bg-muted/40 px-3 py-2 text-right text-xs">
      <p className="font-medium">
        Soporte en curso en {sesion.businessName}
        {restante !== null && <> · quedan {restante}</>}
      </p>
      <p className="text-muted-foreground">Entraste a: {sesion.reason}</p>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-[0.06em] text-subtle">{etiqueta}</dt>
      <dd className="text-sm">{valor}</dd>
    </div>
  );
}
