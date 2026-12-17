import Link from "next/link";
import { clockTime } from "@/lib/format";
import {
  BookOpen,
  Bot,
  Blocks,
  Briefcase,
  CalendarDays,
  ClipboardList,
  Clock,
  Inbox,
  MessageCircle,
  MessageSquarePlus,
} from "lucide-react";

import type { WidgetId } from "@/lib/inicio-widgets";
import type { InboxMetrics } from "@/types";
import { COMPLEMENTOS } from "@/lib/complementos";
import { Tarjeta } from "./tarjeta";

export interface DatosTablero {
  esperando: number;
  abiertas: number;
  primeraRespuesta: string;
  metricas: InboxMetrics | null;
  citasHoy: { id: string; title: string; startsAt: string; displayName: string }[];
  documentos: { total: number; listos: number };
  agentes: { total: number; contestando: boolean };
  correoConectado: boolean;
}

export function WidgetCuerpo({ id, datos }: { id: WidgetId; datos: DatosTablero }) {
  switch (id) {
    case "atencion":
      return <Atencion datos={datos} />;
    case "semana":
      return <Semana datos={datos} />;
    case "chats":
      return <Chats datos={datos} />;
    case "conocimiento":
      return <Conocimiento datos={datos} />;
    case "complementos":
      return <Complementos datos={datos} />;
    case "agentes":
      return <Agentes datos={datos} />;
    case "citas":
      return <Citas datos={datos} />;
    case "pqrs":
      return (
        <Acceso
          icon={ClipboardList}
          titulo="PQRS"
          texto="Quejas, reclamos y sugerencias."
          href="/pqrs"
          accion="Abrir"
        />
      );
    case "vacantes":
      return (
        <Acceso
          icon={Briefcase}
          titulo="Trabaja con nosotros"
          texto="Vacantes y postulaciones."
          href="/vacantes"
          accion="Abrir"
        />
      );
  }
}

function Atencion({ datos }: { datos: DatosTablero }) {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      <Tarjeta
        icon={Inbox}
        label="Esperan respuesta"
        value={String(datos.esperando)}
        hint={datos.esperando === 0 ? "todo al día" : "sin leer, abiertas"}
        href="/inbox"
        urgente={datos.esperando > 0}
      />
      <Tarjeta
        icon={MessageSquarePlus}
        label="Conversaciones abiertas"
        value={String(datos.abiertas)}
        hint="en total"
        href="/inbox"
      />
      <Tarjeta
        icon={Clock}
        label="Primera respuesta"
        value={datos.primeraRespuesta}
        hint={datos.primeraRespuesta === "—" ? "sin datos aún" : "mediana, 7 días"}
        href="/analitica"
      />
    </div>
  );
}

function Semana({ datos }: { datos: DatosTablero }) {
  const m = datos.metricas;
  return (
    <div>
      <WidgetHeader
        titulo="Esta semana"
        href="/analitica"
        accion="Ver analítica"
      />
      {m ? (
        <dl className="mt-4 grid grid-cols-3 gap-4">
          <Metrica label="Nuevas" value={String(m.newConversations)} />
          <Metrica label="Resueltas" value={String(m.resolved)} />
          <Metrica label="Contesto la IA" value={`${m.aiShare}%`} />
        </dl>
      ) : (
        <p className="mt-4 text-[14px] text-[var(--sa-text-secondary,var(--muted-foreground))]">
          No se pudieron cargar las cifras.
        </p>
      )}
    </div>
  );
}

function Chats({ datos }: { datos: DatosTablero }) {
  return (
    <Acceso
      icon={MessageCircle}
      titulo="Chats"
      texto={
        datos.esperando === 0
          ? "Nadie espera respuesta."
          : `${datos.esperando} ${datos.esperando === 1 ? "hilo espera" : "hilos esperan"} respuesta.`
      }
      href="/inbox"
      accion="Abrir bandeja"
    />
  );
}

function Conocimiento({ datos }: { datos: DatosTablero }) {
  const { total, listos } = datos.documentos;
  return (
    <Acceso
      icon={BookOpen}
      titulo="Conocimiento"
      texto={
        total === 0
          ? "Sin documentos. El agente no tiene de dónde responder."
          : `${listos} de ${total} ${total === 1 ? "fuente lista" : "fuentes listas"}.`
      }
      href="/conocimiento"
      accion="Abrir"
    />
  );
}

function Complementos({ datos }: { datos: DatosTablero }) {
  return (
    <div>
      <WidgetHeader
        icon={Blocks}
        titulo="Complementos"
        href="/ajustes/complementos"
        accion="Ver todos"
      />
      <ul className="mt-4 space-y-1">
        {COMPLEMENTOS.map((c) => (
          <li
            key={c.id}
            className="flex h-11 items-center justify-between gap-3 rounded-[var(--radius-sm,12px)] px-3 transition-colors duration-150 hover:bg-[var(--sa-surface-selected,var(--accent))]"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-[14px] text-[var(--sa-text-primary,var(--foreground))]">
              <img src={c.logo} alt="" width={16} height={16} className="size-4 shrink-0 object-contain" />
              <span className="truncate">{c.nombre}</span>
            </span>
            <span className="shrink-0 text-[13px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">
              {datos.correoConectado ? "conectado" : "sin instalar"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Agentes({ datos }: { datos: DatosTablero }) {
  const { total, contestando } = datos.agentes;
  return (
    <Acceso
      icon={Bot}
      titulo="Agentes"
      texto={
        total === 0
          ? "No tienes ningún agente. Todo lo contesta una persona."
          : contestando
            ? `${total} ${total === 1 ? "agente" : "agentes"}. Hay uno contestando solo.`
            : `${total} ${total === 1 ? "agente" : "agentes"}. Ninguno está contestando solo.`
      }
      href="/agentes"
      accion="Revisar"
    />
  );
}

function Citas({ datos }: { datos: DatosTablero }) {
  const citas = datos.citasHoy;
  return (
    <div>
      <WidgetHeader
        icon={CalendarDays}
        titulo="Citas de hoy"
        href="/agenda"
        accion="Ver agenda"
      />
      {citas.length === 0 ? (
        <p className="mt-4 text-[14px] text-[var(--sa-text-secondary,var(--muted-foreground))]">
          No tienes citas hoy.
        </p>
      ) : (
        <ul className="mt-4 space-y-1">
          {citas.slice(0, 5).map((c) => (
            <li
              key={c.id}
              className="flex h-11 items-baseline gap-3 rounded-[var(--radius-sm,12px)] px-3 text-[14px] transition-colors duration-150 hover:bg-[var(--sa-surface-selected,var(--accent))]"
            >
              <span className="shrink-0 rounded-[var(--radius-pill,999px)] border border-[var(--sa-border-soft,var(--border))] bg-background px-2.5 py-1 text-[12px] tabular-nums text-[var(--sa-text-secondary,var(--muted-foreground))]">
                {clockTime(c.startsAt)}
              </span>
              <span className="min-w-0 flex-1 truncate text-[var(--sa-text-primary,var(--foreground))]">{c.title}</span>
              <span className="shrink-0 truncate text-[13px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">
                {c.displayName}
              </span>
            </li>
          ))}
          {citas.length > 5 && (
            <li className="px-3 pt-1 text-[13px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">
              +{citas.length - 5} más
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function WidgetHeader({
  icon: Icon,
  titulo,
  href,
  accion,
}: {
  icon?: typeof BookOpen;
  titulo: string;
  href: string;
  accion: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[var(--sa-text-title,var(--foreground))]">
        {Icon && <Icon className="size-5 text-[var(--sa-icon,var(--muted-foreground))]" strokeWidth={1.6} aria-hidden />}
        {titulo}
      </h2>
      <Link
        href={href}
        className="text-[14px] text-[var(--sa-text-tertiary,var(--muted-foreground))] transition-colors duration-150 hover:text-[var(--sa-text-primary,var(--foreground))]"
      >
        {accion} →
      </Link>
    </div>
  );
}

function Metrica({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[13px] text-[var(--sa-text-tertiary,var(--muted-foreground))]">{label}</dt>
      <dd className="mt-1 font-mono text-[22px] font-semibold tabular-nums tracking-[-0.3px] text-[var(--sa-text-title,var(--foreground))]">
        {value}
      </dd>
    </div>
  );
}

function Acceso({
  icon: Icon,
  titulo,
  texto,
  href,
  accion,
}: {
  icon: typeof BookOpen;
  titulo: string;
  texto: string;
  href: string;
  accion: string;
}) {
  return (
    <div>
      <h2 className="flex items-center gap-2 text-[17px] font-semibold text-[var(--sa-text-title,var(--foreground))]">
        <Icon className="size-5 text-[var(--sa-icon,var(--muted-foreground))]" strokeWidth={1.6} aria-hidden />
        {titulo}
      </h2>
      <p className="mt-2 text-[14px] leading-relaxed text-[var(--sa-text-secondary,var(--muted-foreground))]">{texto}</p>
      <Link
        href={href}
        className="mt-4 inline-flex text-[14px] font-medium text-[var(--sa-text-tertiary,var(--muted-foreground))] transition-colors duration-150 hover:text-[var(--sa-text-primary,var(--foreground))]"
      >
        {accion} →
      </Link>
    </div>
  );
}
