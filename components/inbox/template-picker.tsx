"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { FileText, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { loadTemplatesAction, sendTemplateAction } from "@/lib/actions/inbox";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { MessageTemplate } from "@/types";
import { PAGOS_EN_META } from "@/components/cuentas/uso-de-whatsapp";

/**
 * Elegir una plantilla y rellenar sus huecos antes de enviarla.
 *
 * Es la unica forma de escribirle a alguien pasadas 24 horas desde su ultimo
 * mensaje: WhatsApp rechaza cualquier texto normal en ese caso. Por eso el
 * boton esta junto al de adjuntar y no escondido en un menu.
 *
 * Solo se ofrecen las aprobadas. Una plantilla en revision o rechazada la
 * rechaza Meta al enviarla, y el asesor se enteraria por un error en vez de
 * por no verla en la lista.
 *
 * Las plantillas se piden a Meta al ABRIR el selector (o vienen ya si el
 * padre las paso). Pedirlas al cargar /inbox bloqueaba la bandeja entera
 * cuando Graph tardaba.
 */
export function TemplatePicker({
  conversationId,
  businessId,
  templates: iniciales = [],
  disabled,
}: {
  conversationId: string;
  /** Si hay negocio y la lista viene vacia, se cargan al abrir. */
  businessId?: string | null;
  templates?: MessageTemplate[];
  disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [templates, setTemplates] = useState(iniciales);
  const [cargando, setCargando] = useState(false);
  const [elegida, setElegida] = useState<MessageTemplate | null>(null);
  const [valores, setValores] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const panel = useRef<HTMLDivElement>(null);
  const pedidas = useRef(iniciales.length > 0);

  useEffect(() => {
    setTemplates(iniciales);
    if (iniciales.length > 0) pedidas.current = true;
  }, [iniciales]);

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

  useEffect(() => {
    if (!abierto || pedidas.current || !businessId) return;
    let cancelado = false;
    setCargando(true);
    void loadTemplatesAction(businessId).then((r) => {
      if (cancelado) return;
      pedidas.current = true;
      setTemplates(r.templates);
      setCargando(false);
      if (!r.ok) setError(r.message);
    });
    return () => {
      cancelado = true;
    };
  }, [abierto, businessId]);

  function cerrar() {
    setAbierto(false);
    setElegida(null);
    setError(null);
  }

  function elegir(t: MessageTemplate) {
    setElegida(t);
    setValores(Array.from({ length: t.parameters }, () => ""));
    setError(null);
  }

  /** El cuerpo con los valores puestos: es lo que va a leer el cliente. */
  function montar(t: MessageTemplate, vals: string[]): string {
    return t.body.replace(/\{\{(\d+)\}\}/g, (_, n) => vals[Number(n) - 1] || `{{${n}}}`);
  }

  function enviar() {
    if (!elegida) return;
    if (valores.some((v) => !v.trim())) {
      setError("Rellena todos los huecos de la plantilla.");
      return;
    }

    startTransition(async () => {
      const r = await sendTemplateAction(conversationId, {
        name: elegida.name,
        language: elegida.language,
        params: valores,
        preview: montar(elegida, valores),
      });
      if (r.ok) cerrar();
      else setError(r.message);
    });
  }

  const usables = templates.filter((t) => t.usable);

  return (
    <div className="relative" ref={panel}>
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        disabled={disabled}
        title="Enviar una plantilla"
        aria-label="Enviar una plantilla"
        className={cn(
          "flex size-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40",
          abierto
            ? "bg-primary/12 text-primary"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
        )}
      >
        <FileText className="size-[17px]" strokeWidth={1.7} aria-hidden />
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-label={elegida ? elegida.name : "Plantillas aprobadas"}
          className="absolute bottom-10 left-0 z-30 w-[min(26rem,calc(100vw-3rem))] rounded-xl border border-border bg-popover p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <h3 className="text-sm font-medium">
              {elegida ? elegida.name : "Plantillas aprobadas"}
            </h3>
            <button
              type="button"
              onClick={cerrar}
              className="text-muted-foreground hover:text-foreground"
              aria-label="Cerrar"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>

          {error && (
            <div className="mb-2">
              <Alert variant="error">
                {error}
                {/metodo de pago/i.test(error) && (
                  <>
                    {" "}
                    <a
                      href={PAGOS_EN_META}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium underline underline-offset-2"
                    >
                      Abrir WhatsApp Manager
                    </a>
                  </>
                )}
              </Alert>
            </div>
          )}

          {!elegida && (
            <>
              {cargando ? (
                <p className="py-3 text-xs text-muted-foreground">Cargando plantillas…</p>
              ) : usables.length === 0 ? (
                <p className="py-3 text-xs text-muted-foreground">
                  Aun no tienes ninguna plantilla aprobada por Meta. Crealas en Plantillas;
                  la aprobacion suele tardar unos minutos.
                </p>
              ) : (
                <ul className="max-h-64 space-y-1 overflow-y-auto">
                  {usables.map((t) => (
                    <li key={t.name}>
                      <button
                        type="button"
                        onClick={() => elegir(t)}
                        className="w-full rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent"
                      >
                        <span className="block font-mono text-[11px] text-muted-foreground">
                          {t.name}
                        </span>
                        <span className="block truncate text-xs">{t.body}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}

          {elegida && (
            <div className="space-y-3">
              {elegida.parameters > 0 && (
                <div className="space-y-2">
                  {valores.map((v, i) => (
                    <Input
                      key={i}
                      value={v}
                      placeholder={elegida.examples[i] ?? `Valor ${i + 1}`}
                      onChange={(e) => {
                        const next = [...valores];
                        next[i] = e.target.value;
                        setValores(next);
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Lo que va a recibir el cliente, con los valores puestos. */}
              <p className="rounded-lg bg-secondary px-3 py-2 text-xs">
                {montar(elegida, valores)}
              </p>

              <div className="flex gap-2">
                <Button size="sm" loading={pending} onClick={enviar}>
                  Enviar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setElegida(null)}>
                  Volver
                </Button>
              </div>

              {/* Mezzi no cobra plantillas: las cobra Meta, a la tarjeta del negocio. */}
              <p className="text-[11px] leading-snug text-muted-foreground">
                Meta cobra cada plantilla a la tarjeta de tu cuenta de WhatsApp. Si no tienes
                una, agregala en WhatsApp Manager → Configuracion de pago.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
