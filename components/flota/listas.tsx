"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";

import { saveElementoAction } from "@/lib/actions/flota";
import { LISTA_DE_FLOTA } from "@/lib/flota";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import type { ElementoDeCatalogo, ListaDeFlota } from "@/types";

/** Las opciones con las que se llenan las fichas: que cursos, que tipos de GPS y con que se paga el combustible. */
export function ListasDeFlota({
  businessId,
  catalogo,
  puede,
}: {
  businessId: string;
  catalogo: readonly ElementoDeCatalogo[];
  /** Los cursos son de los conductores; las otras dos, de los vehiculos. */
  puede: { vehiculos: boolean; conductores: boolean };
}) {
  const [clase, setClase] = useState<ListaDeFlota>("CURSO");
  const [editando, setEditando] = useState<ElementoDeCatalogo | "nuevo" | null>(null);
  const suyos = catalogo.filter((e) => e.clase === clase);
  const puedeEditar = clase === "CURSO" ? puede.conductores : puede.vehiculos;

  return (
    <section aria-label="Listas" className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 p-4">
        <Tabs
          tabs={(Object.keys(LISTA_DE_FLOTA) as ListaDeFlota[]).map((id) => ({ id, label: LISTA_DE_FLOTA[id] }))}
          active={clase}
          onChange={(id) => setClase(id as ListaDeFlota)}
          className="overflow-x-auto"
        />
        {puedeEditar && (
          <Button size="sm" variant="outline" onClick={() => setEditando("nuevo")}>
            <Plus aria-hidden />
            Agregar
          </Button>
        )}
      </header>
      <Table>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Nombre</TableHeaderCell>
            <TableHeaderCell>Código</TableHeaderCell>
            {clase === "CURSO" && <TableHeaderCell>Se repite</TableHeaderCell>}
            <TableHeaderCell>Estado</TableHeaderCell>
            {puedeEditar && (
              <TableHeaderCell className="relative">
                <span className="sr-only">Acciones</span>
              </TableHeaderCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {suyos.map((e) => (
            <TableRow key={e.id}>
              <TableCell>
                <span className="font-medium">{e.nombre}</span> {e.conCarne && <Badge>Con carné</Badge>}
                {e.descripcion && <span className="block text-xs text-muted-foreground">{e.descripcion}</span>}
              </TableCell>
              <TableCell>{e.codigo ?? "—"}</TableCell>
              {clase === "CURSO" && <TableCell className="whitespace-nowrap">{e.meses ? `Cada ${e.meses} meses` : "No vence"}</TableCell>}
              <TableCell>
                <Badge variant={e.activo ? "success" : "neutral"}>{e.activo ? "Activo" : "Apagado"}</Badge>
              </TableCell>
              {puedeEditar && (
                <TableCell>
                  <span className="flex justify-end">
                    <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Editar ${e.nombre}`} onClick={() => setEditando(e)}>
                      <Pencil aria-hidden />
                    </Button>
                  </span>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {editando && (
        <ElementoForm
          businessId={businessId}
          clase={clase}
          elemento={editando === "nuevo" ? null : editando}
          orden={Math.min(999, 1 + Math.max(0, ...suyos.map((e) => e.orden)))}
          onCerrar={() => setEditando(null)}
        />
      )}
    </section>
  );
}

function ElementoForm({
  businessId,
  clase,
  elemento,
  orden,
  onCerrar,
}: {
  businessId: string;
  clase: ListaDeFlota;
  elemento: ElementoDeCatalogo | null;
  /** El que le toca a uno nuevo: el ultimo. */
  orden: number;
  onCerrar: () => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim() || null;
    const meses = texto("meses");
    setError(null);
    startTransition(async () => {
      const r = await saveElementoAction(businessId, elemento?.id ?? null, {
        clase,
        nombre: texto("nombre") ?? "",
        codigo: texto("codigo"),
        descripcion: texto("descripcion"),
        meses: meses == null ? null : Number(meses),
        conCarne: datos.has("conCarne"),
        activo: datos.has("activo"),
        orden: Number(texto("orden") ?? 0),
      });
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={elemento ? `Editar ${elemento.nombre}` : "Agregar"}
      description={LISTA_DE_FLOTA[clase]}
      onClose={onCerrar}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-elemento" loading={guardando}>
            Guardar
          </Button>
        </div>
      }
    >
      <form id="flota-elemento" onSubmit={guardar} aria-label="Elemento" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Nombre *" htmlFor="elem-nombre" className="sm:col-span-2">
          <Input className="h-10" name="nombre" required maxLength={80} defaultValue={elemento?.nombre ?? ""} />
        </Field>
        <Field label="Código" htmlFor="elem-codigo">
          <Input className="h-10" name="codigo" maxLength={20} defaultValue={elemento?.codigo ?? ""} />
        </Field>
        <Field label="Orden" htmlFor="elem-orden">
          <Input className="h-10" name="orden" type="number" min={0} max={999} defaultValue={elemento?.orden ?? orden} />
        </Field>
        {clase === "CURSO" && (
          <Field label="Se repite cada (meses)" htmlFor="elem-meses" hint="Vacío si no vence." className="sm:col-span-2">
            <Input className="h-10" name="meses" type="number" min={1} max={120} defaultValue={elemento?.meses ?? ""} />
          </Field>
        )}
        <Field label="Descripción" htmlFor="elem-descripcion" className="sm:col-span-2">
          <textarea name="descripcion" rows={2} maxLength={300} defaultValue={elemento?.descripcion ?? ""} className="admin-control h-auto w-full py-2" />
        </Field>
        <div className="space-y-2 sm:col-span-2">
          {clase === "CURSO" && (
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="conCarne" defaultChecked={elemento?.conCarne} />
              Exige número de carné
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="activo" defaultChecked={elemento?.activo ?? true} />
            Activo: sale para elegir. Apagarlo no cambia lo que ya lo usa.
          </label>
        </div>
      </form>
    </Dialog>
  );
}
