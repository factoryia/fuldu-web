import Image from "next/image";
import {
  AudioLines,
  BarChart3,
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  FileText,
  KeyRound,
  Lock,
  Megaphone,
  ScrollText,
  ShieldCheck,
  ShoppingBag,
  Users,
} from "lucide-react";

import { Encabezado } from "./encabezado";

/**
 * Todo lo que hace mezzi, en una fila que se recorre de lado.
 *
 * En escritorio la seccion se queda fija y el scroll vertical mueve las
 * tarjetas hacia la izquierda (motion.tsx); es la forma de ensenar ocho cosas
 * sin una pared de iconos. En movil es una fila que se desliza con el dedo,
 * con imanes para que cada tarjeta quede centrada.
 */
export function Features() {
  return (
    <section id="funciones" data-hscroll className="relative overflow-hidden border-y border-[var(--mz-line)] bg-white">
      <div className="flex min-h-dvh flex-col justify-center py-24 lg:pb-8 lg:pt-28">
        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <Encabezado
              alineado="izquierda"
              etiqueta="Funciones"
              titulo="Todo lo que tu equipo de atención necesitaba, en un solo lugar"
            />
            <p data-reveal className="max-w-sm text-[15px] leading-relaxed text-[var(--mz-muted)] lg:pb-2">
              Atención, ventas, citas y campañas, con la IA trabajando en cada paso y tu gente
              decidiendo lo importante.
            </p>
          </div>
        </div>

        <div
          data-hscroll-viewport
          className="mt-14 snap-x snap-mandatory overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:px-8 lg:mt-10 lg:snap-none lg:overflow-visible lg:px-0"
        >
          <ul
            data-hscroll-track
            className="flex w-max gap-5 lg:pl-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:pr-[10vw]"
          >
            {TARJETAS.map(({ Icono, titulo, texto, Visual }) => (
              <li
                key={titulo}
                className="mz-spotlight flex h-[440px] w-[min(420px,84vw)] lg:h-[min(420px,52vh)] shrink-0 snap-center flex-col rounded-3xl border border-[var(--mz-line)] bg-[var(--mz-bg)] p-7 sm:p-8"
              >
                <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-[var(--mz-coral-ink)] shadow-[var(--mz-shadow-sm)]">
                  <Icono className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 text-[22px] font-semibold leading-tight tracking-[-0.03em]">{titulo}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--mz-muted)]">{texto}</p>
                <div className="mt-auto" aria-hidden>
                  <Visual />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mx-auto mt-8 hidden w-full max-w-6xl px-8 lg:block" aria-hidden>
          <div className="h-1 overflow-hidden rounded-full bg-[var(--mz-line)]">
            <div data-hscroll-progress className="h-full origin-left scale-x-0 rounded-full bg-[linear-gradient(90deg,var(--mz-peach),var(--mz-coral))]" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-[var(--mz-line)] bg-white p-4 shadow-[var(--mz-shadow-sm)]">{children}</div>
  );
}

function VisualBandeja() {
  return (
    <Marco>
      <div className="flex -space-x-2">
        {["whatsapp", "instagram", "messenger", "facebook", "gmail", "outlook"].map((l) => (
          <span key={l} className="flex size-9 items-center justify-center rounded-full border-2 border-white bg-[var(--mz-soft)]">
            <Image src={`/logos/channels/${l}.svg`} alt="" width={18} height={18} className="size-[18px]" />
          </span>
        ))}
      </div>
      <div className="mt-4 space-y-2">
        {["Laura · 3 asignadas", "Andrés · 5 asignadas", "Agente IA · 31 resueltas"].map((t) => (
          <div key={t} className="flex items-center justify-between rounded-lg bg-[var(--mz-soft)] px-3 py-2 text-[12px]">
            {t}
            <CheckCircle2 className="size-3.5 text-emerald-600" />
          </div>
        ))}
      </div>
    </Marco>
  );
}

function VisualConocimiento() {
  return (
    <Marco>
      <div className="flex flex-wrap gap-2">
        {["catalogo.pdf", "precios.xlsx", "preguntas-frecuentes", "horarios", "politica-de-envios"].map((d) => (
          <span key={d} className="flex items-center gap-1.5 rounded-lg border border-[var(--mz-line)] px-2.5 py-1.5 text-[12px]">
            <FileText className="size-3.5 text-[var(--mz-coral-ink)]" />
            {d}
          </span>
        ))}
      </div>
      <p className="mt-4 rounded-lg bg-[rgb(239_81_85/0.07)] px-3 py-2 text-[12px] text-[var(--mz-coral-ink)]">
        El agente responde con esto, en el tono de tu marca.
      </p>
    </Marco>
  );
}

function VisualVoz() {
  return (
    <Marco>
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-[var(--mz-coral)] text-white">
          <AudioLines className="size-4" />
        </span>
        <span className="flex h-6 items-center gap-[3px]">
          {[8, 14, 10, 18, 12, 6, 16, 11, 19, 9, 13, 7, 15, 10, 6].map((h, i) => (
            <span key={i} className="w-[3px] rounded-full bg-[var(--mz-line-strong)]" style={{ height: h }} />
          ))}
        </span>
        <span className="text-[11px] text-[var(--mz-subtle)]">0:12</span>
      </div>
      <p className="mt-3 rounded-lg bg-[var(--mz-soft)] px-3 py-2 text-[12px] italic text-[var(--mz-muted)]">
        Transcrito: “¿Tienen la chaqueta negra en M?”
      </p>
    </Marco>
  );
}

function VisualCampanas() {
  return (
    <Marco>
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--mz-subtle)]">Plantilla aprobada</p>
      <p className="mt-2 rounded-lg bg-[#e7fbe9] px-3 py-2.5 text-[13px] leading-relaxed text-[#12381b]">
        Hola Carolina, llegó la colección de temporada. ¿Te mando el catálogo?
      </p>
      <p className="mt-3 flex items-center gap-2 text-[12px] text-[var(--mz-muted)]">
        <Megaphone className="size-3.5 text-[var(--mz-coral-ink)]" />
        Llegó desde tu anuncio de Instagram
      </p>
    </Marco>
  );
}

function VisualTienda() {
  return (
    <Marco>
      <div className="flex items-center gap-3">
        <span className="size-14 rounded-xl bg-[linear-gradient(135deg,#ecebe8,#d6d3cd)]" />
        <span className="flex-1">
          <span className="block text-[13px] font-semibold">Chaqueta Urban</span>
          <span className="block text-[12px] text-[var(--mz-subtle)]">$189.000</span>
        </span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Pagado</span>
      </div>
      <p className="mt-4 text-[12px] text-[var(--mz-muted)]">Wompi · Bold · ePayco · Mercado Pago</p>
    </Marco>
  );
}

function VisualAgenda() {
  const horas = ["9:00", "10:00", "11:30", "4:00"];
  return (
    <Marco>
      <div className="space-y-2">
        {horas.map((h, i) => (
          <div key={h} className="flex items-center gap-3 text-[12px]">
            <span className="w-10 tabular-nums text-[var(--mz-subtle)]">{h}</span>
            <span
              className={
                i === 1
                  ? "flex-1 rounded-lg border-l-2 border-[var(--mz-coral)] bg-[rgb(239_81_85/0.08)] px-3 py-1.5 font-medium"
                  : "flex-1 rounded-lg bg-[var(--mz-soft)] px-3 py-1.5 text-[var(--mz-muted)]"
              }
            >
              {i === 1 ? "Paola Méndez · agendada por el agente" : "Ocupado"}
            </span>
          </div>
        ))}
      </div>
    </Marco>
  );
}

function VisualAnalitica() {
  return (
    <Marco>
      <div className="flex h-24 items-end gap-1.5">
        {[28, 42, 36, 55, 48, 62, 58, 74, 66, 82, 78, 92].map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-md bg-[linear-gradient(to_top,rgb(239_81_85/0.3),rgb(255_138_92/0.95))]"
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <p className="mt-3 text-[12px] text-[var(--mz-muted)]">Resuelto por la IA y por tu equipo, mes a mes</p>
    </Marco>
  );
}

function VisualSeguridad() {
  return (
    <Marco>
      <ul className="space-y-2.5 text-[13px]">
        {[
          [Lock, "Datos separados por negocio"],
          [KeyRound, "Llaves de IA cifradas"],
          [ShieldCheck, "Acceso con doble factor"],
          [ScrollText, "Registro de cada cambio"],
        ].map(([Icono, texto]) => {
          const I = Icono as typeof Lock;
          return (
            <li key={texto as string} className="flex items-center gap-2.5">
              <I className="size-4 text-[var(--mz-coral-ink)]" />
              {texto as string}
            </li>
          );
        })}
      </ul>
    </Marco>
  );
}

const TARJETAS = [
  {
    Icono: Users,
    titulo: "Bandeja para todo el equipo",
    texto: "Cada asesor con su usuario, chats asignados, etiquetas, notas internas y búsqueda dentro de los mensajes.",
    Visual: VisualBandeja,
  },
  {
    Icono: BookOpenText,
    titulo: "Agentes con tu conocimiento",
    texto: "Súbeles tu catálogo, precios y preguntas frecuentes. Uno por canal si quieres, cada uno con su voz.",
    Visual: VisualConocimiento,
  },
  {
    Icono: AudioLines,
    titulo: "Voz, fotos y audios",
    texto: "Transcribe las notas de voz, entiende las imágenes y puede responder con una nota de voz.",
    Visual: VisualVoz,
  },
  {
    Icono: Megaphone,
    titulo: "Campañas y plantillas",
    texto: "Plantillas de WhatsApp aprobadas y campañas desde tus anuncios: el agente sabe de dónde llegó cada cliente.",
    Visual: VisualCampanas,
  },
  {
    Icono: ShoppingBag,
    titulo: "Tienda y pagos",
    texto: "Tu tienda en un enlace, catálogo sincronizado con Meta y cobros en línea con las pasarelas de Colombia.",
    Visual: VisualTienda,
  },
  {
    Icono: CalendarDays,
    titulo: "Agenda y reservas",
    texto: "El agente agenda en Google Calendar u Outlook y tu equipo ve el día completo en mezzi.",
    Visual: VisualAgenda,
  },
  {
    Icono: BarChart3,
    titulo: "Analítica que se entiende",
    texto: "Cuántos mensajes entraron, cuántos resolvió la IA, cuánto tardó tu equipo y de dónde vienen tus ventas.",
    Visual: VisualAnalitica,
  },
  {
    Icono: ShieldCheck,
    titulo: "Seguro desde el diseño",
    texto: "Cada negocio ve solo lo suyo. Tus datos no se venden ni se usan para publicidad.",
    Visual: VisualSeguridad,
  },
] as const;
