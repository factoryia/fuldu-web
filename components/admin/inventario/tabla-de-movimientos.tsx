import Link from "next/link";

import { fechaYHora, nombreDeMotivoDeStock } from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import { nombreDeCausa } from "@/lib/inventario-de-la-tienda";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { StockMovementRow } from "@/types";

/** "8", o "sin control" cuando no se llevaba. */
function cantidad(n: number | null) {
  return n == null ? "sin control" : formatNumero(n);
}

/** "+5", "-2", "0"; sin delta (empezar o dejar de llevar), "—". */
function diferencia(m: StockMovementRow) {
  if (m.delta == null) return "—";
  return m.delta > 0 ? `+${formatNumero(m.delta)}` : formatNumero(m.delta);
}

/**
 * El historial de movimientos de stock: cuando, que, por que, cuanto y quien.
 * La usan la ficha del producto, Inventario > Movimientos y las ubicaciones.
 *
 * @param conProducto false en la ficha, donde todos son del mismo producto
 */
export function TablaDeMovimientos({
  movimientos,
  conProducto = true,
  conUbicacion = false,
}: {
  movimientos: StockMovementRow[];
  conProducto?: boolean;
  conUbicacion?: boolean;
}) {
  return (
    <Table>
      <TableHead>
        <tr>
          <TableHeaderCell>Cuando</TableHeaderCell>
          {conProducto && <TableHeaderCell>Producto</TableHeaderCell>}
          {conUbicacion && <TableHeaderCell>Ubicacion</TableHeaderCell>}
          <TableHeaderCell>Movimiento</TableHeaderCell>
          <TableHeaderCell className="text-right">Cambio</TableHeaderCell>
          <TableHeaderCell className="text-right">Antes → despues</TableHeaderCell>
          <TableHeaderCell>Quien</TableHeaderCell>
        </tr>
      </TableHead>
      <TableBody>
        {movimientos.map((m, i) => {
          const causa = nombreDeCausa(m.cause);
          return (
            <TableRow key={`${m.occurredAt}-${m.productId}-${i}`}>
              <TableCell className="whitespace-nowrap tabular-nums">{fechaYHora(m.occurredAt)}</TableCell>
              {conProducto && (
                <TableCell>
                  {m.product ? (
                    <Link href={`/admin/productos/${m.productId}`} className="hover:underline">
                      {m.product}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">Producto borrado</span>
                  )}
                </TableCell>
              )}
              {conUbicacion && (
                <TableCell className="text-muted-foreground">{m.location ?? "General"}</TableCell>
              )}
              <TableCell>
                <span className="font-medium">{nombreDeMotivoDeStock(m.reason)}</span>
                {causa && <span className="text-muted-foreground"> · {causa}</span>}
                {m.orderLabel && <span className="text-muted-foreground"> · {m.orderLabel}</span>}
                {m.shortfall > 0 && (
                  <span className="block text-xs text-destructive">Faltaron {formatNumero(m.shortfall)}</span>
                )}
                {m.note && <span className="block text-xs text-muted-foreground">{m.note}</span>}
              </TableCell>
              <TableCell
                className={
                  "whitespace-nowrap text-right font-medium tabular-nums " +
                  (m.delta != null && m.delta > 0 ? "text-emerald-700 dark:text-emerald-400" : "")
                }
              >
                {diferencia(m)}
              </TableCell>
              <TableCell className="whitespace-nowrap text-right tabular-nums text-muted-foreground">
                {cantidad(m.before)} → {cantidad(m.after)}
              </TableCell>
              <TableCell className="text-muted-foreground">{m.actor ?? (m.orderLabel ? "Venta" : "Sistema")}</TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
