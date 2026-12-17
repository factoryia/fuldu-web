"use client";

import { useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

export interface OpcionConBusqueda {
  value: string;
  label: string;
}

const sinTildes = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Pedazos de palabras en cualquier orden: "cent may" encuentra "AL CARBON ASADOS CENTRO MAYOR". */
export function coincideOpcion(label: string, q: string): boolean {
  const n = sinTildes(label);
  return sinTildes(q).split(/\s+/).filter(Boolean).every((w) => n.includes(w));
}

/**
 * Un desplegable en el que tambien se escribe para buscar. Con un select
 * normal no se podia: todas las sedes empiezan por "AL CARBON ASADOS" y habia
 * que recorrer la lista entera (QA Al Carbon, 10 nov 2026).
 */
export function SelectConBusqueda({
  value,
  opciones,
  onChange,
  className,
  disabled,
  placeholder = "Escribe para buscar",
  "aria-label": ariaLabel,
}: {
  value: string;
  opciones: OpcionConBusqueda[];
  onChange: (value: string) => void;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  "aria-label": string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [activo, setActivo] = useState(0);

  const elegida = opciones.find((o) => o.value === value);
  const visibles = useMemo(
    () => (texto.trim() ? opciones.filter((o) => coincideOpcion(o.label, texto)) : opciones),
    [opciones, texto],
  );

  function abrir() {
    if (disabled) return;
    setTexto("");
    setActivo(Math.max(0, opciones.findIndex((o) => o.value === value)));
    setAbierto(true);
  }

  function elegir(o: OpcionConBusqueda) {
    setAbierto(false);
    setTexto("");
    input.current?.blur();
    if (o.value !== value) onChange(o.value);
  }

  return (
    <div className={cn("relative", className)}>
      <input
        ref={input}
        role="combobox"
        aria-label={ariaLabel}
        aria-expanded={abierto}
        aria-controls={`${id}-lista`}
        aria-autocomplete="list"
        aria-activedescendant={abierto && visibles[activo] ? `${id}-${activo}` : undefined}
        className="admin-control h-10 w-full pr-8"
        disabled={disabled}
        placeholder={abierto ? placeholder : undefined}
        value={abierto ? texto : (elegida?.label ?? "")}
        onFocus={abrir}
        onClick={() => !abierto && abrir()}
        onBlur={() => setAbierto(false)}
        onChange={(e) => {
          setTexto(e.target.value);
          setActivo(0);
          setAbierto(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!abierto) abrir();
            else setActivo((a) => Math.min(visibles.length - 1, a + 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActivo((a) => Math.max(0, a - 1));
          } else if (e.key === "Enter" && abierto) {
            e.preventDefault();
            const o = visibles[activo];
            if (o) elegir(o);
          } else if (e.key === "Escape") {
            setAbierto(false);
            setTexto("");
          }
        }}
      />
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      {abierto && (
        <ul
          id={`${id}-lista`}
          role="listbox"
          aria-label={ariaLabel}
          className="absolute z-30 mt-1 max-h-72 w-full min-w-[16rem] overflow-y-auto rounded-lg border border-border bg-popover py-1 text-sm shadow-lg"
        >
          {visibles.length === 0 ? (
            <li className="px-3 py-2 text-muted-foreground">Ninguna con ese nombre.</li>
          ) : (
            visibles.map((o, n) => (
              <li
                key={o.value}
                id={`${id}-${n}`}
                role="option"
                aria-selected={o.value === value}
                // mousedown y no click: el click llegaria despues del blur, con la lista ya cerrada.
                onMouseDown={(e) => {
                  e.preventDefault();
                  elegir(o);
                }}
                onMouseEnter={() => setActivo(n)}
                className={cn(
                  "cursor-pointer px-3 py-2",
                  n === activo && "bg-muted",
                  o.value === value && "font-medium",
                )}
              >
                {o.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
