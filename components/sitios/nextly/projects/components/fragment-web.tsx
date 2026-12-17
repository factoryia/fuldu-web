"use client";

import { Button } from "@/components/sitios/nextly/ui/button";
import { AlertTriangleIcon, ExternalLinkIcon, Loader2, MonitorIcon, RefreshCcwIcon } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import { useFuenteSitios, type FuenteSitios } from "@/components/sitios/nextly/fuente";
import type { SiteFragmentRef as Fragment, SiteSandbox } from "@/types";

interface Props {
  data: Fragment;
  /** Lo sube la barra de arriba al tocar "Recargar". */
  refreshKey?: number;
  onSandboxUrlChange?: (sandboxUrl: string) => void;
}

type Ensured = { data?: SiteSandbox; isError: boolean };

/*
  Los sandboxes de E2B expiran. Al abrir una version se le pide al backend que
  la deje viva (o la reviva con los mismos archivos, ~30 s) y se usa la URL que
  devuelve; si eso falla se prueba con la guardada.

  En Nextly es una consulta de react-query con staleTime de 5 min: volver a la
  pestana Vista previa no revive otra vez. Aqui, lo mismo con una cache por
  version.
*/
const STALE_MS = 5 * 60_000;
const cache = new Map<string, { at: number; value: Promise<Ensured> }>();

function ensureSandbox(fuente: FuenteSitios, fragmentId: string): Promise<Ensured> {
  const hit = cache.get(fragmentId);
  if (hit && Date.now() - hit.at < STALE_MS) return hit.value;
  const value = fuente
    .revivirSandbox(fragmentId)
    .then((r): Ensured =>
      r.ok ? { data: { sandboxUrl: r.sandboxUrl, restored: r.restored }, isError: false } : { isError: true }
    )
    .catch((): Ensured => ({ isError: true }));
  cache.set(fragmentId, { at: Date.now(), value });
  // Un fallo no se guarda: la siguiente vez se reintenta.
  value.then((e) => {
    if (e.isError) cache.delete(fragmentId);
  });
  return value;
}

/** Para las pruebas. */
export function limpiarCacheDeSandbox() {
  cache.clear();
}

export function FragmentWeb({ data, refreshKey = 0, onSandboxUrlChange }: Props) {
  const [retryIdx, setRetryIdx] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  const fuente = useFuenteSitios();
  const [ensured, setEnsured] = useState<Ensured & { id: string | null }>({ id: null, isError: false });
  // Tambien sin URL: una version subida en .zip no tiene sandbox hasta que se abre, y revivir lo arma.
  useEffect(() => {
    let vigente = true;
    ensureSandbox(fuente, data.id).then((e) => {
      if (vigente) setEnsured({ ...e, id: data.id });
    });
    return () => {
      vigente = false;
    };
  }, [fuente, data.id, data.sandboxUrl]);
  const actual = ensured.id === data.id ? ensured : { isError: false, data: undefined };
  const previewUrl = actual.data?.sandboxUrl || (actual.isError ? data.sandboxUrl || null : null);

  useEffect(() => {
    if (actual.data?.restored) onSandboxUrlChange?.(actual.data.sandboxUrl);
  }, [actual.data, onSandboxUrlChange]);

  const iframeKey = `${previewUrl}-${refreshKey}-${retryIdx}`;
  const isLoading = loadedKey !== iframeKey;

  const handleRetry = useCallback(() => {
    setRetryIdx((i) => i + 1);
    setHasError(false);
  }, []);

  if (actual.isError && !data.sandboxUrl) {
    return (
      <Estado
        icon={<MonitorIcon className="size-5" aria-hidden />}
        title="Sin vista previa"
        text="No se pudo armar la vista previa de esta versión. Recarga la página en un momento."
      />
    );
  }

  if (!previewUrl) {
    return (
      <Estado
        icon={<Loader2 className="size-5 animate-spin" aria-hidden />}
        title="Preparando la vista previa…"
        text="Si llevaba un rato sin abrirse, se vuelve a montar con tus archivos. Puede tardar medio minuto."
      />
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-lg border bg-background">
      <iframe
        key={iframeKey}
        src={previewUrl}
        title={`Vista previa: ${data.title}`}
        className="h-full w-full border-none transition-opacity duration-300"
        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation"
        loading="lazy"
        onLoad={() => {
          setLoadedKey(iframeKey);
          setHasError(false);
        }}
        onError={() => {
          setLoadedKey(iframeKey);
          setHasError(true);
        }}
        style={{ opacity: isLoading ? 0 : 1 }}
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-background">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            Cargando la vista previa…
          </div>
        </div>
      )}

      {hasError && !isLoading && (
        <div className="absolute inset-0 bg-background">
          <Estado
            icon={<AlertTriangleIcon className="size-5" aria-hidden />}
            title="Vista previa no disponible"
            text="No se pudo cargar la vista previa. Puede ser un problema de red o que el sandbox no esté disponible por un momento."
          >
            <div className="flex gap-2">
              <Button onClick={handleRetry} variant="outline" size="sm">
                <RefreshCcwIcon />
                Reintentar
              </Button>
              <Button asChild variant="ghost" size="sm">
                <a href={previewUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLinkIcon />
                  Abrir directo
                </a>
              </Button>
            </div>
          </Estado>
        </div>
      )}
    </div>
  );
}

/** Un estado vacio o de espera, centrado y sobrio. */
export function Estado({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  text?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex size-10 items-center justify-center rounded-lg border bg-background text-muted-foreground">
        {icon}
      </span>
      <div className="space-y-1">
        <p className="text-sm font-medium">{title}</p>
        {text && <p className="mx-auto max-w-sm text-sm text-muted-foreground">{text}</p>}
      </div>
      {children}
    </div>
  );
}
