import { redirect } from "next/navigation";

import { BackendError, getFormatoPreoperacional, getServicio } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { hoyEnColombia } from "@/lib/flota";
import { SERVICIO_GET, SERVICIO_PUT, verFlota } from "@/lib/pantallas";
import { pasoDe } from "@/lib/programacion";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { PreoperacionalDeServicio } from "@/components/flota/preoperacional-de-servicio";
import type { FormatoPreoperacional, Servicio } from "@/types";

export const metadata = { title: "Preoperacional" };

export default async function PreoperacionalDeServicioPage({ params }: { params: Promise<{ id: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage(...SERVICIO_GET);
  await requirePage(...SERVICIO_PUT);
  const { id } = await params;
  const hoy = hoyEnColombia();

  let datos: [Servicio, FormatoPreoperacional] | null = null;
  let error: string | null = null;
  try {
    datos = await withValidSession(() => Promise.all([getServicio(businessId, id), getFormatoPreoperacional(businessId)]));
  } catch (e) {
    error = e instanceof BackendError ? e.message : "No se pudo abrir el preoperacional.";
  }
  // Si ya no toca, el servicio dice por que.
  if (datos && !["PREOPERACIONAL", "NO_APTO"].includes(pasoDe(datos[0], hoy))) redirect(`/flota/servicios/${id}`);

  return (
    <MarcoDeFlota {...verFlota(await getAccess())} error={error}>
      {datos && <PreoperacionalDeServicio businessId={businessId} servicio={datos[0]} formato={datos[1]} hoy={hoy} />}
    </MarcoDeFlota>
  );
}
