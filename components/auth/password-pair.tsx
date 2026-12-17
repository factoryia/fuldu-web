"use client";

import * as React from "react";

import { cn } from "@/lib/utils";
import { AuthField } from "./auth-field";
import { PasswordInput } from "./password-input";

/** Longitud minima. La misma que valida el servidor y que exige el backend. */
const MINIMO = 10;

/**
 * Fuerza en tres escalones.
 *
 * Deliberadamente simple y explicable: cuenta longitud y variedad, nada de
 * diccionarios ni entropia estimada. Una barra que sube por motivos que nadie
 * entiende no ayuda a elegir mejor contrasena; esta responde a "hazla mas
 * larga" y "mezcla mayusculas, digitos y simbolos", que es lo accionable.
 *
 * Es orientacion, no una puerta: lo unico que bloquea el envio es el minimo.
 */
function medir(valor: string) {
  if (!valor) return { nivel: 0, texto: "" };
  if (valor.length < MINIMO) return { nivel: 0, texto: "Muy corta" };

  let puntos = 0;
  if (valor.length >= 14) puntos++;
  if (/[a-z]/.test(valor) && /[A-Z]/.test(valor)) puntos++;
  if (/\d/.test(valor)) puntos++;
  if (/[^A-Za-z0-9]/.test(valor)) puntos++;

  if (puntos <= 1) return { nivel: 1, texto: "Debil" };
  if (puntos <= 2) return { nivel: 2, texto: "Media" };
  return { nivel: 3, texto: "Fuerte" };
}

const COLOR = ["bg-auth-line", "bg-destructive", "bg-[var(--warning)]", "bg-[var(--success)]"];
const TEXTO = ["text-auth-subtle", "text-destructive", "text-[var(--warning)]", "text-[var(--success)]"];

/**
 * Tres segmentos de 3 px bajo el campo. Ocupa nueve pixeles contando el hueco:
 * menos que la linea de ayuda "Minimo 10 caracteres." que sustituye, y ese
 * minimo no se pierde porque pasa a la etiqueta.
 */
function Medidor({ nivel }: { nivel: number }) {
  return (
    <div className="mt-1.5 flex gap-1" aria-hidden>
      {[1, 2, 3].map((segmento) => (
        <span
          key={segmento}
          className={cn(
            "h-[3px] flex-1 rounded-full transition-colors",
            segmento <= nivel ? COLOR[nivel] : "bg-auth-line",
          )}
        />
      ))}
    </div>
  );
}

interface PasswordPairProps {
  /** Nombres de los dos campos en el formulario. */
  names: { password: string; confirm: string };
  labels?: { password: string; confirm: string };
  errors?: { password?: string; confirm?: string };
  /** En una sola columna cuando la card es estrecha. */
  columns?: boolean;
  disabled?: boolean;
}

/**
 * Contrasena nueva y su repeticion, con estado en vivo.
 *
 * Van juntas en un componente porque el mensaje de "coinciden" depende de las
 * dos: separarlas obligaria a subir el estado a cada formulario que las use.
 * Hoy las usan el registro y el cambio de contrasena.
 *
 * El servidor vuelve a comprobar las dos cosas. Esto es comodidad, no
 * seguridad: el navegador no decide si una contrasena vale.
 */
export function PasswordPair({
  names,
  labels = { password: "Contrasena", confirm: "Repite la contrasena" },
  errors,
  columns = true,
  disabled,
}: PasswordPairProps) {
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");

  const fuerza = medir(password);
  // Solo se opina cuando hay algo que comparar: un aviso de "no coinciden"
  // sobre un campo vacio es ruido, no ayuda.
  const coincide = confirm.length > 0 ? password === confirm : null;

  return (
    <div className={cn("grid gap-4", columns && "sm:grid-cols-2")}>
      <AuthField
        label={labels.password}
        htmlFor={names.password}
        error={errors?.password}
        action={
          fuerza.texto ? (
            <span className={cn("text-xs font-medium", TEXTO[fuerza.nivel])}>{fuerza.texto}</span>
          ) : (
            <span className="text-xs text-auth-subtle">Minimo {MINIMO}</span>
          )
        }
        below={<Medidor nivel={fuerza.nivel} />}
      >
        <PasswordInput
          name={names.password}
          autoComplete="new-password"
          placeholder="Crea tu contrasena..."
          minLength={MINIMO}
          disabled={disabled}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </AuthField>

      <AuthField
        label={labels.confirm}
        htmlFor={names.confirm}
        error={errors?.confirm}
        action={
          coincide === null ? null : (
            <span
              className={cn(
                "text-xs font-medium",
                coincide ? "text-[var(--success)]" : "text-destructive",
              )}
            >
              {coincide ? "Coinciden" : "No coinciden"}
            </span>
          )
        }
      >
        <PasswordInput
          name={names.confirm}
          autoComplete="new-password"
          placeholder="Escribela otra vez..."
          minLength={MINIMO}
          disabled={disabled}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
        />
      </AuthField>
    </div>
  );
}
