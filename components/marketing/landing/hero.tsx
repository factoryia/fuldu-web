import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  CalendarDays,
  CheckCheck,
  CreditCard,
  Inbox,
  Megaphone,
  Search,
  Settings,
  ShoppingBag,
  Sparkles,
} from "lucide-react";

/**
 * Lo primero que se ve.
 *
 * Titular, subtitulo y dos botones, centrados y con aire. Debajo, la
 * aplicacion de verdad -o casi- con un chat en el que el agente contesta solo.
 * La ventana llega inclinada y se endereza al bajar (motion.tsx): es el gesto
 * de "esto es lo que vas a usar", no un adorno.
 */
export function Hero() {
  return (
    <section className="relative overflow-hidden pt-36 sm:pt-44">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute left-1/2 top-[-22rem] size-[70rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_138_92/0.22),rgb(239_81_85/0.10)_45%,transparent)]" />
        <div className="mz-dots absolute inset-0" />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="mx-auto max-w-5xl text-center">
          <a
            data-hero-in
            href="#asistente"
            className="group inline-flex items-center gap-2 rounded-full border border-[var(--mz-line)] bg-white py-1 pl-1 pr-3.5 text-[13px] text-[var(--mz-muted)] shadow-[var(--mz-shadow-sm)] transition-colors hover:border-[var(--mz-line-strong)]"
          >
            <span className="rounded-full bg-[var(--mz-text)] px-2 py-0.5 text-[11px] font-semibold text-white">
              Nuevo
            </span>
            <span className="sm:hidden">Asistente por WhatsApp</span>
            <span className="hidden sm:inline">Un asistente que te responde por WhatsApp</span>
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </a>

          <h1
            data-hero-in
            data-hero-title
            className="mt-8 text-[clamp(2.6rem,7.2vw,5.4rem)] font-semibold leading-[1] tracking-[-0.05em] text-balance"
          >
            Tus clientes escriben por todas partes.{" "}
            <br className="hidden md:block" />
            <span className="mz-gradient-text">mezzi responde en todas.</span>
          </h1>

          <p
            data-hero-in
            className="mx-auto mt-7 max-w-2xl text-[clamp(1.05rem,2vw,1.25rem)] leading-relaxed text-balance text-[var(--mz-muted)]"
          >
            WhatsApp, Instagram, Facebook y correo en una sola bandeja, con un agente de IA
            que conoce tu negocio y atiende, vende y agenda a cualquier hora.
          </p>

          <div data-hero-in className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/registro"
              className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--mz-text)] px-7 text-[15px] font-medium text-white shadow-[var(--mz-shadow-md)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98] sm:w-auto"
            >
              Empieza gratis
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <a
              href="#producto"
              className="inline-flex h-12 w-full items-center justify-center rounded-full border border-[var(--mz-line-strong)] bg-white px-7 text-[15px] font-medium shadow-[var(--mz-shadow-sm)] transition-colors duration-200 hover:bg-[var(--mz-soft)] sm:w-auto"
            >
              Ver cómo funciona
            </a>
          </div>

          <p data-hero-in className="mt-6 text-[13px] text-[var(--mz-subtle)]">
            API oficial de WhatsApp Business · Sin instalar nada · Tu número sigue siendo tuyo
          </p>
        </div>

        <div data-hero-in className="relative mx-auto mt-20 max-w-6xl [perspective:2000px] sm:mt-24">
          <Aplicacion />
        </div>
      </div>
    </section>
  );
}

const CHATS = [
  { logo: "whatsapp", nombre: "Carolina Ruiz", texto: "¿Tienen la chaqueta en talla M?", hora: "10:42", activo: true },
  { logo: "instagram", nombre: "@andres.fit", texto: "¿Hacen envíos a Medellín?", hora: "10:39", activo: false },
  { logo: "messenger", nombre: "Paola Méndez", texto: "Quiero una cita el viernes", hora: "10:31", activo: false },
  { logo: "gmail", nombre: "Colegio San José", texto: "Cotización de 40 uniformes", hora: "10:18", activo: false },
  { logo: "whatsapp", nombre: "Julián Torres", texto: "Gracias, ya me llegó", hora: "09:57", activo: false },
] as const;

const RIEL = [Inbox, Bot, Megaphone, ShoppingBag, CalendarDays, BarChart3, Settings];

/** La ventana de la aplicacion. Decorativa: se describe en una sola etiqueta. */
function Aplicacion() {
  return (
    <div
      data-hero-app
      role="img"
      aria-label="La bandeja de mezzi: cinco conversaciones de distintos canales y un chat abierto donde el agente de IA responde con el producto y el link de pago."
      className="relative origin-top overflow-hidden rounded-2xl border border-[var(--mz-line-strong)] bg-white shadow-[var(--mz-shadow-lg)]"
    >
      <div className="flex items-center gap-1.5 border-b border-[var(--mz-line)] bg-[var(--mz-soft)]/60 px-4 py-3" aria-hidden>
        <span className="size-3 rounded-full bg-[#ff5f57]" />
        <span className="size-3 rounded-full bg-[#febc2e]" />
        <span className="size-3 rounded-full bg-[#28c840]" />
        <span className="mx-auto hidden rounded-md bg-white px-24 py-1 text-xs text-[var(--mz-subtle)] shadow-[var(--mz-shadow-sm)] sm:block">
          www.mezzi.app/inbox
        </span>
      </div>

      <div className="grid h-[440px] grid-cols-[56px_minmax(0,1fr)] sm:h-[520px] md:grid-cols-[56px_300px_minmax(0,1fr)]" aria-hidden>
        <div className="flex flex-col items-center gap-2 border-r border-[var(--mz-line)] bg-[var(--mz-soft)]/50 py-4">
          <span className="mb-2 flex size-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--mz-peach),var(--mz-coral))] text-white">
            <Sparkles className="size-4" />
          </span>
          {RIEL.map((Icono, i) => (
            <span
              key={i}
              className={
                i === 0
                  ? "flex size-9 items-center justify-center rounded-xl bg-white text-[var(--mz-text)] shadow-[var(--mz-shadow-sm)]"
                  : "flex size-9 items-center justify-center rounded-xl text-[var(--mz-subtle)]"
              }
            >
              <Icono className="size-[18px]" />
            </span>
          ))}
        </div>

        <div className="hidden flex-col border-r border-[var(--mz-line)] md:flex">
          <div className="p-3">
            <div className="flex items-center gap-2 rounded-lg border border-[var(--mz-line)] px-3 py-2 text-[13px] text-[var(--mz-subtle)]">
              <Search className="size-3.5" />
              Buscar por nombre o mensaje
            </div>
          </div>
          <ul className="flex-1 space-y-0.5 px-2">
            {CHATS.map((c) => (
              <li
                key={c.nombre}
                className={
                  c.activo
                    ? "flex items-center gap-3 rounded-xl bg-[rgb(239_81_85/0.07)] px-2.5 py-2.5"
                    : "flex items-center gap-3 rounded-xl px-2.5 py-2.5"
                }
              >
                <span className="relative flex size-9 shrink-0 items-center justify-center rounded-full bg-[var(--mz-soft)] text-[13px] font-semibold">
                  {c.nombre.replace("@", "").charAt(0).toUpperCase()}
                  <Image
                    src={`/logos/channels/${c.logo}.svg`}
                    alt=""
                    width={16}
                    height={16}
                    className="absolute -bottom-0.5 -right-0.5 size-4 rounded-full bg-white p-px"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13px] font-semibold">{c.nombre}</span>
                    <span className="text-[11px] tabular-nums text-[var(--mz-subtle)]">{c.hora}</span>
                  </span>
                  <span className="block truncate text-[12px] text-[var(--mz-muted)]">{c.texto}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col bg-[var(--mz-bg)]">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--mz-line)] bg-white px-5 py-3">
            <span className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-[var(--mz-soft)] text-xs font-semibold">C</span>
              <span>
                <span className="block text-sm font-semibold">Carolina Ruiz</span>
                <span className="flex items-center gap-1 text-[11px] text-[var(--mz-subtle)]">
                  <Image src="/logos/channels/whatsapp.svg" alt="" width={12} height={12} className="size-3" />
                  WhatsApp
                </span>
              </span>
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-[rgb(239_81_85/0.08)] px-2.5 py-1 text-[11px] font-semibold text-[var(--mz-coral-ink)]">
              <Bot className="size-3.5" />
              <span className="hidden sm:inline">Agente IA atendiendo</span>
              <span className="sm:hidden">IA</span>
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden p-5">
            <div data-demo="1" className="max-w-[78%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-[14px] shadow-[var(--mz-shadow-sm)]">
              Hola, ¿tienen la chaqueta negra en talla M?
            </div>

            <div data-demo="typing" className="mz-typing hidden w-16 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white py-3 shadow-[var(--mz-shadow-sm)]">
              <span className="size-1.5 rounded-full bg-[var(--mz-subtle)]" />
              <span className="size-1.5 rounded-full bg-[var(--mz-subtle)]" />
              <span className="size-1.5 rounded-full bg-[var(--mz-subtle)]" />
            </div>

            <div data-demo="2" className="ml-auto max-w-[80%] rounded-2xl rounded-br-md bg-[var(--mz-text)] px-4 py-3 text-[14px] leading-relaxed text-white">
              <span className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-[var(--mz-peach)]">
                <Bot className="size-3.5" /> Agente IA
                <CheckCheck className="ml-auto size-3.5 text-sky-300" />
              </span>
              ¡Claro! La tenemos en negro, talla M, a $189.000.
              <span className="mt-3 flex gap-3 rounded-xl bg-white/10 p-2.5">
                <span className="size-12 shrink-0 rounded-lg bg-[linear-gradient(135deg,#3a3a42,#1c1c22)]" />
                <span>
                  <span className="block text-[13px] font-semibold">Chaqueta Urban</span>
                  <span className="block text-[12px] text-white/60">Negro · S M L</span>
                  <span className="block text-[13px] font-semibold text-[var(--mz-peach)]">$189.000</span>
                </span>
              </span>
            </div>

            <div data-demo="3" className="ml-auto flex items-center gap-2 rounded-full border border-[var(--mz-line)] bg-white px-3 py-1.5 text-[12px] font-medium shadow-[var(--mz-shadow-sm)]">
              <CreditCard className="size-3.5 text-[var(--mz-coral-ink)]" />
              Link de pago enviado · respondido en 4 s
            </div>
          </div>

          <div className="border-t border-[var(--mz-line)] bg-white p-3">
            <div className="rounded-xl border border-[var(--mz-line)] px-4 py-2.5 text-[13px] text-[var(--mz-subtle)]">
              Escribe un mensaje… o deja que el agente conteste
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
