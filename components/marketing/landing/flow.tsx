import Image from "next/image";
import { CalendarCheck, CreditCard, MessageCircleReply, Sparkles, UserRoundCheck } from "lucide-react";

import { Encabezado } from "./encabezado";

const ENTRADAS = [
  { canal: "WhatsApp", logo: "/logos/channels/whatsapp.svg", texto: "Hola, ¿tienen la chaqueta en talla M?" },
  { canal: "Instagram", logo: "/logos/channels/instagram.svg", texto: "¿Hacen envíos a Medellín?" },
  { canal: "Messenger", logo: "/logos/channels/messenger.svg", texto: "Quiero una cita el viernes en la mañana" },
  { canal: "Correo", logo: "/logos/channels/gmail.svg", texto: "Cotización para 40 uniformes" },
] as const;

const SALIDAS = [
  { icono: MessageCircleReply, texto: "Respondió con fotos y precio", detalle: "en 4 segundos" },
  { icono: CreditCard, texto: "Envió el link de pago", detalle: "envío calculado" },
  { icono: CalendarCheck, texto: "Cita agendada", detalle: "viernes 10:00" },
  { icono: UserRoundCheck, texto: "Pasó a Laura, del equipo", detalle: "venta grande" },
] as const;

/*
  Las lineas unen cada tarjeta con el nucleo. El escenario mide 1088x400 en
  escritorio (max-w-6xl menos el margen) y el SVG usa esas mismas unidades:
  entre 1024 y 1440 px de ancho se estira como mucho un 12%, que no se nota.
  En porcentajes con non-scaling-stroke el navegador ignoraba pathLength y
  los pulsos se veian como trozos sueltos.

  Rejilla: columnas de 1fr | 220px | 1fr con 64px de separacion (370 | 220 |
  370), y cuatro tarjetas repartidas con space-around, cuyos centros caen en
  1/8, 3/8, 5/8 y 7/8 de la altura.
*/
const ANCHO = 1088;
const ALTO = 400;
const FILAS = [50, 150, 250, 350];
const lineaDeEntrada = (y: number) => `M 372 ${y} C 425 ${y}, 415 ${ALTO / 2}, 462 ${ALTO / 2}`;
const lineaDeSalida = (y: number) => `M 626 ${ALTO / 2} C 673 ${ALTO / 2}, 663 ${y}, 716 ${y}`;

/**
 * Que hace mezzi, en una imagen: entra un mensaje, lo atiende el agente y
 * sale un resultado. La animacion (motion.tsx) recorre la cadena mensaje por
 * mensaje, asi que moverse significa algo: este cliente pregunto esto y paso
 * esto.
 */
export function Flow() {
  return (
    <section id="producto" className="relative py-32 sm:py-40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Encabezado
          etiqueta="Producto"
          titulo="Un agente de IA que atiende, vende y resuelve"
          texto="Entiende lo que le escriben por cualquier canal, responde con lo que sabe de tu negocio y termina el trabajo: cobra, agenda o le pasa la conversación a la persona indicada."
        />

        <div
          data-scene
          role="img"
          aria-label="Cuatro mensajes de distintos canales y lo que hizo el agente con cada uno"
          className="relative mx-auto mt-20 grid gap-4 lg:h-[400px] lg:grid-cols-[minmax(0,1fr)_220px_minmax(0,1fr)] lg:gap-x-16 lg:gap-y-0"
        >
          <svg
            className="pointer-events-none absolute inset-0 hidden size-full lg:block"
            viewBox={`0 0 ${ANCHO} ${ALTO}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            <defs>
              <linearGradient id="mz-linea" x1="0" x2="1">
                <stop offset="0%" stopColor="#ff8a5c" />
                <stop offset="100%" stopColor="#ef5155" />
              </linearGradient>
            </defs>
            {FILAS.map((y, i) => (
              <g key={i}>
                <path d={lineaDeEntrada(y)} data-line fill="none" stroke="#d4cfc7" strokeWidth={1.5} strokeDasharray="4 6" />
                <path d={lineaDeSalida(y)} data-line fill="none" stroke="#d4cfc7" strokeWidth={1.5} strokeDasharray="4 6" />
                <path d={lineaDeEntrada(y)} data-pulse-in={i} fill="none" stroke="url(#mz-linea)" strokeWidth={3} strokeLinecap="round" pathLength={100} strokeDasharray="14 200" strokeDashoffset={18} />
                <path d={lineaDeSalida(y)} data-pulse-out={i} fill="none" stroke="url(#mz-linea)" strokeWidth={3} strokeLinecap="round" pathLength={100} strokeDasharray="14 200" strokeDashoffset={18} />
              </g>
            ))}
          </svg>

          <ul className="relative grid gap-3 sm:grid-cols-2 lg:flex lg:flex-col lg:justify-around lg:gap-0" aria-hidden>
            {ENTRADAS.map((e, i) => (
              <li
                key={e.canal}
                data-in-card={i}
                className="rounded-2xl border border-[var(--mz-line)] bg-white p-4 shadow-[var(--mz-shadow-md)] lg:ml-auto lg:w-full lg:max-w-[320px]"
              >
                <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--mz-subtle)]">
                  <Image src={e.logo} alt="" width={16} height={16} className="size-4" />
                  {e.canal}
                </div>
                <p className="mt-1.5 text-[14px] leading-snug">{e.texto}</p>
              </li>
            ))}
          </ul>

          <div className="relative flex items-center justify-center py-6 lg:py-0" aria-hidden>
            <div data-core className="relative flex size-[190px] items-center justify-center">
              <div className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,rgb(239_81_85/0.18),transparent)]" />
              <div className="mz-ring absolute inset-3 rounded-full" />
              <div className="absolute inset-7 rounded-full border border-[var(--mz-line)] bg-white/70" />
              <div
                data-core-orb
                className="relative flex size-24 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ff9b7a,var(--mz-coral)_55%,#c9363d)] shadow-[0_18px_40px_-8px_rgb(239_81_85/0.6),inset_0_2px_6px_rgb(255_255_255/0.4)]"
              >
                <Sparkles className="size-8 text-white" />
              </div>
              <p className="absolute -bottom-3 whitespace-nowrap rounded-full border border-[var(--mz-line)] bg-white px-3 py-1 text-xs font-medium shadow-[var(--mz-shadow-sm)]">
                Agente IA de tu negocio
              </p>
            </div>
          </div>

          <ul className="relative grid gap-3 sm:grid-cols-2 lg:flex lg:flex-col lg:justify-around lg:gap-0" aria-hidden>
            {SALIDAS.map(({ icono: Icono, texto, detalle }, i) => (
              <li
                key={texto}
                data-out-card={i}
                className="flex items-center gap-3 rounded-2xl border border-[var(--mz-line)] bg-white p-4 shadow-[var(--mz-shadow-md)] lg:w-full lg:max-w-[320px]"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[rgb(239_81_85/0.08)] text-[var(--mz-coral-ink)]">
                  <Icono className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold leading-snug">{texto}</span>
                  <span className="block text-xs text-[var(--mz-subtle)]">{detalle}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
