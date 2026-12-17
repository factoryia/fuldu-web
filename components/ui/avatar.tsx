import { User } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Avatar de un contacto.
 *
 * No hay fotos en el modelo, asi que esto es lo unico honesto: iniciales si
 * hay un nombre, y un icono si lo que tenemos es un telefono. Los pasteles
 * fijos se veian de juguete en oscuro y, peor, pintaban "57" o "+1" cuando
 * el hilo no tenia nombre.
 *
 * El tono se deriva del texto: la misma persona sale siempre del mismo color,
 * sin guardar nada. La luminosidad vive en `--avatar-*` para que el tema
 * claro y el oscuro compartan paleta.
 */
function hueDe(texto: string) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 360;
}

function esTelefonoOId(nombre: string) {
  const limpio = nombre.trim().replace(/[\s\-().]/g, "");
  if (!limpio) return true;
  return /^\+?\d+$/.test(limpio);
}

function iniciales(nombre: string) {
  const palabras = nombre
    .trim()
    .split(/\s+/)
    .map((p) => [...p].find((c) => /\p{L}/u.test(c)))
    .filter((c): c is string => Boolean(c));

  if (palabras.length === 0) return null;
  if (palabras.length === 1) {
    const letras = [...nombre.trim()].filter((c) => /\p{L}/u.test(c));
    return (letras[0] + (letras[1] ?? "")).toUpperCase();
  }
  return (palabras[0] + palabras[palabras.length - 1]).toUpperCase();
}

export function Avatar({
  name,
  size = 40,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const hue = hueDe(name.trim() || "?");
  const letras = esTelefonoOId(name) ? null : iniciales(name);
  const spot = (hue + 40) % 360;

  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.32),
        backgroundColor: `hsl(${hue} 28% var(--avatar-bg))`,
        color: `hsl(${hue} 42% var(--avatar-fg))`,
      }}
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-medium tracking-tight shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)]",
        className,
      )}
    >
      <span
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background: `radial-gradient(circle at 30% 24%, hsl(${spot} 50% var(--avatar-spot)) 0%, transparent 62%)`,
        }}
      />
      <span className="relative">
        {letras ?? <User style={{ width: size * 0.46, height: size * 0.46 }} strokeWidth={1.75} />}
      </span>
    </span>
  );
}
