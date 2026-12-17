import "server-only";

import type { Access } from "@/lib/permissions";
import { can } from "@/lib/permissions";
import { businessHasModule } from "@/lib/require-module";

/**
 * Si la pestana Reglas de despacho se ofrece: quien mira puede consultarlas y la plataforma autorizo el modulo
 * DISPATCH. Solo decide el menu: el backend cierra cada endpoint con el mismo permiso y el mismo modulo.
 */
export async function veReglasDeDespacho(acceso: Access, businessId: string): Promise<boolean> {
  if (!can(acceso, "GET_REGLAS_DESPACHO")) return false;
  return businessHasModule(businessId, "DISPATCH");
}
