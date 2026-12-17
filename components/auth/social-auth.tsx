import { cn } from "@/lib/utils";
import { proveedoresActivos, type Proveedor } from "@/lib/oauth";
import { AuthDivider } from "./auth-divider";
import { authSurface } from "./control";
import { AppleIcon, GoogleIcon } from "./provider-icons";

/**
 * Entrar con Google o con Apple.
 *
 * <h3>X ya no esta</h3>
 *
 * Y no es que falte por hacer: X no ofrece OpenID Connect ni promete un correo
 * verificado, asi que no puede decir de forma fiable QUIEN esta entrando. Un
 * boton de acceso que no puede cumplir eso es peor que no tenerlo.
 *
 * <h3>Solo se pintan los que estan configurados</h3>
 *
 * Sin client id, el boton lleva a un callejon: el dialogo del proveedor
 * contesta "invalid_client" y quien lo pulso no tiene forma de saber que el
 * fallo no es suyo. Mejor que no aparezca.
 */
const MARCAS: Record<Proveedor, { label: string; Icon: typeof AppleIcon }> = {
  apple: { label: "Apple", Icon: AppleIcon },
  google: { label: "Google", Icon: GoogleIcon },
};

/** Apple primero, como estaba: el orden lo fija el diseno, no el entorno. */
const ORDEN: Proveedor[] = ["apple", "google"];

export function SocialAuth() {
  const activos = ORDEN.filter((p) => proveedoresActivos().includes(p));

  if (activos.length === 0) {
    // Sin ninguno configurado, al cliente no se le enseña nada: la pantalla es
    // la de siempre, con su formulario y sin separadores colgando.
    //
    // Pero a quien esta montando esto si hay que decirselo. Esconderlos sin
    // mas hizo que la pantalla pasara de tener tres botones a no tener
    // ninguno, y desde fuera eso no se ve como "faltan credenciales" sino
    // como "los quitaron". El aviso solo existe fuera de produccion, asi que
    // no hay forma de que se le escape a un cliente.
    if (process.env.NODE_ENV === "production") return null;

    return (
      <div className="mb-4 rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
        Entrar con Google y con Apple esta listo, pero los botones no se pintan
        porque faltan las credenciales. Define{" "}
        <code className="font-mono">LOGIN_GOOGLE_CLIENT_ID</code> o{" "}
        <code className="font-mono">LOGIN_APPLE_CLIENT_ID</code> y aparecen solos.
        (Este aviso no sale en produccion.)
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 sm:gap-4">
        {activos.map((id) => {
          const { label, Icon } = MARCAS[id];
          return (
            // <a> y no <Link>: la navegacion sale de la aplicacion hacia el
            // proveedor, asi que no hay nada que precargar ni transicion de
            // cliente.
            <a
              key={id}
              href={`/api/auth/oauth/${id}`}
              aria-label={`Continuar con ${label}`}
              className={cn(
                authSurface,
                "flex flex-1 items-center justify-center gap-2 transition-colors",
                "hover:border-auth-placeholder/60 hover:bg-auth-title/[0.03]",
              )}
            >
              <Icon className="size-5 text-auth-title sm:size-[22px]" />
              <span className="text-sm font-medium text-auth-title">{label}</span>
            </a>
          );
        })}
      </div>
      <AuthDivider>o</AuthDivider>
    </div>
  );
}
