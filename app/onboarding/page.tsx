import { redirect } from "next/navigation";

import { getSetup } from "@/lib/api";
import { withValidSession } from "@/lib/session-guard";

/**
 * Entrada del asistente: manda al primer paso que falte.
 *
 * Asi un enlace a /onboarding sirve siempre, y quien lo dejo a medias vuelve
 * donde lo dejo en vez de repetir lo que ya escribio.
 */
export default async function OnboardingEntry() {
  const setup = await withValidSession(getSetup);

  if (setup.completed) redirect("/inbox");
  if (!setup.legalType || !setup.taxId) redirect("/onboarding/negocio");
  if (!setup.category) redirect("/onboarding/rubro");
  if (!setup.channel) redirect("/onboarding/canal");

  // El plan siempre tiene valor (nace en el de entrada), asi que no puede
  // decidir por si solo si el paso se hizo: se llega al resumen y desde ahi
  // se puede volver a cualquier paso.
  redirect("/onboarding/listo");
}
