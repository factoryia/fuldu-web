import { ensureSiteSandbox } from "@/lib/api";
import { negocioDeLaSesion, respuesta, respuestaDeError } from "@/lib/sitios-rutas";

type Ctx = { params: Promise<{ fragmentId: string }> };

/**
 * Deja viva la vista previa de una version.
 *
 * Los sandboxes de E2B expiran; si este ya no esta, el backend crea otro con
 * los mismos archivos (puede tardar ~30 s) y devuelve la URL nueva.
 */
export async function POST(_req: Request, ctx: Ctx) {
  const negocio = await negocioDeLaSesion();
  if (typeof negocio !== "string") return negocio;

  const { fragmentId } = await ctx.params;
  try {
    const sandbox = await ensureSiteSandbox(negocio, fragmentId);
    return respuesta({ sandboxUrl: sandbox.sandboxUrl, restored: sandbox.restored });
  } catch (e) {
    return respuestaDeError(e, "No se pudo preparar la vista previa.");
  }
}
