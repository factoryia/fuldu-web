"use client";

import Link from "next/link";

import type { FichaDelKit } from "@/lib/api";
import type { StatusTone } from "@/lib/admin/nav";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/ui/status-badge";

/**
 * La ficha de un kit o combo en el panel (V307): su estado, si se puede vender
 * y por que no, sus unidades por ubicacion y su composicion.
 *
 * La composicion no se edita aqui: la oficial es la de Lucia y entra con
 * Productos > Lucia > Importar kits y combos.
 */

const ESTADO: Record<string, { label: string; tone: StatusTone }> = {
  COMPLETA: { label: "Composicion completa", tone: "active" },
  INCOMPLETA: { label: "Composicion incompleta", tone: "pending" },
  SIN_COMPONENTES: { label: "Sin componentes", tone: "cancelled" },
  PENDIENTE: { label: "Pendiente de conciliar", tone: "pending" },
};

const MOTIVO: Record<string, string> = {
  NO_HABILITADO: "La venta de kits no esta habilitada para el negocio (la habilita la plataforma).",
  SIN_COMPONENTES: "Lucia no le da ningun componente.",
  INCOMPLETO: "Tiene componentes sin vincular.",
  PENDIENTE_DE_CONCILIACION: "La ultima importacion trajo otra composicion que falta conciliar.",
  COMPONENTE_INVALIDO: "Un componente no es valido.",
  COMPONENTE_INACTIVO: "Un componente no esta activo.",
};

const METODO: Record<string, string> = {
  CODIGO_Y_BARRAS: "Codigo y codigo de barras",
  CODIGO_Y_NOMBRE: "Codigo y nombre",
  MANUAL: "Elegido a mano",
  PENDIENTE: "Sin vincular",
};

export function FichaDelKitAdmin({ kit }: { kit: FichaDelKit }) {
  const estado = ESTADO[kit.estado] ?? { label: kit.estado, tone: "neutral" as const };
  const nombre = kit.tipo === "COMBO" ? "combo" : "kit";
  return (
    <div className="mt-6 max-w-3xl space-y-6 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge tone={estado.tone} label={estado.label} />
        <StatusBadge
          tone={kit.vendible ? "active" : "cancelled"}
          label={kit.vendible ? "Se puede vender" : "No se vende"}
        />
        {kit.luciaId != null && <span className="text-xs text-muted-foreground">Lucia #{kit.luciaId}</span>}
      </div>

      {!kit.vendible && (
        <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-muted-foreground">
          {(kit.motivo && MOTIVO[kit.motivo]) ?? kit.detalle ?? "No se puede vender."}
          {kit.detalle && kit.motivo && MOTIVO[kit.motivo] && kit.detalle !== MOTIVO[kit.motivo] && (
            <span className="block text-xs">{kit.detalle}</span>
          )}
        </p>
      )}

      <section>
        <h3 className="font-medium">Unidades</h3>
        <p className="text-muted-foreground">
          {kit.disponible} {kit.disponible === 1 ? "unidad completa" : "unidades completas"} sumando las ubicaciones que
          venden en linea. Cada unidad sale entera de una ubicacion; es una cifra teorica: los componentes se comparten
          con sus ventas sueltas y con otros kits.
        </p>
        {kit.porUbicacion.length > 0 && (
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-3">
            {kit.porUbicacion.map((u) => (
              <li key={u.ubicacionId} className="flex justify-between gap-2">
                <span className="truncate text-muted-foreground">{u.nombre}</span>
                <span className={cn("tabular-nums", u.unidades === 0 && "text-muted-foreground")}>{u.unidades}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="font-medium">Este {nombre} incluye</h3>
        {kit.componentes.length === 0 ? (
          <p className="text-muted-foreground">Lucia no le da ningun componente.</p>
        ) : (
          <table className="mt-2 w-full text-left">
            <thead className="text-xs text-muted-foreground">
              <tr>
                <th className="py-1 pr-2 font-normal">Cant.</th>
                <th className="py-1 pr-2 font-normal">Producto</th>
                <th className="py-1 pr-2 font-normal">Vinculo</th>
                <th className="py-1 font-normal">Unidades</th>
              </tr>
            </thead>
            <tbody>
              {kit.componentes.map((c) => (
                <tr key={c.posicion} className="border-t border-border align-top">
                  <td className="py-2 pr-2 tabular-nums">{c.cantidad}</td>
                  <td className="py-2 pr-2">
                    {c.productoId ? (
                      <Link href={`/admin/productos/${c.productoId}`} className="hover:underline">
                        {c.titulo ?? c.nombreEnLucia ?? c.codigo}
                      </Link>
                    ) : (
                      <span>{c.nombreEnLucia ?? c.codigo ?? "Sin nombre"}</span>
                    )}
                    <span className="block text-xs text-muted-foreground">
                      {[c.codigo && `Codigo ${c.codigo}`, c.luciaId != null && `Lucia #${c.luciaId}`]
                        .filter(Boolean)
                        .join(" · ")}
                      {c.productoId && !c.activo && " · inactivo"}
                      {c.productoId && !c.publicado && " · oculto (no importa para el kit)"}
                    </span>
                  </td>
                  <td className="py-2 pr-2">
                    <span className={cn(c.metodo === "PENDIENTE" && "text-destructive")}>
                      {METODO[c.metodo] ?? c.metodo}
                    </span>
                    {c.metodo === "PENDIENTE" && c.detalle && (
                      <span className="block text-xs text-muted-foreground">{c.detalle}</span>
                    )}
                  </td>
                  <td className="py-2 tabular-nums">
                    {c.sinControl ? (
                      <span className="text-destructive">Sin control (cuenta como agotado)</span>
                    ) : (
                      <span className={cn(c.limita && "text-destructive")}>
                        {c.existencias ?? 0}
                        {c.limita && " · limita"}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          La composicion oficial es la de Lucia: se actualiza con Productos &gt; Lucia &gt; Importar kits y combos.
        </p>
      </section>

      {kit.inconsistencias.length > 0 && (
        <section>
          <h3 className="font-medium">Para revisar</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
            {kit.inconsistencias.map((i, n) => (
              <li key={n}>{i}</li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
