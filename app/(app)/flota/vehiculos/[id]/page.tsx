import { notFound } from "next/navigation";

import { BackendError, getAvisosDeMantenimiento, getCatalogoDeFlota, getConductores, getEquipos, getMantenimientos, getVehiculo } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { conductorAsignable, hoyEnColombia } from "@/lib/flota";
import { delPerfil } from "@/lib/flota-perfil";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { FlotaApagada, MarcoDeFlota } from "@/components/flota/marco";
import { PerfilDeFlota } from "@/components/flota/perfil";

export const metadata = { title: "Vehículo" };

export default async function VehiculoPage({ params }: { params: Promise<{ id: string }> }) {
  const businessId = (await getUser())?.businessId;
  if (!businessId || !(await businessHasModule(businessId, "FLEET"))) return <FlotaApagada />;
  await requirePage("GET_VEHICULOS");
  const acceso = await getAccess();
  const { id } = await params;
  const verAsignaciones = can(acceso, "GET_CONDUCTORES");

  let error: string | null = null;
  let perfil: Omit<React.ComponentProps<typeof PerfilDeFlota>, "businessId" | "hoy" | "puedeEditar" | "puedeAsignar"> | null = null;
  try {
    const [datos, suyo, otros, hechos, avisos, equipos, catalogo] = await withValidSession(() =>
      Promise.all([
        getVehiculo(businessId, id),
        delPerfil(businessId, "VEHICULO", id, verAsignaciones),
        verAsignaciones ? getConductores(businessId) : [],
        getMantenimientos(businessId),
        getAvisosDeMantenimiento(businessId),
        getEquipos(businessId, id),
        getCatalogoDeFlota(businessId),
      ]),
    );
    perfil = {
      ficha: {
        dueno: "VEHICULO",
        datos,
        mantenimientos: hechos.filter((m) => m.vehiculoId === id),
        avisosDeMantenimiento: avisos.filter((a) => a.vehiculoId === id),
        equipos,
      },
      catalogo,
      ...suyo,
      asignables: otros.map(conductorAsignable),
    };
  } catch (e) {
    // 400: lo que viene en la direccion ni siquiera es un id.
    if (e instanceof BackendError && (e.status === 404 || e.status === 400)) notFound();
    error = e instanceof BackendError ? e.message : "No se pudo cargar el vehículo.";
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
          puedeEditar={can(acceso, "PUT_VEHICULOS")}
          puedeAsignar={can(acceso, "PUT_VEHICULOS") && can(acceso, "PUT_CONDUCTORES")}
        />
      )}
    </MarcoDeFlota>
  );
}
