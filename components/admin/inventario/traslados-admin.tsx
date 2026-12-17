"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus, Trash2 } from "lucide-react";

import { existenciasDelProductoAction, trasladarAction } from "@/lib/actions/ubicaciones";
import { fechaYHora } from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import { nuevaLlave } from "@/lib/inventario-de-la-tienda";
import { AdminButton } from "@/components/admin/admin-button";
import { SelectorDeProducto } from "@/components/admin/inventario/selector-de-producto";
import { Alert } from "@/components/ui/alert";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";
import type { PaginaDeInventario, TrasladoDeInventario, UbicacionDeInventario } from "@/types";

interface Linea {
  productId: string;
  titulo: string;
  sku: string;
  cantidad: string;
  /** Lo que hay del producto en cada ubicacion (para decir cuanto hay en el origen). */
  porUbicacion: Record<string, number> | null;
}

/** Un traslado: de una ubicacion a otra, uno o varios productos, todo o nada. */
export function TrasladoDialog({
  businessId,
  ubicaciones,
  onClose,
  onHecho,
}: {
  businessId: string;
  ubicaciones: UbicacionDeInventario[];
  onClose: () => void;
  onHecho: (t: TrasladoDeInventario) => void;
}) {
  const activas = ubicaciones.filter((u) => u.activa);
  const [origen, setOrigen] = useState(activas.find((u) => !u.principal)?.id ?? activas[0]?.id ?? "");
  const [destino, setDestino] = useState(activas.find((u) => u.principal)?.id ?? activas[1]?.id ?? "");
  const [lineas, setLineas] = useState<Linea[]>([]);
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const llave = useRef(nuevaLlave());

  async function agregar(p: { productId: string; titulo: string; sku: string }) {
    setLineas((ls) => [...ls, { ...p, cantidad: "", porUbicacion: null }]);
    const r = await existenciasDelProductoAction(businessId, p.productId);
    if (!r.ok) return;
    const por = Object.fromEntries(r.valor.ubicaciones.map((u) => [u.ubicacionId, u.cantidad]));
    setLineas((ls) => ls.map((l) => (l.productId === p.productId ? { ...l, porUbicacion: por } : l)));
  }

  const problemas = lineas.map((l) => {
    const n = Number(l.cantidad);
    if (l.cantidad.trim() === "") return "Falta la cantidad";
    if (!Number.isInteger(n) || n <= 0) return "Unidades enteras, mayores que cero";
    const hay = l.porUbicacion?.[origen];
    if (hay != null && n > hay) return `En el origen hay ${formatNumero(hay)}`;
    return null;
  });
  const unidades = lineas.reduce((s, l) => s + (Number(l.cantidad) || 0), 0);
  const listo = origen && destino && origen !== destino && lineas.length > 0 && problemas.every((p) => p == null);

  async function confirmar() {
    if (!listo) return;
    setEnviando(true);
    setError(null);
    const r = await trasladarAction(
      businessId,
      {
        fromLocationId: origen,
        toLocationId: destino,
        lines: lineas.map((l) => ({ productId: l.productId, quantity: Number(l.cantidad) })),
        note: nota.trim() || null,
      },
      llave.current,
    );
    setEnviando(false);
    if (!r.ok) {
      setError(r.message);
      if (r.code !== "CONFLICTO_CONCURRENTE") llave.current = nuevaLlave();
      return;
    }
    onHecho(r.valor);
    onClose();
  }

  const nombre = (id: string) => activas.find((u) => u.id === id)?.nombre ?? "";

  return (
    <Dialog
      title="Trasladar mercancia"
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground" aria-live="polite">
            {listo ? `${formatNumero(unidades)} unidades de ${nombre(origen)} a ${nombre(destino)}` : ""}
          </span>
          <div className="flex gap-2">
            <AdminButton variant="secondary" onClick={onClose} disabled={enviando}>
              Cancelar
            </AdminButton>
            <AdminButton onClick={confirmar} disabled={!listo} loading={enviando}>
              Trasladar
            </AdminButton>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_1fr]">
          <Field label="Sale de" htmlFor="tr-origen">
            <SelectNative id="tr-origen" value={origen} onChange={(e) => setOrigen(e.target.value)}>
              {activas.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </SelectNative>
          </Field>
          <ArrowRight className="mb-3 hidden size-4 text-muted-foreground sm:block" aria-hidden />
          <Field label="Entra a" htmlFor="tr-destino" error={origen === destino ? "Elige otra ubicacion" : undefined}>
            <SelectNative id="tr-destino" value={destino} onChange={(e) => setDestino(e.target.value)}>
              {activas.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </SelectNative>
          </Field>
        </div>

        <SelectorDeProducto
          businessId={businessId}
          etiqueta="Agregar producto al traslado"
          excluir={lineas.map((l) => l.productId)}
          onElegir={(p) => void agregar({ productId: p.id, titulo: p.title, sku: p.sku })}
        />

        {lineas.length > 0 && (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {lineas.map((l, i) => (
              <li key={l.productId} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1 text-sm">
                  <span className="block truncate font-medium">{l.titulo}</span>
                  <span className="text-xs text-muted-foreground">
                    {l.porUbicacion == null
                      ? "Leyendo existencias…"
                      : `En ${nombre(origen)}: ${formatNumero(l.porUbicacion[origen] ?? 0)} · en ${nombre(destino)}: ${formatNumero(
                          l.porUbicacion[destino] ?? 0,
                        )}`}
                  </span>
                  {problemas[i] && l.cantidad.trim() !== "" && (
                    <span className="block text-xs text-destructive">{problemas[i]}</span>
                  )}
                </div>
                <Input
                  type="number"
                  min={1}
                  className="w-24"
                  aria-label={`Cantidad de ${l.titulo}`}
                  value={l.cantidad}
                  onChange={(e) =>
                    setLineas((ls) => ls.map((x) => (x.productId === l.productId ? { ...x, cantidad: e.target.value } : x)))
                  }
                />
                <button
                  type="button"
                  className="text-muted-foreground hover:text-destructive"
                  aria-label={`Quitar ${l.titulo}`}
                  onClick={() => setLineas((ls) => ls.filter((x) => x.productId !== l.productId))}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}

        <Field label="Observaciones" htmlFor="tr-nota" hint="Opcional: guia, quien lo lleva">
          <Input id="tr-nota" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
        </Field>
        {error && <Alert variant="error">{error}</Alert>}
      </div>
    </Dialog>
  );
}

/** Tienda > Inventario > Traslados: el historial y el boton para trasladar. */
export function TrasladosAdmin({
  businessId,
  ubicaciones,
  traslados,
  activas,
  puedeTrasladar,
}: {
  businessId: string;
  ubicaciones: UbicacionDeInventario[];
  traslados: PaginaDeInventario<TrasladoDeInventario> | null;
  /** Si el negocio lleva el stock por ubicacion. */
  activas: boolean;
  puedeTrasladar: boolean;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [hecho, setHecho] = useState<TrasladoDeInventario | null>(null);

  if (!activas) {
    return (
      <p className="mt-6 text-sm text-muted-foreground">
        Para trasladar mercancia, activa primero las ubicaciones en la pestana Ubicaciones.
      </p>
    );
  }

  return (
    <div className="mt-6 space-y-4">
      {abierto && (
        <TrasladoDialog
          businessId={businessId}
          ubicaciones={ubicaciones}
          onClose={() => setAbierto(false)}
          onHecho={(t) => {
            setHecho(t);
            router.refresh();
          }}
        />
      )}
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Cada traslado saca del origen y entra al destino: el total no cambia.</p>
        {puedeTrasladar && ubicaciones.filter((u) => u.activa).length > 1 && (
          <AdminButton onClick={() => setAbierto(true)}>
            <Plus className="size-4" aria-hidden />
            Nuevo traslado
          </AdminButton>
        )}
      </div>
      {hecho && (
        <Alert variant="success">
          {hecho.repetido ? "Ese traslado ya estaba registrado: " : "Trasladado: "}
          {formatNumero(hecho.unidades)} unidades de {hecho.origen} a {hecho.destino}.
        </Alert>
      )}
      <div className="relative overflow-hidden rounded-xl border border-border bg-background">
        {traslados == null ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No se pudo leer el historial de traslados.</p>
        ) : traslados.total === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Todavia no hay traslados.</p>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Cuando</TableHeaderCell>
                <TableHeaderCell>De → a</TableHeaderCell>
                <TableHeaderCell className="text-right">Productos</TableHeaderCell>
                <TableHeaderCell className="text-right">Unidades</TableHeaderCell>
                <TableHeaderCell>Quien</TableHeaderCell>
                <TableHeaderCell>Observaciones</TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {traslados.elementos.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">{fechaYHora(t.creado)}</TableCell>
                  <TableCell>
                    {t.origen} → {t.destino}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(t.lineas)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(t.unidades)}</TableCell>
                  <TableCell className="text-muted-foreground">{t.creadoPorNombre ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{t.nota ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {traslados != null && traslados.total > traslados.tamano && (
          <div className="px-4 pb-4 pt-3">
            <UrlPagination page={traslados.pagina} size={traslados.tamano} total={traslados.total}
              basePath="/admin/inventario/traslados" />
          </div>
        )}
      </div>
    </div>
  );
}
