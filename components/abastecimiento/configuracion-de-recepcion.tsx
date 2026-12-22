"use client";

import { useState, useTransition } from "react";

import {
  guardarProveedorDeRecepcionAction,
  habilitarSedeDeRecepcionAction,
} from "@/lib/actions/abastecimiento";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import type {
  ProveedorDeRecepcion,
  ProveedorParaGuardar,
  SedeDeRecepcion,
  SedePos,
} from "@/types";

type Acciones = {
  habilitarSede: typeof habilitarSedeDeRecepcionAction;
  guardarProveedor: typeof guardarProveedorDeRecepcionAction;
};

const ACCIONES: Acciones = {
  habilitarSede: habilitarSedeDeRecepcionAction,
  guardarProveedor: guardarProveedorDeRecepcionAction,
};

const VACIO: ProveedorParaGuardar = { name: "", nit: null, posCode: null, enabled: true };

/**
 * Lo que configura quien edita Abastecimiento para recibir proveedor con foto
 * de la factura (spec recepcion-de-proveedor.md): que sedes reciben en Mezzi
 * (REC-03; se empieza por Panama) y los proveedores con su NIT y su codigo de
 * tercero en el POS, que es como Mezzi los reconoce en la factura (REC-02).
 */
export function ConfiguracionDeRecepcion({
  businessId,
  sedes,
  sedesQueReciben,
  proveedores: proveedoresIniciales,
  acciones = ACCIONES,
}: {
  businessId: string;
  sedes: SedePos[];
  sedesQueReciben: SedeDeRecepcion[];
  proveedores: ProveedorDeRecepcion[];
  acciones?: Acciones;
}) {
  const [reciben, setReciben] = useState<Set<string>>(
    () => new Set(sedesQueReciben.map((s) => s.sede)),
  );
  const [proveedores, setProveedores] = useState(proveedoresIniciales);
  const [editando, setEditando] = useState<string | null>(null);
  const [form, setForm] = useState<ProveedorParaGuardar>(VACIO);
  const [ocupado, startTransition] = useTransition();

  function cambiarSede(sede: SedePos, recibe: boolean) {
    const id = String(sede.idalmacen);
    startTransition(async () => {
      const r = await acciones.habilitarSede(businessId, id, sede.sede, recibe);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setReciben(new Set(r.datos.map((s) => s.sede)));
      toast.success(
        recibe
          ? `${sede.sede} ya puede recibir proveedor con foto de la factura.`
          : `${sede.sede} ya no recibe proveedor en Mezzi.`,
      );
    });
  }

  function editar(p: ProveedorDeRecepcion | null) {
    setEditando(p ? p.id : "nuevo");
    setForm(
      p ? { name: p.name, nit: p.nit, posCode: p.posCode, enabled: p.enabled } : VACIO,
    );
  }

  function guardar() {
    if (!form.name.trim()) {
      toast.error("Escribe el nombre del proveedor.");
      return;
    }
    const id = editando && editando !== "nuevo" ? editando : undefined;
    const datos: ProveedorParaGuardar = {
      name: form.name.trim(),
      nit: form.nit?.trim() || null,
      posCode: form.posCode?.trim() || null,
      enabled: form.enabled,
    };
    startTransition(async () => {
      const r = await acciones.guardarProveedor(businessId, datos, id);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setProveedores((lista) =>
        (id ? lista.map((p) => (p.id === id ? r.datos : p)) : [...lista, r.datos]).sort(
          (a, b) => a.name.localeCompare(b.name),
        ),
      );
      setEditando(null);
      toast.success(id ? "Proveedor guardado." : `${r.datos.name} quedó en los proveedores.`);
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4">
      <div>
        <h2 className="text-base font-medium">Recepción de proveedor</h2>
        <p className="text-sm text-muted-foreground">
          Lo que llega directo del proveedor a la sede se recibe con una foto de la factura.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium">Sedes que reciben en Mezzi</h3>
        <p className="text-xs text-muted-foreground">
          Recibe quien tiene asignada la sede y quien pide por todas las sedes.
        </p>
        {sedes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay sedes del POS para mostrar.</p>
        ) : (
          <ul className="grid gap-1 sm:grid-cols-2">
            {sedes.map((s) => {
              const id = String(s.idalmacen);
              return (
                <li key={id}>
                  <label className="flex items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-accent">
                    <Checkbox
                      aria-label={`${s.sede} recibe proveedor`}
                      checked={reciben.has(id)}
                      disabled={ocupado}
                      onChange={(e) => cambiarSede(s, e.target.checked)}
                    />
                    {s.sede}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-medium">Proveedores</h3>
            <p className="text-xs text-muted-foreground">
              Mezzi reconoce al proveedor en la factura por el NIT y, si no lo lee, por el nombre.
            </p>
          </div>
          {editando === null && (
            <Button size="sm" variant="outline" onClick={() => editar(null)}>
              Agregar proveedor
            </Button>
          )}
        </div>

        {editando !== null && (
          <div className="grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
            <Input
              aria-label="Nombre del proveedor"
              placeholder="Nombre, como sale en la factura"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <Input
              aria-label="NIT del proveedor"
              placeholder="NIT"
              inputMode="numeric"
              value={form.nit ?? ""}
              onChange={(e) => setForm({ ...form, nit: e.target.value })}
            />
            <Input
              aria-label="Código del tercero en el POS"
              placeholder="Código en el POS"
              value={form.posCode ?? ""}
              onChange={(e) => setForm({ ...form, posCode: e.target.value })}
            />
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={guardar} loading={ocupado}>
                Guardar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditando(null)} disabled={ocupado}>
                Cancelar
              </Button>
            </div>
            {editando !== "nuevo" && (
              <label className="flex items-center gap-2 text-sm sm:col-span-4">
                <Checkbox
                  aria-label="Proveedor activo"
                  checked={form.enabled}
                  onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
                />
                Activo: Mezzi lo propone al leer las facturas
              </label>
            )}
          </div>
        )}

        {proveedores.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay proveedores.</p>
        ) : (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {proveedores.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">
                    {p.name}
                    {!p.enabled && <span className="text-muted-foreground"> · inactivo</span>}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">
                    {p.nit ? `NIT ${p.nit}` : "Sin NIT"}
                    {p.posCode ? ` · POS ${p.posCode}` : " · sin código en el POS"}
                  </span>
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Editar ${p.name}`}
                  disabled={editando !== null}
                  onClick={() => editar(p)}
                >
                  Editar
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
