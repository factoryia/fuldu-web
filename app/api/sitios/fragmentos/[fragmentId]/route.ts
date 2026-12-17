import { getSiteFragment } from "@/lib/api";
import { negocioDeLaSesion, respuesta, respuestaDeError } from "@/lib/sitios-rutas";

type Ctx = { params: Promise<{ fragmentId: string }> };

/** Una version con sus archivos, para la pestana de codigo. */
export async function GET(_req: Request, ctx: Ctx) {
  const negocio = await negocioDeLaSesion();
  if (typeof negocio !== "string") return negocio;

  const { fragmentId } = await ctx.params;
  try {
    return respuesta({ fragment: await getSiteFragment(negocio, fragmentId) });
  } catch (e) {
    return respuestaDeError(e, "No se pudo cargar el código.");
  }
}
