"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  GlobeIcon,
  Loader2Icon,
  RocketIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/sitios/nextly/ui/button";
import { useFuenteSitios } from "@/components/sitios/nextly/fuente";
import type { SitePublication, SitePublishState } from "@/types";

/** Cada cuanto se pregunta mientras se compila: tarda entre medio y dos minutos. */
export const SONDEO_PUBLICACION_MS = 4000;

interface Props {
  businessId: string;
  projectId: string;
  /** Sin version todavia no hay nada que publicar. */
  hayVersion: boolean;
  /**
   * La version que se esta viendo: es la que se publica. Sin ella, la ultima.
   * The Body Shop (21-oct-2026) publico la ultima, que salio sin la tienda, y
   * no habia como volver a la anterior.
   */
  version?: { id: string; title: string | null } | null;
  /** PUT_SITIOS: pedirle a la IA que arregle la version. */
  puedeEditar: boolean;
  /** PUBLISH_SITIOS (permisos v2). Sin pasarlo, lo mismo que puedeEditar. */
  puedePublicar?: boolean;
  /** Los dominios, cada operacion con su permiso (POST/PUT/DELETE_DOMINIOS). */
  puedeDominios?: { agregar: boolean; verificar: boolean; quitar: boolean };
  /** Hay una version generandose: no se puede pedir otro cambio. */
  generando?: boolean;
  /** Manda al chat el pedido de arreglo; true si salio. */
  onPedirALaIA?: (texto: string) => Promise<boolean>;
}

/** Lo que va entre comillas en el error ("Pidele a la IA: \"...\""), o un pedido general con el error. */
export function pedidoDeArreglo(error: string): string {
  const citado = /Pidele a la IA: "([^"]+)"/.exec(error)?.[1];
  if (citado) return citado.charAt(0).toUpperCase() + citado.slice(1) + ".";
  const detalle = error.length > 900 ? error.slice(-900) : error;
  return `Al publicar el sitio, la compilacion fallo con este error. Corrigelo para que compile (sin rutas con [id], las paginas de producto en /producto?id=):\n\n${detalle}`;
}

function enCurso(p: SitePublication | null | undefined) {
  return p?.status === "PENDING" || p?.status === "BUILDING";
}

function fecha(iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

/**
 * Publicar el sitio en <slug>.mezzi.app y conectarle un dominio propio
 * (docs/specs/publicar-sitios.md). La vista previa de E2B es temporal; esto es
 * lo que se comparte con los clientes.
 */
export const PublicarPanel = ({
  businessId,
  projectId,
  hayVersion,
  version = null,
  puedeEditar,
  puedePublicar = puedeEditar,
  puedeDominios = { agregar: puedeEditar, verificar: puedeEditar, quitar: puedeEditar },
  generando = false,
  onPedirALaIA,
}: Props) => {
  const fuente = useFuenteSitios();
  const [estado, setEstado] = useState<SitePublishState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [dominio, setDominio] = useState("");
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [copiado, setCopiado] = useState<string | null>(null);
  const [pidiendo, setPidiendo] = useState(false);

  const cargar = useCallback(async () => {
    const r = await fuente.cargarPublicacion(businessId);
    if (r.ok) {
      setEstado(r.state);
      setError(null);
    } else {
      setError(r.message);
    }
  }, [fuente, businessId]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const compilando = enCurso(estado?.latest);
  useEffect(() => {
    if (!compilando) return;
    const t = setInterval(() => void cargar(), SONDEO_PUBLICACION_MS);
    return () => clearInterval(t);
  }, [compilando, cargar]);

  const publicar = async () => {
    setPublicando(true);
    const r = await fuente.publicar(businessId, projectId, version?.id);
    setPublicando(false);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    setEstado((e) => (e ? { ...e, latest: r.publication } : e));
  };

  const copiar = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiado(url);
      setTimeout(() => setCopiado(null), 1500);
    } catch {
      toast.error("No se pudo copiar");
    }
  };

  const agregar = async (e: React.FormEvent) => {
    e.preventDefault();
    setOcupado("agregar");
    const r = await fuente.agregarDominio(businessId, dominio);
    setOcupado(null);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    setDominio("");
    setEstado((s) =>
      s ? { ...s, domains: [...s.domains.filter((d) => d.id !== r.domain.id), r.domain] } : s,
    );
  };

  const verificar = async (id: string) => {
    setOcupado(id);
    const r = await fuente.verificarDominio(businessId, id);
    setOcupado(null);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    setEstado((s) => (s ? { ...s, domains: s.domains.map((d) => (d.id === id ? r.domain : d)) } : s));
    if (r.domain.verified) toast.success(`${r.domain.domain} quedó conectado`);
  };

  const quitar = async (id: string) => {
    setOcupado(id);
    const r = await fuente.quitarDominio(businessId, id);
    setOcupado(null);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    setEstado((s) => (s ? { ...s, domains: s.domains.filter((d) => d.id !== id) } : s));
  };

  if (!estado) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-muted-foreground">
        {error ?? (
          <span className="flex items-center gap-2">
            <Loader2Icon className="size-4 animate-spin" aria-hidden /> Cargando…
          </span>
        )}
      </div>
    );
  }

  const live = estado.live;
  const ultima = estado.latest;
  const esDeOtroProyecto = live != null && live.projectId !== projectId;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-6 p-6">
        <section className="rounded-xl border bg-card p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent">
              <RocketIcon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">Publicar el sitio</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                La vista previa es temporal. Al publicar, la versión que estás viendo queda fija en tu dirección y la
                puedes compartir con tus clientes. Productos, precios y stock se actualizan solos; los cambios de diseño
                necesitan publicar otra vez.
              </p>
            </div>
          </div>

          {live && (
            <div className="mt-4 rounded-lg border bg-page p-3">
              <p className="text-xs text-muted-foreground">
                {esDeOtroProyecto ? "Publicado (otro proyecto de Sitios)" : "Publicado"} · {fecha(live.finishedAt)}
              </p>
              <div className="mt-1 flex items-center gap-1">
                <a
                  href={estado.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-w-0 flex-1 truncate font-mono text-sm hover:underline"
                >
                  {estado.url}
                </a>
                <button
                  type="button"
                  onClick={() => void copiar(estado.url)}
                  aria-label="Copiar la dirección publicada"
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  {copiado === estado.url ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
                </button>
                <a
                  href={estado.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Abrir el sitio publicado"
                  className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                >
                  <ExternalLinkIcon className="size-3.5" />
                </a>
              </div>
            </div>
          )}

          {compilando && (
            <p role="status" className="mt-4 flex items-center gap-2 text-sm">
              <Loader2Icon className="size-4 animate-spin" aria-hidden />
              Publicando… tarda uno o dos minutos.
            </p>
          )}

          {ultima?.status === "FAILED" && (
            <div role="alert" className="mt-4 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-sm font-medium text-destructive">No se pudo publicar</p>
              <p className="mt-1 max-h-40 overflow-y-auto whitespace-pre-wrap break-words text-xs text-muted-foreground">
                {ultima.error}
              </p>
              {onPedirALaIA && ultima.error && (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3"
                  disabled={!puedeEditar || generando || pidiendo}
                  onClick={async () => {
                    setPidiendo(true);
                    await onPedirALaIA(pedidoDeArreglo(ultima.error ?? ""));
                    setPidiendo(false);
                  }}
                >
                  {pidiendo ? <Loader2Icon className="size-3.5 animate-spin" /> : <SparklesIcon className="size-3.5" />}
                  Pedirle a la IA que lo arregle
                </Button>
              )}
              {generando && (
                <p className="mt-2 text-xs text-muted-foreground">
                  La IA está trabajando en el arreglo. Cuando termine, vuelve a publicar.
                </p>
              )}
            </div>
          )}

          <Button
            className="mt-4 w-full"
            onClick={() => void publicar()}
            disabled={!puedePublicar || !hayVersion || publicando || compilando}
          >
            {publicando || compilando ? <Loader2Icon className="size-4 animate-spin" /> : <RocketIcon className="size-4" />}
            {version?.title
              ? `Publicar «${version.title}»`
              : live && !esDeOtroProyecto
                ? "Publicar de nuevo"
                : "Publicar esta versión"}
          </Button>
          {!hayVersion && (
            <p className="mt-2 text-xs text-muted-foreground">Cuando la IA termine la primera versión, la puedes publicar.</p>
          )}
          {!puedePublicar && (
            <p className="mt-2 text-xs text-muted-foreground">Tu paquete de permisos no incluye publicar sitios.</p>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5">
          <div className="flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent">
              <GlobeIcon className="size-4" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold">Dominio propio</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                En tu proveedor de dominio (GoDaddy, Cloudflare, Hostinger…) crea un registro{" "}
                <strong className="font-medium text-foreground">CNAME</strong> con el nombre{" "}
                <code className="rounded bg-accent px-1">www</code> y el valor{" "}
                <code className="rounded bg-accent px-1">{estado.dnsTarget}</code>. Para el dominio sin www usa un
                registro <strong className="font-medium text-foreground">A</strong> con la IP de{" "}
                <code className="rounded bg-accent px-1">{estado.dnsTarget}</code>. Luego toca Verificar: el
                certificado HTTPS se crea solo.
              </p>
            </div>
          </div>

          {estado.domains.length > 0 && (
            <ul className="mt-4 divide-y rounded-lg border">
              {estado.domains.map((d) => (
                <li key={d.id} className="flex flex-col gap-1 p-3">
                  <div className="flex items-center gap-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-sm">{d.domain}</span>
                    {d.verified ? (
                      <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-400">
                        Conectado
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-400">
                        Sin verificar
                      </span>
                    )}
                    {!d.verified && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!puedeDominios.verificar || ocupado === d.id}
                        onClick={() => void verificar(d.id)}
                      >
                        {ocupado === d.id ? <Loader2Icon className="size-3.5 animate-spin" /> : null}
                        Verificar
                      </Button>
                    )}
                    <button
                      type="button"
                      aria-label={`Quitar ${d.domain}`}
                      disabled={!puedeDominios.quitar || ocupado === d.id}
                      onClick={() => void quitar(d.id)}
                      className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-40"
                    >
                      <Trash2Icon className="size-3.5" />
                    </button>
                  </div>
                  {!d.verified && d.checkError && <p className="text-xs text-muted-foreground">{d.checkError}</p>}
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={agregar} className="mt-4 flex gap-2">
            <input
              aria-label="Tu dominio"
              placeholder="www.mitienda.com"
              value={dominio}
              onChange={(e) => setDominio(e.target.value)}
              disabled={!puedeDominios.agregar}
              className="h-9 min-w-0 flex-1 rounded-md border bg-transparent px-3 font-mono text-sm outline-none focus-visible:border-ring"
            />
            <Button type="submit" variant="outline" disabled={!puedeDominios.agregar || !dominio.trim() || ocupado === "agregar"}>
              Agregar
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
};
