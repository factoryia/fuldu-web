"use client";

import { useState, useTransition } from "react";
import { ArrowRight, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  conectarIntegracionAction,
  desconectarIntegracionAction,
  elegirDestinoAction,
} from "@/lib/actions/integraciones";
import type { BusinessIntegration, IntegrationTarget } from "@/lib/api";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LogoComplemento } from "@/components/ajustes/logo-complemento";

/**
 * La ficha de una herramienta de fuera: conectarla y decirle sobre que trabaja.
 *
 * <h3>Una sola pantalla para todas</h3>
 *
 * Un calendario y una carpeta de Drive no se parecen en nada por dentro, pero
 * de cara al dueno son el mismo tramite: autorizas la cuenta y eliges cual de
 * tus cosas usa. Escribir una pantalla por integracion habria significado
 * arreglar tres veces el mismo fallo — y en la practica arreglarlo en una y
 * olvidarlo en las otras dos.
 *
 * <h3>Dos pasos y no uno</h3>
 *
 * Autorizar y elegir destino son cosas distintas. El proveedor da acceso a
 * TODO -todos los calendarios, todo el Drive- y cual quiere usar solo lo sabe
 * el dueno. Adivinarlo -"el primero", "el que se llama como el negocio"- es
 * como se acaba escribiendo en el calendario familiar de alguien o leyendole
 * las nominas al agente.
 */
export function IntegracionFicha({
  businessId,
  tipo,
  textos,
  integracion,
  destinos,
  falloAlPedirDestinos,
  disponible,
  aviso,
}: {
  businessId: string;
  /** Como lo llama el backend: google_calendar, microsoft_calendar, google_drive. */
  tipo: string;
  textos: TextosDeFicha;
  /** La integracion ya conectada, o null si todavia no. */
  integracion: BusinessIntegration | null;
  /** Lo que se puede elegir. Vacio mientras no este conectada. */
  destinos: IntegrationTarget[];
  /**
   * Lo que dijo el proveedor si la consulta fallo. Null si contesto bien
   * -aunque fuera con la lista vacia-, que no es lo mismo y no puede
   * contarse igual.
   */
  falloAlPedirDestinos?: string | null;
  /** Si el servidor tiene la app del proveedor configurada. */
  disponible: boolean;
  aviso?: { tipo: "ok" | "error" | "cancelado"; motivo?: string };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pendiente, arrancar] = useTransition();

  const conectada = integracion !== null;
  const elegido = integracion?.target ?? null;

  function conectar() {
    setError(null);
    arrancar(async () => {
      const r = await conectarIntegracionAction(businessId, tipo);
      if (r.url) window.location.href = r.url;
      else setError(r.error ?? "No se pudo abrir el dialogo.");
    });
  }

  function elegir(target: string, name: string) {
    setError(null);
    arrancar(async () => {
      const r = await elegirDestinoAction(businessId, tipo, target, name);
      if (r.error) setError(r.error);
      else router.refresh();
    });
  }

  function desconectar() {
    setError(null);
    arrancar(async () => {
      const r = await desconectarIntegracionAction(businessId, tipo);
      if (r.error) setError(r.error);
      else router.refresh();
    });
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href="/ajustes/complementos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Complementos
      </Link>

      <div className="mt-8">
        <LogoComplemento src={textos.logo} size={56} />
      </div>

      <div className="mt-5 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold tracking-tight">{textos.nombre}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{textos.subtitulo}</p>
          {integracion?.accountEmail && (
            <p className="mt-1 truncate text-xs text-muted-foreground">
              {integracion.accountEmail}
            </p>
          )}
        </div>

        {conectada ? (
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            disabled={pendiente}
            onClick={desconectar}
          >
            Desconectar
          </Button>
        ) : (
          <Button
            type="button"
            className="rounded-full"
            loading={pendiente}
            disabled={pendiente || !disponible}
            onClick={conectar}
          >
            Conectar
          </Button>
        )}
      </div>

      {aviso?.tipo === "ok" && (
        <div className="mt-6">
          <Alert variant="success">{textos.conectado}</Alert>
        </div>
      )}
      {aviso?.tipo === "error" && (
        <div className="mt-6">
          <Alert variant="error">
            No se pudo conectar{aviso.motivo ? `: ${aviso.motivo}` : "."}
          </Alert>
        </div>
      )}
      {aviso?.tipo === "cancelado" && (
        <div className="mt-6">
          <Alert variant="info">Cerraste el dialogo antes de terminar. Nada cambio.</Alert>
        </div>
      )}
      {error && (
        <div className="mt-6">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {!disponible && !conectada && (
        <div className="mt-6">
          <Alert variant="info">
            {textos.proveedor} todavia no esta configurado en el servidor.
            Escribenos y lo dejamos listo.
          </Alert>
        </div>
      )}

      {conectada && (
        <section className="mt-8">
          <h2 className="text-sm font-medium">{textos.tituloDestino}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{textos.ayudaDestino}</p>

          {falloAlPedirDestinos ? (
            // El motivo tal cual: "el token caduco", "falta el permiso",
            // "el buzon no tiene calendario". Cada uno se arregla distinto, y
            // un generico los deja a todos sin saber que hacer.
            <div className="mt-3">
              <Alert variant="error">
                No se pudieron consultar los calendarios. {falloAlPedirDestinos}
              </Alert>
              <p className="mt-2 text-xs text-muted-foreground">
                Si el mensaje habla de permisos o de sesion, desconecta y vuelve a
                conectar: al autorizar de nuevo se piden los permisos que faltan.
              </p>
            </div>
          ) : destinos.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">{textos.sinDestinos}</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {destinos.map((d) => {
                const activo = d.id === elegido;
                // Sin el campo se da por editable: los caminos que no lo
                // mandan -Drive- no tienen nada de solo lectura que marcar.
                const sePuedeEscribir = d.editable !== false;
                return (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => elegir(d.id, d.name)}
                      disabled={pendiente || activo || !sePuedeEscribir}
                      aria-pressed={activo}
                      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        activo
                          ? "border-primary bg-primary/5"
                          : !sePuedeEscribir
                            ? "border-border opacity-60"
                            : "border-border hover:bg-muted/70"
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{d.name}</span>
                        {d.primary && sePuedeEscribir && (
                          <span className="text-xs text-muted-foreground">
                            {textos.etiquetaPrincipal}
                          </span>
                        )}
                        {/* Por que no se puede elegir. Sin esto, una fila
                            apagada parece un fallo nuestro. */}
                        {!sePuedeEscribir && (
                          <span className="text-xs text-muted-foreground">
                            Solo lectura: tu cuenta no puede crear eventos aqui
                          </span>
                        )}
                      </span>
                      {activo && (
                        <span className="shrink-0 text-xs font-medium text-primary">
                          En uso
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      <ul className="mt-8 space-y-2 rounded-2xl bg-muted/60 p-3 sm:p-4">
        {textos.capacidades.map((linea) => (
          <li
            key={linea}
            className="flex items-center gap-3 rounded-full bg-background px-4 py-3 text-sm shadow-sm ring-1 ring-border/60"
          >
            <span className="min-w-0 flex-1 leading-snug">{linea}</span>
            <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </li>
        ))}
      </ul>

      <p className="mt-6 text-xs leading-relaxed text-muted-foreground">{textos.aviso}</p>
    </div>
  );
}

/**
 * Lo que cambia de una integracion a otra.
 *
 * Todo texto, ningun comportamiento: en cuanto una necesite comportarse
 * distinto, esto deja de servir y hay que partirlo — mejor eso que un
 * componente lleno de banderas.
 */
export interface TextosDeFicha {
  nombre: string;
  subtitulo: string;
  logo: string;
  /** Como se llama de cara al dueno el sitio donde va a autorizar. */
  proveedor: "Google" | "Microsoft";
  conectado: string;
  tituloDestino: string;
  ayudaDestino: string;
  sinDestinos: string;
  etiquetaPrincipal: string;
  capacidades: string[];
  aviso: string;
}
