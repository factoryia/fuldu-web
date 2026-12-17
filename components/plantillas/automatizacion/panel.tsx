import { ChevronRight } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { emailDateTime } from "@/lib/format";
import { ConfiguracionForm, Interruptor, TextosForm, VerificarPlantilla } from "./controles";
import type { AiAgent, MessageTemplate, Tag, TemplateAutomationState } from "@/types";

/**
 * El seguimiento automatico de Crea Patrimonio en /plantillas.
 *
 * Dice siempre que impide encenderlo y que depende de decisiones externas:
 * la pantalla no puede sugerir que algo pendiente ya funciona.
 *
 * Arriba el estado y el interruptor, que es lo que se viene a mirar; debajo la
 * configuracion en tres pasos plegables. Con los tres formularios abiertos la
 * seccion pasaba de cuatro pantallas y lo que se buscaba de un vistazo -si
 * esta encendida y que falta- quedaba enterrado. Cada paso dice su estado sin
 * abrirlo. El historial vive en su propia seccion de la pagina.
 */
export function PanelDeAutomatizacion({
  businessId,
  estado,
  canManage,
  plantillas,
  etiquetas,
  agentes,
}: {
  businessId: string;
  estado: TemplateAutomationState;
  canManage: boolean;
  /** null si no se pudieron cargar: no es lo mismo que no tener ninguna. */
  plantillas: MessageTemplate[] | null;
  etiquetas: Tag[] | null;
  agentes: AiAgent[] | null;
}) {
  const a = estado.automation;
  const encendida = a?.enabled ?? false;
  const version = estado.permissionVersion;
  const sinCargar = [
    plantillas === null && "las plantillas de Meta",
    etiquetas === null && "las etiquetas",
    agentes === null && "los agentes",
  ].filter((x): x is string => Boolean(x));

  return (
    <div className="space-y-8">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-5" aria-labelledby="automatizacion">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl">
            <h2 id="automatizacion" className="text-base font-semibold">
              Seguimiento automatico de Crea Patrimonio
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Despues de una simulacion, envia por WhatsApp una plantilla de recordatorio al cliente que acepto
              recibirla con el boton de permiso.
            </p>
          </div>
          <Badge variant={encendida ? "success" : "neutral"}>{encendida ? "Encendido" : "Apagado"}</Badge>
        </header>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-xl bg-muted/50 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Primer mensaje</dt>
            <dd className="mt-0.5 font-medium">{a?.firstSendAt?.slice(0, 5) ?? "19:30"} (hora de Colombia)</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">
              A quienes simularon en los 7 dias anteriores y aceptaron recibirlo.
            </dd>
          </div>
          <div className="rounded-xl bg-muted/50 px-4 py-3">
            <dt className="text-xs text-muted-foreground">Segundo mensaje</dt>
            <dd className="mt-0.5 font-medium">{a?.followUpAt?.slice(0, 5) ?? "08:00"} del dia siguiente</dd>
            <dd className="mt-0.5 text-xs text-muted-foreground">
              Solo si el primero se entrego y el cliente no ha respondido.
            </dd>
          </div>
        </dl>
        <p className="text-xs text-muted-foreground">
          No se envia a quien no dio permiso, pidio no recibir mensajes, ya tiene una cita agendada o esta
          siendo atendido por una persona.
        </p>

        {!estado.platformSendsEnabled && (
          <Alert variant="info" title="Envios desactivados en Mezzi">
            Mientras esten desactivados no se envia la pregunta de permiso ni ningun mensaje, y el seguimiento no
            se puede encender aunque este todo configurado. Se activan cuando se aprueben los textos, la base legal
            del permiso y las pruebas.
          </Alert>
        )}

        {estado.blockers.length > 0 && (
          <Alert variant="warning" title="Falta esto para poder encenderlo">
            <ul className="list-disc pl-4">
              {estado.blockers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </Alert>
        )}

        {canManage && a && <Interruptor businessId={businessId} encendida={encendida} />}

        {estado.pendingDecisions.length > 0 && (
          <details className="group text-sm [&_summary]:list-none">
            <summary className="-mx-2 flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-muted-foreground transition-colors hover:bg-accent/50">
              <ChevronRight className="size-4 shrink-0 transition-transform group-open:rotate-90" aria-hidden />
              Decisiones pendientes que no se toman en esta pantalla ({estado.pendingDecisions.length})
            </summary>
            <ul className="mt-2 list-disc space-y-1 pl-9 text-muted-foreground">
              {estado.pendingDecisions.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {canManage ? (
        <section className="space-y-3" aria-labelledby="configuracion">
          <div>
            <h2 id="configuracion" className="text-base font-semibold">
              Configuracion
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Completa los tres pasos en orden. Cada uno muestra si ya esta listo; abrelo solo si necesitas
              revisarlo o cambiarlo.
            </p>
          </div>

          <Paso
            numero={1}
            titulo="Mensaje, horarios y a quien se envia"
            resumen={
              a
                ? `${a.templateName} (${a.templateLanguage}): primer mensaje a las ${a.firstSendAt.slice(0, 5)}, segundo a las ${a.followUpAt.slice(0, 5)}`
                : "Elige la plantilla, las horas de envio, el agente y las etiquetas."
            }
            estado={a ? { variante: "success", texto: "Guardada" } : { variante: "warning", texto: "Pendiente" }}
            abierto={!a}
          >
            {sinCargar.length > 0 && (
              <Alert variant="error" className="mb-4">
                No se pudieron cargar {enumerar(sinCargar)}. Recarga la pagina antes de guardar: sin esas listas podrias borrar lo que ya estaba elegido.
              </Alert>
            )}
            <ConfiguracionForm
              businessId={businessId}
              actual={a}
              plantillas={plantillas}
              etiquetas={etiquetas ?? []}
              agentes={agentes ?? []}
            />
          </Paso>

          <Paso
            numero={2}
            titulo="Confirmar el texto de la plantilla"
            resumen={
              a?.templateConfirmed
                ? "Confirmaste el texto que se va a enviar."
                : "Revisa el texto tal como esta en Meta y confirmalo antes de encender."
            }
            estado={
              a?.templateConfirmed
                ? { variante: "success", texto: "Confirmada" }
                : { variante: "warning", texto: "Falta confirmar" }
            }
            bloqueado={!a}
          >
            {a && <VerificarPlantilla businessId={businessId} confirmada={a.templateConfirmed} />}
          </Paso>

          <Paso
            numero={3}
            titulo="Pregunta de permiso al cliente"
            resumen={
              version
                ? `Textos guardados el ${emailDateTime(version.approvedAt)}${version.legalReference ? ` · aprobacion: ${version.legalReference}` : ""}`
                : "Escribe la pregunta, los botones y las respuestas que vera el cliente."
            }
            estado={version ? { variante: "success", texto: "Guardados" } : { variante: "warning", texto: "Pendiente" }}
            bloqueado={!a}
          >
            {a && <TextosForm businessId={businessId} actual={version} />}
          </Paso>
        </section>
      ) : (
        <p className="text-sm text-muted-foreground">
          Solo las personas con permiso para gestionar plantillas pueden configurar el seguimiento y ver su
          historial.
        </p>
      )}
    </div>
  );
}

/** "a", "a y b", "a, b y c". */
function enumerar(partes: string[]) {
  return partes.length < 2 ? partes.join("") : `${partes.slice(0, -1).join(", ")} y ${partes[partes.length - 1]}`;
}

/**
 * Un paso de la configuracion, plegable con el mismo <details> de /seguimiento:
 * abre sin JavaScript y con teclado, y el formulario sigue montado al plegarlo,
 * asi que no se pierde lo escrito ni el mensaje de "Guardado".
 *
 * Bloqueado mientras no exista el paso 1: se ensena igual, para que se vea el
 * camino completo, pero sin nada que abrir.
 *
 * `abierto` solo cambia cuando cambia el dato: el paso 1 viene abierto sin
 * configuracion y se pliega solo al guardarlo la primera vez, que es cuando su
 * resumen pasa a "Guardada" y se habilitan los otros dos. Lo que la persona
 * abre o cierra a mano no lo toca un nuevo render.
 */
function Paso({
  numero,
  titulo,
  resumen,
  estado,
  abierto = false,
  bloqueado = false,
  children,
}: {
  numero: number;
  titulo: string;
  resumen: string;
  estado: { variante: "success" | "warning"; texto: string };
  abierto?: boolean;
  bloqueado?: boolean;
  children: React.ReactNode;
}) {
  const cabecera = (
    <>
      <span
        className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-xs font-semibold tabular-nums"
        aria-hidden
      >
        {numero}
      </span>
      {/* El resumen va dentro del titulo: un <summary> admite un encabezado y
          texto, no bloques. Asi tambien lo oye quien navega por encabezados. */}
      <h3 className="min-w-0 flex-1 text-sm font-medium">
        <span className="sr-only">Paso {numero}: </span>
        {titulo}
        <span className="mt-0.5 block break-words text-xs font-normal text-muted-foreground">
          {bloqueado ? "Disponible cuando guardes el paso 1." : resumen}
        </span>
      </h3>
      {!bloqueado && (
        <Badge variant={estado.variante} className="shrink-0">
          {estado.texto}
        </Badge>
      )}
    </>
  );

  if (bloqueado) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-dashed border-border px-4 py-3 opacity-70">
        {cabecera}
      </div>
    );
  }

  return (
    <details open={abierto} className="group rounded-xl border border-border bg-card [&_summary]:list-none">
      <summary className="flex cursor-pointer items-center gap-3 rounded-xl px-4 py-3 transition-colors hover:bg-accent/50">
        {cabecera}
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
          aria-hidden
        />
      </summary>
      <div className="border-t border-border px-4 py-4">{children}</div>
    </details>
  );
}
