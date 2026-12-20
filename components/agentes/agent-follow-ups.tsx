"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";

import { saveAgentFollowUpsAction, type AgentFollowUpsState } from "@/lib/actions/agent-follow-ups";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VARIABLE, bytesMaximos, duracion, textoQueNoSirve, tieneOtrasLlaves } from "./textos-del-cierre";
import type { AgentFollowUpMode, AgentFollowUps, AutoCloseSettings } from "@/types";

const initial: AgentFollowUpsState = {};

const MODOS: { id: AgentFollowUpMode; label: string }[] = [
  { id: "INHERIT", label: "Heredar" },
  { id: "ON", label: "Activado" },
  { id: "OFF", label: "Desactivado" },
];

/**
 * Los mensajes que el cierre automatico manda en los chats de este agente:
 * el seguimiento cuando el cliente deja de contestar y la despedida al final.
 *
 * Cada uno tiene tres posiciones. Heredar hace lo que haga el negocio,
 * Activado y Desactivado lo fijan para este agente. Un texto vacio usa el
 * general del negocio. Los tiempos y si el chat se archiva siguen siendo los
 * del negocio: aqui no se cambian.
 *
 * Es un formulario aparte del del agente porque lo guarda otro permiso (el de
 * Ajustes): son mensajes que el cliente recibe sin que nadie los mire.
 */
export function AgentFollowUpsForm({
  businessId,
  agentId,
  followUps,
  general,
  vigente,
  canEdit,
  datosObligatorios,
  onCambiosSinGuardar,
}: {
  businessId: string;
  agentId: string;
  /** Null si no se pudo cargar: entonces no se ensena un formulario que pisaria lo guardado. */
  followUps: AgentFollowUps | null;
  /** El cierre del negocio. Null si no se pudo cargar. */
  general: AutoCloseSettings | null;
  /** Encendido y respondiendo solo: si no, el cierre usa los mensajes generales. */
  vigente: boolean;
  canEdit: boolean;
  /**
   * Cuantos datos obligatorios activos recopila el agente; undefined si no se
   * sabe. Con cero, el mensaje de datos completos no se usa todavia.
   */
  datosObligatorios?: number;
  /** Avisa si lo escrito difiere de lo guardado, para no cerrar el modal sin preguntar. */
  onCambiosSinGuardar?: (hay: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState(
    saveAgentFollowUpsAction.bind(null, businessId, agentId),
    initial,
  );
  const [aviso, setAviso] = useState<AgentFollowUpMode>(followUps?.followUp ?? "INHERIT");
  const [textoAviso, setTextoAviso] = useState(followUps?.followUpMessage ?? "");
  const [despedida, setDespedida] = useState<AgentFollowUpMode>(followUps?.farewell ?? "INHERIT");
  const [textoDespedida, setTextoDespedida] = useState(followUps?.farewellMessage ?? "");
  const [textoCompletos, setTextoCompletos] = useState(followUps?.completeMessage ?? "");

  // Contra lo ultimo guardado: el servidor guarda los textos sin espacios a
  // los lados y el vacio como null.
  const guardado = state.followUps ?? followUps;
  const sinGuardar =
    guardado != null &&
    (aviso !== guardado.followUp ||
      despedida !== guardado.farewell ||
      textoAviso.trim() !== (guardado.followUpMessage ?? "") ||
      textoDespedida.trim() !== (guardado.farewellMessage ?? "") ||
      textoCompletos.trim() !== (guardado.completeMessage ?? ""));
  useEffect(() => {
    onCambiosSinGuardar?.(sinGuardar);
  }, [sinGuardar, onCambiosSinGuardar]);

  if (!followUps) {
    return (
      <section className="space-y-3">
        <Encabezado />
        <Alert variant="error">
          No se pudieron cargar los seguimientos de este agente. Recarga la pagina para verlos.
        </Alert>
      </section>
    );
  }

  const maxBytes = state.followUps?.maxBytes ?? followUps.maxBytes;
  const nameBytes = state.followUps?.nameBytes ?? followUps.nameBytes;
  const archiva = general?.archiveAutomatically ?? false;
  const espera = general ? duracion(general.followUpMinutes) : null;
  const cierre = general ? duracion(general.closeMinutes) : null;
  // Lo que el servidor rechazaria no se manda: el boton queda apagado y cada
  // campo dice por que.
  const noSirve = [textoAviso, textoDespedida, textoCompletos].some((t) =>
    textoQueNoSirve(t, maxBytes, nameBytes),
  );

  // onSubmit y no action={...}: con action, React devuelve el formulario a sus
  // valores iniciales al terminar, y despues de un error se perderia lo escrito.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (noSirve) return;
    const datos = new FormData(e.currentTarget);
    startTransition(() => formAction(datos));
  }

  return (
    <section className="space-y-4">
      <Encabezado />

      {general && !general.enabled && (
        <Alert variant="warning">
          El cierre automatico esta apagado en este negocio: estos mensajes no se envian hasta que
          lo enciendas en{" "}
          <Link href="/ajustes/conversaciones" className="underline underline-offset-2">
            Ajustes de la bandeja &gt; Automático
          </Link>
          .
        </Alert>
      )}

      {!vigente && (
        <Alert variant="info">
          Este agente esta desactivado o solo sugiere respuestas. Mientras tanto, en sus chats se
          usan los mensajes generales; lo unico que se respeta es lo que marques como Desactivado.
        </Alert>
      )}

      <p className="text-xs leading-relaxed text-muted-foreground">
        {general ? (
          <>
            Los tiempos son los del negocio: el seguimiento sale tras {espera} sin respuesta del
            cliente y el cierre llega a los {cierre}.{" "}
          </>
        ) : (
          <>Los tiempos son los del negocio. </>
        )}
        Se cambian en{" "}
        <Link href="/ajustes/conversaciones" className="underline underline-offset-2">
          Ajustes de la bandeja &gt; Automático
        </Link>
        , no por agente. Nada de esto se envia mientras una persona atiende el chat.
      </p>

      <form onSubmit={enviar} className="space-y-4">
        {state.error && <Alert variant="error">{state.error}</Alert>}
        {state.savedAt && !state.error && <Alert variant="success">Guardado.</Alert>}

        <fieldset disabled={!canEdit || pending} className="space-y-4">
          <Mensaje
            titulo="Mensaje de seguimiento"
            campoModo="followUp"
            campoTexto="followUpMessage"
            modo={aviso}
            onModo={setAviso}
            texto={textoAviso}
            onTexto={setTextoAviso}
            delNegocio={general ? (general.followUpMessage ?? general.defaultFollowUpMessage) : null}
            queHace={queHaceElSeguimiento(aviso, espera)}
            maxBytes={maxBytes}
            nameBytes={nameBytes}
          />

          <DatosCompletos
            texto={textoCompletos}
            onTexto={setTextoCompletos}
            avisoApagado={aviso === "OFF"}
            datosObligatorios={datosObligatorios}
            maxBytes={maxBytes}
            nameBytes={nameBytes}
          />

          <Mensaje
            titulo="Mensaje de despedida"
            campoModo="farewell"
            campoTexto="farewellMessage"
            modo={despedida}
            onModo={setDespedida}
            texto={textoDespedida}
            onTexto={setTextoDespedida}
            delNegocio={general ? (general.farewellMessage ?? general.defaultFarewellMessage) : null}
            queHace={queHaceLaDespedida(despedida, archiva, cierre, general != null)}
            maxBytes={maxBytes}
            nameBytes={nameBytes}
          />
        </fieldset>

        {canEdit ? (
          // Pegado al pie del modal: el formulario es largo y guardar tiene
          // que estar a mano desde cualquiera de los tres mensajes.
          <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center justify-end gap-3 border-t border-border bg-card px-6 py-3">
            {sinGuardar && (
              <span className="text-xs text-muted-foreground">Hay cambios sin guardar.</span>
            )}
            <Button type="submit" size="sm" loading={pending} disabled={noSirve}>
              Guardar seguimientos
            </Button>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            Solo quien tiene el permiso de Ajustes puede cambiar estos mensajes.
          </p>
        )}
      </form>
    </section>
  );
}

function Encabezado() {
  return (
    <div className="space-y-1">
      <h3 className="text-sm font-medium">Seguimientos automaticos</h3>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Lo que reciben los clientes de este agente cuando dejan de contestar. Se guarda aparte del
        resto del agente.
      </p>
    </div>
  );
}

function queHaceElSeguimiento(modo: AgentFollowUpMode, espera: string | null): string {
  if (modo === "OFF") return "Este agente no manda el mensaje de seguimiento.";
  return espera
    ? `Se envia una vez tras ${espera} sin respuesta del cliente.`
    : "Se envia una vez cuando el cliente deja de contestar.";
}

/**
 * La despedida depende de si el negocio archiva solo: heredada, solo hay
 * despedida si hay archivo. Activada sale igual, y entonces no archiva.
 */
function queHaceLaDespedida(
  modo: AgentFollowUpMode,
  archiva: boolean,
  cierre: string | null,
  conTiempos: boolean,
): string {
  const cuando = cierre ? `a los ${cierre}` : "al cierre";
  if (!conTiempos && modo === "INHERIT") return "Hace lo mismo que el negocio.";
  if (modo === "OFF") {
    return archiva
      ? `Sin despedida: ${cuando} el chat se archiva sin mandar nada.`
      : "Sin despedida. El chat queda abierto, porque el negocio no archiva solo.";
  }
  if (modo === "ON") {
    return archiva
      ? `Se despide ${cuando} y archiva el chat. Si la despedida falla o queda en duda, no se archiva.`
      : `Se despide ${cuando}, una sola vez. El chat queda abierto, porque el negocio no archiva solo.`;
  }
  return archiva
    ? `Como el negocio: se despide ${cuando} y archiva el chat.`
    : "Como el negocio: no hay despedida, porque el negocio no archiva solo. Elige Activado para despedirte sin archivar.";
}

function Mensaje({
  titulo,
  campoModo,
  campoTexto,
  modo,
  onModo,
  texto,
  onTexto,
  delNegocio,
  queHace,
  maxBytes,
  nameBytes,
}: {
  titulo: string;
  campoModo: string;
  campoTexto: string;
  modo: AgentFollowUpMode;
  onModo: (m: AgentFollowUpMode) => void;
  texto: string;
  onTexto: (t: string) => void;
  delNegocio: string | null;
  queHace: string;
  maxBytes: number | null;
  nameBytes: number;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  // Puede haber varias tarjetas abiertas a la vez: el id no sale del nombre del campo.
  const id = useId();
  const propio = texto.trim() !== "";
  const bytes = propio ? bytesMaximos(texto, nameBytes) : 0;
  const noCabe = maxBytes != null && bytes > maxBytes;
  const llaves = tieneOtrasLlaves(texto);

  function insertarNombre() {
    const el = area.current;
    const ini = el?.selectionStart ?? texto.length;
    const fin = el?.selectionEnd ?? texto.length;
    onTexto(texto.slice(0, ini) + VARIABLE + texto.slice(fin));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(ini + VARIABLE.length, ini + VARIABLE.length);
    });
  }

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-medium">{titulo}</span>
        {propio ? (
          <Badge variant="success">Personalizado</Badge>
        ) : (
          <Badge variant="neutral">Usa el mensaje general</Badge>
        )}
      </div>

      <div role="radiogroup" aria-label={`${titulo}: activacion`} className="flex flex-wrap gap-2">
        {MODOS.map((m) => (
          <label
            key={m.id}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-sm has-checked:border-[var(--primary)]"
          >
            <input
              type="radio"
              name={campoModo}
              value={m.id}
              checked={modo === m.id}
              onChange={() => onModo(m.id)}
              className="size-4 accent-[var(--primary)]"
            />
            {m.label}
          </label>
        ))}
      </div>

      <p className="text-xs leading-relaxed text-muted-foreground">{queHace}</p>

      <div className="space-y-1.5">
        <label htmlFor={id} className="sr-only">
          {titulo}: texto
        </label>
        <textarea
          ref={area}
          id={id}
          name={campoTexto}
          rows={3}
          maxLength={4096}
          value={texto}
          onChange={(e) => onTexto(e.target.value)}
          placeholder={delNegocio ?? "Vacio usa el mensaje general del negocio."}
          className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
        />

        <div className="flex flex-wrap items-start justify-between gap-2 text-xs text-muted-foreground">
          <span className="leading-relaxed">
            {modo === "OFF" && propio
              ? "Desactivado no lo envia, pero el texto se guarda por si lo vuelves a activar. "
              : ""}
            Vacio usa el del negocio. {VARIABLE} pone el nombre del cliente si se conoce con
            seguridad; si no, se quita sin dejar huecos.
          </span>
          <Button type="button" variant="ghost" size="sm" onClick={insertarNombre}>
            Insertar {VARIABLE}
          </Button>
        </div>

        {llaves && (
          <p className="text-xs text-destructive">
            La unica variable que se puede usar es {VARIABLE}, escrita exactamente asi. Quita las
            demas llaves.
          </p>
        )}

        {propio && maxBytes != null && (
          <p className={noCabe ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
            {bytes} de {maxBytes} bytes{noCabe ? ": no cabe en los canales de este agente, acortalo" : ""}.
            Se mide en bytes, no en letras: una tilde cuenta 2, un emoji 4 y {VARIABLE} hasta{" "}
            {nameBytes}.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * El seguimiento cuando el agente ya tiene validos todos sus datos
 * obligatorios (Fase 3). No pide nada: es para seguir con el proceso. Sigue el
 * modo del seguimiento -apagado, no sale- y la despedida no cambia.
 */
function DatosCompletos({
  texto,
  onTexto,
  avisoApagado,
  datosObligatorios,
  maxBytes,
  nameBytes,
}: {
  texto: string;
  onTexto: (t: string) => void;
  avisoApagado: boolean;
  datosObligatorios: number | undefined;
  maxBytes: number | null;
  nameBytes: number;
}) {
  const id = useId();
  const propio = texto.trim() !== "";
  const bytes = propio ? bytesMaximos(texto, nameBytes) : 0;
  const noCabe = maxBytes != null && bytes > maxBytes;

  let cuando: string;
  if (avisoApagado) cuando = "Con el seguimiento desactivado, este tampoco sale.";
  else if (datosObligatorios === 0) {
    cuando = "Este agente no tiene datos obligatorios activos: este mensaje no se usa hasta que tenga alguno.";
  } else {
    cuando = "Sale en lugar del seguimiento cuando el agente ya tiene todos sus datos obligatorios. Si falta alguno, sale el mensaje de ese dato.";
  }

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          Mensaje cuando ya tiene todos los datos
        </label>
        {propio ? (
          <Badge variant="success">Personalizado</Badge>
        ) : (
          <Badge variant="neutral">Usa el seguimiento general</Badge>
        )}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{cuando}</p>
      <textarea
        id={id}
        name="completeMessage"
        rows={2}
        maxLength={4096}
        value={texto}
        onChange={(e) => onTexto(e.target.value)}
        placeholder={`Gracias ${VARIABLE}, ya tengo lo que necesito. Seguimos con el siguiente paso?`}
        className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm leading-relaxed transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
      />
      <p className="text-xs text-muted-foreground">
        No vuelve a pedir datos. Vacio usa el seguimiento general. {VARIABLE} pone el nombre del
        cliente si se conoce con seguridad.
      </p>
      {tieneOtrasLlaves(texto) && (
        <p className="text-xs text-destructive">
          La unica variable que se puede usar es {VARIABLE}, escrita exactamente asi.
        </p>
      )}
      {propio && maxBytes != null && (
        <p className={noCabe ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
          {bytes} de {maxBytes} bytes{noCabe ? ": no cabe en los canales de este agente, acortalo" : ""}.
        </p>
      )}
    </div>
  );
}
