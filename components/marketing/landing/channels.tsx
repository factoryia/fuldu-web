import Image from "next/image";
import { BadgeCheck, KeyRound, ShieldCheck } from "lucide-react";

import { Encabezado } from "./encabezado";

const LOGOS = [
  ["whatsapp", "WhatsApp"],
  ["instagram", "Instagram"],
  ["messenger", "Messenger"],
  ["facebook", "Facebook"],
  ["gmail", "Gmail"],
  ["outlook", "Outlook"],
  ["google-calendar", "Google Calendar"],
  ["outlook-calendar", "Outlook Calendar"],
  ["google-drive", "Google Drive"],
  ["google-meet", "Google Meet"],
  ["woocommerce", "WooCommerce"],
] as const;

/** Con que se conecta, en una cinta que corre sola bajo el hero. */
export function LogosStrip() {
  return (
    <section id="canales" className="pb-8 pt-24 sm:pt-32" aria-labelledby="mz-logos">
      <p id="mz-logos" data-reveal className="text-center text-sm text-[var(--mz-subtle)]">
        Se conecta con lo que tu negocio ya usa
      </p>
      <div className="relative mt-8 overflow-hidden [mask-image:linear-gradient(to_right,transparent,#000_12%,#000_88%,transparent)]">
        <ul className="mz-marquee flex w-max items-center gap-12 py-2">
          {[...LOGOS, ...LOGOS].map(([logo, nombre], i) => (
            <li
              key={i}
              aria-hidden={i >= LOGOS.length}
              className="flex items-center gap-2.5 opacity-80 grayscale transition-[filter,opacity] duration-300 hover:opacity-100 hover:grayscale-0"
            >
              <Image src={`/logos/channels/${logo}.svg`} alt="" width={26} height={26} className="size-[26px]" />
              <span className="whitespace-nowrap text-[15px] font-semibold tracking-[-0.02em] text-[var(--mz-muted)]">{nombre}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Sobre que infraestructura corre el servicio y que se hace con los datos.
 *
 * No es relleno: es lo que cualquiera deberia poder comprobar antes de
 * conectar el WhatsApp de su empresa a un tercero, y lo que revisa Meta
 * cuando evalua la aplicacion. Se dice aqui, a la vista, y no solo en la
 * politica de privacidad.
 */
const COMPROMISOS = [
  {
    Icono: BadgeCheck,
    titulo: "API oficial de WhatsApp Business",
    texto:
      "mezzi es un proveedor de tecnología que trabaja sobre la WhatsApp Business Platform de Meta. No usamos aplicaciones no oficiales ni automatizaciones sobre WhatsApp Web, que están prohibidas y ponen en riesgo tu número.",
  },
  {
    Icono: KeyRound,
    titulo: "Tu cuenta sigue siendo tuya",
    texto:
      "La cuenta de WhatsApp Business y el número se registran a nombre de tu empresa, en tu propio portafolio comercial de Meta. mezzi actúa con el permiso que tú concedes y lo puedes retirar cuando quieras.",
  },
  {
    Icono: ShieldCheck,
    titulo: "Los datos se usan solo para prestar el servicio",
    texto:
      "Los mensajes, números y archivos se usan únicamente para mostrarte las conversaciones y que tu equipo responda. No los vendemos, no los cedemos a terceros y no los usamos para publicidad.",
  },
] as const;

export function Trust() {
  return (
    <section className="relative border-t border-[var(--mz-line)] bg-white py-32 sm:py-40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Encabezado
          etiqueta="Confianza"
          titulo="Tu número, tu cuenta y tus datos siguen siendo tuyos"
        />
        <div data-reveal-group className="mt-20 grid gap-5 md:grid-cols-3">
          {COMPROMISOS.map(({ Icono, titulo, texto }) => (
            <article
              key={titulo}
              className="mz-spotlight rounded-3xl border border-[var(--mz-line)] bg-[var(--mz-bg)] p-8"
            >
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-[var(--mz-coral-ink)] shadow-[var(--mz-shadow-sm)]">
                <Icono className="size-5" aria-hidden />
              </span>
              <h3 className="mt-6 text-lg font-semibold tracking-[-0.02em]">{titulo}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--mz-muted)]">{texto}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
