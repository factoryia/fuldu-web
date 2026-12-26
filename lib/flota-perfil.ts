import "server-only";

import { getArchivoDeFlota, getAsignacionesDeFlota, getDocumentosDeFlota } from "@/lib/api";
import { esFoto } from "@/lib/flota";
import type { FotoCargada } from "@/components/flota/fotos";
import type { DuenoDeDocumento, FotoDeFlota } from "@/types";

/** Lo que tienen en comun la ficha de un vehiculo y la de un conductor: sus documentos, sus fotos y sus asignaciones. */
export async function delPerfil(businessId: string, dueno: DuenoDeDocumento, id: string, conAsignaciones: boolean) {
  const [documentos, asignaciones] = await Promise.all([
    getDocumentosDeFlota(businessId, dueno, id),
    conAsignaciones ? getAsignacionesDeFlota(businessId) : null,
  ]);
  const fotos = await Promise.all(
    documentos.filter(esFoto).map(
      async (d): Promise<FotoCargada> => ({
        id: d.id,
        tipo: d.tipo as FotoDeFlota,
        // Una foto que no carga no tumba la ficha.
        url: await getArchivoDeFlota(businessId, dueno, d.id).then((a) => a.url, () => null),
      }),
    ),
  );
  return { documentos, asignaciones, fotos };
}
