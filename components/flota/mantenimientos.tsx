"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Bus, Pencil, Plus, Trash2, Wrench } from "lucide-react";

import { deleteMantenimientoAction } from "@/lib/actions/flota";
import { confirmar } from "@/lib/confirmar";
import { cuandoToca, fechaCorta, MANTENIMIENTO, miles, pesos } from "@/lib/flota";
import { MantenimientoForm } from "@/components/flota/mantenimiento-form";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SearchInput } from "@/components/ui/search-input";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { AvisoDeMantenimiento, Mantenimiento, Vehiculo } from "@/types";

const proximo = (m: Mantenimiento) =>
  [m.proximaFecha && fechaCorta(m.proximaFecha), m.proximoKilometraje != null && `${miles(m.proximoKilometraje)} km`]
    .filter(Boolean)
    .join(" · ") || "—";

function AvisosDeUno({ avisos }: { avisos: readonly AvisoDeMantenimiento[] }) {
  return avisos.map((a) => (
    <Badge key={a.mantenimientoId} variant={a.estado === "VENCIDO" ? "danger" : "warning"}>
      {a.mantenimiento}: {cuandoToca(a)}
    </Badge>
  ));
}

/** Lo que se le ha hecho a un vehiculo, lo mas reciente primero. */
export function HistorialDeMantenimiento({
  businessId,
  vehiculo,
  mantenimientos,
  avisos,
  hoy,
  puedeEditar,
}: {
  businessId: string;
  vehiculo: Vehiculo;
  /** Los de este vehiculo. */
  mantenimientos: readonly Mantenimiento[];
  avisos: readonly AvisoDeMantenimiento[];
  hoy: string;
  puedeEditar: boolean;
}) {
  const [editando, setEditando] = useState<Mantenimiento | "nuevo" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  async function quitar(m: Mantenimiento) {
    const si = await confirmar({
      titulo: "Quitar mantenimiento",
      detalle: `${MANTENIMIENTO[m.tipo]} del ${fechaCorta(m.fecha)}. No se puede deshacer.`,
      accion: "Quitar",
      peligro: true,
    });
    if (!si) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteMantenimientoAction(businessId, m.id);
      if (!r.ok) setError(r.message);
    });
  }

  const anio = hoy.slice(0, 4);
  const gastado = mantenimientos.reduce((n, m) => n + (m.fecha.startsWith(anio) ? (m.costo ?? 0) : 0), 0);

  return (
    <section aria-label="Mantenimiento" className="rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 p-4">
        <div>
          <h2 className="text-sm font-semibold">Mantenimiento</h2>
          {gastado > 0 && (
            <p className="text-xs tabular-nums text-muted-foreground">
              {pesos(gastado)} en {anio}
            </p>
          )}
        </div>
        {puedeEditar && (
          <Button size="sm" variant="outline" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Registrar mantenimiento
          </Button>
        )}
      </header>
      {avisos.length > 0 && (
        <p className="flex flex-wrap gap-2 px-4 pb-4">
          <AvisosDeUno avisos={avisos} />
        </p>
      )}
      {error && (
        <Alert variant="error" className="mx-4 mb-4">
          {error}
        </Alert>
      )}
      {mantenimientos.length === 0 ? (
        <p className="border-t border-border p-6 text-center text-sm text-muted-foreground">Sin mantenimientos registrados.</p>
      ) : (
        <Table>
          <TableHead>
            <tr>
              {["Fecha", "Tipo", "Km", "Costo", "Taller", "Próximo"].map((c) => (
                <TableHeaderCell key={c}>{c}</TableHeaderCell>
              ))}
              {puedeEditar && (
                <TableHeaderCell className="relative">
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              )}
            </tr>
          </TableHead>
          <TableBody>
            {mantenimientos.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="whitespace-nowrap tabular-nums">{fechaCorta(m.fecha)}</TableCell>
                <TableCell>
                  <span className="font-medium">{MANTENIMIENTO[m.tipo]}</span>
                  {m.observaciones && <span className="block max-w-64 text-xs text-muted-foreground">{m.observaciones}</span>}
                </TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">{m.kilometraje == null ? "—" : miles(m.kilometraje)}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">{m.costo == null ? "—" : pesos(m.costo)}</TableCell>
                <TableCell>{m.taller ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">{proximo(m)}</TableCell>
                {puedeEditar && (
                  <TableCell>
                    <span className="flex justify-end">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Editar ${MANTENIMIENTO[m.tipo]} del ${fechaCorta(m.fecha)}`}
                        onClick={() => setEditando(m)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Quitar ${MANTENIMIENTO[m.tipo]} del ${fechaCorta(m.fecha)}`}
                        disabled={ocupado}
                        onClick={() => quitar(m)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </span>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {editando && (
        <MantenimientoForm
          businessId={businessId}
          vehiculo={vehiculo}
          mantenimiento={editando === "nuevo" ? null : editando}
          hoy={hoy}
          onCerrar={() => setEditando(null)}
        />
      )}
    </section>
  );
}

/** Los vehiculos a la izquierda y el historial del elegido a la derecha. Sin elegir, a cuales les toca. */
export function MantenimientosDeFlota({
  businessId,
  vehiculos,
  mantenimientos,
  avisos,
  hoy,
  puedeEditar,
}: {
  businessId: string;
  vehiculos: readonly Vehiculo[];
  mantenimientos: readonly Mantenimiento[];
  avisos: readonly AvisoDeMantenimiento[];
  hoy: string;
  puedeEditar: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [elegido, setElegido] = useState<string | null>(null);
  const porVehiculo = useMemo(() => {
    const mapa = new Map<string, Mantenimiento[]>();
    for (const m of mantenimientos) mapa.set(m.vehiculoId, [...(mapa.get(m.vehiculoId) ?? []), m]);
    return mapa;
  }, [mantenimientos]);

  const buscado = busqueda.trim().toLowerCase();
  const lista = vehiculos.filter(
    (v) =>
      (buscado || v.estado !== "RETIRADO") &&
      [v.placa, v.numeroInterno, v.marca, v.linea].filter(Boolean).join(" ").toLowerCase().includes(buscado),
  );
  const vehiculo = vehiculos.find((v) => v.id === elegido);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[18rem_1fr]">
      <section aria-label="Vehículos" className={cn("rounded-xl border border-border bg-card p-3", vehiculo && "hidden lg:block")}>
        <SearchInput aria-label="Buscar vehículo" placeholder="Buscar placa, móvil o marca" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
        <ul className="mt-2 max-h-[65vh] space-y-1 overflow-y-auto">
          {lista.map((v) => {
            const ultimo = porVehiculo.get(v.id)?.[0];
            return (
              <li key={v.id}>
                <button
                  type="button"
                  aria-pressed={v.id === elegido}
                  onClick={() => setElegido(v.id)}
                  className="flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors hover:bg-accent/60 aria-pressed:bg-accent"
                >
                  <Bus className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{v.placa}</span>
                    <span className="block truncate text-xs text-muted-foreground">{[v.marca, v.linea].filter(Boolean).join(" ")}</span>
                  </span>
                  <span className="text-xs tabular-nums text-muted-foreground">{ultimo ? fechaCorta(ultimo.fecha) : "Sin registro"}</span>
                </button>
              </li>
            );
          })}
          {lista.length === 0 && (
            <li className="p-3 text-sm text-muted-foreground">
              {buscado ? "Nada coincide con la búsqueda." : "Todavía no hay vehículos en la flota."}
            </li>
          )}
        </ul>
      </section>

      {vehiculo ? (
        <div className="min-w-0 space-y-4">
          <button
            type="button"
            onClick={() => setElegido(null)}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Toda la flota
          </button>
          <header className="rounded-xl border border-border bg-card p-4">
            <Link href={`/flota/vehiculos/${vehiculo.id}`} className="text-xl font-semibold hover:underline">
              {vehiculo.placa}
            </Link>
            <p className="text-sm text-muted-foreground">
              {[vehiculo.marca, vehiculo.linea, vehiculo.modelo].filter(Boolean).join(" ")} · {miles(vehiculo.kilometraje)} km
            </p>
          </header>
          <HistorialDeMantenimiento
            key={vehiculo.id}
            businessId={businessId}
            vehiculo={vehiculo}
            mantenimientos={porVehiculo.get(vehiculo.id) ?? []}
            avisos={avisos.filter((a) => a.vehiculoId === vehiculo.id)}
            hoy={hoy}
            puedeEditar={puedeEditar}
          />
        </div>
      ) : avisos.length > 0 ? (
        <section aria-label="Les toca mantenimiento" className="order-first lg:order-none">
          <h2 className="mb-2 text-sm font-semibold">
            Les toca mantenimiento <span className="font-normal tabular-nums text-muted-foreground">{avisos.length}</span>
          </h2>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {avisos.map((a) => (
              <li key={a.mantenimientoId}>
                <button
                  type="button"
                  onClick={() => setElegido(a.vehiculoId)}
                  className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left text-sm transition-colors hover:bg-accent/60"
                >
                  <span className="min-w-0 flex-1 basis-40">
                    <span className="block font-medium">{a.placa}</span>
                    <span className="block text-xs text-muted-foreground">{a.mantenimiento}</span>
                  </span>
                  <Badge variant={a.estado === "VENCIDO" ? "danger" : "warning"}>{cuandoToca(a)}</Badge>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState
          icon={Wrench}
          title="A ningún vehículo le toca mantenimiento"
          description="Elige un vehículo para ver su historial o registrar lo que se le hizo."
        />
      )}
    </div>
  );
}
