import { MessagesSquare } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Marca del negocio en el chrome: logo si lo hay, si no el icono de la plataforma.
 *
 * El logo se sube en Perfil. Aqui solo se pinta: si ya esta, no hay razon para
 * seguir mostrando el globo de mensajes.
 */
export function BrandMark({
  logoUrl,
  name,
  size = "sm",
  showName = true,
  className,
}: {
  logoUrl?: string | null;
  name?: string;
  size?: "sm" | "md";
  showName?: boolean;
  className?: string;
}) {
  const box = size === "md" ? "size-9 rounded-xl" : "size-7 rounded-lg";
  const icon = size === "md" ? "size-[18px]" : "size-4";

  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {logoUrl ? (
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden border border-border bg-background",
            box,
          )}
        >
          {/* URL firmada que caduca: next/image no aporta aqui. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl} alt="" className="brand-mark-logo size-full object-contain p-px" />
        </div>
      ) : (
        <div
          className={cn(
            "flex shrink-0 items-center justify-center bg-primary text-primary-foreground",
            box,
          )}
        >
          <MessagesSquare className={icon} aria-hidden />
        </div>
      )}
      {showName && (
        <span className="truncate text-sm font-semibold tracking-tight">
          {name ?? "Omnichannel"}
        </span>
      )}
    </div>
  );
}
