import { BookOpenText, PlugZap, UserRoundCheck } from "lucide-react";

import { Encabezado } from "./encabezado";

const PASOS = [
  {
    Icono: PlugZap,
    titulo: "Conecta tus canales",
    texto: "Tu WhatsApp Business con la API oficial, Instagram, Facebook y tu correo. Con tu número de siempre y en minutos.",
  },
  {
    Icono: BookOpenText,
    titulo: "Enséñale a tu agente",
    texto: "Sube tu catálogo, precios, horarios y preguntas frecuentes. Dile cómo hablar y hasta dónde puede llegar solo.",
  },
  {
    Icono: UserRoundCheck,
    titulo: "Tu equipo entra cuando importa",
    texto: "El agente atiende y, cuando la conversación necesita a una persona, se la pasa a quien corresponde con todo el contexto.",
  },
] as const;

/** Como se empieza, en tres pasos. Sin fijar nada: se lee de un vistazo. */
export function Steps() {
  return (
    <section className="relative py-32 sm:py-40">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Encabezado
          etiqueta="Cómo empezar"
          titulo="Listo para atender en una tarde"
          texto="Sin instalar nada y sin cambiar de número. Si prefieres, lo configuramos contigo."
        />

        <ol data-reveal-group className="relative mt-20 grid gap-5 md:grid-cols-3">
          <span
            className="absolute left-[16%] right-[16%] top-[42px] hidden h-px bg-[linear-gradient(90deg,transparent,var(--mz-line-strong)_15%,var(--mz-line-strong)_85%,transparent)] md:block"
            aria-hidden
          />
          {PASOS.map(({ Icono, titulo, texto }, i) => (
            <li
              key={titulo}
              className="mz-spotlight relative rounded-3xl border border-[var(--mz-line)] bg-white p-8 text-center shadow-[var(--mz-shadow-sm)]"
            >
              <span className="relative mx-auto flex size-12 items-center justify-center rounded-2xl bg-[var(--mz-text)] text-white shadow-[var(--mz-shadow-md)]">
                <Icono className="size-5" aria-hidden />
                <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full border-2 border-white bg-[var(--mz-coral)] text-[11px] font-bold tabular-nums">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-6 text-xl font-semibold tracking-[-0.03em]">{titulo}</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-[var(--mz-muted)]">{texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
