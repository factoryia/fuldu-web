import { guardarAsistentePersonal } from "@/lib/actions/asistentes-personales";
import type { Herramientas } from "@/lib/asistentes-personales";
import { NOMBRES_HERRAMIENTAS } from "@/lib/estado-asistente-personal";
import { FormularioPersonal } from "./formulario";

export function HerramientasPersonales({ businessId, actorId, assistantId, tools, editable }: {
  businessId: string; actorId: string; assistantId: string; tools: Herramientas; editable: boolean;
}) {
  const seleccionRestringida = tools.selected.some((name) => !tools.available.includes(name));
  const options = Array.from(new Set([...tools.available, ...tools.selected])).sort((a, b) =>
    (NOMBRES_HERRAMIENTAS[a] ?? a).localeCompare(NOMBRES_HERRAMIENTAS[b] ?? b, "es"));
  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 className="font-medium">Herramientas</h2>
      <p className="text-sm text-muted-foreground">La disponibilidad depende de los permisos del titular y del recurso solicitado.</p>
      {options.length === 0 ? <p className="text-sm">No hay herramientas disponibles para esta cuenta.</p> : (
        <FormularioPersonal key={tools.revision} submit={guardarAsistentePersonal.bind(null, businessId, actorId, assistantId, "herramientas")}
          label="Guardar herramientas" disabled={!editable || !tools.available.length}
          confirmacion={editable && seleccionRestringida ? "Confirmo que el guardado retirará las herramientas seleccionadas que actualmente están restringidas." : undefined}>
          <input type="hidden" name="revision" value={tools.revision} />
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((name) => (
              <label key={name} className="flex min-w-0 items-start gap-2 rounded-lg border border-border p-3 text-sm">
                <input className="mt-1" type="checkbox" name="keys" value={name}
                  disabled={!editable || !tools.available.includes(name)} defaultChecked={tools.selected.includes(name)} />
                <span>{NOMBRES_HERRAMIENTAS[name] ?? name.replaceAll("_", " ")}
                  <span className="block text-xs text-muted-foreground">
                    {!tools.available.includes(name) ? "Restringida actualmente" :
                      name === "responder_conversacion" ? "Envío con confirmación por WhatsApp" : "Consulta"}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </FormularioPersonal>
      )}
    </section>
  );
}
