"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function SuperficiePrivada({children}: {children: ReactNode}) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hide = () => { if (root.current) root.current.hidden = true; };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    const checkVisibility = () => {
      if (document.visibilityState === "hidden") hide();
      else if (root.current?.hidden) window.location.reload();
    };
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", checkVisibility);
    return () => {
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", checkVisibility);
    };
  }, []);
  return <div ref={root} className="space-y-4">{children}</div>;
}

export function AudioPrivado({url, mime}: {url: string; mime: string}) {
  const [source, setSource] = useState<string>();
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const request = useRef<AbortController>(null);
  const objectUrl = useRef<string>(null);

  useEffect(() => {
    const cleanup = () => {
      request.current?.abort();
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    };
    window.addEventListener("pagehide", cleanup);
    return () => {
      window.removeEventListener("pagehide", cleanup);
      cleanup();
    };
  }, []);

  async function open() {
    if (request.current || objectUrl.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError(undefined);
    try {
      const result = await fetch(url, { cache: "no-store", signal: controller.signal });
      if (result.redirected || result.status === 401 || result.status === 403) {
        setError("Tu sesión ya no tiene acceso a esta nota.");
      } else if (!result.ok) {
        setError("No se pudo recuperar la nota de voz.");
      } else {
        const bytes = await result.arrayBuffer();
        if (controller.signal.aborted) return;
        if (!bytes.byteLength) {
          setError("La nota de voz no está disponible.");
          return;
        }
        const blob = new Blob([bytes], { type: /^audio\/[\w.+-]+$/.test(mime) ? mime : "audio/ogg" });
        objectUrl.current = URL.createObjectURL(blob);
        setSource(objectUrl.current);
      }
    } catch {
      if (!controller.signal.aborted) setError("No se pudo cargar el audio. Revisa tu conexión.");
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function close() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setSource(undefined);
  }

  return (
    <div className="mt-2 space-y-2">
      {source ? <>
        {/* Una nota privada puede carecer de transcripción. Se muestra debajo cuando el backend la proporciona. */}
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio className="max-w-full" controls src={source} preload="metadata" aria-label="Nota de voz privada"
          onError={() => { close(); setError("El navegador no pudo reproducir la nota de voz."); }} />
        <Button variant="ghost" size="sm" onClick={close}>Cerrar audio</Button>
      </> : <Button variant="outline" size="sm" loading={pending} onClick={open}>Cargar nota de voz</Button>}
      {error && <Alert variant="error">{error}</Alert>}
    </div>
  );
}

export function CopiarComando({command}: {command: string}) {
  const [result, setResult] = useState("");
  return <div className="flex flex-wrap items-center gap-2">
    <code className="max-w-full select-all break-all rounded bg-muted px-2 py-1 text-xs">{command}</code>
    <Button size="sm" variant="outline" onClick={async () => {
      try {
        await navigator.clipboard.writeText(command);
        setResult("Comando copiado.");
      } catch {
        setResult("Selecciona el comando para copiarlo manualmente.");
      }
    }}>Copiar {command.startsWith("CONFIRMAR") ? "confirmación" : "cancelación"}</Button>
    <span role="status" className="text-xs text-muted-foreground">{result}</span>
  </div>;
}
