import { getSiteProject, listSiteMessages } from "@/lib/api";
import { negocioDeLaSesion, respuesta, respuestaDeError } from "@/lib/sitios-rutas";

type Ctx = { params: Promise<{ projectId: string }> };

/** El proyecto y su chat: lo que la vista del proyecto consulta cada 5 s. */
export async function GET(_req: Request, ctx: Ctx) {
  const negocio = await negocioDeLaSesion();
  if (typeof negocio !== "string") return negocio;

  const { projectId } = await ctx.params;
  try {
    const [project, messages] = await Promise.all([
      getSiteProject(negocio, projectId),
      listSiteMessages(negocio, projectId),
    ]);
    return respuesta({ project, messages });
  } catch (e) {
    return respuestaDeError(e, "No se pudo cargar el sitio.");
  }
}
