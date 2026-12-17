"use client";

import { useActionState, useState, useTransition } from "react";
import { CheckCircle2, Clock, FileText, Lock, UserCheck } from "lucide-react";

import {
  abrirReporteAction,
  entregarReporteAction,
  guardarReporteAction,
  type ReporteState,
} from "@/lib/actions/soporte";
import { duracionLegible, fechaLarga } from "@/lib/soporte";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SelectNative } from "@/components/ui/select-native";
import type { SupportAppointment, SupportOutcome, SupportReport } from "@/types";

/**
 * El acta de un mantenimiento, desde el panel de plataforma.
 *
 * <h3>Tres pantallas en una, porque son tres momentos del mismo papel</h3>
 *
 * Sin acta -la cita se cerro por vencimiento y nadie llego a abrirla-, solo hay
 * un boton. En borrador, el formulario. Entregada, el texto en frio y sin forma
 * de editarlo. Partirlo en tres componentes habria obligado a quien lee la
 * pantalla a saber en cual esta antes de entender que ve.
 *
 * <h3>Lo de arriba no se teclea</h3>
 *
 * Fechas, horas, tiempo trabajado y quien atendio salen de la cita y de las
 * sesiones, y se pintan aunque el acta este vacia: es lo que el sistema ya sabe
 * y lo que nadie tiene por que volver a escribir. Los tiempos los calcula el
 * backend con las horas que sello la base -nunca un cronometro de esta
 * pantalla-, que es lo que hace que el numero siga siendo el mismo dentro de un
 * ano.
 *
 * <h3>El acta que manda es la que devuelve el servidor</h3>
 *
 * Nunca la que se tecleo. Si el backend recorto un texto de cinco mil
 * caracteres, lo que se pinta despues de guardar es lo suyo: asi la pantalla no
 * puede ensenar una version que no esta guardada en ningun sitio.
 */
export function ReporteMantenimiento({
  cita,
  reporte,
}: {
  cita: SupportAppointment;
  /** Null si esa cita todavia no tiene acta abierta. */
  reporte: SupportReport | null;
}) {
  const [recienAbierto, setRecienAbierto] = useState<SupportReport | null>(null);

  const [guardado, guardar, guardando] = useActionState(
    guardarReporte,
    {} as ReporteState,
  );
  const [entrega, entregar, entregando] = useActionState(
    entregarReporte,
    {} as ReporteState,
  );

  /*
    El acta actual, de lo mas nuevo a lo mas viejo.

    Se resuelve aqui y no con un estado que se actualiza al volver de cada
    accion: escribir estado durante el render es lo que el compilador de React
    prohibe -con razon-, y guardar una copia en un `useEffect` dejaria un
    instante en el que la pantalla ensena una version y el servidor tiene otra.
    Una vez entregada ya no se puede guardar, asi que el orden no tiene empates.
   */
  const actual = entrega.reporte ?? guardado.reporte ?? recienAbierto ?? reporte;

  if (!actual) return <SinActa cita={cita} alAbrir={setRecienAbierto} />;

  return (
    <div className="space-y-4">
      <Cabecera reporte={actual} />

      {actual.editable ? (
        <Formulario
          reporte={actual}
          guardar={guardar}
          entregar={entregar}
          guardando={guardando}
          entregando={entregando}
          error={entrega.error ?? guardado.error}
        />
      ) : (
        <Entregado reporte={actual} />
      )}
    </div>
  );
}

/*
  Las dos acciones, atadas al identificador del acta en el servidor.

  Van fuera del componente porque `useActionState` guarda la funcion que recibe:
  definiendolas dentro, cada render crearia una nueva y el estado se reiniciaria
  a mitad de un envio.
 */
async function guardarReporte(prev: ReporteState, formData: FormData) {
  return guardarReporteAction(String(formData.get("reportId")), prev, formData);
}

async function entregarReporte(prev: ReporteState, formData: FormData) {
  return entregarReporteAction(String(formData.get("reportId")), prev, formData);
}

/**
 * La cita termino y nadie levanto el acta.
 *
 * Pasa cuando a la sesion se le acabo el tiempo: expirar retira el acceso sin
 * pasar por el cierre que abre el borrador. Es idempotente, asi que pulsar dos
 * veces devuelve el mismo.
 */
function SinActa({
  cita,
  alAbrir,
}: {
  cita: SupportAppointment;
  alAbrir: (r: SupportReport) => void;
}) {
  const [enCurso, empezar] = useTransition();
  const [error, setError] = useState<string | undefined>();

  return (
    <div className="space-y-3">
      {error && <Alert variant="error">{error}</Alert>}

      <p className="text-sm text-muted-foreground">
        Este mantenimiento todavia no tiene reporte. Abrelo para contar que se
        encontro y que se hizo: el negocio lo vera cuando lo entregues.
      </p>

      <Button
        type="button"
        variant="outline"
        disabled={enCurso}
        onClick={() =>
          empezar(async () => {
            const r = await abrirReporteAction(cita.id);
            setError(r.error);
            if (r.reporte) alAbrir(r.reporte);
          })
        }
      >
        <FileText aria-hidden />
        {enCurso ? "Abriendo..." : "Abrir el reporte"}
      </Button>
    </div>
  );
}

/** Lo que el sistema sabe sin que nadie lo escriba. */
function Cabecera({ reporte }: { reporte: SupportReport }) {
  return (
    <div className="rounded-lg bg-muted/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <Badge variant={reporte.editable ? "warning" : "success"}>
          {reporte.editable ? "Borrador" : "Entregado"}
        </Badge>
        <p className="text-xs text-muted-foreground">
          {reporte.editable
            ? "Solo lo ve la plataforma hasta que lo entregues."
            : `Entregado el ${fechaLarga(reporte.finalizedAt ?? reporte.updatedAt)}` +
              (reporte.finalizedByName ? ` por ${reporte.finalizedByName}` : "")}
        </p>
      </div>

      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <Dato icono={Clock} etiqueta="Planificado">
          {fechaLarga(reporte.scheduledAt)} · {duracionLegible(reporte.plannedMinutes)}
        </Dato>

        <Dato icono={Clock} etiqueta="Atencion real">
          {reporte.startedAt ? (
            <>
              {fechaLarga(reporte.startedAt)}
              {reporte.endedAt && ` - ${hora(reporte.endedAt)}`}
              {" · "}
              <strong>{duracionLegible(reporte.workedMinutes)} trabajados</strong>
              {/*
                Las dos cifras solo salen cuando no son la misma. Con un solo
                tecnico coinciden siempre, y pintar dos numeros iguales obliga a
                explicar una diferencia que no existe.
              */}
              {reporte.overlapped &&
                ` (${duracionLegible(reporte.dedicatedMinutes)} entre todos)`}
            </>
          ) : (
            <span className="text-muted-foreground">Nadie llego a entrar</span>
          )}
        </Dato>

        <Dato icono={UserCheck} etiqueta="Atendio" className="sm:col-span-2">
          {reporte.participants.length === 0 ? (
            <span className="text-muted-foreground">Nadie entro al negocio</span>
          ) : (
            reporte.participants
              .map((p) => `${p.name ?? "cuenta retirada"} (${duracionLegible(p.minutes)})`)
              .join(" · ")
          )}
        </Dato>
      </dl>
    </div>
  );
}

/** El formulario del borrador. */
function Formulario({
  reporte,
  guardar,
  entregar,
  guardando,
  entregando,
  error,
}: {
  reporte: SupportReport;
  guardar: (formData: FormData) => void;
  entregar: (formData: FormData) => void;
  guardando: boolean;
  entregando: boolean;
  error?: string;
}) {
  const enCurso = guardando || entregando;

  return (
    <form className="space-y-4">
      <input type="hidden" name="reportId" value={reporte.id} />

      {error && <Alert variant="error">{error}</Alert>}

      <Campo
        nombre="diagnosis"
        etiqueta="Diagnostico"
        ayuda="Que encontraste. Es lo primero que el cliente va a leer."
        valor={reporte.diagnosis}
        marca={reporte.updatedAt}
        deshabilitado={enCurso}
        ejemplo="Ejemplo: el webhook de WhatsApp apuntaba a la URL vieja y los mensajes entrantes no llegaban."
      />

      <Campo
        nombre="work"
        etiqueta="Mantenimiento realizado"
        ayuda="Que hiciste dentro de la cuenta."
        valor={reporte.work}
        marca={reporte.updatedAt}
        deshabilitado={enCurso}
        ejemplo="Ejemplo: se corrigio la URL del webhook y se reenvio un evento de prueba para confirmar."
      />

      <Field
        label="Resultado"
        htmlFor="outcome"
        hint="Como quedo. Es lo que el cliente ve de un vistazo."
      >
        <SelectNative
          key={reporte.updatedAt}
          id="outcome"
          name="outcome"
          defaultValue={reporte.outcome ?? ""}
          disabled={enCurso}
        >
          <option value="">Sin decidir</option>
          {(Object.keys(RESULTADO) as SupportOutcome[]).map((valor) => (
            <option key={valor} value={valor}>
              {RESULTADO[valor]}
            </option>
          ))}
        </SelectNative>
      </Field>

      <Campo
        nombre="notes"
        etiqueta="Observaciones"
        ayuda="Opcional. Lo que conviene que sepa y no cabe arriba."
        valor={reporte.notes}
        marca={reporte.updatedAt}
        deshabilitado={enCurso}
        filas={3}
      />

      <Campo
        nombre="recommendations"
        etiqueta="Recomendaciones"
        ayuda="Opcional. Lo que le proponemos hacer a el."
        valor={reporte.recommendations}
        marca={reporte.updatedAt}
        deshabilitado={enCurso}
        filas={3}
      />

      <Campo
        nombre="pending"
        etiqueta="Pendientes"
        ayuda="Opcional. Lo que nos queda por hacer a nosotros."
        valor={reporte.pending}
        marca={reporte.updatedAt}
        deshabilitado={enCurso}
        filas={3}
      />

      <Alert variant="warning" title="Entregar no se deshace">
        Al entregarlo, el negocio lo ve en su panel, le llega un correo y el texto
        ya no se puede cambiar. Guardar el borrador, en cambio, no le llega a
        nadie: hazlo tantas veces como quieras.
      </Alert>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="submit" variant="outline" formAction={guardar} disabled={enCurso}>
          {guardando ? "Guardando..." : "Guardar borrador"}
        </Button>
        <Button type="submit" formAction={entregar} disabled={enCurso}>
          <CheckCircle2 aria-hidden />
          {entregando ? "Entregando..." : "Entregar el reporte"}
        </Button>
      </div>
    </form>
  );
}

/** El acta ya entregada: se lee y no se toca. */
function Entregado({ reporte }: { reporte: SupportReport }) {
  return (
    <div className="space-y-4">
      <Badge variant={TONO[reporte.outcome ?? "NO_RESUELTO"]}>
        {reporte.outcomeLabel ?? "Sin resultado"}
      </Badge>

      <Bloque titulo="Diagnostico" texto={reporte.diagnosis} />
      <Bloque titulo="Mantenimiento realizado" texto={reporte.work} />
      <Bloque titulo="Observaciones" texto={reporte.notes} />
      <Bloque titulo="Recomendaciones" texto={reporte.recommendations} />
      <Bloque titulo="Pendientes" texto={reporte.pending} />

      <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="size-3.5 shrink-0" aria-hidden />
        Un reporte entregado no se edita. Si hay algo que corregir o que rematar,
        se agenda otro mantenimiento y se levanta otro reporte.
      </p>
    </div>
  );
}

function Bloque({ titulo, texto }: { titulo: string; texto: string | null }) {
  if (!texto) return null;

  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.06em] text-subtle">{titulo}</p>
      <p className="mt-0.5 whitespace-pre-wrap text-sm">{texto}</p>
    </div>
  );
}

/**
 * Un campo de texto del acta.
 *
 * La `key` es la fecha de la ultima escritura: al volver del servidor con un
 * texto distinto -recortado, por ejemplo- React rehace el campo en vez de
 * quedarse con lo que habia tecleado, que es lo que hace que la pantalla y lo
 * guardado no puedan discrepar.
 */
function Campo({
  nombre,
  etiqueta,
  ayuda,
  valor,
  marca,
  deshabilitado,
  ejemplo,
  filas = 4,
}: {
  nombre: string;
  etiqueta: string;
  ayuda: string;
  valor: string | null;
  marca: string;
  deshabilitado: boolean;
  ejemplo?: string;
  filas?: number;
}) {
  return (
    <Field label={etiqueta} htmlFor={nombre} hint={ayuda}>
      <textarea
        key={marca}
        id={nombre}
        name={nombre}
        rows={filas}
        maxLength={4000}
        placeholder={ejemplo}
        defaultValue={valor ?? ""}
        disabled={deshabilitado}
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary disabled:opacity-50"
      />
    </Field>
  );
}

function Dato({
  icono: Icono,
  etiqueta,
  children,
  className,
}: {
  icono: typeof Clock;
  etiqueta: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <dt className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-subtle">
        <Icono className="size-3" aria-hidden />
        {etiqueta}
      </dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}

/** Solo la hora, para no repetir la fecha en el mismo renglon. */
function hora(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}

/** Los tres resultados, con las mismas palabras que usa el backend. */
const RESULTADO: Record<SupportOutcome, string> = {
  RESUELTO: "Resuelto",
  REQUIERE_SEGUIMIENTO: "Requiere seguimiento",
  NO_RESUELTO: "No resuelto",
};

const TONO: Record<SupportOutcome, "success" | "warning" | "danger"> = {
  RESUELTO: "success",
  REQUIERE_SEGUIMIENTO: "warning",
  NO_RESUELTO: "danger",
};
