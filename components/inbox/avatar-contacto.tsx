"use client";

import { useState } from "react";

import { Avatar } from "@/components/ui/avatar";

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
    return <Avatar name={name} size={size} className={className} />;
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
