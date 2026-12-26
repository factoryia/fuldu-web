"use client";

import { BarChart3, Boxes, Bus, CalendarDays, ClipboardList, Briefcase, Gift, Globe, MapPin, Megaphone, PartyPopper, Route, ShoppingBag, Sparkles, Stethoscope, UtensilsCrossed } from "lucide-react";

import { esSoloPlataforma, PRODUCT_MODULES, seControlaAparte, type ProductModule } from "@/lib/modulos";
import { cn } from "@/lib/utils";

const ICONS = {
  PQRS: ClipboardList,
  VACANCIES: Briefcase,
  AGENDA: CalendarDays,
  CATALOG: ShoppingBag,
  RESERVATIONS: UtensilsCrossed,
  EVENTS: PartyPopper,
  CAMPAIGNS: Megaphone,
  BRANCHES: MapPin,
  SITES: Globe,
  SUPPLY: Boxes,
  PROFESIOGRAMAS: Stethoscope,
  AI_CUSTOMER_TYPES: Sparkles,
  DISPATCH: Route,
  KITS: Gift,
  PERSONAL_ASSISTANTS: Sparkles,
  ANALYTICS: BarChart3,
  FLEET: Bus,
} as const;

/**
 * Que pantallas extras quiere este negocio.
 *
 * El rubro sugiere; estas casillas deciden. Un restaurante llega con las tres
 * marcadas. Un desarrollador, con ninguna.
 */
export function ModulePicker({
  selected,
  onChange,
  disabled,
  incluirPlataforma = false,
}: {
  selected: readonly ProductModule[];
  onChange: (next: ProductModule[]) => void;
  disabled?: boolean;
  /** Ensena tambien los modulos que solo enciende la plataforma. Solo la ficha del superadmin. */
  incluirPlataforma?: boolean;
}) {
  const toggle = (id: ProductModule) => {
    onChange(
      selected.includes(id) ? selected.filter((m) => m !== id) : [...selected, id],
    );
  };

  return (
    <div className="space-y-2">
      {/*
        Los de plataforma que el negocio YA tiene se ensenan, pero sin casilla:
        estan encendidos y hay que poder verlos -si no, parece que falta algo o
        que se perdio-, y a la vez no los apaga el negocio desde aqui.

        El valor viaja en un input oculto: los formularios mandan las casillas,
        y un modulo que no se dibuja se perderia al guardar Ajustes.
      */}
      {!incluirPlataforma &&
        selected.filter(esSoloPlataforma).map((id) => {
          const ficha = PRODUCT_MODULES.find((m) => m.id === id);
          const Icon = ICONS[id];
          return (
            <div
              key={id}
              className="flex items-start gap-3 rounded-lg border border-border bg-accent/40 px-3 py-3"
            >
              <input type="hidden" name="modules" value={id} />
              <span
                aria-hidden
                className="mt-1 flex size-4 shrink-0 items-center justify-center rounded-[3px] bg-primary-solid text-[10px] font-bold text-primary-foreground"
              >
                ✓
              </span>
              <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  {ficha?.label ?? id}
                  <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    Lo activa fuldu
                  </span>
                </span>
                <span className="block text-xs text-muted-foreground">
                  {ficha?.description}
                </span>
              </span>
            </div>
          );
        })}
      {PRODUCT_MODULES.filter((m) => (incluirPlataforma || !esSoloPlataforma(m.id)) && !seControlaAparte(m.id)).map(({ id, label, description }) => {
        const checked = selected.includes(id);
        const Icon = ICONS[id];
        return (
          <label
            key={id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 transition-colors",
              checked
                ? "border-foreground/20 bg-accent"
                : "border-border hover:bg-accent/60",
              disabled && "cursor-not-allowed opacity-60",
            )}
          >
            <input
              type="checkbox"
              name="modules"
              value={id}
              checked={checked}
              disabled={disabled}
              onChange={() => toggle(id)}
              className="mt-1 size-4 shrink-0 accent-primary"
            />
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{description}</span>
            </span>
          </label>
        );
      })}
    </div>
  );
}
