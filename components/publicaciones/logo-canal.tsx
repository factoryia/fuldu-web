import Image from "next/image";

/**
 * De que red viene la publicacion.
 *
 * En la misma lista conviven Facebook e Instagram, y responder creyendo que
 * es la otra red es facil: el tono no es el mismo y el comentario queda
 * publico. El logo lo resuelve sin gastar una linea de texto.
 */
const LOGOS: Record<string, { src: string; alt: string }> = {
  // Son los nombres de InboxProviderType. Con META_INSTAGRAM/META_MESSENGER
  // -que no existen- no coincidia ninguno y siempre salia el cuadro gris, sin
  // fallar y sin decir por que.
  INSTAGRAM: { src: "/logos/channels/instagram.svg", alt: "Instagram" },
  FACEBOOK: { src: "/logos/channels/facebook.svg", alt: "Facebook" },
};

export function LogoCanal({
  provider,
  size = 32,
}: {
  provider: string;
  size?: number;
}) {
  const logo = LOGOS[provider];
  if (!logo) {
    return (
      <span
        className="shrink-0 rounded-lg bg-muted"
        style={{ width: size, height: size }}
        aria-hidden
      />
    );
  }

  return (
    <Image
      src={logo.src}
      alt={logo.alt}
      width={size}
      height={size}
      className="shrink-0 rounded-lg object-contain"
      style={{ width: size, height: size }}
    />
  );
}
