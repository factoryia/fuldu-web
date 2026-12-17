import Link from "next/link";
import { AlertTriangle, Bot, BookOpen, Plug } from "lucide-react";

import type { AiAgent, KnowledgeDocument } from "@/types";

export function Pendientes({
  conectado,
  agentes,
  documentos,
}: {
  conectado: boolean;
  agentes: AiAgent[];
  documentos: KnowledgeDocument[];
}) {
  const contestando = agentes.some((a) => a.enabled && a.autoReply);
  const conocimientoListo = documentos.some((d) => d.usable);

  const avisos: { icon: typeof Plug; texto: string; accion: string; href: string }[] = [];

  if (!conectado) {
    avisos.push({
      icon: Plug,
      texto: "Tu WhatsApp no está conectado, así que no entra ningún mensaje.",
      accion: "Conectar",
      href: "/ajustes/cuentas",
    });
  }

  if (agentes.length === 0) {
    avisos.push({
      icon: Bot,
      texto: "No tienes ningún agente. Todo lo contesta una persona.",
      accion: "Crear uno",
      href: "/agentes",
    });
  } else if (!contestando) {
    avisos.push({
      icon: Bot,
      texto: "Tus agentes solo sugieren: ninguno está contestando solo.",
      accion: "Revisar",
      href: "/agentes",
    });
  }

  if (contestando && !conocimientoListo) {
    avisos.push({
      icon: BookOpen,
      texto: "Tu agente contesta sin saber nada de tu negocio. Súbele documentos.",
      accion: "Añadir",
      href: "/conocimiento",
    });
  }

  if (avisos.length === 0) return null;

  return (
    <section className="ds-widget">
      <h2 className="mb-5 flex items-center gap-2 text-[17px] font-semibold text-[var(--sa-text-title)]">
        <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[var(--sa-tag-orange-bg)] text-[var(--sa-tag-orange-text)]">
          <AlertTriangle className="size-4" strokeWidth={1.7} aria-hidden />
        </span>
        Falta por configurar
      </h2>

      <ul className="divide-y divide-[var(--sa-lines)]">
        {avisos.map((a) => (
          <li key={a.href + a.texto} className="flex items-center justify-between gap-6 py-4 first:pt-0 last:pb-0">
            <span className="flex items-start gap-3 text-[15px] text-[var(--sa-text-secondary)]">
              <a.icon className="mt-0.5 size-4 shrink-0 text-[var(--sa-icon)]" strokeWidth={1.6} aria-hidden />
              {a.texto}
            </span>
            <Link href={a.href} className="ds-pill-secondary shrink-0">
              {a.accion}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
