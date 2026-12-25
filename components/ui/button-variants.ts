import { cva } from "class-variance-authority";

/**
 * El aspecto de un boton, para Button y para ButtonLink.
 *
 * Una sola definicion a proposito: con una copia en cada archivo, cambiar el
 * color de uno dejaba al otro con el anterior y la misma accion se veia de dos
 * formas segun navegara o no.
 *
 * El relleno es `primary-solid`, no `primary`: es el acento del negocio
 * oscurecido lo justo para que el texto se lea (ver lib/apariencia.ts).
 */
export const buttonVariants = cva(
  "inline-flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-solid disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary-solid text-primary-foreground hover:bg-primary-solid/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-border bg-background hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        destructive: "bg-destructive-solid text-white hover:bg-destructive-solid/90",
      },
      size: {
        // 44px de alto en 'lg': objetivo tactil comodo en movil.
        sm: "h-8 px-3 text-xs",
        md: "h-9 px-4",
        lg: "h-11 px-6",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);
