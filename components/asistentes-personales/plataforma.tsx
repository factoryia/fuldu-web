import { Alert } from "@/components/ui/alert";
import { guardarModuloPersonal } from "@/lib/actions/asistentes-personales";
import { ESTADO_ASISTENTE } from "@/lib/estado-asistente-personal";
import type { Perfil } from "@/lib/asistentes-personales";
import { FormularioPersonal } from "./formulario";

export function ModuloAsistentesPersonales({enabled, operations, businessId, actorId}: {
  enabled: boolean | null; operations: Perfil[] | null; businessId: string; actorId: string;
}) {
  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <div>
        <h2 className="font-medium">Asistentes personales</h2>
        <p className="mt-1 text-sm text-muted-foreground">Asocia asistentes individuales a propietarios y administradores, con configuraciones y conversaciones independientes.</p>
      </div>
      {enabled === null ? <Alert variant="error">No se pudo consultar la disponibilidad del módulo.</Alert> :
        <>
          <p className="text-sm"><strong>Estado del módulo</strong> · {enabled ? "Habilitado" : "Deshabilitado"}</p>
          <FormularioPersonal key={String(enabled)} submit={guardarModuloPersonal.bind(null, businessId, actorId, !enabled)}
            label={enabled ? "Deshabilitar módulo" : "Habilitar módulo"} destructive={enabled}
            confirmacion={enabled
              ? "Confirmo que se detendrá el procesamiento de nuevas solicitudes personales. Las configuraciones y conversaciones se conservarán y los números trasladados seguirán sin acceso general."
              : "Confirmo la habilitación de asistentes personales para este negocio."} />
        </>
      }
      <div className="space-y-2 border-t border-border pt-3">
        <h3 className="text-sm font-medium">Supervisión operativa</h3>
        {operations === null ? <Alert variant="error">No se pudo consultar el estado de los perfiles.</Alert> :
          operations.length === 0 ? <p className="text-sm text-muted-foreground">El negocio aún no tiene asistentes personales.</p> :
            <ul className="divide-y divide-border text-sm">
              {operations.map((row, index) => <li key={row.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>Asistente {index + 1} · {ESTADO_ASISTENTE[row.status]}</span>
                <time dateTime={row.updatedAt} className="text-muted-foreground">Actualizado el {new Date(row.updatedAt).toLocaleDateString("es-CO", { timeZone: "America/Bogota" })}</time>
              </li>)}
            </ul>}
      </div>
    </section>
  );
}
