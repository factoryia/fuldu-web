import Link from "next/link";
import type { ReactNode } from "react";

import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

/**
 * Marco de los documentos legales.
 *
 * Ancho de lectura acotado y jerarquia sobria: son textos que alguien tiene
 * que poder leer de verdad, no letra pequena para cumplir el expediente.
 */
export function LegalPage({
  title,
  updated,
  intro,
  children,
}: {
  title: string;
  /** Fecha de la ultima revision, en texto. */
  updated: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-auth-bg">
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-5 py-16 sm:px-8 sm:py-20">
        <nav aria-label="Miga de pan" className="text-sm text-auth-subtle">
          <Link href="/" className="underline-offset-4 hover:text-auth-title hover:underline">
            Inicio
          </Link>
          <span className="px-2" aria-hidden>
            /
          </span>
          <span className="text-auth-title">{title}</span>
        </nav>

        <header className="mt-6 border-b border-auth-line pb-8">
          <h1 className="text-[clamp(1.9rem,5vw,2.5rem)] font-semibold leading-tight tracking-[-0.025em] text-auth-title">
            {title}
          </h1>
          <p className="mt-3 text-sm text-auth-subtle">Ultima actualizacion: {updated}</p>
          {intro && (
            <p className="mt-5 text-[16px] leading-relaxed text-auth-subtle">{intro}</p>
          )}
        </header>

        {/*
          Los estilos del documento se aplican por descendencia y no clase a
          clase: el contenido de estas paginas es prosa larga y etiquetar cada
          parrafo a mano se desincroniza a la primera edicion.
        */}
        <div
          className="mt-10 text-[15px] leading-relaxed text-auth-subtle
            [&_a]:text-auth-title [&_a]:underline [&_a]:underline-offset-4
            [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-[19px] [&_h2]:font-semibold [&_h2]:tracking-[-0.015em] [&_h2]:text-auth-title
            [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-[16px] [&_h3]:font-semibold [&_h3]:text-auth-title
            [&_li]:mt-1.5 [&_li]:pl-1
            [&_p]:mt-4
            [&_strong]:font-medium [&_strong]:text-auth-title
            [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5"
        >
          {children}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
