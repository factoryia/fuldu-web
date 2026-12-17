import { notFound } from "next/navigation";

import { DemoSitios } from "./demo";

export const metadata = { title: "Sitios (demo)" };

/**
 * Demo de desarrollo de Sitios con datos de prueba y sin backend, para
 * comparar la interfaz sin iniciar sesion.
 *
 *   /dev/sitios-demo                         portada (formulario + lista)
 *   /dev/sitios-demo?vista=proyecto          vista del proyecto (chat + vista previa)
 *   /dev/sitios-demo?vista=proyecto&generando=1   con una version generandose
 *   ...&tema=oscuro                          en oscuro
 *
 * En produccion no existe.
 */
export default async function SitiosDemoPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const sp = await searchParams;
  const vista = sp.vista === "proyecto" ? "proyecto" : "inicio";
  return (
    <DemoSitios
      vista={vista}
      generando={sp.generando === "1"}
      oscuro={sp.tema === "oscuro"}
    />
  );
}
