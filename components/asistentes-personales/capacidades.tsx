import { Alert } from "@/components/ui/alert";
import { guardarAsistentePersonal, guardarAudioDelPlan } from "@/lib/actions/asistentes-personales";
import type { CapacidadesPersonales, AudioDelPlan } from "@/lib/asistentes-personales";
import { FormularioPersonal } from "./formulario";

const motivos: Record<string, string> = {
  AVAILABLE: "Disponible para recibir, transcribir y responder con notas de voz.",
  PLAN_RESTRICTED: "Esta capacidad no está incluida en el plan actual del negocio.",
  NOT_CONFIGURED: "Un administrador debe habilitar las notas de voz con el plan vigente.",
  INDIVIDUAL_DISABLED: "El administrador deshabilitó las notas de voz para este asistente.",
  REAUTHORIZATION_REQUIRED: "La autorización del plan cambió. Un administrador debe volver a habilitar las notas de voz.",
  PLATFORM_DISABLED: "Las notas de voz están deshabilitadas en la plataforma.",
  LINE_UNAVAILABLE: "Se requiere una línea de WhatsApp compatible y disponible.",
  INACTIVE: "El acceso de este asistente no está operativo.",
};
const configuraciones: Record<CapacidadesPersonales["audioSetting"], string> = {
  UNSET: "sin concesión inicial",
  DEFAULT: "habilitada por defecto",
  ADMIN_ENABLED: "habilitada por un administrador",
  ADMIN_DISABLED: "deshabilitada por un administrador",
};
const card = "space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5";

export function CapacidadesDeComunicacion({profile, admin}: {
  profile: CapacidadesPersonales | null;
  admin?: {businessId: string; actorId: string; assistantId: string; canEdit: boolean};
}) {
  const text = profile?.capabilities.find((cap) => cap.capacity === "TEXT");
  const audio = profile?.capabilities.find((cap) => cap.capacity === "AUDIO");
  const shouldEnable = !audio?.configured || audio.reason === "REAUTHORIZATION_REQUIRED";
  const canToggle = audio?.implemented && (!shouldEnable || (audio.planAllowed && audio.reason !== "PLATFORM_DISABLED"));
  return (
    <section className={card}>
      <h2 className="font-medium">Capacidades de comunicación</h2>
      {!profile || !text || !audio ? <Alert variant="error">No se pudo consultar la disponibilidad.</Alert> : (
        <>
          <div className="text-sm">
            <h3 className="font-medium">Mensajes de texto</h3>
            <p className="text-muted-foreground">{text.effective ? "Disponibles como modalidad básica." : "Modalidad básica cuando se restablezca el acceso."}</p>
          </div>
          <div className="border-t border-border pt-3 text-sm">
            <h3 className="font-medium">Notas de voz</h3>
            <p className="text-muted-foreground">{motivos[audio.reason] ?? "Esta capacidad no está disponible."}</p>
            {admin && <p className="mt-1 text-xs text-muted-foreground">
              Plan {audio.planAllowed ? "con audio" : "sin audio"} · Configuración individual {configuraciones[profile.audioSetting]}
            </p>}
          </div>
          {admin?.canEdit && (
            <FormularioPersonal key={String(shouldEnable)} label={shouldEnable ? "Habilitar notas de voz" : "Deshabilitar notas de voz"}
              disabled={!canToggle}
              confirmacion={!shouldEnable ? "Confirmo que se detendrá la recepción y generación de nuevas notas de voz." : undefined}
              submit={guardarAsistentePersonal.bind(null, admin.businessId, admin.actorId, admin.assistantId, "capabilities")}>
              <input type="hidden" name="revision" value={profile.revision} />
              <input type="hidden" name="enabled" value={String(shouldEnable)} />
            </FormularioPersonal>
          )}
        </>
      )}
    </section>
  );
}

export function CapacidadesPersonalesDelPlan({planId, actorId, current}: {
  planId: string; actorId: string; current: AudioDelPlan | null;
}) {
  return (
    <section className={card + " my-6"}>
      <h2 className="font-medium">Comunicación de asistentes personales</h2>
      <p className="text-sm text-muted-foreground">El texto es la modalidad básica. Si el plan incluye notas de voz, los asistentes nuevos las tienen habilitadas por defecto.</p>
      {current ? (
        <>
          <p className="text-sm">Notas de voz · <strong>{current.enabled ? "Incluidas en el plan" : "Fuera del plan"}</strong></p>
          <FormularioPersonal key={String(current.enabled)} label={current.enabled ? "Retirar notas de voz del plan" : "Autorizar notas de voz en el plan"}
            confirmacion={current.enabled
              ? "Confirmo que los asistentes afectados dejarán de usar notas de voz. Si se restablece el permiso, cada negocio deberá habilitarlas nuevamente."
              : "Confirmo que los nuevos asistentes de este plan tendrán notas de voz por defecto. Las concesiones invalidadas requieren una nueva habilitación."}
            submit={guardarAudioDelPlan.bind(null, planId, actorId, current.revision, !current.enabled)} />
        </>
      ) : <Alert variant="error">No se pudo leer la configuración del plan.</Alert>}
      <p className="text-xs text-muted-foreground">Imágenes, documentos y llamadas aún no están disponibles.</p>
    </section>
  );
}
