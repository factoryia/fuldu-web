"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUp } from "lucide-react";

import { BotonFoto } from "@/components/asistente/boton-foto";
import { ConectaWhatsapp } from "@/components/canales/conecta-whatsapp";
import { AvatarContacto } from "@/components/inbox/avatar-contacto";
import { cn } from "@/lib/utils";

export type Esperando = { id: string; nombre: string; detalle: string; hace: string };

const TARJETA =
  "flex min-h-[78px] w-full items-center gap-3.5 rounded-[20px] border border-foreground/10 bg-card/70 px-[18px] py-3 text-left transition-colors hover:border-foreground/20 hover:bg-foreground/[0.03]";

/**
 * La portada de la app de Mac: Duu saluda, se le puede pedir algo y quedan a
 * mano las cosas del dia.
 */
export function Portada({
  saludo,
  recado,
  puedePreguntar,
  estadoDeChats,
  canalVencido,
  pedirWhatsapp = false,
  esperando,
  agentes,
  verAgentes,
  onPreguntar,
  onFoto,
  onHistorial,
}: {
  saludo: string;
  recado: string;
  puedePreguntar: boolean;
  estadoDeChats: string;
  canalVencido?: { nombre: string; href: string };
  /** El negocio aun no tiene WhatsApp y quien mira puede conectarlo. */
  pedirWhatsapp?: boolean;
  esperando: Esperando[];
  agentes: { id: string; nombre: string }[];
  verAgentes: boolean;
  onPreguntar?: (pregunta: string) => void;
  /** La foto y lo que ya se hubiera escrito al lado. */
  onFoto?: (foto: File, pie: string) => void;
  /** Solo si ya hay charlas guardadas. */
  onHistorial?: () => void;
}) {
  const [texto, setTexto] = useState("");

  function preguntar(pregunta: string) {
    if (pregunta.trim()) onPreguntar?.(pregunta.trim());
  }

  return (
    <div className="relative mx-auto flex min-h-full w-full max-w-[780px] flex-col items-center justify-center px-2 py-6">
      <div className="duu-flota">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/duu.png" alt="" className="h-28 w-auto" />
      </div>
      <div aria-hidden className="mt-1 h-[7px] w-14 rounded-[100%] bg-black/10 blur-[4px] dark:bg-black/40" />

      <h1 className="mt-2.5 text-center text-[32px] font-semibold leading-tight tracking-[-0.02em]">{saludo}</h1>
      <p className="mt-2 text-center text-base text-muted-foreground">{recado}</p>

      {pedirWhatsapp && <ConectaWhatsapp className="mt-7 max-w-[660px]" />}

      {puedePreguntar && (
        <form
          className="mt-7 flex w-full max-w-[660px] items-center gap-2.5 rounded-3xl border border-foreground/10 bg-card py-[7px] pl-[18px] pr-2 shadow-[0_5px_14px_rgba(0,0,0,0.06)] focus-within:border-[#3988e5]/60"
          onSubmit={(e) => {
            e.preventDefault();
            preguntar(texto);
          }}
        >
          <input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Pregúntame o pídeme algo…"
            aria-label="Pregúntame o pídeme algo"
            className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] outline-none placeholder:text-muted-foreground"
          />
          {onFoto && <BotonFoto onFoto={(foto) => onFoto(foto, texto)} />}
          <button
            type="submit"
            aria-label="Preguntar"
            disabled={!texto.trim()}
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#3988e5] text-white disabled:opacity-35"
          >
            <ArrowUp className="size-4" strokeWidth={2.5} aria-hidden />
          </button>
        </form>
      )}

      {onHistorial && (
        <button type="button" onClick={onHistorial} className="mt-2.5 text-xs text-muted-foreground hover:text-foreground">
          Ver charlas anteriores
        </button>
      )}

      {canalVencido && (
        <Link href={canalVencido.href} className="mt-3.5 text-xs font-medium text-destructive hover:underline">
          {canalVencido.nombre} necesita que lo vuelvas a conectar
        </Link>
      )}

      <div className="mt-5 grid w-full max-w-[660px] gap-3.5 sm:grid-cols-2">
        <Link href="/inbox" className={TARJETA}>
          <Atajo emoji="💬" titulo="Ponerme al día" detalle={estadoDeChats} />
        </Link>
        {puedePreguntar && (
          <button
            type="button"
            className={TARJETA}
            onClick={() => preguntar("Hazme un resumen corto de lo que pasó hoy y de lo que quedó pendiente.")}
          >
            <Atajo emoji="📋" titulo="Resumen del día" detalle="Qué pasó hoy y qué quedó pendiente." />
          </button>
        )}
        <Link href="/conocimiento" className={TARJETA}>
          <Atajo emoji="📚" titulo="Enseñarle a Duu" detalle="Sube lo que tus agentes deben saber." />
        </Link>
        {verAgentes && (
          <Link href="/agentes" className={TARJETA}>
            <Atajo emoji="🤖" titulo="Mis agentes" detalle="Cambia cómo responden o crea uno nuevo." />
          </Link>
        )}
      </div>

      <div className={cn("mt-9 grid w-full gap-7", verAgentes && "md:grid-cols-2")}>
        <Columna titulo="Te están esperando" ver="Ver bandeja" href="/inbox" vacia={esperando.length === 0} siVacia="Nadie por ahora.">
          {esperando.map((c) => (
            <Fila key={c.id} href={`/inbox/${c.id}`} titulo={c.nombre} detalle={c.detalle} nota={c.hace}>
              <AvatarContacto name={c.nombre} size={32} />
            </Fila>
          ))}
        </Columna>
        {verAgentes && (
          <Columna titulo="Tus agentes" ver="Ver todos" href="/agentes" vacia={agentes.length === 0} siVacia="Todavía no tienes. Crea el primero y responde por ti.">
            {agentes.map((a) => (
              <Fila key={a.id} href="/agentes" titulo={a.nombre} detalle="Agente" nota="">
                <span aria-hidden className="flex size-8 items-center justify-center text-lg">🤖</span>
              </Fila>
            ))}
          </Columna>
        )}
      </div>
    </div>
  );
}

function Atajo({ emoji, titulo, detalle }: { emoji: string; titulo: string; detalle: string }) {
  return (
    <>
      <span aria-hidden className="text-[22px]">{emoji}</span>
      <span className="min-w-0">
        <span className="block text-sm font-medium">{titulo}</span>
        <span className="mt-1 line-clamp-2 block text-xs text-muted-foreground">{detalle}</span>
      </span>
    </>
  );
}

function Columna({
  titulo,
  ver,
  href,
  vacia,
  siVacia,
  children,
}: {
  titulo: string;
  ver: string;
  href: string;
  vacia: boolean;
  siVacia: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-center justify-between border-b border-border px-2 pb-1.5">
        <h2 className="text-[13px] font-medium">{titulo}</h2>
        <Link href={href} className="text-xs text-muted-foreground hover:text-foreground">
          {ver}
        </Link>
      </div>
      <div className="mt-1 flex flex-col gap-0.5">
        {vacia ? <p className="p-2 text-xs text-muted-foreground">{siVacia}</p> : children}
      </div>
    </section>
  );
}

function Fila({
  href,
  titulo,
  detalle,
  nota,
  children,
}: {
  href: string;
  titulo: string;
  detalle: string;
  nota: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className="flex items-center gap-2.5 rounded-xl px-2 py-[7px] hover:bg-foreground/5">
      {children}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px]">{titulo}</span>
        <span className="block truncate text-xs text-muted-foreground">{detalle}</span>
      </span>
      <span className="shrink-0 text-[11px] text-subtle">{nota}</span>
    </Link>
  );
}
