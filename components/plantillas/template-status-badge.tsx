import { Badge } from "@/components/ui/badge";
import type { TemplateStatus } from "@/types";

/**
 * El estado de revision, con el tono que le corresponde y una explicacion.
 *
 * El texto del title importa: "PENDING" no le dice nada a quien acaba de crear
 * su primera plantilla y se pregunta por que no puede usarla todavia.
 */
const ESTADOS: Record<
  TemplateStatus,
  { label: string; variant: "neutral" | "success" | "warning" | "danger"; help: string }
> = {
  APPROVED: {
    label: "Aprobada",
    variant: "success",
    help: "Meta la aprobo: ya puedes escribir con ella a un cliente que no te ha escrito antes.",
  },
  PENDING: {
    label: "En revision",
    variant: "warning",
    help: "Meta la esta revisando. Suele tardar minutos, a veces algunas horas.",
  },
  REJECTED: {
    label: "Rechazada",
    variant: "danger",
    help: "Meta la rechazo. Lo mas comun es que el texto sea promocional y este marcada como utilidad.",
  },
  PAUSED: {
    label: "Pausada",
    variant: "warning",
    help: "Pausada por baja calidad: demasiados usuarios la bloquearon o la reportaron.",
  },
  DISABLED: {
    label: "Desactivada",
    variant: "danger",
    help: "Desactivada de forma permanente por incumplir las politicas de Meta.",
  },
  UNKNOWN: {
    label: "Desconocido",
    variant: "neutral",
    help: "Meta devolvio un estado que esta plataforma todavia no contempla.",
  },
};

export function TemplateStatusBadge({ status }: { status: TemplateStatus }) {
  const { label, variant, help } = ESTADOS[status] ?? ESTADOS.UNKNOWN;
  return (
    <Badge variant={variant} title={help}>
      {label}
    </Badge>
  );
}

export const CATEGORIA_LABEL: Record<string, string> = {
  MARKETING: "Marketing",
  UTILITY: "Utilidad",
  AUTHENTICATION: "Autenticacion",
};
