"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, X } from "lucide-react";

import { AsistenteMensaje } from "@/components/asistente/asistente-mensaje";
import { preguntarAlAsistente, type Turno } from "@/lib/actions/asistente";
import { alPreguntarADuu } from "@/lib/buscador";
import { mensajesDe } from "@/lib/asistente/memoria";

/**
 * El boton de Duu que flota en la app de Mac, para preguntar algo sin salir de
 * donde se esta. En Inicio sobra (ya es Duu) y en la Bandeja taparia la caja de
 * escribir.
 */
export function DuuFlotante({ businessId }: { businessId: string }) {
  const pathname = usePathname() ?? "";
  const [abierto, setAbierto] = useState(false);
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pedidoEn, setPedidoEn] = useState<string | null>(null);
  const final = useRef<HTMLDivElement>(null);

  useEffect(() => {
    final.current?.scrollIntoView({ behavior: "smooth" });
  }, [turnos, pensando]);

  // Desde el buscador se abre en cualquier pantalla, tambien donde el boton no
  // flota; al cambiar de pantalla vuelve a esconderse ahi.
  const desdeElBuscador = useEffectEvent((pregunta: string) => {
    setPedidoEn(pathname);
    setAbierto(true);
    if (pensando) setTexto(pregunta);
    else void enviar(pregunta);
  });
  useEffect(() => alPreguntarADuu((pregunta) => desdeElBuscador(pregunta)), []);

  const sinBoton = pathname.startsWith("/inicio") || pathname.startsWith("/inbox");
  if (sinBoton && !(abierto && pedidoEn === pathname)) return null;

  async function enviar(escrito = texto) {
    const pregunta = escrito.trim();
    if (!pregunta || pensando) return;
    const hilo: Turno[] = [...turnos, { deLaPersona: true, texto: pregunta }];
    setTurnos(hilo);
    setTexto("");
    setError(null);
    setPensando(true);
    try {
      const r = await preguntarAlAsistente(businessId, pregunta, mensajesDe(turnos));
      if (r.error) setError(r.error);
      else setTurnos([...hilo, { deLaPersona: false, texto: r.respuesta ?? "" }]);
    } catch {
      setError("No se pudo preguntar. Intenta de nuevo.");
    } finally {
      setPensando(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {abierto && (
        <section
          aria-label="Duu"
          className="flex h-[min(520px,70dvh)] w-[min(360px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-3xl border border-foreground/10 bg-card shadow-2xl"
        >
          <header className="flex items-center gap-2 border-b border-border px-4 py-3">
            <h2 className="flex-1 text-sm font-semibold">Duu</h2>
            <Link href="/inicio" className="text-xs text-muted-foreground hover:text-foreground">
              Abrir en Inicio
            </Link>
            <button type="button" aria-label="Cerrar" onClick={() => setAbierto(false)}>
              <X className="size-4 text-muted-foreground" aria-hidden />
            </button>
          </header>
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {turnos.length === 0 && (
              <p className="text-[13px] text-muted-foreground">Pregúntame o pídeme algo sin salir de esta página.</p>
            )}
            {turnos.map((t, i) =>
              t.tipo === "marker" ? null : t.deLaPersona ? (
                <p key={i} className="ml-auto w-fit max-w-[85%] rounded-2xl bg-[#3988e5]/[0.12] px-3 py-2 text-sm">
                  {t.texto}
                </p>
              ) : (
                <AsistenteMensaje key={i} texto={t.texto} />
              ),
            )}
            {pensando && <p role="status" className="shimmer text-[13px]">Pensando...</p>}
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <div ref={final} />
          </div>
          <form
            className="m-3 flex items-center gap-2 rounded-full border border-foreground/10 py-1.5 pl-4 pr-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              void enviar();
            }}
          >
            <input
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              placeholder="Escribe aquí…"
              aria-label="Pregúntale a Duu"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
            <button
              type="submit"
              aria-label="Enviar"
              disabled={!texto.trim() || pensando}
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#3988e5] text-white disabled:opacity-35"
            >
              <ArrowUp className="size-4" aria-hidden />
            </button>
          </form>
        </section>
      )}
      {!sinBoton && (
      <button
        type="button"
        aria-label={abierto ? "Cerrar Duu" : "Abrir Duu"}
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
        className="flex size-14 items-center justify-center rounded-full border border-foreground/10 bg-card shadow-lg transition-transform hover:scale-105"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/duu.png" alt="" className="h-9 w-auto" />
      </button>
      )}
    </div>
  );
}
