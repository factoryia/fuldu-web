import { AlertTriangle, MailX, UserX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { ProviderBadge } from "@/components/negocios/provider-badge";
import { Dato, Fecha } from "@/components/negocios/ficha/dato";
import { EstadoCard } from "@/components/negocios/ficha/estado-card";
import { CATEGORY_LABEL, type BusinessProfile } from "@/types";

/**
 * Quien es el negocio y si esta vivo.
 *
 * Contesta en este orden las preguntas con las que llega soporte: que cuenta
 * es, en que estado esta, quien responde por ella y cuando se movio algo.
 *
 * <b>Los datos son de lectura.</b> No hay ni un campo editable, y no es que
 * falten: el nombre, la marca y el rubro los cambia el dueno en sus Ajustes, y
 * hacerlo desde aqui seria tocarle datos que no pidio que tocaramos.
 *
 * <b>La unica accion es el estado del servicio</b>, y esa si es de la
 * plataforma: suspender no cambia nada de lo que el cliente escribio, corta el
 * acceso. Va arriba y no escondida entre los datos porque es la primera
 * pregunta con la que se abre esta ficha cuando algo no funciona -"esta
 * suspendido?"- y la respuesta tiene que verse antes de leer nada mas.
 */
export function GeneralTab({ perfil }: { perfil: BusinessProfile }) {
  const { activity, owner } = perfil;

  return (
    <div className="space-y-6">
      <Avisos perfil={perfil} />

      <EstadoCard businessId={perfil.id} status={perfil.status} />

      <Bloque titulo="El negocio">
        <Dato label="Nombre">{perfil.name}</Dato>
        <Dato label="Identificador">
          <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{perfil.slug}</code>
        </Dato>
        <Dato label="Rubro">
          {perfil.category ? CATEGORY_LABEL[perfil.category] : null}
        </Dato>
        <Dato label="Plan" vacio="Sin plan asignado">
          {/* Un resumen, no la ficha del plan: el precio, el periodo, los
              modulos y el tope viven en la pestana Plan, que es tambien donde
              se cambia. Repetirlos aqui seria un sitio mas que se queda viejo. */}
          {perfil.plan ? (
            <span className="inline-flex items-center gap-2">
              {perfil.plan.title}
              {!perfil.plan.active && (
                <span className="text-xs text-subtle">retirado del catalogo</span>
              )}
            </span>
          ) : null}
        </Dato>
        <Dato label="Fecha de alta">
          <Fecha iso={perfil.createdAt} />
        </Dato>
      </Bloque>

      <Bloque titulo="Dueno">
        {owner ? (
          <>
            <Dato label="Nombre">{owner.name}</Dato>
            <Dato label="Correo">{owner.email}</Dato>
            <Dato label="Acceso">
              {owner.enabled ? (
                <Badge variant="success">Activo</Badge>
              ) : (
                <Badge variant="danger">Sin acceso</Badge>
              )}
            </Dato>
            <Dato label="Cuenta creada">
              <Fecha iso={owner.createdAt} />
            </Dato>
          </>
        ) : (
          <p className="text-sm text-muted-foreground sm:col-span-2 lg:col-span-3">
            Este negocio no tiene un dueno asignado. Nadie puede configurarlo ni
            administrar su equipo.
          </p>
        )}
      </Bloque>

      <Bloque
        titulo="Ultima actividad"
        ayuda={
          "Se miden dos cosas distintas y no se mezclan: los mensajes de sus " +
          "conversaciones y las entradas de su equipo al panel. No es la fecha " +
          "en que se modifico el registro."
        }
      >
        <Dato label="Ultimo mensaje">
          <Fecha iso={activity.lastMessage} nunca="Nunca recibio un mensaje" />
        </Dato>
        <Dato label="Ultima entrada al panel">
          <Fecha iso={activity.lastLogin} nunca="Nadie ha entrado nunca" />
        </Dato>
        <Dato label="Bandeja">
          <ProviderBadge provider={perfil.provider} />
        </Dato>
      </Bloque>
    </div>
  );
}

/**
 * Lo que hay que ver antes de leer nada mas.
 *
 * Son los tres estados que explican la mitad de los tiquetes de soporte, y por
 * eso van arriba y no escondidos entre los datos: sin canal no le llega nada,
 * sin asistente terminado le faltan pantallas, y sin dueno no hay quien
 * configure. Si no pasa ninguno, este bloque no existe.
 */
function Avisos({ perfil }: { perfil: BusinessProfile }) {
  const rotos = perfil.channels.filter((c) => c.health !== "CONECTADO").length;
  const activos = perfil.channels.filter((c) => c.health === "CONECTADO").length;

  const avisos: { icon: typeof AlertTriangle; texto: string }[] = [];

  if (activos === 0) {
    avisos.push({
      icon: MailX,
      texto:
        perfil.channels.length === 0
          ? "No tiene ningun canal conectado: nunca llego a recibir un mensaje."
          : "No tiene ningun canal activo. Hoy no le entra nada.",
    });
  } else if (rotos > 0) {
    avisos.push({
      icon: AlertTriangle,
      texto: `${rotos} ${rotos === 1 ? "canal" : "canales"} con problemas. Revisa la pestana Canales.`,
    });
  }

  if (!perfil.setupCompleted) {
    avisos.push({
      icon: AlertTriangle,
      texto: "No termino el asistente inicial. Le faltan datos de la configuracion.",
    });
  }

  if (!perfil.owner) {
    avisos.push({ icon: UserX, texto: "El negocio se quedo sin dueno." });
  }

  if (avisos.length === 0) return null;

  return (
    <ul className="space-y-2">
      {avisos.map(({ icon: Icon, texto }) => (
        <li
          key={texto}
          className="flex items-start gap-2.5 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3.5 py-2.5 text-sm"
        >
          <Icon className="mt-0.5 size-4 shrink-0 text-[var(--warning)]" aria-hidden />
          <span>{texto}</span>
        </li>
      ))}
    </ul>
  );
}

function Bloque({
  titulo,
  ayuda,
  children,
}: {
  titulo: string;
  ayuda?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="text-sm font-medium">{titulo}</h2>
      {ayuda && <p className="mt-1 text-xs text-muted-foreground">{ayuda}</p>}
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </section>
  );
}
