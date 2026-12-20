"use client";

import { useState, useTransition } from "react";
import { Layers } from "lucide-react";

import { variantesDesdeExcelAction } from "@/lib/actions/productos";
import type { AccionDeVariante, PlanDeVariantes } from "@/lib/api";
import { formatCop } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

const ACCION: Record<AccionDeVariante, { texto: string; clase: string }> = {
  AGRUPAR: {
    texto: "Se agrupa",
    clase: "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300",
  },
  YA_ESTABA: { texto: "Ya estaba", clase: "bg-muted text-muted-foreground" },
  CREAR: {
    texto: "Se crea",
    clase:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  SIN_PRECIO: {
    texto: "Sin precio: no se crea",
    clase: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  // Las tres siguientes dejan el producto como esta: el motivo va en `detalle`.
  EN_OTRO_GRUPO: {
    texto: "En otro grupo: no se mueve",
    clase: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  PRESENTACION_DISTINTA: {
    texto: "Otra presentacion: no se cambia",
    clase: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  DATOS_INVALIDOS: {
    texto: "No se toca",
    clase: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
};

/**
 * Variantes del catalogo desde el Excel de productos del sistema del negocio
 * (Lucia, en The Body Shop; 26 oct 2026): el mismo producto en varios tamanos
 * o tonos queda como un solo producto con sus presentaciones, y los tamanos
 * que estan alla y faltan aca se crean con su precio.
 *
 * Primero el plan, sin tocar nada; quien administra desmarca lo que el nombre
 * engana ("SPF 4 Oil Spray" no es un tono) y despues aplica.
 */
export function VariantesDesdeExcel({
  businessId,
  onClose,
}: {
  businessId: string;
  onClose: () => void;
}) {
  const [archivo, setArchivo] = useState<File | null>(null);
  const [plan, setPlan] = useState<PlanDeVariantes | null>(null);
  const [elegidos, setElegidos] = useState<Set<string>>(new Set());
  const [hecho, setHecho] = useState<PlanDeVariantes | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Tambien los productos con varias presentaciones que no estan en mezzi
  // (The Body Shop, 28 oct 2026: en mezzi solo habia una parte de Lucia).
  const [nuevos, setNuevos] = useState(false);
  const [trabajando, startTrabajo] = useTransition();

  function enviar(aplicar: boolean) {
    if (!archivo) return;
    const datos = new FormData();
    datos.append("file", archivo);
    if (nuevos) datos.append("nuevos", "true");
    if (aplicar) {
      datos.append("aplicar", "true");
      for (const g of elegidos) datos.append("grupos", g);
    }
    startTrabajo(async () => {
      setError(null);
      const r = await variantesDesdeExcelAction(businessId, datos);
      if (!r.ok) {
        setError(r.message);
        return;
      }
      if (aplicar) {
        setHecho(r.plan);
      } else {
        setPlan(r.plan);
        setElegidos(new Set(r.plan.grupos.map((g) => g.grupo)));
      }
    });
  }

  function alternar(grupo: string) {
    setElegidos((s) => {
      const copia = new Set(s);
      if (copia.has(grupo)) copia.delete(grupo);
      else copia.add(grupo);
      return copia;
    });
  }

  const marcados = plan ? plan.grupos.filter((g) => elegidos.has(g.grupo)) : [];
  const porCrear = marcados
    .flatMap((g) => g.variantes)
    .filter((v) => v.accion === "CREAR").length;
  const porAgrupar = marcados
    .flatMap((g) => g.variantes)
    .filter((v) => v.accion === "AGRUPAR").length;

  return (
    <Dialog
      title="Variantes desde el Excel de productos"
      description="Une los tamaños y tonos del mismo producto (250 ml y 500 ml; 02 Porcelain y 03 Cream) y crea los que faltan, con el informe de productos de tu sistema (Lucía)."
      onClose={onClose}
      size="xl"
    >
      <div className="w-full space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {hecho ? (
          <div className="space-y-4">
            <Alert variant="success" title="Listo">
              {hecho.grupos.length} productos con variantes: {hecho.agrupados}{" "}
              agrupados y {hecho.creados} creados.
              {(hecho.rechazados ?? 0) > 0 &&
                ` ${hecho.rechazados} quedaron como estaban.`}
            </Alert>
            <div className="flex justify-end">
              <Button onClick={onClose}>Cerrar</Button>
            </div>
          </div>
        ) : !plan ? (
          <div className="space-y-3">
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>En Lucía, descarga el informe de productos en Excel.</li>
              <li>
                Súbelo aquí. Primero verás qué se agrupa y qué se crea; no se
                cambia nada todavía.
              </li>
              <li>Desmarca lo que no sea el mismo producto y pulsa Aplicar.</li>
            </ol>
            <input
              aria-label="Excel de productos"
              type="file"
              accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
              className="block w-full text-sm"
            />
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={nuevos}
                onChange={(e) => setNuevos(e.target.checked)}
              />
              <span>
                Crear también los productos que aún no están en fuldu
                <span className="block text-xs text-muted-foreground">
                  Se crean con el precio, la marca y la categoría de Lucía, sin
                  foto. Las fotos las subes después.
                </span>
              </span>
            </label>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={onClose}
                disabled={trabajando}
              >
                Cancelar
              </Button>
              <Button
                onClick={() => enviar(false)}
                loading={trabajando}
                disabled={!archivo}
              >
                Ver el plan
              </Button>
            </div>
          </div>
        ) : plan.grupos.length === 0 ? (
          <div className="space-y-3">
            <Alert variant="info">
              No encontré productos de tu tienda que vengan en varios tamaños o
              tonos en ese Excel.{" "}
              {nuevos
                ? "Tampoco hay productos nuevos con varias presentaciones y precio."
                : "Solo se agrupan productos que ya tienes en fuldu; si quieres crear los que faltan, marca «Crear también los productos que aún no están en fuldu»."}
            </Alert>
            <div className="flex justify-end">
              <Button onClick={onClose}>Cerrar</Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {plan.grupos.length} productos vienen en varias presentaciones.
              Marcados: {marcados.length} · {porAgrupar} se agrupan · {porCrear}{" "}
              se crean con el precio del Excel y la foto, marca y categoría del
              que ya tienes.
              {plan.grupos.some((g) => g.nuevo) &&
                " Los marcados «Nuevo en fuldu» se crean completos, sin foto."}
            </p>
            <div className="flex gap-3 text-xs">
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() =>
                  setElegidos(new Set(plan.grupos.map((g) => g.grupo)))
                }
              >
                Marcar todos
              </button>
              <button
                type="button"
                className="underline underline-offset-2"
                onClick={() => setElegidos(new Set())}
              >
                Desmarcar todos
              </button>
            </div>
            <ul className="max-h-[55vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
              {plan.grupos.map((g) => (
                <li
                  key={g.grupo}
                  className={cn(
                    "px-3 py-2",
                    !elegidos.has(g.grupo) && "opacity-50",
                  )}
                >
                  <label className="flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={elegidos.has(g.grupo)}
                      onChange={() => alternar(g.grupo)}
                      aria-label={`Agrupar ${g.nombre}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-sm font-medium">
                        <Layers
                          className="size-3.5 shrink-0 text-muted-foreground"
                          aria-hidden
                        />
                        {g.nombre}
                        {g.marca && (
                          <span className="font-normal text-muted-foreground">
                            · {g.marca}
                          </span>
                        )}
                        {g.nuevo && (
                          <span className="rounded bg-violet-50 px-1 text-xs font-normal text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                            Nuevo en fuldu · sin foto
                          </span>
                        )}
                      </span>
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {g.variantes.map((v) => (
                          <span
                            key={`${v.presentacion}-${v.sku ?? v.titulo}`}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-1.5 py-0.5 text-xs"
                            title={v.detalle ? `${v.titulo}: ${v.detalle}` : v.titulo}
                          >
                            <span className="font-medium">
                              {v.presentacion}
                            </span>
                            <span className="tabular-nums text-muted-foreground">
                              {v.precioCents > 0
                                ? formatCop(v.precioCents)
                                : "—"}
                            </span>
                            <span
                              className={cn(
                                "rounded px-1",
                                ACCION[v.accion].clase,
                              )}
                            >
                              {ACCION[v.accion].texto}
                            </span>
                          </span>
                        ))}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setPlan(null)}
                disabled={trabajando}
              >
                Otro archivo
              </Button>
              <Button
                onClick={() => enviar(true)}
                loading={trabajando}
                disabled={marcados.length === 0}
              >
                Aplicar ({marcados.length})
              </Button>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
