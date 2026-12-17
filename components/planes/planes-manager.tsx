"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronRight, Layers, Pencil, Plus, RotateCcw, Users, XCircle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { PlanForm } from "@/components/planes/plan-form";
import { archivePlanAction, restorePlanAction } from "@/lib/actions/planes";
import { PRODUCT_MODULES } from "@/lib/modulos";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { PLAN_PERIOD_LABEL, type Plan, type ProductModule } from "@/types";

/** Que dialogo esta abierto. Solo puede haber uno. */
type Abierto =
  | { que: "crear" }
  | { que: "editar"; plan: Plan }
  | { que: "desactivar"; plan: Plan }
  | null;

/**
 * El catalogo de planes.
 *
 * <h3>Desactivar no es borrar, y la pantalla lo dice</h3>
 *
 * No hay accion de eliminar en ningun sitio, y no es que falte: un plan puede
 * estar asignado a negocios, y borrarlo los dejaria sin plan por una decision
 * comercial que ellos no tomaron. Lo que hay es retirarlo del catalogo: deja de
 * poder elegirse para asignaciones nuevas y los que ya lo tienen siguen igual.
 * El dialogo de confirmacion dice exactamente eso, con el numero de negocios
 * afectados delante, porque retirar el plan de catorce clientes no es lo mismo
 * que retirar uno que no usa nadie.
 *
 * <h3>Los retirados siguen en la tabla</h3>
 *
 * En gris y con su etiqueta, no escondidos. Quien viene a averiguar por que un
 * cliente tiene un plan que ya no se vende tiene que poder encontrarlo.
 */
export function PlanesManager({ planes }: { planes: Plan[] }) {
  const [abierto, setAbierto] = useState<Abierto>(null);
  const [pendiente, ejecutar] = useTransition();

  /** El id del plan sobre el que hay un dialogo abierto: sus botones se apagan. */
  const ocupado =
    abierto?.que === "editar" || abierto?.que === "desactivar" ? abierto.plan.id : null;

  function alternar(plan: Plan) {
    ejecutar(async () => {
      const r = plan.active
        ? await archivePlanAction(plan.id)
        : await restorePlanAction(plan.id);

      setAbierto(null);

      if (!r.ok) {
        toast.error(r.message ?? "No se pudo cambiar el estado del plan.");
        return;
      }
      toast.success(
        plan.active
          ? `"${plan.title}" ya no se puede asignar. Los negocios que lo tienen siguen igual.`
          : `"${plan.title}" vuelve al catalogo.`,
      );
    });
  }

  const nuevo = (
    <Button size="sm" onClick={() => setAbierto({ que: "crear" })}>
      <Plus aria-hidden />
      Nuevo plan
    </Button>
  );

  return (
    <>
      {planes.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={Layers}
            title="Todavia no hay planes"
            description="Un plan dice cuanto cuesta, cada cuanto se renueva, que modulos incluye y cuantos usuarios permite. Sin pasarela de pago: el precio sirve para estimar."
            action={nuevo}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex justify-end">{nuevo}</div>

          {/* Movil */}
          <ul className="space-y-3 md:hidden">
            {planes.map((plan) => (
              <li
                key={plan.id}
                className="rounded-xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <Link
                      href={`/superadmin/planes/${plan.id}`}
                      className={`flex items-center gap-1 hover:underline ${titulo(plan)}`}
                    >
                      <span className="truncate">{plan.title}</span>
                      <ChevronRight
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {formatCop(plan.priceCents)} · {PLAN_PERIOD_LABEL[plan.period]}
                    </p>
                  </div>
                  <EstadoBadge plan={plan} />
                </div>

                <div className="mt-3 space-y-2 border-t border-border pt-3">
                  <Modulos modules={plan.modules} />
                  <p className="text-xs text-muted-foreground">
                    <Tope max={plan.maxAgents} /> ·{" "}
                    <Negocios planId={plan.id} cuantos={plan.businesses} />
                  </p>
                </div>

                <div className="mt-3 flex justify-end gap-1">
                  <Acciones
                    plan={plan}
                    ocupado={ocupado}
                    pendiente={pendiente}
                    onEditar={() => setAbierto({ que: "editar", plan })}
                    onDesactivar={() => setAbierto({ que: "desactivar", plan })}
                    onReactivar={() => alternar(plan)}
                  />
                </div>
              </li>
            ))}
          </ul>

          {/* Escritorio. Sin scroll horizontal: obliga a descubrir columnas. */}
          <div className="hidden overflow-hidden rounded-xl border border-border md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50 text-left">
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Plan</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Precio</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Periodo</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Modulos</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Agentes</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Negocios</th>
                  <th scope="col" className="px-4 py-2.5 font-medium text-muted-foreground">Estado</th>
                  <th scope="col" className="px-4 py-2.5">
                    <span className="sr-only">Acciones</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {planes.map((plan) => (
                  <tr
                    key={plan.id}
                    className="border-b border-border last:border-0 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3">
                      {/* El titulo abre el detalle: quien lo tiene y desde
                          cuando. Envuelve solo el titulo y no la fila entera,
                          que ya lleva botones: una fila-enlace con botones
                          dentro acaba navegando cuando se queria pulsar uno. */}
                      <Link
                        href={`/superadmin/planes/${plan.id}`}
                        className={`hover:underline ${titulo(plan)}`}
                      >
                        {plan.title}
                      </Link>
                      {plan.description && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground">
                          {plan.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatCop(plan.priceCents)}
                      {/* El equivalente mensual solo cuando el periodo no es
                          mensual: repetir el mismo numero dos veces es ruido. */}
                      {plan.periodMonths > 1 && (
                        <span className="block text-xs text-muted-foreground">
                          {formatCop(plan.monthlyPriceCents)}/mes
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">{PLAN_PERIOD_LABEL[plan.period]}</td>
                    <td className="px-4 py-3">
                      <Modulos modules={plan.modules} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <Tope max={plan.maxAgents} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      <Negocios planId={plan.id} cuantos={plan.businesses} />
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge plan={plan} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Acciones
                          plan={plan}
                          ocupado={ocupado}
                          pendiente={pendiente}
                          onEditar={() => setAbierto({ que: "editar", plan })}
                          onDesactivar={() => setAbierto({ que: "desactivar", plan })}
                          onReactivar={() => alternar(plan)}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(abierto?.que === "crear" || abierto?.que === "editar") && (
        <Dialog
          size="lg"
          title={abierto.que === "editar" ? `Editar ${abierto.plan.title}` : "Nuevo plan"}
          description={
            abierto.que === "editar"
              ? "Los cambios valen tambien para los negocios que ya tienen este plan."
              : "Nace activo y se puede asignar desde el momento en que lo guardes."
          }
          onClose={() => setAbierto(null)}
        >
          <PlanForm
            plan={abierto.que === "editar" ? abierto.plan : null}
            onGuardado={(titulo) => {
              setAbierto(null);
              toast.success(
                abierto.que === "editar" ? `"${titulo}" guardado.` : `"${titulo}" creado.`,
              );
            }}
            onCancelar={() => setAbierto(null)}
          />
        </Dialog>
      )}

      {abierto?.que === "desactivar" && (
        <Dialog
          title={`Desactivar ${abierto.plan.title}?`}
          description="Dejara de aparecer entre los planes que se pueden asignar."
          onClose={() => setAbierto(null)}
        >
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {/* El numero va delante: retirar el plan de catorce clientes no es
                  lo mismo que retirar uno que no usa nadie, y la frase generica
                  hace que las dos se lean igual. */}
              {abierto.plan.businesses === 0 ? (
                <>
                  Ahora mismo no lo tiene ningun negocio. El plan no se borra: queda
                  guardado y lo puedes reactivar cuando quieras.
                </>
              ) : (
                <>
                  Los <strong className="text-foreground">{abierto.plan.businesses}</strong>{" "}
                  {abierto.plan.businesses === 1 ? "negocio que lo tiene" : "negocios que lo tienen"}{" "}
                  {abierto.plan.businesses === 1 ? "conserva" : "conservan"} su plan, sus
                  modulos y su tope de usuarios: no se les cambia nada. El plan no se
                  borra y lo puedes reactivar cuando quieras.
                </>
              )}
            </p>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setAbierto(null)}
                disabled={pendiente}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                variant="destructive"
                loading={pendiente}
                onClick={() => alternar(abierto.plan)}
              >
                Si, desactivar
              </Button>
            </div>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** Un plan retirado se lee apagado: sigue ahi, pero ya no se ofrece. */
function titulo(plan: Plan): string {
  return plan.active ? "font-medium" : "font-medium text-muted-foreground";
}

function Acciones({
  plan,
  ocupado,
  pendiente,
  onEditar,
  onDesactivar,
  onReactivar,
}: {
  plan: Plan;
  ocupado: string | null;
  pendiente: boolean;
  onEditar: () => void;
  onDesactivar: () => void;
  onReactivar: () => void;
}) {
  // La fila con un dialogo abierto se congela: el formulario guarda una foto del
  // plan, y cambiarlo por debajo haria que Guardar pisara ese cambio sin verse.
  const bloqueada = ocupado === plan.id || pendiente;

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        disabled={bloqueada}
        aria-label={`Editar ${plan.title}`}
        onClick={onEditar}
      >
        <Pencil aria-hidden />
      </Button>

      {plan.active ? (
        <Button
          variant="ghost"
          size="sm"
          disabled={bloqueada}
          aria-label={`Desactivar ${plan.title}`}
          title="Deja de poder asignarse. Los negocios que lo tienen no se tocan"
          onClick={onDesactivar}
        >
          <XCircle aria-hidden />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          disabled={bloqueada}
          aria-label={`Reactivar ${plan.title}`}
          title="Vuelve al catalogo y se puede volver a asignar"
          onClick={onReactivar}
        >
          <RotateCcw aria-hidden />
        </Button>
      )}
    </>
  );
}

function EstadoBadge({ plan }: { plan: Plan }) {
  return plan.active ? (
    <Badge variant="success">Activo</Badge>
  ) : (
    <Badge variant="neutral">
      <XCircle className="size-3" aria-hidden />
      Retirado
    </Badge>
  );
}

/**
 * Los modulos incluidos, con el nombre que ve el cliente.
 *
 * Salen de PRODUCT_MODULES y no de una lista escrita aqui: es la misma que ve
 * el dueno en su asistente, y una segunda acabaria llamando a las cosas de otra
 * forma que la pantalla de al lado.
 */
function Modulos({ modules }: { modules: ProductModule[] }) {
  if (modules.length === 0) {
    return (
      <span className="text-xs text-muted-foreground" title="Chats, agentes y plantillas">
        Solo el nucleo
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1">
      {PRODUCT_MODULES.filter((m) => modules.includes(m.id)).map((m) => (
        <Badge key={m.id} variant="neutral">
          {m.label}
        </Badge>
      ))}
    </div>
  );
}

/** Null es "sin tope", que no es lo mismo que cero ni que un numero muy grande. */
function Tope({ max }: { max: number | null }) {
  return max === null ? (
    <span className="text-muted-foreground">Ilimitados</span>
  ) : (
    <span className="inline-flex items-center gap-1.5">
      <Users className="size-3.5 text-muted-foreground" aria-hidden />
      {max}
    </span>
  );
}

/**
 * Cuantos negocios tienen el plan, con enlace a cuales.
 *
 * El numero solo dice a cuantos afecta retirarlo; el enlace dice a quienes, que
 * es lo siguiente que se pregunta. Sin negocios no hay a donde ir y se escribe
 * la ausencia en vez de dejar un cero que se lee como "no cargo".
 */
function Negocios({ planId, cuantos }: { planId: string; cuantos: number }) {
  if (cuantos === 0) return <span className="text-muted-foreground">Ninguno</span>;

  return (
    <Link
      href={`/superadmin/planes/${planId}`}
      className="inline-flex items-center gap-1 hover:underline"
    >
      {cuantos}
      <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
    </Link>
  );
}
