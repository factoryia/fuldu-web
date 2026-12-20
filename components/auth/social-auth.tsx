import { cn } from "@/lib/utils";
import type { Proveedor } from "@/lib/oauth";
import { authSurface } from "./control";
import { AppleIcon, GoogleIcon } from "./provider-icons";

/**
 * Entrar con Google o con Apple, como en la app.
 *
 * Los dos botones se pintan siempre. Si faltan las credenciales, la ruta vuelve
 * al login con "Ese acceso todavia no esta disponible".
 */
const MARCAS: Record<Proveedor, { label: string; Icon: typeof AppleIcon }> = {
  apple: { label: "Apple", Icon: AppleIcon },
  google: { label: "Google", Icon: GoogleIcon },
};

/** Google primero, como en la app: el orden lo fija el diseno, no el entorno. */
const ORDEN: Proveedor[] = ["google", "apple"];

export function SocialAuth() {
  return (
    <div className="flex flex-col gap-3">
      {ORDEN.map((id) => {
        const { label, Icon } = MARCAS[id];
        return (
          // <a> y no <Link>: la navegacion sale de la aplicacion hacia el
          // proveedor, asi que no hay nada que precargar.
          <a
            key={id}
            href={`/api/auth/oauth/${id}`}
            className={cn(
              authSurface,
              "flex w-full items-center justify-center gap-2.5 transition-colors",
              "hover:border-auth-placeholder/60 hover:bg-auth-title/[0.03]",
            )}
          >
            <Icon className="size-5 text-auth-title" />
            <span className="text-[15px] font-semibold text-auth-title">Continuar con {label}</span>
          </a>
        );
      })}
    </div>
  );
}
