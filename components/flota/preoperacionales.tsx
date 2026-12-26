"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ClipboardCheck, Link2, Trash2 } from "lucide-react";

import { deleteEnlaceAction } from "@/lib/actions/preoperacional";
import { confirmar } from "@/lib/confirmar";
import { fechaCorta, fechaYHora, miles, RESULTADO } from "@/lib/flota";
import { EnlaceForm } from "@/components/flota/enlace-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { EnlaceDePreoperacional, ResumenDePreoperacional, Vehiculo } from "@/types";

export const ResultadoBadge = ({ resultado }: { resultado: ResumenDePreoperacional["resultado"] }) => (
  <Badge variant={RESULTADO[resultado].variant}>{RESULTADO[resultado].label}</Badge>
);

/** Quien ya hizo el de hoy y quien no, los enlaces que faltan por usar y los de los dias elegidos. */
export function Preoperacionales({
  businessId,
  vehiculos,
  deHoy,
  hechos,
  enlaces,
  desde,
  hasta,
  ahora,
  puedeHacer,
}: {
  businessId: string;
  vehiculos: readonly Vehiculo[];
  deHoy: readonly ResumenDePreoperacional[];
  /** Los de `desde` a `hasta`, primero el mas reciente. */
  hechos: readonly ResumenDePreoperacional[];
  enlaces: readonly EnlaceDePreoperacional[];
  desde: string;
  hasta: string;
  /** El instante en que se pidio la pagina: los enlaces vencidos no se muestran. */
  ahora: string;
  puedeHacer: boolean;
}) {
  const [pidiendo, setPidiendo] = useState<Vehiculo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  const placa = new Map(vehiculos.map((v) => [v.id, v.placa]));
  const activos = vehiculos.filter((v) => v.estado !== "RETIRADO");
  // Vienen del mas reciente al mas viejo: el que cuenta es el ultimo que se hizo.
  const hoyDe = new Map([...deHoy].reverse().map((p) => [p.vehiculoId, p]));
  const pendientes = activos.filter((v) => !hoyDe.has(v.id)).length;
  const sinUsar = enlaces.filter((e) => !e.preoperacionalId && e.vence > ahora);

  async function anular(e: EnlaceDePreoperacional) {
    const si = await confirmar({
      titulo: "Anular enlace",
      detalle: `El de ${placa.get(e.vehiculoId) ?? "este vehículo"}${e.destinatario ? ` para ${e.destinatario}` : ""} dejará de servir.`,
      accion: "Anular",
      peligro: true,
    });
    if (!si) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteEnlaceAction(businessId, e.id);
      if (!r.ok) setError(r.message);
    });
  }

  if (activos.length === 0 && hechos.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Todavía no hay vehículos en la flota"
        description="Agrega uno para hacerle la inspección antes de salir."
      />
    );
  }

  return (
    <div className="space-y-6">
      {error && <Alert variant="error">{error}</Alert>}

      <section aria-label="Hoy" className="rounded-xl border border-border bg-card">
        <header className="flex flex-wrap items-center justify-between gap-2 p-4">
          <div>
            <h2 className="text-sm font-semibold">Hoy</h2>
            <p className="text-xs tabular-nums text-muted-foreground">
              {pendientes === 0 ? "Todos los vehículos tienen el suyo." : `${activos.length - pendientes} de ${activos.length} hechos`}
            </p>
          </div>
          {puedeHacer && activos.length > 0 && (
            <ButtonLink size="sm" href="/flota/preoperacionales/nuevo">
              <ClipboardCheck aria-hidden />
              Hacer preoperacional
            </ButtonLink>
          )}
        </header>
        <ul className="divide-y divide-border border-t border-border">
          {activos.map((v) => {
            const p = hoyDe.get(v.id);
            return (
              <li key={v.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1 basis-40">
                  <span className="block font-medium">{v.placa}</span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p ? `${p.inspector} · ${fechaYHora(p.creado)}` : [v.marca, v.linea].filter(Boolean).join(" ")}
                  </span>
                </span>
                {p ? (
                  <>
                    <ResultadoBadge resultado={p.resultado} />
                    <Link href={`/flota/preoperacionales/${p.id}`} aria-label={`Ver el de ${v.placa}`} className="font-medium hover:underline">
                      Ver
                    </Link>
                  </>
                ) : (
                  <>
                    <Badge>Pendiente</Badge>
                    {puedeHacer && (
                      <span className="flex gap-2">
                        <Button size="sm" variant="ghost" aria-label={`Pedir a un tercero el de ${v.placa}`} onClick={() => setPidiendo(v)}>
                          <Link2 aria-hidden />
                          Pedir a un tercero
                        </Button>
                        <ButtonLink
                          size="sm"
                          variant="outline"
                          href={`/flota/preoperacionales/nuevo?vehiculo=${v.id}`}
                          aria-label={`Hacer el de ${v.placa}`}
                        >
                          Hacer
                        </ButtonLink>
                      </span>
                    )}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {sinUsar.length > 0 && (
        <section aria-label="Enlaces sin usar" className="rounded-xl border border-border bg-card">
          <h2 className="p-4 text-sm font-semibold">
            Enlaces sin usar <span className="font-normal tabular-nums text-muted-foreground">{sinUsar.length}</span>
          </h2>
          <ul className="divide-y divide-border border-t border-border">
            {sinUsar.map((e) => (
              <li key={e.id} className="flex items-center gap-4 px-4 py-3 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {placa.get(e.vehiculoId) ?? "—"}
                    {e.destinatario && ` · ${e.destinatario}`}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {[`Vence el ${fechaYHora(e.vence)}`, e.contacto, e.notas].filter(Boolean).join(" · ")}
                  </span>
                </span>
                {puedeHacer && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-8 text-muted-foreground"
                    aria-label={`Anular el enlace de ${placa.get(e.vehiculoId) ?? "un vehículo"}`}
                    disabled={ocupado}
                    onClick={() => anular(e)}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Historial" className="rounded-xl border border-border bg-card">
        <header className="flex flex-wrap items-end justify-between gap-3 p-4">
          <h2 className="text-sm font-semibold">Historial</h2>
          <form method="get" className="flex flex-wrap items-end gap-2">
            <label className="text-xs text-muted-foreground">
              Desde
              <Input className="mt-1 h-9" type="date" name="desde" defaultValue={desde} />
            </label>
            <label className="text-xs text-muted-foreground">
              Hasta
              <Input className="mt-1 h-9" type="date" name="hasta" defaultValue={hasta} />
            </label>
            <Button size="sm" variant="outline" type="submit">
              Ver
            </Button>
          </form>
        </header>
        {hechos.length === 0 ? (
          <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">Sin preoperacionales en esos días.</p>
        ) : (
          <Table>
            <TableHead>
              <tr>
                {["Fecha", "Vehículo", "Resultado", "Malos", "Km", "Inspeccionó"].map((c) => (
                  <TableHeaderCell key={c}>{c}</TableHeaderCell>
                ))}
              </tr>
            </TableHead>
            <TableBody>
              {hechos.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">
                    <Link href={`/flota/preoperacionales/${p.id}`} className="font-medium hover:underline">
                      {fechaCorta(p.fecha)}
                    </Link>
                  </TableCell>
                  <TableCell>{placa.get(p.vehiculoId) ?? "—"}</TableCell>
                  <TableCell>
                    <ResultadoBadge resultado={p.resultado} />
                  </TableCell>
                  <TableCell className="tabular-nums">{p.malos}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums">{p.kilometraje == null ? "—" : miles(p.kilometraje)}</TableCell>
                  <TableCell>
                    {p.inspector}
                    {p.porEnlace && <span className="block text-xs text-muted-foreground">Por enlace</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {pidiendo && <EnlaceForm businessId={businessId} vehiculo={pidiendo} onCerrar={() => setPidiendo(null)} />}
    </div>
  );
}
