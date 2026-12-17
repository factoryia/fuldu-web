"use client";

import { useState, useTransition } from "react";

import {
  asignarSedeAction,
  guardarUmbralAction,
} from "@/lib/actions/abastecimiento";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { SedeDeUsuario, SedePos, TeamMember } from "@/types";

/**
 * Lo que configura quien administra el negocio para los pedidos (spec del 24
 * de octubre de 2026): de que sede responde cada persona -solo envia el pedido
 * de esa sede, ABA-05- y desde que porcentaje por encima de lo sugerido la sede
 * tiene que justificar lo que pide (ABA-04).
 */
export function SedesYAjustes({
  businessId,
  sedes,
  equipo,
  asignaciones,
  umbralInicial,
}: {
  businessId: string;
  sedes: SedePos[];
  equipo: TeamMember[];
  asignaciones: SedeDeUsuario[];
  umbralInicial: number;
}) {
  const [sedeDe, setSedeDe] = useState<Record<string, string>>(() =>
    Object.fromEntries(asignaciones.map((a) => [a.userId, a.sede])),
  );
  const [umbral, setUmbral] = useState(String(umbralInicial));
  const [guardado, setGuardado] = useState(umbralInicial);
  const [guardando, startGuardar] = useTransition();

  function asignar(persona: TeamMember, sede: string) {
    const antes = sedeDe[persona.id] ?? "";
    setSedeDe((m) => ({ ...m, [persona.id]: sede }));
    const nombre =
      sedes.find((s) => String(s.idalmacen) === sede)?.sede ?? null;
    startGuardar(async () => {
      const r = await asignarSedeAction(
        businessId,
        persona.id,
        sede || null,
        nombre,
      );
      if (!r.ok) {
        setSedeDe((m) => ({ ...m, [persona.id]: antes }));
        toast.error(r.message);
        return;
      }
      toast.success(
        sede
          ? `${persona.name || persona.email} pide por ${nombre}.`
          : "Sede quitada.",
      );
    });
  }

  function guardarUmbral() {
    const pct = Number(umbral);
    if (!Number.isInteger(pct) || pct < 0 || pct > 500) {
      toast.error("Escribe un porcentaje entero entre 0 y 500.");
      return;
    }
    startGuardar(async () => {
      const r = await guardarUmbralAction(businessId, pct);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setGuardado(r.datos.umbralJustificacionPct);
      toast.success(
        `Desde ahora se justifica lo que pase de lo sugerido más el ${pct} %.`,
      );
    });
  }

  const activos = equipo.filter((p) => p.enabled);

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-base font-medium">Configuración de los pedidos</h2>
        <p className="text-sm text-muted-foreground">
          Solo lo ve quien administra el negocio.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Quién pide por cada sede</h3>
        <p className="text-xs text-muted-foreground">
          Cada persona solo puede enviar el pedido de la sede que le asignes.
          Quien administra el negocio puede enviar el de cualquiera.
        </p>
        {activos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no hay personas en el equipo.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {activos.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
              >
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {p.name || p.email}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.email}
                    {p.role === "BUSINESS_OWNER" &&
                      " · dueño: puede pedir por todas"}
                  </span>
                </span>
                <SelectNative
                  aria-label={`Sede de ${p.name || p.email}`}
                  className="w-64"
                  value={sedeDe[p.id] ?? ""}
                  disabled={guardando}
                  onChange={(e) => asignar(p, e.target.value)}
                >
                  <option value="">Sin sede</option>
                  {sedes.map((s) => (
                    <option key={s.idalmacen} value={String(s.idalmacen)}>
                      {s.sede}
                    </option>
                  ))}
                </SelectNative>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Cuándo pedir justificación</h3>
        <p className="text-xs text-muted-foreground">
          Además de cuando pasa del máximo, la sede justifica lo que pida por
          encima de lo sugerido más este porcentaje, aunque el insumo no tenga
          máximo.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Porcentaje para pedir justificación"
            inputMode="numeric"
            className="w-24"
            value={umbral}
            onChange={(e) => setUmbral(e.target.value)}
          />
          <span className="text-sm text-muted-foreground">
            % sobre lo sugerido
          </span>
          <Button
            size="sm"
            onClick={guardarUmbral}
            loading={guardando}
            disabled={umbral === String(guardado)}
          >
            Guardar
          </Button>
        </div>
      </div>
    </section>
  );
}
