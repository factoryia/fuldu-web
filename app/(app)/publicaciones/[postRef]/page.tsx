import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import {
  BackendError,
  getInstagramAutoReply,
  getPostAgent,
  getPostKeyword,
  getSocialThread,
  listAgents,
  listProducts,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { Alert } from "@/components/ui/alert";
import { HiloDeComentarios } from "@/components/publicaciones/hilo-de-comentarios";
import { ConfigurarCampana } from "@/components/publicaciones/configurar-campana";
import { ConfigurarRespuesta } from "@/components/publicaciones/configurar-respuesta";
import { AgenteDeLaPublicacion } from "@/components/publicaciones/agente-de-la-publicacion";
import { ResponderPendientes } from "@/components/publicaciones/responder-pendientes";
import type { SocialComment } from "@/types";

export const metadata = { title: "Publicacion" };

/**
 * El hilo, o por que no se pudo leer.
 *
 * El backend contesta tres cosas distintas y cada una se pinta distinto:
 * - una lista, aunque venga vacia: una publicacion recien salida no tiene
 *   comentarios, y eso no es un error. Antes daba 404;
 * - un 404: Meta dice que la publicacion no existe;
 * - otro error: se ensena el motivo. Se recoge aqui y no en un error.tsx
 *   porque Next cambia el mensaje de un error del servidor por uno generico
 *   (ver lib/errores.ts), y el motivo de Meta es justo lo que hay que leer.
 *
 * El 401 no llega como error: withValidSession ya lo convirtio en cerrar
 * sesion, y esa redireccion tiene que seguir subiendo.
 */
async function leerHilo(
  businessId: string,
  postRef: string,
): Promise<{ comentarios: SocialComment[]; error: string | null }> {
  try {
    const comentarios = await withValidSession(() => getSocialThread(businessId, postRef));
    return { comentarios, error: null };
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) notFound();
    if (e instanceof BackendError) return { comentarios: [], error: e.message };
    throw e;
  }
}

export default async function PublicacionPage({
  params,
}: {
  params: Promise<{ postRef: string }>;
}) {
  const { postRef } = await params;
  const user = await getUser();
  if (!user?.businessId) notFound();

  await requirePage("GET_PUBLICACIONES");

  const businessId = user.businessId;
  const decodificado = decodeURIComponent(postRef);

  const [hilo, acceso, keyword, productos, ajustes, agentes, agenteDeLaPublicacion] = await Promise.all([
    leerHilo(businessId, decodificado),
    getAccess(),
    // Si falla, la pantalla sigue sin la caja: la palabra clave es un extra
    // del hilo, no el hilo.
    withValidSession(() => getPostKeyword(businessId, decodificado)).catch(() => null),
    // Igual: un negocio sin catalogo -o sin el modulo- no ve el selector, y
    // eso no puede impedirle leer los comentarios.
    withValidSession(() => listProducts(businessId)).catch(() => []),
    // Lo que se contesta hoy. Sin esto no se puede ensenar el ejemplo, pero
    // los comentarios se leen igual.
    withValidSession(() => getInstagramAutoReply(businessId)).catch(() => null),
    withValidSession(() => listAgents(businessId)).catch(() => []),
    // El interruptor del agente en esta publicacion. Su red la sabe el
    // servidor aunque no haya comentarios. Si falla, no se ensena la tarjeta:
    // un interruptor que no sabe su estado diria algo falso.
    withValidSession(() => getPostAgent(businessId, decodificado)).catch(() => null),
  ]);

  const { comentarios, error } = hilo;

  /*
    La red sale del primer comentario. Sin comentarios no se sabe -el
    endpoint solo devuelve la lista-, y lo que depende de ella se esconde en
    vez de adivinarlo: la palabra clave solo es de Instagram, y quien contesta
    es el agente de su red.
  */
  const canal = comentarios[0]?.provider ?? null;
  const esInstagram = canal === "INSTAGRAM";
  const puedeConfigurar = can(acceso, "PUT_PUBLICACIONES");
  const pendientes = comentarios.filter((c) => c.pending).length;

  /*
    El agente de ESTE canal, si lo hay. Es quien escribe de verdad la
    respuesta -manda sobre la plantilla y sobre el tono- asi que la pantalla
    tiene que nombrarlo: sin eso, se edita el texto de aqui y no cambia nada,
    porque lo contesta otro. Es el mismo criterio del backend.
  */
  const agente = canal
    ? (agentes.find((a) => a.enabled && a.autoReply && a.channel === canal) ?? null)
    : null;

  /*
    Sin red, la caja de la respuesta diria "sin agente" aunque la red de esta
    publicacion tenga uno. Solo se ensena si eso no puede pasar: se sabe la
    red, o ningun agente de Instagram ni de Facebook contesta solo.
  */
  const sabemosQuienContesta =
    canal != null ||
    !agentes.some(
      (a) =>
        a.enabled && a.autoReply && (a.channel === "INSTAGRAM" || a.channel === "FACEBOOK"),
    );

  return (
    <PageContainer>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/publicaciones"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Publicaciones
        </Link>
        {puedeConfigurar && pendientes > 0 && (
          <ResponderPendientes businessId={businessId} postRef={decodificado} />
        )}
      </div>

      {/*
        Dos botones y dos modales. Lo de antes eran cuatro cajas abiertas a la
        vez -palabra clave, producto, quien escribe, dos textos de ejemplo- y
        los comentarios, que es a lo que se entra aqui, quedaban debajo de un
        formulario entero.
      */}
      {(puedeConfigurar || agenteDeLaPublicacion) && (
        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {/*
            Lo primero: decide si todo lo demas aplica en esta publicacion. Se
            ve tambien sin permiso de cambiarlo, en solo lectura.
          */}
          {agenteDeLaPublicacion && (
            <AgenteDeLaPublicacion
              businessId={businessId}
              postRef={decodificado}
              agente={agenteDeLaPublicacion}
              puedeEditar={puedeConfigurar}
            />
          )}
          {puedeConfigurar && ajustes && sabemosQuienContesta && (
            <ConfigurarRespuesta businessId={businessId} settings={ajustes} agente={agente} />
          )}
          {puedeConfigurar && (keyword || productos.length > 0) && (
            <ConfigurarCampana
              businessId={businessId}
              postRef={decodificado}
              keyword={keyword}
              productos={productos}
              conPalabraClave={esInstagram}
            />
          )}
        </div>
      )}

      {error ? (
        <Alert variant="error" title="No se pudieron leer los comentarios de Meta">
          {error}
        </Alert>
      ) : (
        <HiloDeComentarios
          businessId={businessId}
          postRef={decodificado}
          comentarios={comentarios}
          /*
            Responder sale a la pagina publica con el nombre del negocio y no
            se deshace desde aqui. El backend ya lo exige; la pantalla lo
            respeta para que un asesor no vea un boton que le va a dar error.
          */
          puedeResponder={puedeConfigurar}
          // Sincronizar pide el mismo permiso en el backend.
          puedeSincronizar={puedeConfigurar}
        />
      )}
    </PageContainer>
  );
}
