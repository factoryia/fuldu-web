"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";

import { AvatarContacto } from "@/components/inbox/avatar-contacto";
import { TarjetaDePropuesta } from "@/components/inbox/tarjeta-de-propuesta";
import { usePropuesta } from "@/components/inbox/use-propuesta";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { aprobar, descartar } from "@/lib/actions/aprendizajes";
import { confirmar } from "@/lib/confirmar";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

interface ChatPorResponder {
  id: string;
  nombre: string;
  mensaje: string;
  hace: string;
  /** Por que hay que contestarlo desde el chat. Null si se puede desde aqui. */
  impedimento: string | null;
}

interface AprendizajePendiente {
  id: string;
  texto: string;
  conversationId: string | null;
}

export interface PorAprobarDatos {
  businessId: string;
  puedeResponder: boolean;
  totalChats: number;
  chats: ChatPorResponder[];
  puedeAprender: boolean;
  totalAprendizajes: number;
  aprendizajes: AprendizajePendiente[];
}

const FILA = "border-t border-border px-4 py-3.5";

/**
 * Lo que espera a una persona, para resolverlo sin salir de Inicio.
 *
 * Son dos cosas: los chats sin respuesta -la IA la redacta y alguien la
 * aprueba- y lo que esta propuesto para que aprendan los agentes. Sin nada pendiente no se pinta:
 * una caja vacia todos los dias ensena a no mirarla.
 */
export function PorAprobar({
  businessId,
  puedeResponder,
  totalChats,
  chats,
  puedeAprender,
  totalAprendizajes,
  aprendizajes,
  className,
}: PorAprobarDatos & { className?: string }) {
  const filas = useRef(new Map<string, FilaPorResponder>());
  const [preparando, setPreparando] = useState(false);
  /** Con la respuesta ya escrita: no hay nada que preparar. */
  const [listos, setListos] = useState<ReadonlySet<string>>(new Set());
  const [enviados, setEnviados] = useState<ReadonlySet<string>>(new Set());

  /*
    Al enviar, el servidor manda la lista sin ese chat. Si la fila se fuera, la
    siguiente subiria hasta quedar bajo el puntero, con su "Enviar respuesta"
    justo donde se acaba de pulsar: un clic de mas le escribiria a otro cliente.
    Por eso lo enviado se queda en su sitio y lo nuevo entra al final.
  */
  const [lista, setLista] = useState(chats);
  const [recibidos, setRecibidos] = useState(chats);
  if (recibidos !== chats) {
    setRecibidos(chats);
    setLista([
      ...lista.flatMap((c) => chats.find((n) => n.id === c.id) ?? (enviados.has(c.id) ? c : [])),
      ...chats.filter((n) => !lista.some((c) => c.id === n.id)),
    ]);
  }

  if (lista.length === 0 && aprendizajes.length === 0) return null;

  const preparables = puedeResponder ? lista.filter((c) => !c.impedimento && !listos.has(c.id)) : [];

  async function prepararTodas() {
    setPreparando(true);
    await Promise.all(preparables.map((c) => filas.current.get(c.id)?.preparar()));
    setPreparando(false);
  }

  return (
    <section
      aria-labelledby="por-aprobar"
      className={cn("w-full overflow-hidden rounded-[20px] border border-foreground/10 bg-card", className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
        <h2 id="por-aprobar" className="text-[15px] font-semibold">
          Por aprobar
        </h2>
        {preparables.length > 1 && (
          <Button type="button" size="sm" variant="outline" loading={preparando} onClick={() => void prepararTodas()}>
            {!preparando && <Sparkles aria-hidden />}
            Preparar las {preparables.length} respuestas
          </Button>
        )}
      </header>

      <ul>
        {lista.map((c) => (
          <FilaDeChat
            key={c.id}
            chat={c}
            puedeResponder={puedeResponder}
            alEnviar={() => setEnviados((s) => new Set(s).add(c.id))}
            onLista={(lista) =>
              setListos((s) => {
                if (s.has(c.id) === lista) return s;
                const n = new Set(s);
                if (lista) n.add(c.id);
                else n.delete(c.id);
                return n;
              })
            }
            ref={(fila) => {
              if (fila) filas.current.set(c.id, fila);
              else filas.current.delete(c.id);
            }}
          />
        ))}
        {aprendizajes.map((a) => (
          <FilaDeAprendizaje key={a.id} businessId={businessId} aprendizaje={a} puedeAprender={puedeAprender} />
        ))}
      </ul>

      {(totalChats > chats.length || totalAprendizajes > aprendizajes.length) && (
        <footer className={cn(FILA, "flex flex-wrap gap-x-5 gap-y-1 py-2.5 text-[13px]")}>
          {totalChats > chats.length && (
            <Link href="/inbox" className="font-medium text-primary-solid hover:underline">
              Ver más chats en la bandeja
            </Link>
          )}
          {totalAprendizajes > aprendizajes.length && (
            <Link href="/conocimiento/aprendizajes" className="font-medium text-primary-solid hover:underline">
              Ver los {totalAprendizajes} aprendizajes
            </Link>
          )}
        </footer>
      )}
    </section>
  );
}

interface FilaPorResponder {
  preparar: () => Promise<void>;
}

function FilaDeChat({
  chat,
  puedeResponder,
  alEnviar,
  onLista,
  ref,
}: {
  chat: ChatPorResponder;
  puedeResponder: boolean;
  alEnviar: () => void;
  /** Si ya tiene respuesta escrita o enviada. */
  onLista: (lista: boolean) => void;
  ref: Ref<FilaPorResponder>;
}) {
  const { propuesta, error, estado, redactar, enviar, corregir, descartar: quitar } = usePropuesta(chat.id);
  const [enviada, setEnviada] = useState(false);

  useImperativeHandle(ref, () => ({
    // La que ya esta escrita se respeta: puede tener correcciones a medias.
    preparar: async () => {
      if (!propuesta && !enviada) await redactar();
    },
  }));

  const lista = propuesta !== null || enviada;
  useEffect(() => {
    onLista(lista);
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps -- solo al cambiar, no por la funcion nueva de cada render

  const desdeAqui = puedeResponder && !chat.impedimento;

  return (
    <li className={FILA}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <AvatarContacto name={chat.nombre} size={36} />
        <Link href={`/inbox/${chat.id}`} className="group min-w-[180px] flex-1">
          <span className="flex items-baseline gap-2">
            <span className="truncate text-sm font-medium group-hover:underline">{chat.nombre}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{chat.hace}</span>
          </span>
          <span className="line-clamp-2 text-[13px] text-muted-foreground">{chat.mensaje}</span>
          {chat.impedimento && <span className="block text-xs text-muted-foreground">{chat.impedimento}</span>}
        </Link>
        {enviada ? (
          <span role="status" className="inline-flex items-center gap-1.5 text-[13px] font-medium">
            <Check className="size-4" aria-hidden />
            Enviada
          </span>
        ) : desdeAqui && !propuesta ? (
          <Button type="button" size="sm" loading={estado === "redactando"} onClick={() => void redactar()}>
            Preparar respuesta
          </Button>
        ) : !desdeAqui ? (
          <ButtonLink href={`/inbox/${chat.id}`} size="sm" variant="outline">
            Abrir chat
          </ButtonLink>
        ) : null}
      </div>

      {error && !propuesta && (
        <p role="alert" className="mt-2 text-[13px] text-destructive">
          {error}
        </p>
      )}
      {propuesta && (
        <TarjetaDePropuesta
          className="mt-3"
          texto={propuesta.texto}
          onTexto={corregir}
          error={error}
          enviando={estado === "enviando"}
          redactando={estado === "redactando"}
          onEnviar={async () => {
            // Antes de enviar: la lista nueva puede llegar con la respuesta.
            alEnviar();
            if (!(await enviar())) return;
            setEnviada(true);
            toast.success(`Respuesta enviada a ${chat.nombre}.`);
          }}
          onOtra={() => void redactar()}
          onDescartar={quitar}
        />
      )}
    </li>
  );
}

function FilaDeAprendizaje({
  businessId,
  aprendizaje,
  puedeAprender,
}: {
  businessId: string;
  aprendizaje: AprendizajePendiente;
  puedeAprender: boolean;
}) {
  const [ocupado, setOcupado] = useState<"aprobar" | "descartar" | null>(null);
  const [resuelto, setResuelto] = useState(false);

  async function resolver(que: "aprobar" | "descartar") {
    if (
      que === "aprobar" &&
      !(await confirmar({
        titulo: "¿Enseñarle esto a tus agentes?",
        detalle: `«${aprendizaje.texto}» Desde ahora se lo pueden decir a tus clientes.`,
        accion: "Enseñar",
      }))
    ) {
      return;
    }
    setOcupado(que);
    try {
      const r = await (que === "aprobar" ? aprobar : descartar)(businessId, aprendizaje.id);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setResuelto(true);
      toast.success(que === "aprobar" ? "Tus agentes ya lo saben." : "Descartado.");
    } catch {
      toast.error("No hay conexión. Intenta de nuevo.");
    } finally {
      setOcupado(null);
    }
  }

  if (resuelto) return null;

  return (
    <li className={cn(FILA, "flex flex-wrap items-center gap-x-3 gap-y-2.5")}>
      <div className="min-w-[200px] flex-1">
        <p className="text-sm font-medium">¿Tus agentes deben saber esto?</p>
        <p className="mt-0.5 text-[13px]">{aprendizaje.texto}</p>
        {aprendizaje.conversationId && (
          <Link
            href={`/inbox/${aprendizaje.conversationId}`}
            className="mt-0.5 inline-block text-xs text-muted-foreground underline underline-offset-2"
          >
            Ver el chat de donde salió
          </Link>
        )}
      </div>
      {puedeAprender ? (
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            loading={ocupado === "descartar"}
            disabled={ocupado !== null}
            onClick={() => void resolver("descartar")}
          >
            Descartar
          </Button>
          <Button
            type="button"
            size="sm"
            loading={ocupado === "aprobar"}
            disabled={ocupado !== null}
            onClick={() => void resolver("aprobar")}
          >
            Enseñar
          </Button>
        </div>
      ) : (
        <ButtonLink href="/conocimiento/aprendizajes" size="sm" variant="outline">
          Ver
        </ButtonLink>
      )}
    </li>
  );
}
