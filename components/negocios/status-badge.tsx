import { CheckCircle2, Clock, PauseCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { BUSINESS_STATUS_LABEL, type BusinessStatus } from "@/types";

/*
  El nombre sale de BUSINESS_STATUS_LABEL y no se escribe aqui: los filtros del
  listado ofrecen los mismos tres estados, y dos tablas de etiquetas para el
  mismo enum acaban diciendo cosas distintas en la misma pantalla.
*/
const MAP = {
  ACTIVE: { variant: "success", Icon: CheckCircle2 },
  PENDING: { variant: "warning", Icon: Clock },
  SUSPENDED: { variant: "danger", Icon: PauseCircle },
} as const;

export function StatusBadge({ status }: { status: BusinessStatus }) {
  const { variant, Icon } = MAP[status];
  return (
    <Badge variant={variant}>
      <Icon className="size-3" aria-hidden />
      {BUSINESS_STATUS_LABEL[status]}
    </Badge>
  );
}
