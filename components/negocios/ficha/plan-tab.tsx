"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Layers, Users, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { SelectNative } from "@/components/ui/select-native";
import { Dato, Fecha } from "@/components/negocios/ficha/dato";
import { assignPlanAction } from "@/lib/actions/plataforma";
import { PRODUCT_MODULES } from "@/lib/modulos";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { PLAN_PERIOD_LABEL, type Plan, type ProductModule } from "@/types";

/**
 * Que plan tiene contratado el negocio, y con que cambiarlo.
 *
 * <h3>Solo se ofrecen planes activos</h3>
 *
 * El desplegable trae los del catalogo vigente. Uno retirado no aparece aunque
 * sea el que el negocio tiene hoy: sigue valiendo para el -no se le toca nada-
 * pero no se puede volver a elegir, que es lo que significa retirarlo. Se ve
 * arriba, con su etiqueta, para que quede claro que lo conserva.
 *
 * <h3>Se confirma antes de cambiar</h3>
 *
 * Un cambio de plan cambia lo que el cliente tiene contratado -su precio, sus
 * modulos y cuantos usuarios puede tener- y el no se entera hasta que lo ve en
 * su panel. El dialogo pone los dos planes uno al lado del otro y nombra lo que
 * pierde, si pierde algo: es la unica forma de que soporte vea el efecto antes
 * de causarlo y no despues.
 */
export function PlanTab({
  businessId,
  plan,
  assignedAt,
  disponibles,
}: {
  businessId: string;
  /** El plan actual, o null si nunca se le asigno uno. */
  plan: Plan | null;
  assignedAt: string | null;
  /** Los del catalogo que hoy se pueden asignar. */
  disponibles: Plan[];
}) {
  const [elegido, setElegido] = useState<string>("");
  const [confirmando, setConfirmando] = useState(false);
  const [guardando, guardar] = useTransition();

  const nuevo = disponibles.find((p) => p.id === elegido) ?? null;
  const esOtro = nuevo !== null && nuevo.id !== plan?.id;

  function asignar() {
    if (!nuevo) return;
    guardar(async () => {
      const r = await assignPlanAction(businessId, nuevo.id);
      setConfirmando(false);
      if (r.error) {
        toast.error(r.error);
        return;
      }
      setElegido("");
      toast.success(`Este negocio queda en el plan "${nuevo.title}".`);
    });
  }

  return (
    <div className="space-y-4">
      {plan ? (
        <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-sm font-medium">{plan.title}</h2>
              {plan.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{plan.description}</p>
              )}
            </div>
            <EstadoBadge activo={plan.active} />
          </div>

          {!plan.active && (
            <p className="mt-3 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
              Este plan esta retirado del catalogo. El negocio lo conserva tal cual —
              su precio, sus modulos y su tope de usuarios siguen valiendo—, pero ya
              no se puede volver a elegir. Si se le cambia, no habra vuelta atras a
              este.
            </p>
          )}

          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Dato label="Precio">
              {formatCop(plan.priceCents)}
              {/* El equivalente mensual solo cuando el periodo no es mensual:
                  repetir el mismo numero dos veces es ruido. */}
              {plan.periodMonths > 1 && (
                <span className="ml-1.5 text-xs text-subtle">
                  ({formatCop(plan.monthlyPriceCents)}/mes)
                </span>
              )}
            </Dato>
            <Dato label="Periodo">{PLAN_PERIOD_LABEL[plan.period]}</Dato>
            <Dato label="Agentes permitidos">
              {plan.maxAgents === null ? (
                "Ilimitados"
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5 text-muted-foreground" aria-hidden />
                  {plan.maxAgents}
                </span>
              )}
            </Dato>
            <Dato label="Plan asignado">
              <Fecha iso={assignedAt} nunca="Sin fecha" />
            </Dato>
            <Dato label="Modulos incluidos" vacio="Solo el nucleo">
              <Modulos modules={plan.modules} />
            </Dato>
            <Dato label="Negocios con este plan">
              {plan.businesses === 1 ? "Solo este" : `${plan.businesses}`}
            </Dato>
          </dl>
        </section>
      ) : (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={Layers}
            title="Sin plan asignado"
            description="Este negocio no tiene ningun plan del catalogo. Puedes asignarle uno aqui abajo; no se le cobra nada, no hay pasarela conectada."
          />
        </div>
      )}

      <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-medium">{plan ? "Cambiar de plan" : "Asignar un plan"}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Solo aparecen los planes activos del catalogo. Asignar uno no cobra ni
          factura: guarda cual tiene y queda anotado en el registro del negocio.
        </p>

        {disponibles.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">
            No hay ningun plan activo en el catalogo. Crea uno en Planes antes de
            asignarlo.
          </p>
        ) : (
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1 space-y-1.5 sm:max-w-xs">
              <label htmlFor="plan" className="text-sm font-medium leading-none">
                Plan
              </label>
              <SelectNative
                id="plan"
                value={elegido}
                disabled={guardando}
                onChange={(e) => setElegido(e.target.value)}
              >
                <option value="">Elige un plan...</option>
                {disponibles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} · {formatCop(p.priceCents)} {PLAN_PERIOD_LABEL[p.period].toLowerCase()}
                    {p.id === plan?.id ? " (el actual)" : ""}
                  </option>
                ))}
              </SelectNative>
            </div>

            <Button
              type="button"
              disabled={!esOtro || guardando}
              onClick={() => setConfirmando(true)}
            >
              {plan ? "Cambiar plan" : "Asignar plan"}
            </Button>
          </div>
        )}

        {nuevo && !esOtro && (
          <p className="mt-3 text-xs text-muted-foreground">
            Ese ya es el plan de este negocio.
          </p>
        )}
      </section>

      {confirmando && nuevo && (
        <Dialog
          title={plan ? `Cambiar a ${nuevo.title}?` : `Asignar ${nuevo.title}?`}
          description={
            plan
              ? `El negocio deja de estar en "${plan.title}".`
              : "El negocio pasa a tener este plan."
          }
          onClose={() => setConfirmando(false)}
        >
          <div className="space-y-4">
            <Comparacion actual={plan} nuevo={nuevo} />

            <p className="text-sm text-muted-foreground">
              El cambio se aplica de inmediato y queda en el registro del negocio,
              firmado como soporte: su dueno puede verlo desde sus Ajustes. No se
              cobra nada — no hay pasarela conectada.
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmando(false)}
                disabled={guardando}
              >
                Cancelar
              </Button>
              <Button type="button" loading={guardando} onClick={asignar}>
                {plan ? "Si, cambiar el plan" : "Si, asignar"}
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  );
}

/**
 * Que gana y que pierde el negocio con el cambio.
 *
 * Los modulos que se van y el tope de agentes que baja se nombran uno a uno.
 * Un "esto cambiara su plan" generico obliga a abrir el catalogo en otra
 * pestana para saber si se le esta quitando PQRS a un restaurante.
 */
function Comparacion({ actual, nuevo }: { actual: Plan | null; nuevo: Plan }) {
  const pierdeModulos = (actual?.modules ?? []).filter((m) => !nuevo.modules.includes(m));

  // Null es "sin tope": pasar de ilimitado a un numero siempre es una bajada, y
  // compararlo como si null fuera cero diria justo lo contrario.
  const bajaElTope =
    nuevo.maxAgents !== null &&
    (actual === null || actual.maxAgents === null || nuevo.maxAgents < actual.maxAgents);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Columna titulo="Ahora" plan={actual} />
        <Columna titulo="Quedaria" plan={nuevo} />
      </div>

      {(pierdeModulos.length > 0 || bajaElTope) && (
        <ul className="space-y-2">
          {pierdeModulos.length > 0 && (
            <li className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
              <XCircle className="mt-0.5 size-3.5 shrink-0 text-[var(--warning)]" aria-hidden />
              <span>
                El plan nuevo no incluye{" "}
                <strong className="font-medium">{nombresDe(pierdeModulos)}</strong>.
                {/* El plan no apaga modulos por si solo: los del negocio se
                    administran en su pestana y siguen como esten. Decir lo
                    contrario haria que soporte creyera que ya lo arreglo. */}{" "}
                Los modulos encendidos del negocio no cambian solos: revisalos en la
                pestana Modulos si hay que ajustarlos.
              </span>
            </li>
          )}
          {bajaElTope && (
            <li className="flex items-start gap-2.5 rounded-lg border border-[var(--warning)]/30 bg-[var(--warning)]/8 px-3 py-2 text-xs">
              <Users className="mt-0.5 size-3.5 shrink-0 text-[var(--warning)]" aria-hidden />
              <span>
                El tope de usuarios baja a{" "}
                <strong className="font-medium">{nuevo.maxAgents}</strong>. Nadie del
                equipo pierde el acceso por esto.
              </span>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

function Columna({ titulo, plan }: { titulo: string; plan: Plan | null }) {
  return (
    <div className="rounded-lg border border-border px-3 py-2.5">
      <p className="text-xs font-medium uppercase tracking-[0.06em] text-subtle">{titulo}</p>
      {plan ? (
        <>
          <p className="mt-1 truncate text-sm font-medium">{plan.title}</p>
          <p className="text-xs text-muted-foreground">
            {formatCop(plan.priceCents)} · {PLAN_PERIOD_LABEL[plan.period].toLowerCase()} ·{" "}
            {plan.maxAgents === null ? "agentes ilimitados" : `${plan.maxAgents} agentes`}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {plan.modules.length === 0 ? "Solo el nucleo" : nombresDe(plan.modules)}
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">Sin plan</p>
      )}
    </div>
  );
}

function Modulos({ modules }: { modules: ProductModule[] }) {
  if (modules.length === 0) return null;

  return (
    <span className="flex flex-wrap gap-1">
      {PRODUCT_MODULES.filter((m) => modules.includes(m.id)).map((m) => (
        <Badge key={m.id} variant="neutral">
          {m.label}
        </Badge>
      ))}
    </span>
  );
}

function EstadoBadge({ activo }: { activo: boolean }) {
  return activo ? (
    <Badge variant="success">
      <CheckCircle2 className="size-3" aria-hidden />
      Activo
    </Badge>
  ) : (
    <Badge variant="neutral">
      <XCircle className="size-3" aria-hidden />
      Retirado
    </Badge>
  );
}

/** Los modulos con el nombre que ve el cliente, no el del enum. */
function nombresDe(modules: ProductModule[]): string {
  return PRODUCT_MODULES.filter((m) => modules.includes(m.id))
    .map((m) => m.label)
    .join(", ");
}
