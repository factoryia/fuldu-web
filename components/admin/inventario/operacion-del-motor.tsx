"use client";

import { useEffect, useState, useTransition } from "react";

import { confirmar } from "@/lib/confirmar";
import {
  guardarVinculosConLuciaAction,
  operarMotorAction,
  vinculosConLuciaAction,
} from "@/lib/actions/despacho-del-pedido";
import type { VinculosConLucia } from "@/lib/admin/despacho-del-pedido";
import type { DispatchStatus } from "@/lib/admin/reglas-de-despacho";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * Motor de despacho, Fase 2: el interruptor que lo usa en los pedidos reales del negocio y el vinculo de cada ubicacion
 * con su sucursal de Lucia (el subsidiary_id que da Lucia, nunca un nombre).
 */
export function OperacionDelMotor({
  businessId,
  estado,
  puedeEncender,
  puedeVincular,
}: {
  businessId: string;
  estado: DispatchStatus;
  puedeEncender: boolean;
  puedeVincular: boolean;
}) {
  const [actual, setActual] = useState(estado);
  const [ocupado, iniciar] = useTransition();
  const activo = actual.operational === "ACTIVO";

  return (
    <div className="mt-4 space-y-4">
      <section aria-labelledby="motor-operativo" className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <h2 id="motor-operativo" className="flex flex-wrap items-center gap-2 text-sm font-medium">
          Pedidos reales
          <StatusBadge tone={activo ? "active" : "inactive"} label={activo ? "Motor encendido" : "Motor apagado"} />
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {activo
            ? "Cada pedido recibe una recomendacion de ubicaciones que el equipo acepta o cambia en Pedidos. Las unidades salen de la asignacion: al pagar (pago anticipado) o al iniciar la preparacion (contra entrega)."
            : "Las ventas descuentan como siempre, por la prioridad global de las ubicaciones. Encenderlo no cambia pedidos ya pagados."}
        </p>
        {!activo && !actual.activationAvailable && actual.pending.length > 0 && (
          <Alert variant="info" title="Para encenderlo" className="mt-3">
            <ul className="list-disc space-y-0.5 pl-4">
              {actual.pending.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </Alert>
        )}
        {puedeEncender && (
          <div className="mt-3">
            <AdminButton
              type="button"
              size="sm"
              variant={activo ? "secondary" : "primary"}
              loading={ocupado}
              disabled={!activo && !actual.activationAvailable}
              onClick={async () => {
                const si = await confirmar(
                  activo
                    ? {
                        titulo: "¿Apagar el motor?",
                        detalle: "Los pedidos vuelven al descuento de siempre; las asignaciones guardadas se conservan.",
                        accion: "Apagar motor",
                      }
                    : {
                        titulo: "¿Usar el motor en los pedidos reales?",
                        detalle: "Desde ahora cada pedido se asigna por destino y se registra en Lucia desde su despacho.",
                        accion: "Usar el motor",
                      },
                );
                if (!si) return;
                iniciar(async () => {
                  const r = await operarMotorAction(businessId, !activo);
                  if (r.ok) {
                    setActual(r.estado);
                    toast(r.estado.operational === "ACTIVO" ? "Motor encendido." : "Motor apagado.", "success");
                  } else toast(r.message, "error");
                });
              }}
            >
              {activo ? "Apagar el motor" : "Usar el motor en los pedidos reales"}
            </AdminButton>
          </div>
        )}
      </section>

      <SucursalesDeLucia businessId={businessId} puedeVincular={puedeVincular} />
    </div>
  );
}

function SucursalesDeLucia({ businessId, puedeVincular }: { businessId: string; puedeVincular: boolean }) {
  const [v, setV] = useState<VinculosConLucia | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<Record<string, string>>({});
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    let vivo = true;
    vinculosConLuciaAction(businessId).then((r) => {
      if (!vivo) return;
      if (r.ok) {
        setV(r.vinculos);
        setBorrador(Object.fromEntries(r.vinculos.ubicaciones.map((u) => [u.ubicacion, u.sucursal?.toString() ?? ""])));
      } else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId]);

  if (error) return <Alert variant="error">{error}</Alert>;
  if (!v) return null;

  const cambios = v.ubicaciones.filter((u) => (u.sucursal?.toString() ?? "") !== (borrador[u.ubicacion] ?? "").trim());
  const invalidos = cambios.filter((u) => {
    const t = (borrador[u.ubicacion] ?? "").trim();
    return t !== "" && !/^[1-9]\d{0,17}$/.test(t);
  });

  return (
    <section aria-labelledby="sucursales-lucia" className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <h2 id="sucursales-lucia" className="text-sm font-medium">
        Sucursales de Lucia
      </h2>
      <p className="mt-1 text-xs text-muted-foreground">
        {v.conectado
          ? `Cada ubicacion con su sucursal en Lucia${v.empresa ? ` (empresa ${v.empresa})` : ""}: el numero (subsidiary_id) que da Lucia. Un pedido se registra con la sucursal de donde sale la mercancia; si sale de dos sucursales distintas, no se registra hasta resolverlo.`
          : "El negocio no tiene Lucia conectada. Puedes dejar los vinculos listos para cuando la conecte."}
      </p>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr>
            <th className="py-1 pr-3 font-medium">Ubicacion</th>
            <th className="py-1 pr-3 font-medium">Sucursal de Lucia</th>
            <th className="py-1 font-medium">Estado</th>
          </tr>
        </thead>
        <tbody>
          {v.ubicaciones.map((u) => (
            <tr key={u.ubicacion} className="border-t border-border align-top">
              <td className="py-2 pr-3">
                {u.nombre}
                {!u.activa && <span className="block text-xs text-muted-foreground">Inactiva</span>}
              </td>
              <td className="py-2 pr-3">
                <Input
                  aria-label={`Sucursal de Lucia de ${u.nombre}`}
                  inputMode="numeric"
                  placeholder="Sin vincular"
                  className="w-36"
                  disabled={!puedeVincular}
                  value={borrador[u.ubicacion] ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, [u.ubicacion]: e.target.value }))}
                />
              </td>
              <td className="py-2">
                <StatusBadge
                  tone={u.estado === "VINCULADA" ? "active" : u.estado === "INCONSISTENTE" ? "low" : "neutral"}
                  label={u.estado === "VINCULADA" ? "Vinculada" : u.estado === "INCONSISTENTE" ? "Revisar" : "Sin vinculo"}
                />
                {u.detalle && <span className="mt-1 block text-xs text-muted-foreground">{u.detalle}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {invalidos.length > 0 && (
        <p className="mt-2 text-xs text-[var(--warning,#b45309)]">
          La sucursal es un numero entero mayor que cero (o en blanco para quitar el vinculo).
        </p>
      )}
      {puedeVincular && (
        <div className="mt-3">
          <AdminButton
            type="button"
            size="sm"
            loading={ocupado}
            disabled={cambios.length === 0 || invalidos.length > 0}
            onClick={() =>
              iniciar(async () => {
                const enviar: Record<string, number | null> = {};
                for (const u of cambios) {
                  const t = (borrador[u.ubicacion] ?? "").trim();
                  enviar[u.ubicacion] = t === "" ? null : Number(t);
                }
                const r = await guardarVinculosConLuciaAction(businessId, enviar);
                if (r.ok) {
                  setV(r.vinculos);
                  toast("Vinculos guardados.", "success");
                } else toast(r.message, "error");
              })
            }
          >
            Guardar vinculos
          </AdminButton>
        </div>
      )}
    </section>
  );
}
