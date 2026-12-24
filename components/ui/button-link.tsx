import Link from "next/link";
import type { ComponentProps } from "react";
import type { VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { buttonVariants } from "./button-variants";

/**
 * Un enlace con aspecto de boton.
 *
 * Se mantiene como <a> y no como <button>: navega, y eso debe poder abrirse en
 * otra pestana con cmd+clic. Comparte las variantes visuales de Button.
 */
export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonVariants>) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
