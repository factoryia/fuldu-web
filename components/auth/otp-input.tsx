"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const LENGTH = 6;

/**
 * Codigo de un solo uso, una casilla por digito.
 *
 * Seis <input> reales en vez de uno solo maquetado: cada casilla es un destino
 * de foco de verdad, asi que el teclado se comporta como la gente espera.
 * Lo que hace falta cuidar a mano es todo lo demas:
 *
 *  - pegar el codigo completo lo reparte entre las seis (el `onPaste` va en el
 *    contenedor, porque el evento lo recibe la casilla enfocada);
 *  - escribir rapido tambien: las teclas que llegan antes de que el foco salte
 *    se reparten en vez de perderse, que es lo que pasaba con `maxLength=1`;
 *  - retroceso sobre una casilla vacia borra la anterior y salta a ella, que
 *    es lo que uno intenta cuando se equivoca;
 *  - las flechas mueven sin borrar.
 *
 * Visualmente van en dos grupos de tres, que es como se lee el codigo en el
 * telefono ("123 456") y como viene el placeholder de siempre.
 *
 * `autoComplete="one-time-code"` solo en la primera: es lo que hace que iOS
 * ofrezca el codigo del SMS encima del teclado.
 *
 * `onComplete` se dispara al llenar las seis, en el efecto posterior al
 * render: el hidden ya lleva el codigo entero, y el formulario puede enviarse
 * sin que viaje vacio.
 */
export function OtpInput({
  name = "code",
  disabled,
  invalid,
  onComplete,
}: {
  name?: string;
  disabled?: boolean;
  invalid?: boolean;
  onComplete?: (code: string) => void;
}) {
  const [digits, setDigits] = React.useState<string[]>(() => Array(LENGTH).fill(""));
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);
  const onCompleteRef = React.useRef(onComplete);
  const wasComplete = React.useRef(false);
  onCompleteRef.current = onComplete;

  React.useEffect(() => {
    const code = digits.join("");
    const complete = code.length === LENGTH;
    if (complete && !wasComplete.current) {
      onCompleteRef.current?.(code);
    }
    wasComplete.current = complete;
  }, [digits]);

  const focus = (index: number) => {
    refs.current[Math.min(Math.max(index, 0), LENGTH - 1)]?.focus();
  };

  /** Reparte `text` a partir de `from`, una casilla por digito. */
  const write = (from: number, text: string) => {
    const chars = text.replace(/\D/g, "").slice(0, LENGTH - from).split("");
    if (chars.length === 0) return;

    setDigits((prev) => prev.map((d, i) => chars[i - from] ?? d));
    focus(from + chars.length);
  };

  const type = (index: number, raw: string) => {
    let chars = raw.replace(/\D/g, "");

    // Al escribir sobre una casilla ocupada, el valor llega con el digito
    // viejo delante; ese sobra. Con la casilla vacia no hay nada que quitar y
    // lo que llega es una rafaga de teclas que se reparte tal cual.
    if (chars.length > 1 && chars[0] === digits[index]) chars = chars.slice(1);

    write(index, chars);
  };

  const back = (index: number) => {
    // Sobre una casilla con contenido, borra ahi. Sobre una vacia, borra la
    // anterior y va a ella: pulsar dos veces para deshacer un digito sobra.
    const target = digits[index] ? index : Math.max(index - 1, 0);
    setDigits((prev) => prev.map((d, i) => (i === target ? "" : d)));
    focus(target);
  };

  return (
    <div className="min-w-0">
      <div
        className="flex min-w-0 gap-2 sm:gap-3"
        onPaste={(e) => {
          e.preventDefault();
          write(0, e.clipboardData.getData("text"));
        }}
      >
        {[0, 1].map((grupo) => (
          <div key={grupo} className="grid min-w-0 flex-1 grid-cols-3 gap-2 sm:gap-2.5">
            {digits.slice(grupo * 3, grupo * 3 + 3).map((digit, offset) => {
              const i = grupo * 3 + offset;
              return (
                <input
                  key={i}
                  ref={(el) => {
                    refs.current[i] = el;
                  }}
                  value={digit}
                  disabled={disabled}
                  autoFocus={i === 0}
                  // size=1 anula el ancho por defecto de 20 caracteres del
                  // <input>: sin eso, las seis casillas rebosan la card.
                  size={1}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  aria-label={`Digito ${i + 1} de ${LENGTH}`}
                  aria-invalid={invalid || undefined}
                  onChange={(e) => type(i, e.target.value)}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace") {
                      e.preventDefault();
                      back(i);
                    } else if (e.key === "ArrowLeft") {
                      e.preventDefault();
                      focus(i - 1);
                    } else if (e.key === "ArrowRight") {
                      e.preventDefault();
                      focus(i + 1);
                    }
                  }}
                  className={cn(
                    "h-[var(--auth-control-h)] w-full min-w-0 rounded-[var(--auth-r-field)] border bg-auth-card",
                    "text-center text-xl font-medium text-auth-title tabular-nums caret-auth-brand",
                    "disabled:opacity-50",
                    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
                    invalid ? "border-destructive" : "border-auth-line",
                  )}
                />
              );
            })}
          </div>
        ))}
      </div>

      {/* Lo que viaja en el formulario es el codigo entero, no seis campos. */}
      <input type="hidden" name={name} value={digits.join("")} />
    </div>
  );
}
