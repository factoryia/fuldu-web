"use client";

import { KeyRound, MessageCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import type { InboxProvider } from "@/types";

/**
 * El mismo selector se usa en dos sitios con audiencias distintas: el panel de
 * administracion (hablamos de un cliente) y las pantallas de cara al cliente.
 * El texto cambia de persona, y tambien de nombre: internamente el proveedor
 * gestionado es Chatwoot, pero al cliente se le habla de "su WhatsApp", no de
 * la herramienta que usamos por debajo. En la audiencia "admin" si se nombra,
 * porque quien la ve es de casa y necesita saber a que servicio va.
 */
const OPTIONS = {
  admin: [
    {
      value: "META" as const,
      label: "WhatsApp con Meta",
      tag: "La conecta el dueno",
      description:
        "La cuenta es del negocio. El dueno la conecta desde Ajustes con el dialogo de Meta.",
      icon: MessageCircle,
    },
    {
      value: "YCLOUD" as const,
      label: "YCloud",
      tag: "La trae el cliente",
      description: "El negocio ya tiene su cuenta. Necesitamos su API key y su numero remitente.",
      icon: KeyRound,
    },
  ],
  signup: [
    {
      value: "META" as const,
      label: "WhatsApp con Meta",
      tag: "Tu cuenta",
      description:
        "Conectas tu cuenta de WhatsApp Business en una ventana de Meta. Sigue siendo tuya.",
      icon: MessageCircle,
    },
    {
      value: "YCLOUD" as const,
      label: "Conectar mi cuenta",
      tag: "Ya la tienes",
      description: "Si ya tienes proveedor, conectamos tu cuenta con tu API key y tu numero.",
      icon: KeyRound,
    },
  ],
} as const;

/**
 * El mismo control vive en dos superficies con paletas distintas: el panel
 * (tokens semanticos, acento azul) y las pantallas de acceso (tokens `auth-*`,
 * acento coral). Solo cambian los colores, asi que se aisla el juego de clases
 * en vez de duplicar el componente.
 */
const TONES = {
  panel: {
    on: "border-primary bg-primary/5",
    off: "border-border hover:border-foreground/20 hover:bg-accent/40",
    iconOn: "text-primary",
    iconOff: "text-muted-foreground",
    tagOn: "bg-primary/12 text-primary",
    tagOff: "bg-muted text-muted-foreground",
    legend: "text-sm font-medium",
    title: "text-sm font-medium",
    body: "text-xs leading-relaxed text-muted-foreground",
    radius: "rounded-xl",
  },
  auth: {
    on: "border-auth-brand bg-auth-brand/[0.06]",
    off: "border-auth-line hover:border-auth-placeholder/60 hover:bg-auth-title/[0.03]",
    iconOn: "text-auth-brand",
    iconOff: "text-auth-placeholder",
    tagOn: "bg-auth-brand/12 text-auth-brand",
    tagOff: "bg-auth-title/[0.05] text-auth-subtle",
    legend: "text-[length:var(--auth-label-size)] font-medium text-auth-title",
    title: "text-[length:var(--auth-label-size)] font-medium text-auth-title",
    body: "text-xs leading-relaxed text-auth-subtle",
    radius: "rounded-[var(--auth-r-field)]",
  },
} as const;

interface ProviderPickerProps {
  value: InboxProvider;
  onChange: (value: InboxProvider) => void;
  disabled?: boolean;
  /** "admin" habla de un cliente; "signup" habla con el. */
  audience?: keyof typeof OPTIONS;
  /** Superficie donde se pinta. Cambia la paleta, no el comportamiento. */
  tone?: keyof typeof TONES;
}

/**
 * Radios presentados como tarjetas.
 *
 * Se mantienen como <input type="radio"> reales bajo el estilo: asi funcionan
 * las flechas del teclado, el foco y los lectores de pantalla sin reimplementar
 * nada. La etiqueta ("Se la creamos" / "La trae el cliente") es lo importante:
 * la diferencia entre proveedores no es tecnica, es de quien es la cuenta.
 */
export function ProviderPicker({
  value,
  onChange,
  disabled,
  audience = "admin",
  tone = "panel",
}: ProviderPickerProps) {
  const t = TONES[tone];

  return (
    <fieldset disabled={disabled}>
      <legend className={cn("mb-2", t.legend)}>
        {audience === "signup" ? "Como quieres atender WhatsApp?" : "Bandeja de entrada"}
      </legend>

      <div className="grid gap-3 sm:grid-cols-2">
        {OPTIONS[audience].map(({ value: option, label, tag, description, icon: Icon }) => {
          const selected = value === option;
          return (
            <label
              key={option}
              className={cn(
                "relative flex cursor-pointer flex-col gap-1.5 border p-4 transition-colors duration-150",
                t.radius,
                "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[var(--ring)]",
                selected ? t.on : t.off,
              )}
            >
              <input
                type="radio"
                name="provider"
                value={option}
                checked={selected}
                onChange={() => onChange(option)}
                className="sr-only"
              />

              <div className="flex items-center gap-2">
                <Icon className={cn("size-4", selected ? t.iconOn : t.iconOff)} aria-hidden />
                <span className={t.title}>{label}</span>
              </div>

              <span
                className={cn(
                  "w-fit rounded-md px-1.5 py-0.5 text-xs font-medium",
                  selected ? t.tagOn : t.tagOff,
                )}
              >
                {tag}
              </span>

              <p className={t.body}>{description}</p>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
