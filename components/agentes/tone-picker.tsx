"use client";

import { TONOS_LISTA } from "./tonos";
import type { AgentTone } from "@/types";

/**
 * Selector de tono con ejemplo.
 *
 * Tarjetas y no un desplegable a proposito: el tono es la decision que mas
 * cambia como suena el agente ante los clientes, y leer un ejemplo real de
 * cada uno explica la diferencia mejor que las palabras "cercano" o "breve".
 *
 * Va sobre radios nativos: el formulario los envia solo y funciona con
 * teclado sin que haya que reimplementar nada.
 */
export function TonePicker({
  name = "tone",
  value,
  onChange,
}: {
  name?: string;
  value: AgentTone;
  onChange: (t: AgentTone) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">Tono</legend>
      <p className="mt-1 text-xs text-muted-foreground">
        Como suena tu agente cuando escribe a un cliente.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {TONOS_LISTA.map(({ value: v, label, icon: Icon, description, example }) => {
          const activo = v === value;
          return (
            <label
              key={v}
              className={`cursor-pointer rounded-xl border p-4 transition-colors ${
                activo
                  ? "border-primary bg-primary/5"
                  : "border-border hover:border-primary/40"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={v}
                checked={activo}
                onChange={() => onChange(v)}
                className="sr-only"
              />
              <div className="flex items-center gap-2">
                <Icon
                  className={`size-4 ${activo ? "text-primary" : "text-muted-foreground"}`}
                  aria-hidden
                />
                <span className="text-sm font-medium">{label}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{description}</p>
              <p className="mt-2 border-l-2 border-border pl-2.5 text-xs italic leading-relaxed text-muted-foreground">
                &ldquo;{example}&rdquo;
              </p>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
