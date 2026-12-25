import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Bot,
  Check,
  Cpu,
  Inbox,
  KeyRound,
  Layers,
  Lock,
  MessageSquareText,
  Plug,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";

import { BarraDeCupo } from "@/components/ia/barra-de-cupo";
import { formatCop } from "@/lib/format";
import { PRODUCT_MODULES } from "@/lib/modulos";
import { PROVEEDORES_IA, proveedorDeDireccion } from "@/lib/proveedores-ia";
import { cn } from "@/lib/utils";
import { PLAN_PERIOD_LABEL, type ConsumoIa, type ModeloDeIa, type PlanOffer } from "@/types";

/** Lo que tiene cualquier plan: el nucleo del producto, que no se apaga. */
const NUCLEO = [
  { Icono: Inbox, titulo: "Bandeja omnicanal", texto: "WhatsApp, Instagram, Facebook y correo en un solo lugar." },
  { Icono: Bot, titulo: "Agentes de IA", texto: "Contestan con tu conocimiento, de día y de noche." },
  { Icono: MessageSquareText, titulo: "Plantillas de WhatsApp", texto: "Para escribirle primero a tus clientes." },
  { Icono: Smartphone, titulo: "Asistente por WhatsApp", texto: "Tu negocio te responde desde tu celular." },
  { Icono: BarChart3, titulo: "Analítica", texto: "Qué entra, qué resuelve la IA y cuánto tarda tu equipo." },
] as const;

/**
 * El plan del negocio, entero: que tiene, cuanto lleva usado, que incluye y
 * como usar su propia IA. La lista para cambiar de plan va debajo.
 *
 * Todo es de lectura; lo unico que se hace aqui es ir a otro sitio (cambiar de
 * plan, conectar una llave). Cada dato que falte -porque su consulta fallo- se
 * omite en vez de tumbar la pagina.
 */
export function MiPlan({
  plan,
  desde,
  consumo,
  cupoIaUsd,
  usuarios,
  agentes,
  canales,
  modelo,
}: {
  plan: PlanOffer | null;
  desde: string | null;
  consumo: ConsumoIa | null;
  /** Dolares de IA al mes del plan actual; null sin tope. */
  cupoIaUsd: number | null;
  usuarios: number | null;
  agentes: number | null;
  canales: number | null;
  modelo: ModeloDeIa | null;
}) {
  return (
    <div className="space-y-10">
      <Resumen plan={plan} desde={desde} cupoIaUsd={cupoIaUsd} />

      <Seccion titulo="Uso de tu plan" texto="Cómo vas este mes con lo que te da tu plan.">
        <div className="grid gap-4 md:grid-cols-3">
          <Medidor
            Icono={Users}
            titulo="Usuarios del equipo"
            valor={usuarios}
            tope={plan?.maxAgents ?? null}
          />
          <Medidor Icono={Bot} titulo="Agentes de IA activos" valor={agentes} tope={null} />
          <Medidor Icono={Plug} titulo="Canales conectados" valor={canales} tope={null} />
        </div>
        {consumo && (
          <div className="mt-4">
            <BarraDeCupo consumo={consumo} />
          </div>
        )}
      </Seccion>

      <Seccion titulo="Lo que incluye tu plan" texto="Lo que tienes hoy y lo que podrías sumar con otro plan.">
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NUCLEO.map(({ Icono, titulo, texto }) => (
            <Incluido key={titulo} Icono={Icono} titulo={titulo} texto={texto} incluido />
          ))}
          {PRODUCT_MODULES.map((m) => (
            <Incluido
              key={m.id}
              Icono={Layers}
              titulo={m.label}
              texto={m.description}
              incluido={Boolean(plan?.modules.includes(m.id))}
            />
          ))}
        </ul>
      </Seccion>

      <Seccion
        id="tu-ia"
        titulo="Usa tu propia IA"
        texto="Conecta tu llave de OpenAI u otro proveedor y tu agente usa tu cuenta en lugar del cupo de fuldu: sin tope y pagando directo a tu proveedor."
      >
        <TuIa modelo={modelo} />
      </Seccion>
    </div>
  );
}

function Resumen({
  plan,
  desde,
  cupoIaUsd,
}: {
  plan: PlanOffer | null;
  desde: string | null;
  cupoIaUsd: number | null;
}) {
  if (!plan) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
        <Layers className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <h2 className="mt-4 text-lg font-semibold">Todavía no tienes un plan</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Elige uno abajo. Elegir no genera ningún cobro.
        </p>
        <a
          href="#cambiar"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-primary-solid px-4 text-sm font-medium text-primary-foreground"
        >
          Ver planes <ArrowRight className="size-4" aria-hidden />
        </a>
      </section>
    );
  }

  const modulos = plan.modules.length;

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border bg-card">
      <div
        className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--primary)_22%,transparent),transparent)]"
        aria-hidden
      />
      <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" aria-hidden />
            Tu plan
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight">{plan.title}</h2>
          {plan.description && (
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{plan.description}</p>
          )}
          <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-2xl font-semibold tabular-nums">{formatCop(plan.priceCents)}</span>
            <span className="text-sm text-muted-foreground">
              {PLAN_PERIOD_LABEL[plan.period].toLowerCase()}
              {plan.periodMonths > 1 && ` · ${formatCop(plan.monthlyPriceCents)}/mes`}
            </span>
          </p>
          {desde && <p className="mt-1 text-xs text-muted-foreground">Desde {fechaLarga(desde)}</p>}
        </div>

        <div className="flex flex-col gap-4 sm:flex-row lg:flex-col xl:flex-row">
          <Dato Icono={Users} etiqueta="Usuarios" valor={plan.maxAgents === null ? "Ilimitados" : `Hasta ${plan.maxAgents}`} />
          <Dato Icono={Cpu} etiqueta="IA al mes" valor={cupoIaUsd === null ? "Sin tope" : `US$ ${numero(cupoIaUsd)}`} />
          <Dato Icono={Layers} etiqueta="Módulos extra" valor={modulos === 0 ? "Solo el núcleo" : `${modulos} incluidos`} />
        </div>
      </div>
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-6 py-3.5 sm:px-8">
        <p className="text-xs text-muted-foreground">Cambiar de plan no genera cobros: hoy no hay pagos en línea.</p>
        <a href="#cambiar" className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground hover:underline">
          Cambiar de plan <ArrowRight className="size-3.5" aria-hidden />
        </a>
      </div>
    </section>
  );
}

function Dato({ Icono, etiqueta, valor }: { Icono: typeof Users; etiqueta: string; valor: string }) {
  return (
    <div className="flex min-w-36 items-center gap-3 rounded-xl border border-border bg-background/60 px-4 py-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icono className="size-4" aria-hidden />
      </span>
      <span>
        <span className="block text-xs text-muted-foreground">{etiqueta}</span>
        <span className="block text-sm font-semibold">{valor}</span>
      </span>
    </div>
  );
}

function Seccion({
  id,
  titulo,
  texto,
  children,
}: {
  id?: string;
  titulo: string;
  texto: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <h2 className="text-base font-semibold">{titulo}</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{texto}</p>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Cuanto se usa de algo, con barra si el plan le pone tope. */
function Medidor({
  Icono,
  titulo,
  valor,
  tope,
}: {
  Icono: typeof Users;
  titulo: string;
  valor: number | null;
  tope: number | null;
}) {
  const porcentaje = valor !== null && tope ? Math.min(100, Math.round((valor / tope) * 100)) : null;
  const lleno = porcentaje !== null && porcentaje >= 100;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icono className="size-4" aria-hidden />
        {titulo}
      </div>
      <p className="mt-3 text-2xl font-semibold tabular-nums">
        {valor ?? "—"}
        {tope !== null && <span className="text-base font-normal text-muted-foreground"> / {tope}</span>}
      </p>
      {porcentaje !== null ? (
        <>
          <div
            className="mt-3 h-2 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label={titulo}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={porcentaje}
          >
            <div
              className={cn("h-full rounded-full", lleno ? "bg-[var(--warning)]" : "bg-primary")}
              style={{ width: `${Math.max(porcentaje, valor ? 3 : 0)}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {lleno ? "Llegaste al tope de tu plan." : `Te quedan ${tope! - (valor ?? 0)}.`}
          </p>
        </>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Sin límite en tu plan.</p>
      )}
    </div>
  );
}

function Incluido({
  Icono,
  titulo,
  texto,
  incluido,
}: {
  Icono: typeof Users;
  titulo: string;
  texto: string;
  incluido: boolean;
}) {
  return (
    <li
      className={cn(
        "flex gap-3 rounded-xl border p-4",
        incluido ? "border-border bg-card" : "border-dashed border-border bg-transparent",
      )}
    >
      <span
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          incluido ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
        )}
      >
        <Icono className="size-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-sm font-medium">
          {titulo}
          {incluido ? (
            <Check className="size-3.5 text-primary" aria-label="Incluido" />
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[11px] font-normal text-muted-foreground">
              <Lock className="size-3" aria-hidden /> No incluido
            </span>
          )}
        </span>
        <span className={cn("mt-1 block text-xs leading-relaxed", incluido ? "text-muted-foreground" : "text-muted-foreground/80")}>
          {texto}
        </span>
      </span>
    </li>
  );
}

/** Si usa su propia IA, cual; si no, por donde empezar. */
function TuIa({ modelo }: { modelo: ModeloDeIa | null }) {
  if (modelo?.activo) {
    const proveedor = proveedorDeDireccion(modelo.baseUrl);
    return (
      <div className="flex flex-col gap-4 rounded-xl border border-primary/30 bg-primary/[0.04] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <KeyRound className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-sm font-semibold">Tu agente usa tu propia IA</p>
            <p className="mt-0.5 text-sm text-muted-foreground">
              <span className="font-mono text-foreground">{modelo.modelo}</span> en{" "}
              {proveedor && proveedor.id !== "propio" ? proveedor.nombre : modelo.baseUrl.replace(/^https?:\/\//, "")}
              {" · "}llave {modelo.pistaDeLaLlave}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">No gasta el cupo de IA de tu plan.</p>
          </div>
        </div>
        <Link
          href="/ajustes/modelo"
          className="inline-flex h-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-muted"
        >
          Administrar
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      {modelo && !modelo.activo && (
        <p className="mb-4 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
          Tienes una llave guardada pero apagada. Hoy tu agente usa el cupo de fuldu.{" "}
          <Link href="/ajustes/modelo" className="font-medium text-foreground underline underline-offset-2">
            Encenderla
          </Link>
        </p>
      )}
      <p className="text-sm font-medium">Elige tu proveedor</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {PROVEEDORES_IA.map((p) => (
          <Link
            key={p.id}
            href={`/ajustes/modelo?proveedor=${p.id}`}
            className="group rounded-lg border border-border px-4 py-3 transition-colors hover:border-primary/40 hover:bg-primary/[0.04]"
          >
            <span className="flex items-center justify-between text-sm font-medium">
              {p.nombre}
              <ArrowRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
            <span className="mt-1 block text-xs leading-snug text-muted-foreground">{p.nota}</span>
          </Link>
        ))}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">
        Tu llave se guarda cifrada y la puedes probar antes de activarla. Si algún día la apagas, tu
        agente vuelve al cupo de fuldu.
      </p>
    </div>
  );
}

function numero(valor: number): string {
  return valor.toLocaleString("es-CO", { maximumFractionDigits: 2 });
}

function fechaLarga(iso: string): string {
  return new Intl.DateTimeFormat("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Bogota",
  }).format(new Date(iso));
}
