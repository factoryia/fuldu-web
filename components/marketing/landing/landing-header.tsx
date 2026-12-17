"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

import { BrandMark } from "@/components/auth/brand-mark";
import { cn } from "@/lib/utils";

const SECCIONES = [
  ["#producto", "Producto"],
  ["#funciones", "Funciones"],
  ["#asistente", "Asistente"],
  ["#preguntas", "Preguntas"],
] as const;

/**
 * Cabecera de la portada: una pildora flotante.
 *
 * Arriba del todo va ancha y sin sombra, como parte del hero; al bajar se
 * estrecha y gana fondo y sombra para separarse del contenido que pasa por
 * debajo. En movil los enlaces van en un panel que se despliega.
 */
export function LandingHeader() {
  const [bajado, setBajado] = useState(false);
  const [abierto, setAbierto] = useState(false);

  useEffect(() => {
    const revisar = () => setBajado(window.scrollY > 24);
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => window.removeEventListener("scroll", revisar);
  }, []);

  // Con el panel abierto, Escape lo cierra.
  useEffect(() => {
    if (!abierto) return;
    const cerrar = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [abierto]);

  return (
    <header data-hero-in className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={cn(
          "mx-auto flex items-center justify-between gap-4 rounded-full border transition-all duration-500 ease-[var(--mz-ease)]",
          bajado
            ? "h-14 max-w-4xl border-[var(--mz-line)] bg-white/80 pl-4 pr-2 shadow-[var(--mz-shadow-md)] backdrop-blur-xl"
            : "h-16 max-w-6xl border-transparent bg-transparent pl-3 pr-1",
        )}
      >
        <Link href="/" className="flex items-center gap-2.5" aria-label="mezzi, ir al inicio">
          <BrandMark className="mx-0 size-8" />
          <span className="text-[17px] font-semibold tracking-[-0.03em]">mezzi</span>
        </Link>

        <nav aria-label="Secciones" className="hidden items-center gap-1 md:flex">
          {SECCIONES.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-full px-3.5 py-2 text-sm text-[var(--mz-muted)] transition-colors duration-200 hover:bg-[var(--mz-soft)] hover:text-[var(--mz-text)]"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            href="/login"
            className="hidden h-10 items-center rounded-full px-4 text-sm font-medium transition-colors duration-200 hover:bg-[var(--mz-soft)] sm:inline-flex"
          >
            Entrar
          </Link>
          <Link
            href="/registro"
            className="group hidden h-10 items-center gap-1.5 rounded-full bg-[var(--mz-text)] px-4 text-sm font-medium text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] sm:inline-flex"
          >
            Empieza gratis
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => setAbierto((v) => !v)}
            aria-expanded={abierto}
            aria-controls="mz-menu"
            aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
            className="flex size-11 items-center justify-center rounded-full transition-colors hover:bg-[var(--mz-soft)] md:hidden"
          >
            {abierto ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
        </div>
      </div>

      {abierto && (
        <div
          id="mz-menu"
          className="mx-auto mt-2 max-w-4xl rounded-3xl border border-[var(--mz-line)] bg-white p-3 shadow-[var(--mz-shadow-lg)] md:hidden"
        >
          <nav aria-label="Secciones" className="flex flex-col">
            {SECCIONES.map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setAbierto(false)}
                className="rounded-2xl px-4 py-3 text-[15px] font-medium hover:bg-[var(--mz-soft)]"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[var(--mz-line)] pt-3">
            <Link href="/login" className="flex h-11 items-center justify-center rounded-full border border-[var(--mz-line-strong)] text-sm font-medium">
              Entrar
            </Link>
            <Link href="/registro" className="flex h-11 items-center justify-center rounded-full bg-[var(--mz-text)] text-sm font-medium text-white">
              Empieza gratis
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
