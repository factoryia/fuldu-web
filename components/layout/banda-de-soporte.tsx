"use client";

import { useState, useTransition } from "react";
import { CircleCheck, Eye, LogOut, Pen, PenOff } from "lucide-react";

import {
  deshabilitarEscrituraAction,
  finalizarSoporteAction,
  habilitarEscrituraAction,
  salirDeSoporteAction,
} from "@/lib/actions/soporte";
import { useCuentaAtras } from "@/lib/cuenta-atras";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { ConversationAccess, SupportSession } from "@/types";

/**
 * La banda que recuerda, en todo momento, donde se esta y quien se es.
 *
 * <h3>Por que existe</h3>
 *
 * Un panel de negocio se parece a cualquier otro panel de negocio. Sin esto,
 * cinco minutos dentro y con dos pestanas abiertas, es facil creer que se esta
 * en el propio y no en el de un cliente. Lo caro de ese error no es tecnico —el
 * backend no deja escribir— sino de confianza: quien no sabe donde esta tampoco
 * sabe que lo que mira es de otra persona.
 *
 * Por eso dice las cuatro cosas juntas: el negocio en el que se esta, con que
 * identidad —la propia, no la del dueno—, hasta donde llega el acceso ahora
 * mismo y cuanto queda. Y por eso lleva al lado tanto la salida como el
 * interruptor de la escritura: las dos cosas que hay que poder hacer sin ir a
 * buscarlas.
 *
 * <h3>El modo no es decorativo</h3>
 *
 * Sale del backend, no de una preferencia de la pantalla, y cambia solo cuando
 * alguien lo cambia a proposito. Que se lea "solo lectura" o "escritura
 * habilitada" en la misma linea que el nombre del cliente es lo que impide el
 * unico error caro de aqui: creer que se esta mirando cuando se esta tocando.
 *
 * <h3>Vive en el layout, no en las paginas</h3>
 *
 * Se pinta una vez para toda la zona privada. Repartida por pantallas seria
 * cuestion de tiempo que alguien anadiera una que no la lleva, y esa seria justo
 * la pantalla en la que uno se olvida de donde esta.
 *
 * <h3>El contador es informativo</h3>
 *
 * Cuenta contra {@code expiresAt}, que es lo que dijo el backend al abrir la
 * sesion. Cuando llega a cero no cierra nada por su cuenta: quien decide es el
 * backend, que rechaza la siguiente peticion. Esta cifra existe para que la
 * expiracion no llegue de sorpresa, no para provocarla.
 */
export function BandaDeSoporte({
  sesion,
  chats,
}: {
  sesion: SupportSession;
  /** El permiso para leer las conversaciones, o null si no se ha pedido. */
  chats: ConversationAccess | null;
}) {
  const restante = useCuentaAtras(sesion.expiresAt);

  /*
    Y lo que le queda a la escritura, que es otro reloj.

    Se cuenta aparte porque son dos permisos con dos finales distintos: el de la
    atencion y el del rato en el que se puede tocar. Cuando no hay escritura
    habilitada no hay nada que contar y el gancho recibe el mismo valor siempre,
    que es lo que le permite no montar el intervalo.
  */
  const escribiendo = sesion.accessLevel === "WRITE" && sesion.writeExpiresAt !== null;
  const restanteEscritura = useCuentaAtras(sesion.writeExpiresAt ?? sesion.expiresAt);

  return (
    <div
      role="status"
      className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-[var(--warning,#b45309)]/30 bg-[var(--warning,#b45309)]/10 px-4 py-2 text-xs text-[var(--warning,#b45309)]"
    >
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <Eye className="size-3.5 shrink-0" aria-hidden />
        <strong>Sesion de soporte activa</strong>

        <span aria-hidden>·</span>
        <span className="truncate">
          en <strong>{sesion.businessName ?? "este negocio"}</strong>
        </span>

        <span aria-hidden>·</span>
        {/*
          "como" y el nombre del empleado, no el del dueno.

          Es la linea que evita el malentendido que da sentido a toda la
          funcionalidad: quien esta dentro sigue siendo quien es. Sin la
          preposicion, dos nombres seguidos -el del negocio y el de la persona-
          se leen como "el negocio de esa persona", que es justo lo contrario.
        */}
        <span className="truncate">como {sesion.supportUserName ?? "soporte"}</span>

        <span aria-hidden>·</span>
        {/*
          El modo, con las palabras completas y sin metaforas.

          "Modo administrador" habria sido mas corto y habria contado otra cosa:
          quien lo lee tiene que saber que sigue dentro de una sesion temporal de
          soporte y que lo que cambie queda a su nombre. Cuando la escritura esta
          encendida se dice ademas cuanto le queda, porque un permiso que se
          apaga solo a mitad de un cambio es peor que uno que se ve venir.
        */}
        <Insignia>
          {escribiendo
            ? `Escritura habilitada${restanteEscritura ? ` · ${restanteEscritura}` : ""}`
            : "Solo lectura"}
        </Insignia>

        {/*
          En que va el permiso de los chats, en tres palabras.

          Es la pregunta que se hace cualquiera al entrar -"?estoy viendo lo que
          sus clientes le escriben?"- y la respuesta importa en las dos
          direcciones: al empleado le dice si tiene que pedirlo, y al dueno,
          cuando alguien le ensena esta banda, le dice de un vistazo hasta donde
          llega lo que le estamos mirando.

          Los tres estados son los del backend y no un calculo de aqui: `active`
          y `pending` los decide el, contra el reloj. La pantalla los pinta.
        */}
        <Insignia>{etiquetaDeChats(chats)}</Insignia>

        <span aria-hidden>·</span>
        <span>{restante === null ? "cargando" : `quedan ${restante}`}</span>
      </span>

      {/*
        Dos botones y no uno, porque son dos cosas distintas.

        "Salir del negocio" suelta el contexto: se vuelve al panel de plataforma
        y la atencion sigue en pie, con su reloj y su motivo, para continuarla
        despues. "Finalizar soporte" la termina de verdad, y eso queda escrito en
        el registro que lee el cliente.

        Con un solo boton -como estaba- salir un momento terminaba el
        mantenimiento sin que nadie lo pidiera, y la vuelta abria otro de cero.
        El que termina va en secundario y con el texto completo: es el
        irreversible, y no puede pulsarse por inercia al querer salir.
      */}
      <div className="flex shrink-0 items-center gap-2">
        <Escritura sesion={sesion} />

        <form action={salirDeSoporteAction}>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-md border border-current/30 px-2 py-1 font-medium transition-colors hover:bg-current/10"
          >
            <LogOut className="size-3.5" aria-hidden />
            Salir del negocio
          </button>
        </form>

        <FinalizarSoporte sesion={sesion} chats={chats} escribiendo={escribiendo} />
      </div>
    </div>
  );
}

/**
 * Terminar la intervencion, con la confirmacion que merece.
 *
 * <h3>Por que esta lleva dialogo y "salir" no</h3>
 *
 * Porque no se deshace. Salir del negocio es reversible —se vuelve a entrar y se
 * sigue con la misma sesion, el mismo reloj y el mismo motivo—; esto cierra el
 * mantenimiento: la cita queda finalizada, el acceso se acaba y para volver hay
 * que agendar otro. Los dos botones estan uno al lado del otro, asi que el que
 * no tiene vuelta atras tiene que pedir permiso.
 *
 * El dialogo dice las cuatro cosas que cambian, y no en abstracto: cuanto se
 * lleva trabajado, que pasa con los chats si estaban autorizados, que pasa con
 * la escritura si estaba encendida, y que despues no se vuelve a entrar.
 */
function FinalizarSoporte({
  sesion,
  chats,
  escribiendo,
}: {
  sesion: SupportSession;
  chats: ConversationAccess | null;
  escribiendo: boolean;
}) {
  /*
    Lo que se lleva dentro se calcula AL PULSAR, no al pintar.

    Es la misma razon por la que la cuenta atras de la banda empieza en null:
    leer el reloj mientras se pinta da una cifra distinta en el servidor y en el
    navegador. Aqui se resuelve mejor todavia, porque no hace falta que corra:
    basta la foto del momento en que alguien se plantea terminar, y ese momento
    es un clic, que ya pasa solo en el navegador.
  */
  const [minutosDentro, setMinutosDentro] = useState<number | null>(null);
  const [enCurso, empezar] = useTransition();
  const pidiendo = minutosDentro !== null;

  return (
    <>
      <button
        type="button"
        onClick={() => setMinutosDentro(Math.max(0, Math.round(
            (Date.now() - new Date(sesion.startedAt).getTime()) / 60000)))}
        title="Termina la atencion: el acceso se acaba y queda en el registro del negocio"
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 underline-offset-2 transition-colors hover:underline"
      >
        <CircleCheck className="size-3.5" aria-hidden />
        Finalizar soporte
      </button>

      {pidiendo && (
        <Dialog
          title="Finalizar el soporte"
          description="Vas a dar por terminado este mantenimiento."
          onClose={() => setMinutosDentro(null)}
        >
          <div className="space-y-4">
            <Alert variant="warning" title="Esto no se deshace">
              La sesion termina y no se puede continuar esta atencion: para volver a
              entrar a {sesion.businessName ?? "este negocio"} habria que agendar otro
              mantenimiento.
            </Alert>

            <dl className="grid gap-2 rounded-lg border border-border bg-muted/40 p-4 text-sm">
              <Linea etiqueta="Negocio" valor={sesion.businessName ?? "este negocio"} />
              <Linea etiqueta="Entraste a" valor={sesion.reason} />
              <Linea etiqueta="Llevas dentro" valor={legibleEnMinutos(minutosDentro ?? 0)} />
              <Linea
                etiqueta="Al terminar"
                valor={
                  <>
                    {escribiendo ? "La escritura se apaga" : "Sigues en solo lectura"}
                    {chats?.active && " y las conversaciones se cierran"}
                    {"."}
                  </>
                }
              />
            </dl>

            <p className="text-sm text-muted-foreground">
              Al dueno le llega un aviso de que terminamos, y en su registro queda a tu
              nombre.
            </p>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setMinutosDentro(null)}
                disabled={enCurso}
              >
                Seguir trabajando
              </Button>
              <Button
                type="button"
                onClick={() => empezar(() => finalizarSoporteAction())}
                disabled={enCurso}
              >
                {enCurso ? "Finalizando..." : "Finalizar soporte"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

function Linea({ etiqueta, valor }: { etiqueta: string; valor: React.ReactNode }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-4">
      <dt className="text-muted-foreground">{etiqueta}</dt>
      <dd className="text-right font-medium">{valor}</dd>
    </div>
  );
}

/** De minutos a "45 min" o "1 h 20 min". */
function legibleEnMinutos(minutos: number): string {
  return minutos < 60
    ? `${minutos} min`
    : `${Math.floor(minutos / 60)} h ${String(minutos % 60).padStart(2, "0")} min`;
}

/**
 * El interruptor de la escritura, con su confirmacion.
 *
 * <h3>Por que un dialogo y no un switch</h3>
 *
 * Porque encenderlo cambia lo que esta persona puede hacerle a la cuenta de un
 * cliente, y eso no puede pasar por rozar un control mientras se lee otra cosa.
 * El dialogo dice las tres cosas que hay que saber antes de decir que si: que se
 * van a poder cambiar datos, que se apaga solo, y que lo que se cambie queda
 * firmado con el nombre de quien lo hizo en el registro que el negocio lee.
 *
 * <h3>Apagar no lo lleva</h3>
 *
 * Volver a solo lectura no necesita que nadie lo piense dos veces: va en la
 * direccion de menos acceso y siempre se puede volver a encender. Pedir
 * confirmacion para eso solo acostumbraria a confirmar sin leer.
 *
 * <b>Esto no es la reja.</b> El backend rechaza cualquier escritura que no este
 * en su lista, tenga la sesion el nivel que tenga; esto es lo que hace visible
 * el estado y lo que da la forma de cambiarlo.
 */
function Escritura({ sesion }: { sesion: SupportSession }) {
  const [pidiendo, setPidiendo] = useState(false);
  const [enCurso, empezar] = useTransition();
  const [error, setError] = useState<string | undefined>();

  const escribiendo = sesion.accessLevel === "WRITE";

  function cambiar(encender: boolean) {
    empezar(async () => {
      const r = encender
        ? await habilitarEscrituraAction()
        : await deshabilitarEscrituraAction();
      setError(r.error);
      if (!r.error) setPidiendo(false);
    });
  }

  if (escribiendo) {
    return (
      <button
        type="button"
        onClick={() => cambiar(false)}
        disabled={enCurso}
        title="Vuelve a solo lectura. La sesion sigue abierta."
        className="inline-flex items-center gap-1.5 rounded-md border border-current/30 px-2 py-1 font-medium transition-colors hover:bg-current/10"
      >
        <PenOff className="size-3.5" aria-hidden />
        {enCurso ? "Apagando..." : "Desactivar escritura"}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setPidiendo(true)}
        className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 underline-offset-2 transition-colors hover:underline"
      >
        <Pen className="size-3.5" aria-hidden />
        Habilitar escritura
      </button>

      {pidiendo && (
        <Dialog
          title="Habilitar escritura"
          description="Vas a poder cambiar datos de este negocio durante un rato."
          onClose={() => setPidiendo(false)}
        >
          <div className="space-y-4">
            {error && <Alert variant="error">{error}</Alert>}

            <Alert variant="warning" title="Queda a tu nombre">
              Todo lo que cambies aparece en el registro de{" "}
              {sesion.businessName ?? "este negocio"} firmado por ti y marcado como
              soporte. El dueno puede leerlo.
            </Alert>

            <p className="text-sm text-muted-foreground">
              El permiso se apaga solo pasado un rato y la sesion sigue en solo
              lectura. Solo abre las operaciones del mantenimiento tecnico: no la
              gestion del equipo, ni el plan, ni las conversaciones.
            </p>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPidiendo(false)}
                disabled={enCurso}
              >
                Cancelar
              </Button>
              <Button type="button" onClick={() => cambiar(true)} disabled={enCurso}>
                {enCurso ? "Habilitando..." : "Habilitar escritura"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

/**
 * Como se llama el estado del permiso de conversaciones.
 *
 * "Cerrados" es el valor por defecto y tambien el final: una sesion sin permiso,
 * una a la que se lo retiraron y una a la que se le acabo el tiempo estan en el
 * mismo sitio -no se leen los chats- y darles tres nombres distintos en una
 * banda de una linea seria pedirle al lector que distinga estados que no cambian
 * lo que puede hacer.
 */
function etiquetaDeChats(chats: ConversationAccess | null): string {
  if (chats?.active) return "Chats autorizados";
  if (chats?.pending) return "Chats esperando";
  return "Chats cerrados";
}

/** Las dos etiquetas de estado, con el mismo aspecto y el mismo peso. */
function Insignia({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded border border-current/30 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide">
      {children}
    </span>
  );
}
