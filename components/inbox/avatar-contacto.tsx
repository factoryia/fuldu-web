"use client";

import { useState } from "react";


const TONOS = [209, 169, 259, 14, 335, 130];

/** Como la app y WhatsApp: una persona de color, no iniciales. */
function Silueta({ clave, size, className }: { clave: string; size: number; className?: string }) {
  const suma = [...clave].reduce((n, c) => n + (c.codePointAt(0) ?? 0), 0);
  return (
    <svg
      aria-hidden
      viewBox="0 0 40 40"
      width={size}
      height={size}
      style={{ backgroundColor: `hsl(${TONOS[suma % TONOS.length]} 33% 58%)` }}
      className={`shrink-0 overflow-hidden rounded-full ${className ?? ""}`}
    >
      <g fill="#fff" fillOpacity={0.92}>
        <circle cx="20" cy="17" r="7" />
        <path d="M7.6 36c0-7.2 5.5-10.6 12.4-10.6S32.4 28.800 32.400 36Z" />
      </g>
    </svg>
  );
}

/**
 * La cara de quien escribe, si la hay.
 *
 * Instagram y Messenger dan la foto de perfil; WhatsApp no, y el correo
 * tampoco. Por eso esto no reemplaza al {@link Avatar} de iniciales: se pone
 * encima cuando hay foto y desaparece en cuanto falla.
 *
 * <b>Y falla.</b> La direccion que da Meta es de un CDN firmado y caduca en
 * dias; el servidor la vuelve a pedir una vez al dia, pero entre medias puede
 * quedar vencida. Una foto rota se ve peor que ninguna, asi que al primer error
 * se vuelve a las iniciales sin que nadie lo note.
 */
export function AvatarContacto({
  name,
  photoUrl,
  size = 40,
  className,
}: {
  name: string;
  photoUrl?: string | null;
  size?: number;
  className?: string;
}) {
  const [rota, setRota] = useState(false);

  if (!photoUrl || rota) {
    return <Silueta clave={name} size={size} className={className} />;
  }

  return (
    // Con <img> y no con next/image a proposito: la direccion es de un CDN
    // firmado de Meta, caduca en dias y cambia sola. Optimizarla significaria
    // configurar el dominio y cachear una imagen que manana ya no existe.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={photoUrl}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setRota(true)}
      style={{ width: size, height: size }}
      className={`shrink-0 rounded-full object-cover shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--foreground)_10%,transparent)] ${className ?? ""}`}
    />
  );
}
