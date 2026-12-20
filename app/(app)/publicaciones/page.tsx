import Link from "next/link";
import {
  AlertTriangle,
  BotOff,
  CheckCircle2,
  ChevronDown,
  Clock,
  Hash,
  Images,
  LayoutGrid,
  MessageCircle,
  MessageCircleOff,
} from "lucide-react";

import { getExcludedHashtags, getRespuestasPorRed, listChannels, listSocialPosts } from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { cn } from "@/lib/utils";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { LogoCanal } from "@/components/publicaciones/logo-canal";
import { TraerDeMeta } from "@/components/publicaciones/traer-de-meta";
import { ResponderPendientes } from "@/components/publicaciones/responder-pendientes";
import { DiagnosticoMeta } from "@/components/publicaciones/diagnostico-meta";
import { HashtagsDeExclusion } from "@/components/publicaciones/hashtags-de-exclusion";
import { RespuestasPorRed } from "@/components/publicaciones/respuestas-por-red";
import { RelativeTime } from "@/components/relative-time";
import type { SocialPost } from "@/types";

export const metadata = { title: "Publicaciones" };

type Red = "todas" | "instagram" | "facebook";

/**
 * En que estado esta una publicacion respecto a sus comentarios.
 *
 * Es la pregunta con la que se abre esta pantalla: donde hay gente esperando.
 * Con veinte publicaciones en una rejilla, el numerito de la esquina no basta
 * -hay que mirarlas una por una- y lo que pasaba es que un comentario se
 * quedaba dias sin contestar sin que nadie lo supiera.
 */
type Estado = "todas" | "pendientes" | "contestadas" | "sin-comentarios" | "por-revisar";

function estadoDe(post: SocialPost): Exclude<Estado, "todas" | "por-revisar"> {
  if (post.pending > 0) return "pendientes";
  return cuantos(post) > 0 ? "contestadas" : "sin-comentarios";
}

function redDe(provider: string): Exclude<Red, "todas"> | null {
  if (provider === "INSTAGRAM" || provider === "META_INSTAGRAM") return "instagram";
  if (provider === "FACEBOOK" || provider === "META_MESSENGER") return "facebook";
  return null;
}

/**
 * Si tiene algo que no se sabe si salio. Es aparte de los otros estados: una
 * publicacion puede estar contestada y aun asi tener un DM sin confirmar.
 */
function porRevisar(post: SocialPost) {
  return (post.needsReview ?? 0) > 0;
}

function cuantos(post: SocialPost) {
  return post.total > 0 ? post.total : (post.commentsOnMeta ?? 0);
}

export default async function PublicacionesPage({
  searchParams,
}: {
  searchParams: Promise<{ red?: string; estado?: string }>;
}) {
  const user = await getUser();
  const { red: redCruda, estado: estadoCrudo } = await searchParams;
  const red: Red =
    redCruda === "instagram" || redCruda === "facebook" ? redCruda : "todas";
  const estado: Estado =
    estadoCrudo === "pendientes" || estadoCrudo === "contestadas"
      || estadoCrudo === "sin-comentarios" || estadoCrudo === "por-revisar"
      ? estadoCrudo
      : "todas";

  if (!user?.businessId) {
    return (
      <PageContainer>
        <EmptyState
          icon={Images}
          title="Sin negocio asignado"
          description="Las publicaciones pertenecen a un negocio, y tu usuario no pertenece a ninguno."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_PUBLICACIONES");

  const businessId = user.businessId;
  const [posts, canales, acceso, hashtags, respuestasPorRed] = await Promise.all([
    withValidSession(() => listSocialPosts(businessId)),
    withValidSession(() => listChannels(businessId)).catch(() => []),
    getAccess(),
    // Si no se pueden leer, el boton sale igual y el modal arranca vacio.
    withValidSession(() => getExcludedHashtags(businessId)).catch(() => null),
    // Si no se pueden leer, no se ensenan: un interruptor que no sabe su
    // estado diria algo falso.
    withValidSession(() => getRespuestasPorRed(businessId)).catch(() => null),
  ]);

  const hayInstagram = canales.some((c) => c.provider === "INSTAGRAM");
  const hayFacebook = canales.some((c) => c.provider === "FACEBOOK");
  const haySocial = hayInstagram || hayFacebook;
  const puedeTraer = can(acceso, "IMPORT_PUBLICACIONES");
  const puedeConfigurar = can(acceso, "PUT_PUBLICACIONES");
  // Solo las redes conectadas: de una que no lo esta no llegan comentarios.
  const redesConectadas = (respuestasPorRed ?? []).filter((r) =>
    r.provider === "INSTAGRAM" ? hayInstagram : r.provider === "FACEBOOK" ? hayFacebook : false,
  );

  // La red filtra primero: los contadores de cada estado son de la red que se
  // esta mirando, que es lo que la persona tiene delante.
  const deLaRed = posts.filter((p) => red === "todas" || redDe(p.provider) === red);
  const visibles = deLaRed.filter((p) =>
    estado === "todas" ? true : estado === "por-revisar" ? porRevisar(p) : estadoDe(p) === estado,
  );
  const pendientes = deLaRed.reduce((suma, p) => suma + p.pending, 0);
  const sinConfirmar = deLaRed.reduce((suma, p) => suma + (p.needsReview ?? 0), 0);

  const cuenta = {
    todas: deLaRed.length,
    pendientes: deLaRed.filter((p) => estadoDe(p) === "pendientes").length,
    contestadas: deLaRed.filter((p) => estadoDe(p) === "contestadas").length,
    "sin-comentarios": deLaRed.filter((p) => estadoDe(p) === "sin-comentarios").length,
    "por-revisar": deLaRed.filter(porRevisar).length,
  } satisfies Record<Estado, number>;

  return (
    <PageContainer>
      <PageHeader
        title="Publicaciones"
        description={
          !haySocial
            ? "Las fotos y videos de tus cuentas de Instagram y Facebook."
            : deLaRed.length === 0
              ? "Las fotos y videos de tus cuentas de Instagram y Facebook."
              : `${deLaRed.length} ${deLaRed.length === 1 ? "publicacion" : "publicaciones"}` +
                (pendientes > 0 ? ` · ${pendientes} comentarios sin responder` : "") +
                (sinConfirmar > 0 ? ` · ${sinConfirmar} por revisar` : "")
        }
        action={
          haySocial ? (
            <div className="flex flex-wrap items-center gap-2">
              {/* En la lista: todas las publicaciones. Dentro de una, hay
                  otro boton que solo mira esa. */}
              {puedeTraer && pendientes > 0 && <ResponderPendientes businessId={businessId} />}
              {puedeTraer && <TraerDeMeta businessId={businessId} compact />}
            </div>
          ) : undefined
        }
      />

      {haySocial && (
        <details className="group mb-4 rounded-2xl border border-border bg-card">
          <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">Respuestas automaticas</span>
              <span className="block text-xs text-muted-foreground">
                {redesConectadas.some((r) => r.enabled)
                  ? "Cuando alguien comenta, tu agente puede contestar solo. Toca para cambiarlo."
                  : "Que pasa cuando alguien comenta tus publicaciones."}
              </span>
            </span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <div className="space-y-3 border-t border-border p-3">
            {/*
              Por red: apagar Instagram no toca Facebook. Se ve tambien sin
              permiso de cambiarlo, en solo lectura.
            */}
            {redesConectadas.length > 0 && (
              <RespuestasPorRed
                businessId={businessId}
                redes={redesConectadas}
                puedeEditar={can(acceso, "PUT_RESPUESTA_AUTOMATICA")}
              />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <HashtagsDeExclusion businessId={businessId} inicial={hashtags} puedeEditar={puedeConfigurar} />
              {/* Pregunta a Meta por que una publicacion llega sin foto o sin texto. */}
              {puedeTraer && <DiagnosticoMeta businessId={businessId} />}
            </div>
          </div>
        </details>
      )}

      {haySocial && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <FiltroRed actual={red} estado={estado} instagram={hayInstagram} facebook={hayFacebook} />
          {deLaRed.length > 0 && <FiltroEstado actual={estado} red={red} cuenta={cuenta} />}
        </div>
      )}

      {!haySocial ? (
        <EmptyState
          icon={Images}
          title="Conecta una cuenta"
          description="Aqui salen las publicaciones de Instagram y Facebook. Conecta una en Ajustes para verlas."
          action={
            puedeTraer ? (
              <Link
                href="/ajustes/cuentas/instagram"
                className="inline-flex h-9 items-center rounded-lg border border-border bg-secondary px-4 text-sm font-medium text-secondary-foreground transition-colors hover:bg-secondary/80"
              >
                Ir a cuentas
              </Link>
            ) : undefined
          }
        />
      ) : visibles.length === 0 ? (
        estado !== "todas" ? (
          <EmptyState
            icon={estado === "pendientes" ? MessageCircle : Images}
            title={
              estado === "pendientes"
                ? "Nada pendiente por aqui"
                : estado === "por-revisar"
                  ? "Nada por revisar"
                  : estado === "contestadas"
                    ? "Todavia ninguna contestada"
                    : "Todas tienen comentarios"
            }
            description={
              estado === "pendientes"
                ? "Todos los comentarios de estas publicaciones estan contestados."
                : "Cambia el filtro para ver el resto."
            }
          />
        ) : (
          <EmptyState
            icon={Images}
            title={red === "todas" ? "Sin publicaciones todavia" : `Sin publicaciones de ${red === "instagram" ? "Instagram" : "Facebook"}`}
            description={
              red === "todas"
                ? "No encontramos posts en las cuentas conectadas. Si acabas de publicar, espera un momento y recarga."
                : "Prueba con la otra red, o con Todas."
            }
          />
        )
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {visibles.map((post) => (
            <li key={post.postRef} className="min-h-0">
              <Tarjeta post={post} />
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

function FiltroRed({
  actual,
  estado,
  instagram,
  facebook,
}: {
  actual: Red;
  estado: Estado;
  instagram: boolean;
  facebook: boolean;
}) {
  const opciones: {
    id: Red;
    label: string;
    provider?: "INSTAGRAM" | "FACEBOOK";
  }[] = [
    { id: "todas", label: "Todas" },
    ...(instagram
      ? [{ id: "instagram" as const, label: "Instagram", provider: "INSTAGRAM" as const }]
      : []),
    ...(facebook
      ? [{ id: "facebook" as const, label: "Facebook", provider: "FACEBOOK" as const }]
      : []),
  ];

  const href = (r: Red) => {
    const p = new URLSearchParams();
    if (r !== "todas") p.set("red", r);
    if (estado !== "todas") p.set("estado", estado);
    const q = p.toString();
    return q ? `/publicaciones?${q}` : "/publicaciones";
  };

  return (
    <nav
      className="inline-flex h-9 items-center rounded-lg border border-border bg-muted/50 p-0.5"
      aria-label="Red"
    >
      {opciones.map((o) => {
        const activo = o.id === actual;
        return (
          <Link
            key={o.id}
            href={href(o.id)}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              activo
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {o.provider ? (
              <LogoCanal provider={o.provider} size={14} />
            ) : (
              <LayoutGrid className="size-3.5" strokeWidth={1.7} aria-hidden />
            )}
            {o.label}
          </Link>
        );
      })}
    </nav>
  );
}

/**
 * Que publicaciones se ven: las que tienen gente esperando, las ya atendidas
 * o las que nadie ha comentado.
 *
 * Cada pestana lleva su numero. Sin el, entrar en "Sin responder" y no
 * encontrar nada se lee como que el filtro esta roto, en vez de como la buena
 * noticia que es.
 */
function FiltroEstado({
  actual,
  red,
  cuenta,
}: {
  actual: Estado;
  red: Red;
  cuenta: Record<Estado, number>;
}) {
  const opciones: {
    id: Estado;
    label: string;
    icon: typeof LayoutGrid;
  }[] = [
    { id: "todas", label: "Todas", icon: LayoutGrid },
    { id: "pendientes", label: "Sin responder", icon: Clock },
    { id: "contestadas", label: "Contestadas", icon: CheckCircle2 },
    // Igual que "Por revisar": en cero no aporta.
    ...(cuenta["sin-comentarios"] > 0 || actual === "sin-comentarios"
      ? [{ id: "sin-comentarios" as const, label: "Sin comentarios", icon: MessageCircleOff }]
      : []),
    // Solo si hay algo, o si es el filtro puesto: casi siempre es cero, y un
    // "Por revisar 0" fijo seria ruido.
    ...(cuenta["por-revisar"] > 0 || actual === "por-revisar"
      ? [{ id: "por-revisar" as const, label: "Por revisar", icon: AlertTriangle }]
      : []),
  ];

  const href = (e: Estado) => {
    const p = new URLSearchParams();
    if (red !== "todas") p.set("red", red);
    if (e !== "todas") p.set("estado", e);
    const q = p.toString();
    return q ? `/publicaciones?${q}` : "/publicaciones";
  };

  return (
    <nav
      className="inline-flex h-9 items-center rounded-lg border border-border bg-muted/50 p-0.5"
      aria-label="Estado de los comentarios"
    >
      {opciones.map((o) => {
        const activo = o.id === actual;
        const Icono = o.icon;
        return (
          <Link
            key={o.id}
            href={href(o.id)}
            aria-current={activo ? "page" : undefined}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
              activo
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icono className="size-3.5 shrink-0" strokeWidth={1.7} aria-hidden />
            <span className="whitespace-nowrap">{o.label}</span>
            <span
              className={cn(
                "tabular-nums",
                activo ? "text-subtle" : "opacity-60",
              )}
            >
              {cuenta[o.id]}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

function Tarjeta({ post }: { post: SocialPost }) {
  const n = cuantos(post);
  const cuando = post.lastCommentAt ?? post.createdAt;

  return (
    <Link
      href={`/publicaciones/${encodeURIComponent(post.postRef)}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-card transition-colors hover:border-primary/40"
    >
      {/*
        Recorte fijo: sin esto cada foto manda su alto y una tarjeta queda
        mas alta que la de al lado. Square + object-cover deja la grilla pareja.
      */}
      <div className="relative aspect-square w-full shrink-0 overflow-hidden bg-muted">
        {post.mediaUrl ? (
          // CDN de Meta: next/image pediria un dominio por cada scontent.*.
          // no-referrer evita que Instagram bloquee la miniatura por hotlink.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.mediaUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Images className="size-8 text-subtle" aria-hidden />
          </div>
        )}
        <span className="absolute left-2 top-2 z-[1]">
          <LogoCanal provider={post.provider} size={22} />
        </span>
        {/*
          Solo cuando alguien lo apago aqui o un hashtag de exclusion la saca.
          Encendido no se dice nada: es lo normal, y si contesta o no lo deciden
          tambien los ajustes del negocio.
        */}
        {post.agentEnabled === false ? (
          <span className="absolute right-2 top-2 z-[1] inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm">
            <BotOff className="size-3" aria-hidden />
            Agente desactivado
          </span>
        ) : post.agentBlockCause === "HASHTAG_EXCLUIDO" ? (
          // Excluida por un hashtag de exclusion: el interruptor sigue
          // encendido, pero el agente no actua mientras el texto lo lleve.
          <span
            className="absolute right-2 top-2 z-[1] inline-flex max-w-[70%] items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-muted-foreground shadow-sm"
            title={`El agente no actua: el texto lleva ${post.excludedHashtag ?? "un hashtag de exclusion"}.`}
          >
            <Hash className="size-3 shrink-0" aria-hidden />
            <span className="truncate">Desactivado por {post.excludedHashtag ?? "hashtag"}</span>
          </span>
        ) : post.agentBlockCause === "VERIFICACION_FALLIDA" ? (
          // Solo el fallo: "pendiente de verificar" es lo normal en una
          // publicacion que nadie ha mirado, y se verifica sola al llegar un
          // comentario.
          <span
            className="absolute right-2 top-2 z-[1] inline-flex items-center gap-1 rounded-full bg-background/90 px-2 py-0.5 text-[11px] font-medium text-warning shadow-sm"
            title="No se pudieron leer sus hashtags en Meta: el agente espera a saberlo y se vuelve a intentar solo."
          >
            <AlertTriangle className="size-3" aria-hidden />
            Error de verificacion
          </span>
        ) : null}
      </div>

      <div className="flex min-h-[4.5rem] flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 text-sm font-medium">
          {post.postTitle ?? "Publicacion sin texto"}
        </p>
        <p className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <MessageCircle className="size-3.5 shrink-0" aria-hidden />
          <span>
            {n} {n === 1 ? "comentario" : "comentarios"}
          </span>
          {cuando && (
            <>
              <span aria-hidden>·</span>
              <RelativeTime iso={cuando} />
            </>
          )}
          {post.pending > 0 && (
            <span className="ml-auto rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">
              {post.pending} sin responder
            </span>
          )}
          {porRevisar(post) && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5 font-medium text-warning",
                post.pending === 0 && "ml-auto",
              )}
            >
              <AlertTriangle className="size-3" aria-hidden />
              {post.needsReview} sin confirmar
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}
