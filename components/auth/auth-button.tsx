import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

/**
 * Boton principal de las pantallas de acceso.
 *
 * No reutiliza `components/ui/button` porque su fondo es un degradado vertical
 * y `bg-primary` (una utilidad) ganaria a cualquier clase de componente que
 * intentara sustituirlo. Aqui el degradado viene de un token, que en oscuro se
 * invierte: grafito sobre card blanca, blanco sobre card oscura.
 */
export function AuthButton({
  loading = false,
  loadingLabel,
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  /** Que decir mientras se envia. Sin esto el boton mentiria sobre su estado. */
  loadingLabel?: string;
}) {
  return (
    <button
      type="submit"
      disabled={loading || props.disabled}
      {...props}
      className={cn(
        "flex h-[var(--auth-action-h)] w-full items-center justify-center gap-2 rounded-[var(--auth-r-action)]",
        "bg-auth-action bg-[image:var(--auth-action-face)] text-[15px] font-medium text-auth-action-fg",
        "shadow-[var(--auth-action-shadow)] transition-[filter,opacity] duration-150",
        "hover:brightness-125 disabled:pointer-events-none disabled:opacity-60 dark:hover:brightness-95",
        className,
      )}
    >
      {loading && <Loader2 className="size-5 animate-spin" aria-hidden />}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}
