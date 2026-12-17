"use client";

import { useState } from "react";
import { Loader2, Plus, Smartphone, Trash2 } from "lucide-react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectNative } from "@/components/ui/select-native";
import {
  autorizarNumero,
  cambiarEstadoDelNumero,
  quitarNumero,
} from "@/lib/actions/asistente-canales";
import {
  aE164,
  banderaDe,
  PAIS_POR_DEFECTO,
  PAISES,
  paisPorCodigo,
  pareceCompleto,
} from "@/lib/paises";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { AssistantChannel } from "@/types";

/**
 * Los numeros que pueden hablar con el asistente por WhatsApp.
 *
 * La lista se lleva en el cliente y no se recarga la pagina en cada cambio:
 * autorizar un numero y verlo aparecer es una accion de un segundo, y un
 * refresco entero para eso se siente roto.
 */
export function NumerosDelAsistente({
  businessId,
  iniciales,
}: {
  businessId: string;
  iniciales: AssistantChannel[];
}) {
  const [canales, setCanales] = useState(iniciales);
  const [pais, setPais] = useState(PAIS_POR_DEFECTO);
  const [telefono, setTelefono] = useState("");
  const [nombre, setNombre] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [quitando, setQuitando] = useState<string | null>(null);
  const [cambiando, setCambiando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // El indicativo va por el selector, no dentro del campo. Ese era el fallo:
  // sin el, se autorizaba "3101234567", WhatsApp entregaba "573101234567" y no
  // coincidian. El asistente no contestaba y nada decia por que.
  // Sin pais no se compone nada y el boton no deja mandar. Por el selector no
  // puede pasar, pero la alternativa a comprobarlo es mandar el numero sin
  // indicativo, que es exactamente el fallo que esto viene a arreglar.
  const elegido = paisPorCodigo(pais);
  const internacional = elegido ? aE164(elegido.indicativo, telefono) : "";
  const listo = pareceCompleto(internacional);

  async function agregar(e: React.FormEvent) {
    e.preventDefault();
    if (!listo || guardando) return;

    setError(null);
    setGuardando(true);
    try {
      // Se manda YA compuesto. El backend se queda con los digitos, como
      // siempre ha hecho: el contrato no cambia, cambia lo que se le manda.
      const r = await autorizarNumero(businessId, internacional, nombre);
      if (r.error) {
        setError(r.error);
        return;
      }
      if (r.canal) {
        // El servidor devuelve el que ya estaba si el numero se repite, asi
        // que se reemplaza por id en vez de anadir siempre: autorizar dos
        // veces el mismo numero no debe pintarlo dos veces.
        setCanales((lista) => [
          ...lista.filter((c) => c.id !== r.canal!.id),
          r.canal!,
        ]);
        setTelefono("");
        setNombre("");
      }
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstado(canal: AssistantChannel) {
    if (cambiando) return;

    setError(null);
    setCambiando(canal.id);
    try {
      const r = await cambiarEstadoDelNumero(businessId, canal.id, !canal.enabled);
      if (r.error) {
        setError(r.error);
        return;
      }
      // Se pinta lo que devolvio el servidor, no lo que se pidio: si el estado
      // guardado no fuera el esperado, la pantalla tiene que decir la verdad.
      if (r.canal) {
        setCanales((lista) => lista.map((c) => (c.id === r.canal!.id ? r.canal! : c)));
      }
    } finally {
      setCambiando(null);
    }
  }

  async function quitar(id: string) {
    setError(null);
    setQuitando(id);
    try {
      const r = await quitarNumero(businessId, id);
      if (r.error) {
        // Se queda en la lista: quien lo ve sigue autorizado y se puede
        // reintentar sin recargar.
        setError(r.error);
        return;
      }
      setCanales((lista) => lista.filter((c) => c.id !== id));
      // Y se dice que salio bien. La fila desapareciendo tambien lo cuenta,
      // pero despues de una pantalla que decia "no se pudo" con el numero ya
      // borrado, una confirmacion explicita es lo que hace falta para creersela.
      toast("Numero quitado. Ya no puede hablar con el asistente.");
    } finally {
      setQuitando(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}

      <form onSubmit={agregar} className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="space-y-1.5 sm:w-64">
            <label htmlFor="pais" className="text-sm font-medium">
              Codigo de pais
            </label>
            <div className="relative">
              <SelectNative
                id="pais"
                value={pais}
                onChange={(e) => setPais(e.target.value)}
                className="pl-9"
              >
                {PAISES.map((p) => (
                  <option key={p.codigo} value={p.codigo}>
                    {p.nombre} (+{p.indicativo})
                  </option>
                ))}
              </SelectNative>
              {/*
                La bandera va fuera del <option> y no dentro: un <select>
                nativo salta a la opcion que empieza por lo que tecleas, y con
                el emoji delante escribir "Aus" no encontraria Austria. Asi se
                busca escribiendo y ademas se ve de que pais es.
              */}
              <span
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base leading-none"
              >
                {banderaDe(pais)}
              </span>
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            <label htmlFor="telefono" className="text-sm font-medium">
              Numero de WhatsApp
            </label>
            <input
              id="telefono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
              placeholder="300 123 4567"
              inputMode="tel"
              autoComplete="tel-national"
              className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {/*
          Lo que se va a guardar, escrito. Es lo unico que convierte un fallo
          mudo -el numero no coincide y el asistente calla- en algo que se ve
          antes de pulsar.
        */}
        <p className="text-xs text-muted-foreground">
          {telefono.trim() === "" ? (
            <>
              Es el celular desde el que le vas a escribir, no el numero del
              negocio. El indicativo lo pone el selector.
            </>
          ) : listo ? (
            <>
              Se autorizara <span className="font-medium text-foreground">{internacional}</span>
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">{internacional}</span> no
              parece un numero de WhatsApp. Escribelo sin el indicativo, que ya
              lo pone el selector.
            </>
          )}
        </p>

        <div className="space-y-1.5">
          <label htmlFor="nombre" className="text-sm font-medium">
            De quien es <span className="text-muted-foreground">(opcional)</span>
          </label>
          <input
            id="nombre"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Santiago"
            className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:max-w-xs"
          />
        </div>

        <Button type="submit" disabled={!listo || guardando}>
          {guardando ? (
            <Loader2 className="size-4 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-4" aria-hidden />
          )}
          Autorizar numero
        </Button>
      </form>

      {canales.length === 0 ? (
        <EmptyState
          icon={Smartphone}
          title="Ningun numero autorizado"
          description="Mientras no haya ninguno, el WhatsApp del negocio responde a todo el mundo con el agente de atencion, como siempre."
        />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {canales.map((c) => (
            <li key={c.id} className="flex items-center gap-3 px-4 py-3">
              <Smartphone
                className={cn(
                  "size-4 shrink-0",
                  c.enabled ? "text-muted-foreground" : "text-muted-foreground/40",
                )}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <p
                  className={cn(
                    "truncate text-sm font-medium",
                    !c.enabled && "text-muted-foreground",
                  )}
                >
                  {c.phone}
                </p>
                {/*
                  El estado no se repite aqui: lo dice el interruptor de al
                  lado, y verlo dos veces en la misma linea no informa mas.
                */}
                {c.label && (
                  <p className="truncate text-xs text-muted-foreground">{c.label}</p>
                )}
              </div>

              {/*
                Mismo interruptor que el del agente en la bandeja: es la misma
                pregunta -esto contesta o no- y aprenderlo dos veces no tiene
                sentido. Suspender deja el numero donde esta; quitarlo, no.
              */}
              <button
                type="button"
                role="switch"
                aria-checked={c.enabled}
                onClick={() => cambiarEstado(c)}
                disabled={cambiando === c.id || quitando === c.id}
                title={
                  c.enabled
                    ? "El asistente le contesta. Pulsa para suspenderlo sin quitar el numero."
                    : "Suspendido: le contesta el agente de atencion. Pulsa para reactivarlo."
                }
                aria-label={`${c.enabled ? "Suspender" : "Reactivar"} el asistente para ${c.phone}`}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[13px]",
                  "font-medium transition-colors disabled:opacity-60",
                  c.enabled
                    ? "border-primary/30 bg-primary/10 text-primary hover:bg-primary/15"
                    : "border-border text-muted-foreground hover:bg-accent",
                )}
              >
                {cambiando === c.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <span className="hidden sm:inline">
                    {c.enabled ? "Activo" : "Suspendido"}
                  </span>
                )}
                <span
                  aria-hidden
                  className={cn(
                    "relative ml-0.5 inline-flex h-4 w-7 shrink-0 rounded-full transition-colors",
                    c.enabled ? "bg-primary" : "bg-muted-foreground/30",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-3 rounded-full bg-background transition-transform",
                      c.enabled ? "translate-x-3.5" : "translate-x-0.5",
                    )}
                  />
                </span>
              </button>

              <Button
                type="button"
                variant="ghost"
                onClick={() => quitar(c.id)}
                disabled={quitando === c.id}
                aria-label={`Quitar ${c.phone}`}
              >
                {quitando === c.id ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-4" aria-hidden />
                )}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
