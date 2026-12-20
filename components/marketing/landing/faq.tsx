import { Plus } from "lucide-react";

import { Encabezado } from "./encabezado";

const PREGUNTAS = [
  {
    p: "¿Tengo que cambiar mi número de WhatsApp?",
    r: "No. Conectas el número de tu empresa con la API oficial de WhatsApp Business y, con la coexistencia, puedes seguir usando la app de WhatsApp Business en tu celular al mismo tiempo.",
  },
  {
    p: "¿Y si la IA dice algo que no debe?",
    r: "El agente responde con lo que tú le enseñas y tú decides hasta dónde puede llegar solo. Cuando no sabe algo o la conversación necesita a una persona, se la pasa a tu equipo. Todo queda en el historial.",
  },
  {
    p: "¿Qué pasa si se me acaba el cupo de IA del mes?",
    r: "El agente deja de contestar y los mensajes siguen llegando a la bandeja para que los atienda tu equipo: nadie se queda sin respuesta. Te avisamos antes, al 80%, y puedes recargar o conectar tu propia llave de OpenAI.",
  },
  {
    p: "¿Puedo usar mi propio modelo de IA?",
    r: "Sí. En Ajustes, Modelo de IA, conectas tu propio servidor compatible con OpenAI. Tu llave se guarda cifrada y lo que consumas lo pagas directamente a tu proveedor.",
  },
  {
    p: "¿Cuántas personas de mi equipo pueden usarlo?",
    r: "Depende de tu plan. Cada persona entra con su propio usuario y permisos, y las conversaciones se asignan para que dos asesores no respondan lo mismo.",
  },
  {
    p: "¿Me ayudan a configurarlo?",
    r: "Sí. Escríbenos a hola@fuldu.com y lo configuramos contigo: la conexión de tus canales, tu primer agente y tu equipo.",
  },
] as const;

/** Preguntas frecuentes, con <details>: se abren sin JavaScript y con teclado. */
export function Faq() {
  return (
    <section id="preguntas" className="relative py-32 sm:py-40">
      <div className="mx-auto grid max-w-6xl gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <Encabezado
          alineado="izquierda"
          etiqueta="Preguntas"
          titulo="Lo que nos preguntan antes de empezar"
          texto="¿Tienes otra duda? Escríbenos a hola@fuldu.com y te respondemos."
        />

        <div data-reveal-group className="divide-y divide-[var(--mz-line)] border-y border-[var(--mz-line)]">
          {PREGUNTAS.map(({ p, r }) => (
            <details key={p} className="mz-faq group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-[17px] font-semibold tracking-[-0.02em] transition-colors hover:text-[var(--mz-coral-ink)]">
                {p}
                <span className="mz-faq-icon flex size-8 shrink-0 items-center justify-center rounded-full border border-[var(--mz-line-strong)] transition-transform duration-300">
                  <Plus className="size-4" aria-hidden />
                </span>
              </summary>
              <p className="-mt-1 max-w-2xl pb-6 text-[15px] leading-relaxed text-[var(--mz-muted)]">{r}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
