import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * Marker de conversacion (estilo shadcn): notas de sistema, progreso y
 * separadores etiquetados dentro de un hilo de chat.
 */
export const markerVariants = cva("flex w-full items-center gap-2 text-sm text-muted-foreground", {
  variants: {
    variant: {
      default: "",
      border: "border-b border-border pb-3",
      separator:
        "gap-3 text-center before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Marker({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof markerVariants>) {
  return <div data-slot="marker" className={cn(markerVariants({ variant }), className)} {...props} />;
}

export function MarkerIcon({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="marker-icon"
      aria-hidden
      className={cn("inline-flex size-4 shrink-0 items-center justify-center [&_svg]:size-3.5", className)}
      {...props}
    />
  );
}

export function MarkerContent({ className, ...props }: React.ComponentProps<"span">) {
  return <span data-slot="marker-content" className={cn("min-w-0", className)} {...props} />;
}
