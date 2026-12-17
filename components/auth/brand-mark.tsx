import { cn } from "@/lib/utils";

/**
 * El logo horizontal de fuldu (isotipo + palabra) que corona la card.
 *
 * Segun el manual de marca el logo solo va en gris carbon o en blanco: por eso
 * son dos PNG negros que se invierten en el tema oscuro, sin color propio.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="fuldu"
      className={cn("mx-auto flex h-[var(--auth-mark-size)] items-center justify-center gap-3", className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/isotipo.png" alt="" className="h-[72%] w-auto dark:invert" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/palabra.png" alt="" className="h-full w-auto dark:invert" />
    </div>
  );
}
