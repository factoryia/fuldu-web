import { Badge } from "@/components/ui/badge";
import { cuando } from "@/lib/flota";
import type { AvisoDeFlota } from "@/types";

export function AvisoBadge({ aviso, conDocumento = false }: { aviso: AvisoDeFlota; conDocumento?: boolean }) {
  return (
    <Badge variant={aviso.estado === "POR_VENCER" ? "warning" : "danger"}>
      {conDocumento && `${aviso.documento}: `}
      {conDocumento ? cuando(aviso).toLowerCase() : cuando(aviso)}
    </Badge>
  );
}
