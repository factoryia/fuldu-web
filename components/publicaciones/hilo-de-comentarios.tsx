"use client";

import { useActionState, useState, useTransition } from "react";
import {
  AlertTriangle,
  Bot,
  Check,
  Clock,
  Eye,
  Lock,
  MessageCircleOff,
  Send,
  Sparkles,
} from "lucide-react";

import {
  escribirAlInternoAction,
  marcarRevisadoAction,
  responderComentarioAction,
  sugerirComentarioAction,
  type RespuestaState,
} from "@/lib/actions/comentarios";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RelativeTime } from "@/components/relative-time";
import { LogoCanal } from "@/components/publicaciones/logo-canal";
import { TraerDeMeta } from "@/components/publicaciones/traer-de-meta";
import type { SocialComment } from "@/types";

const inicial: RespuestaState = {};

/**
 * Lo que hizo -o no hizo- la respuesta automatica, en una frase.
 *
 * Se pinta tambien cuando decidio NO escribir, con el motivo: un comentario
 * sin respuesta automatica y sin explicacion obliga al asesor a adivinar si
 * fue una queja, spam o un fallo.
 */
function etiquetaAutomatica(c: SocialComment): string | null {
  switch (c.autoStatus) {
    case "RESPONDIDO":
      return (
        "Contestado automaticamente" +
        (c.autoKeyword ? ` con la clave ${c.autoKeyword}` : "") +
        (c.autoError ? `. ${c.autoError}` : "")
      );
    case "REVISION":
      return `Para revisar: ${c.autoReason ?? "parece una queja"}`;
    case "OMITIDO":
      return `Sin respuesta automatica: ${c.autoReason ?? "no pedia informacion"}`;
    case "EXCLUIDO":
      // Llego con el agente apagado en la publicacion: no se contesta solo ni
      // al volver a encenderlo. A mano si.
      return `Sin respuesta automatica: ${c.autoReason ?? "agente desactivado en esta publicacion"}`;
    case "FALLIDO":
      return `La respuesta automatica fallo: ${c.autoError ?? "Meta la rechazo"}`;
    case "EN_CURSO":
      return "Respuesta automatica en curso";
    case "INCIERTO":
      // No se sabe si salio: no se reintenta para no escribirle dos veces, y
      // por eso lo tiene que mirar una persona en Instagram.
      return `Sin confirmar: ${c.autoError ?? "no se sabe si salio el mensaje directo"}`;
    default:
      return null;
  }
}

/**
 * Lo que una persona mando y Meta no confirmo. Va aparte de lo de la
 * automatica: son dos envios distintos, y los dos pueden estar sin confirmar.
 */
function avisosManuales(c: SocialComment): string[] {
  const avisos: string[] = [];
  if (c.manualDmStatus === "INCIERTO") {
    avisos.push("Un mensaje privado que se mando desde aqui no se sabe si salio.");
  }
  if (c.manualPublicStatus === "INCIERTO") {
    avisos.push("Una respuesta publica que se mando desde aqui no se sabe si salio.");
  }
  return avisos;
}

/** Si hay algo sin confirmar, aunque ya lo hayan revisado: sigue sin saberse si salio. */
function sinConfirmar(c: SocialComment) {
  return (
    c.autoStatus === "INCIERTO" ||
    c.manualDmStatus === "INCIERTO" ||
    c.manualPublicStatus === "INCIERTO"
  );
}

/** Quien le escribio por privado, en palabras. */
function quienEscribio(c: SocialComment) {
  if (c.privateReplyBy === "AUTO") return "Se le escribio por privado (automatico)";
  if (c.privateReplyBy === "MANUAL") return "Se le escribio por privado (una persona)";
  // De antes de que se guardara quien: la mejor pista es el estado.
  return c.autoStatus === "RESPONDIDO"
    ? "Se le escribio por privado (automatico)"
    : "Le escribiste por privado";
}

type Filtro = "todos" | "pendientes" | "respondidos" | "por-revisar";

/**
 * Los comentarios de una publicacion, en dos columnas: la lista a la
 * izquierda y el que se este atendiendo a la derecha.
 *
 * <h3>Por que dos columnas y no una lista larga</h3>
 *
 * Porque atender comentarios es el mismo trabajo que atender la bandeja:
 * mirar quien espera, abrir uno, contestar y pasar al siguiente. En una lista
 * unica cada comentario abria su propia caja a mitad de la pagina, habia que
 * bajar a buscar el siguiente y no se veia nunca cuantos quedaban. Aqui la
 * izquierda dice siempre que falta y la derecha es donde se escribe.
 *
 * <h3>Altura fija</h3>
 *
 * La lista NO crece con el numero de comentarios. Con 8 o con 200 el panel
 * mide lo mismo: la izquierda hace scroll por dentro. Sin tope, 200 filas
 * empujaban la pagina entera y el sidebar se miraba muerto -mucho aire, poco
 * contenido a la vista.
 *
 * <h3>Lo que sigue estando separado de la bandeja</h3>
 *
 * Se parecen, pero un comentario es publico: lo lee cualquiera que pase por
 * la publicacion, incluida la competencia y quien ya se quejo antes. Por eso
 * la caja dice a donde va lo que se escribe, y por eso publicar pide permiso
 * y escribir al interno no.
 */
export function HiloDeComentarios({
  businessId,
  postRef,
  comentarios,
  puedeResponder,
  puedeSincronizar = false,
}: {
  businessId: string;
  postRef: string;
  comentarios: SocialComment[];
  puedeResponder: boolean;
  /** Si se ofrece traer de Meta cuando todavia no hay ninguno. */
  puedeSincronizar?: boolean;
}) {
  const pendientes = comentarios.filter((c) => c.pending).length;
  const porRevisar = comentarios.filter((c) => c.needsReview).length;
  const esInstagram = comentarios[0]?.provider === "INSTAGRAM";

  const [filtro, setFiltro] = useState<Filtro>(pendientes > 0 ? "pendientes" : "todos");
  const visibles = comentarios.filter((c) =>
    filtro === "todos"
      ? true
      : filtro === "pendientes"
        ? c.pending
        : filtro === "por-revisar"
          ? Boolean(c.needsReview)
          : !c.pending,
  );

  // Cual esta abierto. Se sigue por id y no por posicion: al contestar uno, la
  // lista se recarga desde el servidor y las posiciones bailan.
  const [abiertoId, setAbiertoId] = useState<string | null>(null);
  const abierto = visibles.find((c) => c.id === abiertoId) ?? visibles[0] ?? null;

  /*
    "Por revisar" aparece solo si hay algo (o si es el filtro puesto): es lo que
    no se sabe si salio. Puede estar contestado en publico y aun asi por
    revisar -un DM incierto no deja el comentario pendiente-, por eso es un
    filtro aparte y no una parte de "Sin responder".
  */
  const filtros: { id: Filtro; label: string; n: number }[] = [
    { id: "todos", label: "Todos", n: comentarios.length },
    { id: "pendientes", label: "Sin responder", n: pendientes },
    { id: "respondidos", label: "Respondidos", n: comentarios.length - pendientes },
    ...(porRevisar > 0 || filtro === "por-revisar"
      ? [{ id: "por-revisar" as const, label: "Por revisar", n: porRevisar }]
      : []),
  ];

  /*
    Sin ningun comentario no hay lista que filtrar ni nada que abrir. Es como
    sale toda publicacion recien publicada, y antes eso era un 404: la tarjeta
    del listado decia "0 comentarios" y al abrirla, "no existe".
  */
  if (comentarios.length === 0) {
    return (
      <section className="rounded-xl border border-border bg-card">
        <EmptyState
          icon={MessageCircleOff}
          title="Todavia no tiene comentarios"
          description="Cuando alguien comente aparecera aqui. Si ya hay comentarios en Instagram o Facebook, sincroniza para traerlos."
          action={puedeSincronizar ? <TraerDeMeta businessId={businessId} compact /> : undefined}
        />
      </section>
    );
  }

  return (
    <section className="flex h-[min(40rem,calc(100dvh-14rem))] min-h-[28rem] flex-col overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="flex items-center gap-3">
          <LogoCanal provider={comentarios[0]?.provider ?? ""} />
          <div>
            <h2 className="text-sm font-medium">Comentarios</h2>
            <p className="text-xs text-muted-foreground">
              {comentarios.length} {comentarios.length === 1 ? "comentario" : "comentarios"}
              {pendientes > 0 ? ` · ${pendientes} sin responder` : " · todo respondido"}
              {porRevisar > 0 && (
                <span className="text-warning"> · {porRevisar} por revisar</span>
              )}
            </p>
          </div>
        </div>

        <nav
          className="inline-flex rounded-lg border border-border bg-muted/50 p-0.5"
          aria-label="Que comentarios ver"
        >
          {filtros.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFiltro(f.id)}
              aria-pressed={filtro === f.id}
              className={cn(
                filtro === f.id
                  ? "rounded-md bg-background px-2.5 py-1 text-xs font-medium shadow-sm"
                  : "rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground",
                f.id === "por-revisar" && "text-warning",
              )}
            >
              {f.label}
              <span className={filtro === f.id ? "ml-1.5 text-subtle" : "ml-1.5 opacity-60"}>
                {f.n}
              </span>
            </button>
          ))}
        </nav>
      </header>

      {visibles.length === 0 ? (
        <p className="flex flex-1 items-center justify-center px-4 text-center text-sm text-muted-foreground">
          {filtro === "pendientes"
            ? "Nada sin responder. Todo al dia."
            : filtro === "por-revisar"
              ? "Nada por revisar."
              : "Ninguno por aqui."}
        </p>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/*
            Lista fija: scroll interno. En movil tope corto arriba; en
            escritorio ocupa toda la altura del panel, nunca la pagina.
          */}
          <ul className="scrollbar-none max-h-52 shrink-0 overflow-y-auto overscroll-y-contain border-b border-border md:max-h-none md:h-full md:w-[280px] md:border-b-0 md:border-r xl:w-[300px]">
            {visibles.map((c) => {
              const nombre = c.authorName ?? "Sin nombre";
              const activo = abierto?.id === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setAbiertoId(c.id)}
                    aria-current={activo ? "true" : undefined}
                    className={cn(
                      "flex w-full items-center gap-2.5 px-3 py-2 text-left transition-colors",
                      activo
                        ? "bg-row-active text-row-active-foreground"
                        : "hover:bg-accent/50",
                    )}
                  >
                    <span className="relative shrink-0">
                      <Avatar name={nombre} size={32} />
                      <span
                        className={cn(
                          "absolute -bottom-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full ring-2 ring-card",
                          c.pending ? "bg-primary-solid text-primary-foreground" : "bg-muted text-subtle",
                        )}
                        title={c.pending ? "Sin responder" : "Respondido"}
                      >
                        {c.pending ? (
                          <Clock className="size-2" strokeWidth={2.5} aria-hidden />
                        ) : (
                          <Check className="size-2" strokeWidth={2.5} aria-hidden />
                        )}
                      </span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-[13px]",
                            c.pending ? "font-semibold" : "font-medium",
                          )}
                        >
                          {nombre}
                        </span>
                        {c.needsReview && (
                          <span
                            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-warning/15 px-1.5 text-[10px] font-medium text-warning"
                            title="Hay algo que no se sabe si salio"
                          >
                            <AlertTriangle className="size-2.5" aria-hidden />
                            Sin confirmar
                          </span>
                        )}
                        <RelativeTime
                          iso={c.createdAt}
                          className="shrink-0 text-[11px] text-subtle"
                        />
                      </span>
                      <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                        {c.text || "Sin texto"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          {abierto && (
            <Comentario
              key={abierto.id}
              businessId={businessId}
              postRef={postRef}
              comentario={abierto}
              puedeResponder={puedeResponder}
              esInstagram={esInstagram}
            />
          )}
        </div>
      )}
    </section>
  );
}

/** El comentario abierto: lo que dijo, lo que se le contesto y la caja. */
function Comentario({
  businessId,
  postRef,
  comentario: c,
  puedeResponder,
  esInstagram,
}: {
  businessId: string;
  postRef: string;
  comentario: SocialComment;
  puedeResponder: boolean;
  esInstagram: boolean;
}) {
  // Donde se escribe: en publico o al interno. Nunca las dos a la vez, o se
  // escribe en una creyendo que es la otra —y una sale a la pagina.
  const [privado, setPrivado] = useState(false);
  const nombre = c.authorName ?? "Sin nombre";

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <div className="scrollbar-none min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-y-contain p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Avatar name={nombre} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{nombre}</p>
            <RelativeTime iso={c.createdAt} className="text-xs text-subtle" />
            {c.text ? (
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{c.text}</p>
            ) : (
              <p className="mt-2 text-sm italic text-muted-foreground">
                Meta no dio el texto de este comentario. Sincroniza en Publicaciones para
                volver a pedirlo, o abrelo en {esInstagram ? "Instagram" : "Facebook"}.
              </p>
            )}
          </div>
        </div>

        {c.reply && (
          <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
            <p className="text-xs font-medium text-muted-foreground">
              Respuesta publica
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-sm">{c.reply}</p>
          </div>
        )}

        {c.privateReply && (
          <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Lock className="size-3" aria-hidden />
              {quienEscribio(c)}
            </p>
            <p className="mt-0.5 whitespace-pre-wrap text-sm">{c.privateReply}</p>
          </div>
        )}

        {etiquetaAutomatica(c) && c.autoStatus !== "INCIERTO" && (
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Bot className="mt-0.5 size-3 shrink-0" aria-hidden />
            <span>{etiquetaAutomatica(c)}</span>
          </p>
        )}

        {sinConfirmar(c) && (
          <SinConfirmar businessId={businessId} postRef={postRef} comentario={c} />
        )}
      </div>

      {/* La caja, abajo y siempre a la vista, como en la bandeja. */}
      <div className="shrink-0 border-t border-border p-4 sm:p-5">
        {!puedeResponder && !c.canWritePrivately ? (
          <p className="text-xs text-muted-foreground">
            Responder en publico sale en la pagina a nombre del negocio. Lo hace el dueno.
          </p>
        ) : (
          <>
            <div className="mb-3 inline-flex rounded-lg border border-border bg-muted/50 p-0.5">
              {puedeResponder && (
                <Destino
                  activo={!privado}
                  onClick={() => setPrivado(false)}
                  icono={<Send className="size-3.5" aria-hidden />}
                  label="En publico"
                />
              )}
              {c.canWritePrivately && (
                <Destino
                  activo={privado}
                  onClick={() => setPrivado(true)}
                  icono={<Lock className="size-3.5" aria-hidden />}
                  label="Al interno"
                />
              )}
            </div>

            <CajaDeRespuesta
              key={`${c.id}-${privado}`}
              businessId={businessId}
              postRef={postRef}
              commentId={c.id}
              privado={privado && c.canWritePrivately}
              avisoPrevio={
                privado && c.canWritePrivately
                  ? c.dmNeedsConfirmation
                    ? "Hay un mensaje privado anterior desde este comentario que no se sabe si salio. Mira en Instagram si le llego antes de escribirle otra vez."
                    : null
                  : c.replyNeedsConfirmation
                    ? "Hay una respuesta publica anterior desde este comentario que no se sabe si salio. Mira la publicacion en Instagram antes de contestar otra vez."
                    : null
              }
            />
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Lo que no se sabe si salio, en grande y con su salida.
 *
 * No es un error ni un pendiente normal: puede que a la persona le haya
 * llegado el mensaje y puede que no. Mezzi no lo reintenta solo -seria el
 * duplicado-, asi que alguien tiene que mirarlo en Instagram. "Marcar
 * revisado" solo dice que ya se miro: no manda nada ni da por hecho que salio.
 */
function SinConfirmar({
  businessId,
  postRef,
  comentario: c,
}: {
  businessId: string;
  postRef: string;
  comentario: SocialComment;
}) {
  const [marcando, marcar] = useTransition();
  const [fallo, setFallo] = useState<string | null>(null);
  const avisos = [
    ...(c.autoStatus === "INCIERTO" ? [etiquetaAutomatica(c) ?? "Sin confirmar"] : []),
    ...avisosManuales(c),
  ];

  function revisado() {
    setFallo(null);
    marcar(async () => {
      const r = await marcarRevisadoAction(businessId, postRef, c.id);
      if (r.error) setFallo(r.error);
    });
  }

  return (
    <Alert variant="warning" title="Sin confirmar">
      <div className="space-y-2">
        {avisos.map((a) => (
          <p key={a}>{a}</p>
        ))}
        <p className="text-xs">
          fuldu no lo vuelve a intentar para no escribirle dos veces. Miralo en{" "}
          {c.provider === "INSTAGRAM" ? "Instagram" : "Facebook"}.
        </p>
        {c.needsReview ? (
          <Button type="button" variant="outline" size="sm" onClick={revisado} disabled={marcando}>
            <Eye className="size-3.5" aria-hidden />
            {marcando ? "Marcando..." : "Ya lo revise en Instagram"}
          </Button>
        ) : (
          <p className="flex items-center gap-1 text-xs">
            <Check className="size-3" aria-hidden />
            Revisado
          </p>
        )}
        {fallo && <p className="text-xs">{fallo}</p>}
      </div>
    </Alert>
  );
}

function Destino({
  activo,
  onClick,
  icono,
  label,
}: {
  activo: boolean;
  onClick: () => void;
  icono: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activo}
      className={cn(
        "flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        activo
          ? "bg-background shadow-sm"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icono}
      {label}
    </button>
  );
}

/**
 * La caja de escribir, para los dos destinos.
 *
 * Es la misma caja y a proposito: dos componentes casi iguales se separan con
 * el tiempo, y aqui la diferencia que importa -si esto sale a la vista de
 * todos o no- tiene que quedar dicha en un solo sitio y en letras grandes.
 * Cambia el color, el verbo del boton y el aviso, no el formulario.
 */
function CajaDeRespuesta({
  businessId,
  postRef,
  commentId,
  privado,
  avisoPrevio = null,
}: {
  businessId: string;
  postRef: string;
  commentId: string;
  privado: boolean;
  /**
   * Por que hay que confirmar antes de mandar, si ya se sabe al abrir. El
   * servidor puede pedir confirmacion igual (por otros comentarios de la misma
   * persona): entonces el motivo llega en la respuesta.
   */
  avisoPrevio?: string | null;
}) {
  const accion = privado ? escribirAlInternoAction : responderComentarioAction;
  const [state, enviar, enviando] = useActionState(
    accion.bind(null, businessId, postRef, commentId),
    inicial,
  );

  const [texto, setTexto] = useState("");
  const [pidiendo, pedir] = useTransition();
  const [fallo, setFallo] = useState<string | null>(null);
  const [confirmado, setConfirmado] = useState(false);

  /*
    Confirmar es a proposito: un aviso con el motivo y una casilla que hay que
    marcar. Un clic de mas no basta para escribirle otra vez a alguien a quien
    quiza ya le llego el mensaje.
  */
  const aviso = state.porConfirmar ?? avisoPrevio;
  const falta = aviso !== null && aviso !== undefined && !confirmado;

  /*
    Publicado: la caja se vacia. Si el texto se queda, parece que no salio y lo
    normal es volver a darle —y eso publica dos veces. Se ajusta durante el
    render y no en un efecto, que es lo que React recomienda para un estado
    que depende de otro: en un efecto se pinta una vez con el texto viejo.
  */
  const [ultimoEnvio, setUltimoEnvio] = useState(state.publicadoAt);
  if (state.publicadoAt !== ultimoEnvio) {
    setUltimoEnvio(state.publicadoAt);
    setTexto("");
    setFallo(null);
    setConfirmado(false);
  }

  function redactarConIa() {
    setFallo(null);
    pedir(async () => {
      const r = await sugerirComentarioAction(businessId, commentId, privado);
      if (r.error || !r.texto) {
        setFallo(r.error ?? "La IA no pudo escribir esta.");
        return;
      }
      // Lo que ya hubiera escrito no se pisa: se anade debajo. Perder lo
      // tecleado por pulsar un boton es lo que hace que nadie vuelva a
      // pulsarlo.
      setTexto((previo) => (previo.trim() === "" ? r.texto! : previo + "\n" + r.texto));
    });
  }

  return (
    <form action={enviar} className="space-y-2">
      <textarea
        name="text"
        rows={3}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        placeholder={
          privado
            ? "Tu mensaje, privado para esta persona"
            : "Tu respuesta, publica en la publicacion"
        }
        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none transition-colors placeholder:text-subtle focus-visible:border-primary"
      />

      {state.error && <Alert variant="error">{state.error}</Alert>}
      {fallo && <Alert variant="error">{fallo}</Alert>}

      {aviso && (
        <Alert variant="warning" title="Confirma antes de enviar">
          <p>{aviso}</p>
          <label className="mt-2 flex items-start gap-2 text-xs">
            <input
              type="checkbox"
              name="confirmado"
              checked={confirmado}
              onChange={(e) => setConfirmado(e.target.checked)}
              className="mt-0.5"
            />
            <span>Ya lo revise en Instagram y quiero enviarlo igual.</span>
          </label>
        </Alert>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {/*
          La misma IA que contesta sola, pero parando antes de mandar. Es el
          paso intermedio mientras se le coge confianza, y la salida para los
          comentarios que la automatica dejo a proposito para una persona.
        */}
        <Button
          type="button"
          variant="outline"
          onClick={redactarConIa}
          disabled={pidiendo || enviando}
        >
          <Sparkles className="size-3.5" aria-hidden />
          {pidiendo ? "Escribiendo..." : "Redactar con IA"}
        </Button>

        <Button type="submit" disabled={enviando || texto.trim() === "" || falta}>
          {enviando
            ? privado ? "Enviando..." : "Publicando..."
            : privado ? "Enviar por privado" : "Publicar respuesta"}
        </Button>

        {/*
          Se avisa antes, no despues. Ninguna de las dos se deshace desde
          mezzi, y son irreversibles de formas distintas: una queda a la vista
          de todos, y la otra gasta el unico mensaje privado que Meta permite
          por comentario.
        */}
        <span className="text-xs text-subtle">
          {privado
            ? "Solo lo ve esta persona. Meta permite uno por comentario."
            : "Se publica en la pagina, a la vista de todos"}
        </span>
      </div>
    </form>
  );
}
