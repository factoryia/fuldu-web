import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * La ultima llamada a la accion, y quien presta el servicio.
 *
 * Una tarjeta oscura en medio de la pagina clara: es el unico sitio donde se
 * rompe el tono, y por eso se nota. Los datos de la empresa van debajo; son lo
 * que separa una plataforma con alguien detras de una pagina anonima.
 */
export function FinalCta() {
  return (
    <section className="relative px-3 pb-24 sm:px-5 sm:pb-32">
      <div
        data-cta
        className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-[#141312] px-6 py-24 text-center text-white sm:px-12 sm:py-32"
      >
        <div
          data-cta-glow
          className="pointer-events-none absolute left-1/2 top-full size-[56rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(239_81_85/0.55),rgb(255_138_92/0.18)_50%,transparent)]"
          aria-hidden
        />
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_60%_60%_at_50%_40%,#000,transparent)]"
          aria-hidden
        />

        <div className="relative mx-auto max-w-3xl">
          <h2
            data-reveal
            className="text-[clamp(2.2rem,5.6vw,4.2rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-balance"
          >
            Deja que tu negocio atienda solo esta misma semana
          </h2>
          <p data-reveal className="mx-auto mt-6 max-w-xl text-[17px] leading-relaxed text-white/70">
            Crea la cuenta, conecta tu WhatsApp y enséñale a tu agente cómo trabajas. Si prefieres,
            lo configuramos contigo.
          </p>

          <div data-reveal className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/registro"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 text-[15px] font-medium text-[#141312] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] sm:w-auto"
            >
              Empieza gratis
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a
              href="mailto:hola@fuldu.com"
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-white/20 px-7 text-[15px] font-medium transition-colors duration-200 hover:bg-white/10 sm:w-auto"
            >
              Hablar con nosotros
            </a>
          </div>
        </div>
      </div>

      <p className="mx-auto mt-10 max-w-2xl px-5 text-center text-[13px] leading-relaxed text-[var(--mz-subtle)]">
        fuldu es desarrollado y operado por{" "}
        <strong className="font-medium text-[var(--mz-muted)]">Factory AI S.A.S.</strong>, empresa de
        desarrollo de software con sede en Villavicencio, Meta, Colombia. Construimos e integramos
        soluciones de atención al cliente y automatización para pequeñas y medianas empresas.
      </p>
    </section>
  );
}
