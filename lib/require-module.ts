import "server-only";

import { getBusiness } from "@/lib/api";
import { hasModule, type ProductModule } from "@/lib/modulos";

/**
 * Si este negocio tiene encendido el modulo.
 *
 * Ante un fallo, SI. Cerrar una seccion porque no se pudo preguntar convierte
 * un backend lento en una perdida de funciones, y el dueno no tiene forma de
 * saber por que se le fue el menu. Lo que hay al otro lado ya comprueba
 * permisos: esto solo decide si la pantalla se ofrece.
 */
export async function businessHasModule(businessId: string, id: ProductModule) {
  try {
    return hasModule((await getBusiness(businessId)).modules, id);
  } catch {
    return true;
  }
}
