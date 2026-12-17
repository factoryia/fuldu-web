import { CalendarDays, CheckCheck, Inbox, Mic, Reply, Sparkles } from "lucide-react";

import { Encabezado } from "./encabezado";

const PUEDE = [
  { Icono: Inbox, texto: "Te cuenta cómo va la bandeja y qué quedó pendiente" },
  { Icono: Reply, texto: "Le responde a un cliente por ti con solo pedírselo" },
  { Icono: CalendarDays, texto: "Revisa tu agenda y agenda citas nuevas" },
  { Icono: Mic, texto: "Entiende tus audios y manda notas de voz" },
] as const;

/**
 * El asistente del equipo, por WhatsApp.
 *
 * Es lo que mas sorprende en una demo y no se veia en ningun lado: el dueno le
 * escribe a su negocio como a una persona y el negocio le contesta. El chat
 * del telefono se va escribiendo al llegar a la seccion (motion.tsx).
 */
export function Assistant() {
  return (
    <section id="asistente" className="relative overflow-hidden py-32 sm:py-40">
      <div className="relative mx-auto grid max-w-6xl items-center gap-20 px-5 sm:px-8 lg:grid-cols-2">
        <div>
          <Encabezado
            alineado="izquierda"
            etiqueta="Asistente por WhatsApp"
            titulo={
              <>
                Escríbele a tu negocio. <span className="mz-gradient-text">Te contesta.</span>
              </>
            }
            texto="Tú y tu equipo tienen un asistente en el mismo WhatsApp que ya usan. Sin abrir el computador, desde donde estés."
          />

          <ul data-reveal-group className="mt-12 grid gap-3 sm:grid-cols-2">
            {PUEDE.map(({ Icono, texto }) => (
              <li
                key={texto}
                className="flex items-start gap-3 rounded-2xl border border-[var(--mz-line)] bg-white p-4 shadow-[var(--mz-shadow-sm)]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[rgb(239_81_85/0.08)] text-[var(--mz-coral-ink)]">
                  <Icono className="size-[18px]" aria-hidden />
                </span>
                <span className="pt-1.5 text-[14px] leading-snug">{texto}</span>
              </li>
            ))}
          </ul>
        </div>

        <Telefono />
      </div>
    </section>
  );
}

type Mensaje =
  | { de: "yo"; texto: string }
  | { de: "asistente"; texto: string }
  | { de: "asistente"; voz: true; texto: string };

const CHAT: Mensaje[] = [
  { de: "yo", texto: "¿Cómo va la bandeja hoy?" },
  {
    de: "asistente",
    texto:
      "Van 38 conversaciones. El agente resolvió 31, entraron 2 pedidos y Laura está con una cotización de 40 uniformes.",
  },
  { de: "yo", texto: "¿Qué tengo mañana en la agenda?" },
  {
    de: "asistente",
    texto: "Tres citas: 9:00 Paola Méndez, 11:30 proveedor de telas y 4:00 p. m. prueba de uniformes.",
  },
  { de: "yo", texto: "Mándale una nota de voz a Paola confirmando." },
  { de: "asistente", voz: true, texto: "Listo, se la envié." },
];

function Telefono() {
  return (
    <div className="relative mx-auto w-full max-w-[360px]" role="img" aria-label="Conversación de ejemplo con el asistente por WhatsApp">
      <div className="absolute -inset-16 rounded-full bg-[radial-gradient(closest-side,rgb(255_138_92/0.25),transparent)]" aria-hidden />
      <div
        data-phone
        className="relative overflow-hidden rounded-[2.6rem] border-[6px] border-[#1b1a19] bg-[#0b141a] shadow-[var(--mz-shadow-lg)]"
        aria-hidden
      >
        <div className="overflow-hidden rounded-[2.2rem] bg-[#0b141a] text-white">
          <div className="flex items-center gap-3 bg-[#1f2c34] px-4 pb-3 pt-7">
            <span className="flex size-9 items-center justify-center rounded-full bg-[linear-gradient(135deg,var(--mz-peach),var(--mz-coral))]">
              <Sparkles className="size-4.5 text-white" />
            </span>
            <span>
              <span className="block text-sm font-semibold">Asistente de tu negocio</span>
              <span className="block text-[11px] text-[#8696a0]">en línea</span>
            </span>
          </div>

          <div className="flex min-h-[460px] flex-col gap-2 bg-[#0b141a] px-3 py-4 [background-image:radial-gradient(rgb(255_255_255/0.025)_1px,transparent_1px)] [background-size:18px_18px]">
            {CHAT.map((m, i) => (
              <div
                key={i}
                data-chat-msg={m.de}
                className={
                  m.de === "yo"
                    ? "ml-auto max-w-[80%] rounded-lg rounded-tr-sm bg-[#005c4b] px-3 py-2 text-[13px] leading-snug text-white"
                    : "max-w-[85%] rounded-lg rounded-tl-sm bg-[#1f2c34] px-3 py-2 text-[13px] leading-snug text-[#e9edef]"
                }
              >
                {"voz" in m ? (
                  <span className="block">
                    <span className="flex items-center gap-2 py-1">
                      <span className="flex size-7 items-center justify-center rounded-full bg-[var(--mz-coral)]">
                        <Mic className="size-3.5 text-white" />
                      </span>
                      <span className="flex h-5 items-center gap-[2px]">
                        {[5, 10, 7, 14, 9, 12, 6, 11, 15, 8, 12, 7, 10, 5, 9, 13, 6].map((h, j) => (
                          <span key={j} className="w-[2.5px] rounded-full bg-[#8696a0]" style={{ height: h }} />
                        ))}
                      </span>
                      <span className="text-[11px] text-[#8696a0]">0:08</span>
                    </span>
                    <span className="mt-1 block">{m.texto}</span>
                  </span>
                ) : (
                  m.texto
                )}
                {m.de === "yo" && (
                  <CheckCheck className="-mb-0.5 ml-1.5 inline size-3.5 text-[#53bdeb]" />
                )}
              </div>
            ))}
            <div data-chat-typing className="mz-typing flex w-14 items-center justify-center gap-1 rounded-lg bg-[#1f2c34] py-2.5 opacity-0">
              <span className="size-1.5 rounded-full bg-[#8696a0]" />
              <span className="size-1.5 rounded-full bg-[#8696a0]" />
              <span className="size-1.5 rounded-full bg-[#8696a0]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
