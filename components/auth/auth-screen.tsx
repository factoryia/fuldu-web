import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ThemeToggle } from "@/components/shell/theme-toggle";

import { AuthBackdrop, BrandGlow } from "./auth-backdrop";
import { BrandMark } from "./brand-mark";

/**
 * Marco comun de las pantallas de acceso y del asistente inicial: fondo, halo,
 * card, isotipo, titulo y pie. Cada pantalla solo aporta su contenido, asi que
 * la composicion no puede divergir entre ellas.
 *
 * Las variables se declaran aqui y no en cada pagina:
 *
 *  - `--ring` pone el anillo de foco en coral para todo lo que haya dentro.
 *  - `--autofill-*` le dicen a la regla de globals.css con que color tapar el
 *    azul del autocompletado de Chrome sobre esta superficie.
 *  - El resto reapunta los tokens generales del panel a los de esta card. Sin
 *    esto, una primitiva de `components/ui` traida aqui (un Button, un Alert,
 *    el campo de copiar del webhook) se pintaria con el gris del panel sobre
 *    una superficie que no es la suya. Reasignar los tokens sale mucho mas
 *    barato que darle a cada primitiva un prop de tono, y funciona tambien con
 *    las que se escriban despues.
 */
const SURFACE = {
  "--ring": "var(--auth-brand)",
  "--autofill-bg": "var(--auth-card)",
  "--autofill-fg": "var(--auth-title)",

  "--background": "var(--auth-card)",
  "--card": "var(--auth-card)",
  "--foreground": "var(--auth-title)",
  "--muted-foreground": "var(--auth-subtle)",
  "--border": "var(--auth-line)",
  "--input": "var(--auth-line)",
} as CSSProperties;

interface AuthScreenProps {
  title: string;
  lead: ReactNode;
  children: ReactNode;
  /** Linea final centrada, normalmente el enlace a la otra pantalla. */
  footer?: ReactNode;
  /** Aviso por encima de la card (sesion caducada, correo enviado...). */
  notice?: ReactNode;
  /**
   * Ancho de la card. Sobrescribe el token para pantallas con mas campos; el
   * registro necesita sitio para dos columnas y el resto se queda en 560.
   */
  width?: string;
}

export function AuthScreen({ title, lead, children, footer, notice, width }: AuthScreenProps) {
  const surface = width ? ({ ...SURFACE, "--auth-card-w": width } as CSSProperties) : SURFACE;

  return (
    // overflow-x-clip y no overflow-hidden: el halo es mas ancho que la card y
    // hay que recortarlo, pero ocultar tambien el eje vertical dejaria el boton
    // fuera de alcance en ventanas bajas. `clip` no crea contenedor de scroll.
    <main
      style={surface}
      className="relative flex min-h-dvh items-center justify-center overflow-x-clip bg-auth-bg px-4 py-[var(--auth-page-py)] sm:px-6"
    >
      <AuthBackdrop />

      <div className="relative w-full max-w-[var(--auth-card-w)]">
        <BrandGlow />

        <div className="relative flex flex-col gap-6">
          {notice}

          <section className="relative rounded-[var(--auth-r-card)] bg-auth-card px-[var(--auth-card-px)] py-[var(--auth-card-py)] shadow-[var(--auth-card-shadow)]">
            {/*
              Fuera de la app no hay barra lateral donde poner el cambio de
              tema, y sin el, alguien con el sistema en oscuro no tenia forma
              de pedir el claro antes de entrar: el script del layout solo lee
              `localStorage`, y nadie lo escribia hasta llegar a la bandeja.

              Anclado a la card y no a la pagina: en movil la card ocupa todo
              el ancho, y contra la pagina el boton caia justo sobre su
              esquina redondeada.
            */}
            <ThemeToggle className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-[var(--auth-r-action)] text-auth-subtle transition-colors duration-150 hover:bg-auth-line/50 hover:text-auth-title" />

            <BrandMark />

            <div className="mt-5 space-y-1.5 text-center">
              <h1 className="text-[length:var(--auth-title-size)] font-semibold leading-tight tracking-[-0.02em] text-auth-title">
                {title}
              </h1>
              <p className="text-[length:var(--auth-lead-size)] leading-snug text-balance text-auth-subtle">
                {lead}
              </p>
            </div>

            <div className="mt-5">{children}</div>

            {footer && (
              <p className="mt-4 text-center text-[length:var(--auth-meta-size)] text-auth-subtle">
                {footer}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

/** Enlace del pie, con el peso que lo separa del texto que lo acompana. */
export function AuthFooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-auth-title underline-offset-4 hover:underline">
      {children}
    </Link>
  );
}
