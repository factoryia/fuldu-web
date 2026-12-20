import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import { ThemeToggle } from "@/components/shell/theme-toggle";

import { BrandMark } from "./brand-mark";

/**
 * Marco comun de las pantallas de acceso y del asistente inicial: fondo blanco,
 * mascotas, logo, titulo y pie. Cada pantalla solo aporta su contenido, asi que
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
   * registro necesita sitio para dos columnas y el resto se queda en 440.
   */
  width?: string;
}

export function AuthScreen({ title, lead, children, footer, notice, width }: AuthScreenProps) {
  const surface = width ? ({ ...SURFACE, "--auth-card-w": width } as CSSProperties) : SURFACE;

  return (
    // overflow-x-clip: las mascotas se asoman por los bordes sin dar scroll.
    <main
      style={surface}
      className="font-jakarta relative flex min-h-dvh items-center justify-center overflow-x-clip bg-auth-bg px-4 py-[var(--auth-page-py)] sm:px-6"
    >
      <Pandilla />

      <ThemeToggle className="absolute right-3 top-3 flex size-9 items-center justify-center rounded-full text-auth-subtle transition-colors duration-150 hover:bg-auth-line/50 hover:text-auth-title" />

      <div className="relative flex w-full max-w-[var(--auth-card-w)] flex-col gap-6">
        {notice}

        <section>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/duu.png" alt="" className="mx-auto mb-5 h-28 w-auto" />

          <BrandMark />

          <div className="mt-5 space-y-1.5 text-center">
            <h1 className="text-[length:var(--auth-title-size)] font-extrabold leading-tight tracking-[-0.03em] text-auth-title">
              {title}
            </h1>
            <p className="text-[length:var(--auth-lead-size)] leading-snug text-balance text-auth-subtle">
              {lead}
            </p>
          </div>

          <div className="mt-7">{children}</div>

          {footer && (
            <p className="mt-5 text-center text-[length:var(--auth-meta-size)] text-auth-subtle">
              {footer}
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

/** Las mascotas asomadas por los bordes, como en la entrada de la app. Solo si hay sitio. */
const PANDILLA = [
  ["azul", "left-[6%] top-[12%] w-36 -rotate-12"],
  ["violeta", "right-[18%] top-[7%] w-20 rotate-12"],
  ["ventas", "-right-6 top-[30%] w-48 -rotate-12"],
  ["verde", "-left-8 bottom-[18%] w-48 rotate-12"],
  ["soporte", "right-[6%] bottom-[10%] w-44 -rotate-12"],
] as const;

function Pandilla() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
      {PANDILLA.map(([nombre, sitio]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={nombre} src={`/marca/duu-${nombre}.png`} alt="" className={`absolute ${sitio}`} />
      ))}
    </div>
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
