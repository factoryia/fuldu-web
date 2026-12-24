"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet } from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import { reporteDeImportacionAction, revertirImportacionAction } from "@/lib/actions/importacion-de-existencias";
import { fechaYHora } from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import { csvDeNoRevertidos, descargarTexto } from "@/lib/inventario-de-la-tienda";
import { AdminButton } from "@/components/admin/admin-button";
import { ImportarExistencias } from "@/components/admin/inventario/importar-existencias";
import { Alert } from "@/components/ui/alert";
import { StatusBadge } from "@/components/ui/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";
import type { NoRevertido, PaginaDeInventario, RegistroDeImportacion } from "@/types";

/** "1 existencia volvio", "3 existencias volvieron". */
function existencias(n: number, uno: string, varios: string): string {
  return `${formatNumero(n)} ${n === 1 ? `existencia ${uno}` : `existencias ${varios}`}`;
}

/**
 * Tienda > Inventario > Importaciones: importar existencias desde Excel y el
 * historial de lo importado, con su reporte y la opcion de revertir.
 */
export function ImportacionesAdmin({
  businessId,
  importaciones,
  delNegocio,
  puedeImportar,
}: {
  businessId: string;
  importaciones: PaginaDeInventario<RegistroDeImportacion> | null;
  /** false si el stock lo manda Lucia: no se importa aqui. */
  delNegocio: boolean;
  puedeImportar: boolean;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<{ tono: "success" | "error" | "warning"; texto: string } | null>(null);
  const [noRevertidos, setNoRevertidos] = useState<NoRevertido[]>([]);
  // Una reversion a la vez: el boton no manda dos.
  const [revirtiendo, setRevirtiendo] = useState<string | null>(null);
  // Y una pregunta a la vez: el segundo clic llega antes de que cambie el estado.
  const ocupado = useRef(false);

  async function revertir(r: RegistroDeImportacion) {
    if (ocupado.current) return;
    ocupado.current = true;
    if (
      !(await confirmar({
        titulo: "¿Revertir esta importación?",
        detalle:
          "Cada existencia que puso vuelve a lo de antes y los productos que no llevaban stock vuelven a no llevarlo. Lo que cambió después (una venta, un traslado) no se toca. La historia no se borra.",
        accion: "Revertir importación",
        peligro: true,
      }))
    ) {
      ocupado.current = false;
      return;
    }
    setRevirtiendo(r.id);
    setNoRevertidos([]);
    try {
      const x = await revertirImportacionAction(businessId, r.id);
      if (!x.ok) {
        setMensaje({ tono: "error", texto: x.message });
        return;
      }
      const dejados = x.valor.noRevertidos ?? [];
      setNoRevertidos(dejados);
      setMensaje({
        tono: x.valor.saltados > 0 ? "warning" : "success",
        texto: x.valor.yaEstaba
          ? "Esa importacion ya estaba revertida."
          : x.valor.saltados > 0
            ? `Revertida en parte: ${existencias(x.valor.revertidos, "volvio", "volvieron")}; ${existencias(x.valor.saltados, "habia cambiado", "habian cambiado")} despues y se dejaron como estaban.`
            : `Revertida: ${existencias(x.valor.revertidos, "volvio", "volvieron")} a lo de antes.`,
      });
      router.refresh();
    } finally {
      ocupado.current = false;
      setRevirtiendo(null);
    }
  }

  async function reporte(r: RegistroDeImportacion) {
    const x = await reporteDeImportacionAction(businessId, r.id);
    if (!x.ok) {
      setMensaje({ tono: "error", texto: x.message });
      return;
    }
    descargarTexto(`importacion-${r.aplicada.slice(0, 10)}.csv`, x.valor.replace(/^\uFEFF/, ""));
  }

  return (
    <div className="mt-6 space-y-4">
      {abierto && (
        <ImportarExistencias
          businessId={businessId}
          onClose={() => setAbierto(false)}
          onImportada={() => router.refresh()}
        />
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Carga las existencias desde el Excel de tu sistema, por ubicacion. Antes de importar ves que cambia; nada se
          crea ni se adivina, y cada importacion se puede revertir.
        </p>
        {puedeImportar && delNegocio && (
          <AdminButton onClick={() => setAbierto(true)}>
            <FileSpreadsheet className="size-4" aria-hidden />
            Importar desde Excel
          </AdminButton>
        )}
      </div>
      {!delNegocio && (
        <Alert variant="info" title="El stock lo actualiza Lucia">
          Con Lucia conectada, las existencias llegan de Lucia: importar aqui las pisaria el siguiente aviso.
        </Alert>
      )}
      {mensaje && <Alert variant={mensaje.tono}>{mensaje.texto}</Alert>}
      {noRevertidos.length > 0 && (
        <div className="rounded-xl border border-border bg-background p-4" data-testid="no-revertidos">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">No se revirtieron ({formatNumero(noRevertidos.length)})</p>
            <AdminButton
              variant="ghost"
              size="sm"
              onClick={() => descargarTexto("no-revertidos.csv", csvDeNoRevertidos(noRevertidos))}
            >
              Descargar lista
            </AdminButton>
          </div>
          <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto text-sm">
            {noRevertidos.slice(0, 50).map((n, i) => (
              <li key={`${n.productId}-${n.ubicacion ?? "todo"}-${i}`}>
                <span className="font-medium">{n.producto ?? n.sku ?? n.productId}</span>
                {n.ubicacion && <span className="text-muted-foreground"> · {n.ubicacion}</span>}
                <span className="block text-xs text-muted-foreground">{n.motivo}</span>
              </li>
            ))}
          </ul>
          {noRevertidos.length > 50 && (
            <p className="mt-2 text-xs text-muted-foreground">
              Y {formatNumero(noRevertidos.length - 50)} mas en la lista descargable.
            </p>
          )}
        </div>
      )}
      <div className="relative overflow-hidden rounded-xl border border-border bg-background">
        {importaciones == null ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">No se pudo leer el historial.</p>
        ) : importaciones.total === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-foreground">Todavia no hay importaciones.</p>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Importada</TableHeaderCell>
                <TableHeaderCell>Archivo</TableHeaderCell>
                <TableHeaderCell>Foto del</TableHeaderCell>
                <TableHeaderCell className="text-right">Cambios</TableHeaderCell>
                <TableHeaderCell className="text-right">No entraron</TableHeaderCell>
                <TableHeaderCell>Quien</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell className="text-right">
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {importaciones.elementos.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="whitespace-nowrap tabular-nums">{fechaYHora(r.aplicada)}</TableCell>
                  <TableCell className="max-w-56 truncate">{r.archivo ?? "—"}</TableCell>
                  <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">{fechaYHora(r.foto)}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatNumero(r.celdasQueCambian)}
                    <span className="block text-xs text-muted-foreground">{formatNumero(r.productos)} productos</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(r.celdasRechazadas + r.celdasOmitidas)}</TableCell>
                  <TableCell className="text-muted-foreground">{r.aplicadaPorNombre ?? "—"}</TableCell>
                  <TableCell>
                    <StatusBadge
                      tone={r.estado === "REVERTED" ? "cancelled" : "active"}
                      label={r.estado === "REVERTED" ? "Revertida" : "Aplicada"}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <AdminButton variant="ghost" size="sm" onClick={() => reporte(r)}>
                        Reporte
                      </AdminButton>
                      {puedeImportar && delNegocio && r.estado === "APPLIED" && (
                        <AdminButton
                          variant="ghost"
                          size="sm"
                          onClick={() => revertir(r)}
                          loading={revirtiendo === r.id}
                          disabled={revirtiendo != null}
                        >
                          Revertir
                        </AdminButton>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {importaciones != null && importaciones.total > importaciones.tamano && (
          <div className="px-4 pb-4 pt-3">
            <UrlPagination page={importaciones.pagina} size={importaciones.tamano} total={importaciones.total}
              basePath="/admin/inventario/importaciones" />
          </div>
        )}
      </div>
    </div>
  );
}
