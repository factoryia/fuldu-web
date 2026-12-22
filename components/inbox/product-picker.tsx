"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImageOff, Search, Send, ShoppingBag, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { searchProductsAction, sendProductsAction } from "@/lib/actions/inbox";
import type { ProductoParaEnviar } from "@/lib/api";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** Lo mas que se manda de una vez: cada producto es un mensaje. Igual que el backend. */
export const MAXIMO_POR_ENVIO = 10;

/** Cuantos trae cada pagina. Si llega completa, puede haber mas. */
const POR_PAGINA = 20;

/** Lo que se espera despues de la ultima tecla antes de buscar. */
const ESPERA_AL_ESCRIBIR = 300;

/**
 * Despliega el catalogo del negocio y manda productos a mano.
 *
 * Punto Hogar, 21 dic 2026: el agente ya le mandaba al cliente las fichas de
 * las neveras, y una persona no tenia como; buscaba el enlace en la tienda y lo
 * pegaba. Aqui se busca con la MISMA busqueda del agente ("nevecon" encuentra
 * las neveras de dos puertas), se eligen uno o varios y sale cada uno en su
 * mensaje: su foto con la ficha de pie, igual que cuando lo manda el agente.
 *
 * Lo manda una persona: la conversacion pasa a ella y el agente deja de
 * contestarla, como al mandar un documento o escribir.
 */
export function ProductPicker({
  conversationId,
  disabled,
}: {
  conversationId: string;
  disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [productos, setProductos] = useState<ProductoParaEnviar[]>([]);
  const [hayMas, setHayMas] = useState(false);
  const [cargando, setCargando] = useState(false);
  // Los elegidos, con su ficha: siguen elegidos aunque se busque otra cosa.
  const [elegidos, setElegidos] = useState<ProductoParaEnviar[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  // La busqueda vigente: una respuesta vieja que llega tarde no pisa la nueva.
  const vigente = useRef(0);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      if (panel.current && !panel.current.contains(e.target as Node)) cerrar();
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      cerrar();
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", escape);
    };
  }, [abierto]);

  // Buscar al abrir y al escribir, con una pausa para no pedir en cada tecla.
  useEffect(() => {
    if (!abierto) return;
    const t = setTimeout(() => void cargar(texto, 0), texto ? ESPERA_AL_ESCRIBIR : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [abierto, texto, conversationId]);

  async function cargar(q: string, desde: number) {
    const esta = ++vigente.current;
    setCargando(true);
    const r = await searchProductsAction(conversationId, q, desde);
    if (esta !== vigente.current) return;
    setCargando(false);
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setError(null);
    setProductos((antes) => (desde === 0 ? r.productos : [...antes, ...r.productos]));
    // Con texto es la busqueda del agente: trae lo mejor, sin paginas.
    setHayMas(!q.trim() && r.productos.length === POR_PAGINA);
  }

  function cerrar() {
    vigente.current++;
    setAbierto(false);
    setTexto("");
    setProductos([]);
    setElegidos([]);
    setError(null);
    setCargando(false);
  }

  function alternar(p: ProductoParaEnviar) {
    setError(null);
    if (elegidos.some((e) => e.id === p.id)) {
      setElegidos(elegidos.filter((e) => e.id !== p.id));
    } else if (elegidos.length >= MAXIMO_POR_ENVIO) {
      setError(`Puedes enviar hasta ${MAXIMO_POR_ENVIO} productos a la vez.`);
    } else {
      setElegidos([...elegidos, p]);
    }
  }

  function enviar() {
    if (elegidos.length === 0) return;
    startTransition(async () => {
      const r = await sendProductsAction(
        conversationId,
        elegidos.map((p) => p.id),
      );
      if (r.ok) cerrar();
      else setError(r.message);
    });
  }

  const n = elegidos.length;

  return (
    <div className="relative" ref={panel}>
      <button
        type="button"
        onClick={() => (abierto ? cerrar() : setAbierto(true))}
        disabled={disabled}
        title="Enviar productos del catalogo"
        aria-label="Enviar productos del catalogo"
        aria-expanded={abierto}
        className={cn(
          "flex size-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
          abierto
            ? "bg-primary/12 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <ShoppingBag className="size-[17px]" strokeWidth={1.7} aria-hidden />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label="Productos del catalogo"
          className="absolute bottom-10 left-0 z-30 flex max-h-[min(34rem,70vh)] w-[min(26rem,calc(100vw-3rem))] flex-col rounded-xl border border-border bg-popover p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium">Productos del catalogo</h3>
            <button
              type="button"
              onClick={cerrar}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Cerrar"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <Input
              autoFocus
              value={texto}
              placeholder="Buscar: nevecon, lavadora, tv 55..."
              aria-label="Buscar en el catalogo"
              className="pl-8"
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                // Enter no envia el mensaje que haya en la caja de abajo.
                if (e.key === "Enter") e.preventDefault();
              }}
            />
          </div>

          {error && (
            <div className="mb-2">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto" aria-busy={cargando}>
            {productos.length === 0 ? (
              <p className="py-4 text-center text-xs text-muted-foreground">
                {cargando
                  ? "Buscando..."
                  : texto.trim()
                    ? "No hay productos que coincidan. Prueba con otras palabras."
                    : "No hay productos publicados en tu tienda."}
              </p>
            ) : (
              <ul className="space-y-0.5">
                {productos.map((p) => {
                  const marcado = elegidos.some((e) => e.id === p.id);
                  return (
                    <li key={p.id}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition-colors hover:bg-accent",
                          marcado && "bg-primary/8",
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={marcado}
                          onChange={() => alternar(p)}
                          className="size-4 shrink-0 accent-[var(--primary)]"
                        />
                        {p.foto ? (
                          // Fotos del almacen, firmadas: no pasan por el optimizador de Next.
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.foto}
                            alt=""
                            loading="lazy"
                            className="size-10 shrink-0 rounded-md border border-border bg-white object-contain"
                          />
                        ) : (
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-muted text-muted-foreground">
                            <ImageOff className="size-4" aria-hidden />
                          </span>
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm" title={p.nombre}>
                            {p.nombre}
                          </span>
                          <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            {p.precio && (
                              <span className="font-medium text-foreground">${p.precio}</span>
                            )}
                            {p.precioAnterior && (
                              <span className="line-through">${p.precioAnterior}</span>
                            )}
                            {!p.disponible && !p.porConfirmar && <span>· Agotado</span>}
                            {p.porConfirmar && <span>· Disponibilidad por confirmar</span>}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}

            {hayMas && (
              <div className="pt-1 text-center">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={cargando}
                  onClick={() => void cargar(texto, productos.length)}
                >
                  Ver mas
                </Button>
              </div>
            )}
          </div>

          <div className="mt-2 space-y-2 border-t border-border pt-2">
            <p className="text-[11px] text-muted-foreground">
              Al enviarlos, la conversacion pasa a ti y el agente deja de contestarla.
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                loading={pending}
                disabled={n === 0}
                onClick={enviar}
              >
                {!pending && <Send aria-hidden />}
                {n === 0
                  ? "Elige productos"
                  : n === 1
                    ? "Enviar 1 producto"
                    : `Enviar ${n} productos`}
              </Button>
              {n > 0 && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => setElegidos([])}
                >
                  Quitar seleccion
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
