import { verFlota } from "@/lib/pantallas";
import { notFound } from "next/navigation";

import { BackendError, getPreoperacional, getVehiculos } from "@/lib/api";
import { requirePage } from "@/lib/access";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { PreoperacionalDetalle } from "@/components/flota/preoperacional-detalle";
import type { Preoperacional, Vehiculo } from "@/types";

export const metadata = { title: "Preoperacional" };

export default async function PreoperacionalPage({ params }: { params: Promise<{ id: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  const acceso = await requirePage("GET_CONDUCTORES");
  const { id } = await params;

  let preoperacional: Preoperacional | null = null;
  let vehiculos: Vehiculo[] = [];
  let error: string | null = null;
  try {
    [preoperacional, vehiculos] = await withValidSession(() =>
      Promise.all([getPreoperacional(businessId, id), getVehiculos(businessId)]),
    );
  } catch (e) {
    // 400: lo que viene en la direccion ni siquiera es un id.
    if (e instanceof BackendError && (e.status === 404 || e.status === 400)) notFound();
    error = e instanceof BackendError ? e.message : "No se pudo cargar el preoperacional.";
  }

  return (
    <MarcoDeFlota {...verFlota(acceso)} error={error}>
      {preoperacional && (
        <PreoperacionalDetalle
          preoperacional={preoperacional}
          vehiculo={vehiculos.find((v) => v.id === preoperacional.vehiculoId) ?? null}
        />
      )}
    </MarcoDeFlota>
  );
}
