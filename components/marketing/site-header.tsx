import Link from "next/link";

import { BrandMark } from "@/components/auth/brand-mark";
import { ThemeToggle } from "@/components/shell/theme-toggle";

/**
 * Cabecera publica.
 *
 * Sin menu desplegable a proposito: son cuatro enlaces y caben en una fila.
 * Un burger para eso obligaria a marcar el componente como cliente y a enviar
 * JavaScript solo para esconder cuatro anclas. En movil se ocultan los enlaces
 * de seccion y queda lo unico accionable, que es entrar.
 */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-auth-line/70 bg-auth-bg/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="mezzi, ir al inicio">
          <BrandMark className="mx-0 size-8" />
          <span className="text-[17px] font-semibold tracking-[-0.02em] text-auth-title">mezzi</span>
        </Link>

        <nav aria-label="Secciones" className="hidden items-center gap-7 md:flex">
          {[
            ["#producto", "Producto"],
            ["#como-funciona", "Como funciona"],
            ["#canales", "Canales"],
            ["#empresa", "Empresa"],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="text-sm text-auth-subtle transition-colors duration-150 hover:text-auth-title"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle className="flex size-9 items-center justify-center rounded-[var(--auth-r-action)] text-auth-subtle transition-colors duration-150 hover:bg-auth-line/50 hover:text-auth-title" />
          <Link
            href="/login"
            className="hidden h-9 items-center rounded-[var(--auth-r-action)] px-3.5 text-sm font-medium text-auth-title transition-colors duration-150 hover:bg-auth-line/50 sm:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/registro"
            className="inline-flex h-9 items-center rounded-[var(--auth-r-action)] bg-[image:var(--auth-action-face)] px-4 text-sm font-medium text-auth-action-fg shadow-[var(--auth-action-shadow)] transition-opacity duration-150 hover:opacity-90"
          >
            Crear cuenta
          </Link>
        </div>
      </div>
    </header>
  );
}
