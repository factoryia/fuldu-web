import { cn } from "@/lib/utils";
import type { ChannelOption } from "@/lib/channels";

/**
 * El logo de cada opcion. Un icono va en un cuadrado; el wordmark de YCloud
 * (101x27) se deja a su proporcion. Recortarlo a 20px era lo que lo hacia
 * ilegible y daba la impresion de que no se usaba el PNG.
 */
export function ChannelLogo({
  option,
  className,
}: {
  option: Pick<ChannelOption, "label" | "logo" | "logoKind">;
  className?: string;
}) {
  if (option.logoKind === "wordmark") {
    return (
      <img
        src={option.logo}
        alt={option.label}
        className={cn("h-6 w-auto max-w-29 object-contain object-left", className)}
      />
    );
  }

  return (
    <img
      src={option.logo}
      alt=""
      width={20}
      height={20}
      className={cn("size-5 rounded-md object-contain", className)}
    />
  );
}
