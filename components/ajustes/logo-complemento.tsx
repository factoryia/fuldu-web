/**
 * El icono de un complemento, como ficha de app.
 *
 * Los SVG de marca no son cuadrados: si se pintan en un `size-10` se
 * aplastan. Aqui viven en un recuadro fijo, con `object-contain` y un
 * poco de aire, que es como se leen en un catalogo.
 */
export function LogoComplemento({
  src,
  alt = "",
  size = 40,
}: {
  src: string;
  alt?: string;
  size?: number;
}) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-card ring-1 ring-border"
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        className="object-contain"
        style={{ width: size * 0.72, height: size * 0.72 }}
      />
    </span>
  );
}
