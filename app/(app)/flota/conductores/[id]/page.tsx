import { notFound } from "next/navigation";

import { BackendError, getCatalogoDeFlota, getConductor, getVehiculos } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { vehiculoAsignable, hoyEnColombia } from "@/lib/flota";
import { delPerfil } from "@/lib/flota-perfil";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { PerfilDeFlota } from "@/components/flota/perfil";

export const metadata = { title: "Conductor" };

export default async function ConductorPage({ params }: { params: Promise<{ id: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_CONDUCTORES");
  const acceso = await getAccess();
  const { id } = await params;
  const verAsignaciones = can(acceso, "GET_VEHICULOS");

  let error: string | null = null;
  let perfil: Omit<React.ComponentProps<typeof PerfilDeFlota>, "businessId" | "hoy" | "puedeEditar" | "puedeAsignar"> | null = null;
  try {
    const [datos, suyo, otros, catalogo] = await withValidSession(() =>
      Promise.all([
        getConductor(businessId, id),
        delPerfil(businessId, "CONDUCTOR", id, verAsignaciones),
        verAsignaciones ? getVehiculos(businessId) : [],
        getCatalogoDeFlota(businessId),
      ]),
    );
    perfil = { ficha: { dueno: "CONDUCTOR", datos }, catalogo, ...suyo, asignables: otros.map(vehiculoAsignable) };
  } catch (e) {
    // 400: lo que viene en la direccion ni siquiera es un id.
    if (e instanceof BackendError && (e.status === 404 || e.status === 400)) notFound();
    error = e instanceof BackendError ? e.message : "No se pudo cargar el conductor.";
  }

  return (
    <MarcoDeFlota vehiculos={can(acceso, "GET_VEHICULOS")} conductores={can(acceso, "GET_CONDUCTORES")} error={error}>
      {perfil && (
        <PerfilDeFlota
          // Pasar a otra ficha empieza de cero: ni pestana ni formulario de la anterior.
          key={id}
          businessId={businessId}
          {...perfil}
          hoy={hoyEnColombia()}
          puedeEditar={can(acceso, "PUT_CONDUCTORES")}
          puedeAsignar={can(acceso, "PUT_VEHICULOS") && can(acceso, "PUT_CONDUCTORES")}
        />
      )}
    </MarcoDeFlota>
  );
}
