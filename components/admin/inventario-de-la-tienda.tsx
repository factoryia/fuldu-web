import { Aviso, Bloque, ErrorDeCarga, Vacio } from "@/components/analitica/bloques";
import { FiltroDeAnalitica } from "@/components/analitica/filtro-de-analitica";
import { urlDeAnalitica, type Periodo } from "@/components/analitica/period-nav";
import { SerieDiaria } from "@/components/analitica/serie-diaria";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";
import {
  MOTIVOS_DE_STOCK,
  avisoDeCaptura,
  fechaYHora,
  nombreDeCierreDeFaltante,
  nombreDeMotivoDeStock,
} from "@/lib/analitica";
import { formatNumero } from "@/lib/format";
import type { AnalyticsPage, InventoryAnalytics, StockMovementRow } from "@/types";

function Cifra({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-background px-4 py-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** "8 → 5", con lo que no se llevaba como "sin control". */
function cantidad(n: number | null) {
  return n == null ? "sin control" : formatNumero(n);
}

function Historial({
  pagina,
  base,
}: {
  pagina: AnalyticsPage<StockMovementRow> | null;
  base: string;
}) {
  if (pagina == null) return <ErrorDeCarga que="el historial de movimientos" />;
  if (pagina.total === 0) return <Vacio>No hay movimientos con este filtro en el periodo.</Vacio>;
  return (
    <>
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Cuando</TableHeaderCell>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell>Motivo</TableHeaderCell>
            <TableHeaderCell className="text-right">Antes → despues</TableHeaderCell>
            <TableHeaderCell className="text-right">Faltante</TableHeaderCell>
            <TableHeaderCell>Pedido</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {pagina.items.map((m, i) => (
            <TableRow key={`${m.occurredAt}-${m.productId}-${i}`}>
              <TableCell className="whitespace-nowrap tabular-nums">{fechaYHora(m.occurredAt)}</TableCell>
              <TableCell>{m.product ?? <span className="text-muted-foreground">Producto borrado</span>}</TableCell>
              <TableCell>
                {nombreDeMotivoDeStock(m.reason)}
                {m.reference && <span className="block text-xs text-muted-foreground">{m.reference}</span>}
              </TableCell>
              <TableCell className="whitespace-nowrap text-right tabular-nums">
                {cantidad(m.before)} → {cantidad(m.after)}
              </TableCell>
              <TableCell className="text-right tabular-nums">{m.shortfall > 0 ? formatNumero(m.shortfall) : "—"}</TableCell>
              <TableCell>{m.orderLabel ?? "—"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="mt-3">
        <UrlPagination page={pagina.page} size={pagina.size} total={pagina.total} basePath={base} />
      </div>
    </>
  );
}

/**
 * El inventario de la Tienda en el periodo: que entro y que salio y por que,
 * las ventas sin stock, los faltantes, lo que mas se movio, el historial y
 * como fue cambiando el stock que se lleva.
 *
 * El stock de cada dia se reconstruye desde el de hoy restando los movimientos
 * posteriores: antes del primer movimiento guardado no se sabe y no se pinta.
 */
export function InventarioDeLaTienda({
  datos,
  movimientos,
  dias,
  producto,
  motivo,
  base,
}: {
  datos: InventoryAnalytics | null;
  movimientos: AnalyticsPage<StockMovementRow> | null;
  dias: Periodo;
  producto: string | null;
  motivo: string | null;
  base: string;
}) {
  if (datos == null) return <ErrorDeCarga que="el inventario" />;
  const aviso = avisoDeCaptura(datos.movementsSince, datos.period.from, "movimientos de stock");
  const nombreDelProducto = producto ? datos.topMoved.find((p) => p.productId === producto)?.title : null;
  const conMotivo = (p: string | null) => urlDeAnalitica(base, dias, { producto: p, motivo });

  return (
    <div className="space-y-4">
      {aviso && <Aviso>{aviso}</Aviso>}
      {producto && (
        <p className="flex flex-wrap items-center gap-2 text-sm">
          Solo el producto <strong>{nombreDelProducto ?? "elegido"}</strong>.
          <a href={conMotivo(null)} className="text-xs underline-offset-2 hover:underline">
            Ver todos
          </a>
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cifra label="Entraron" value={formatNumero(datos.inUnits)} hint="unidades en el periodo" />
        <Cifra label="Salieron" value={formatNumero(datos.outUnits)} hint="unidades en el periodo" />
        <Cifra
          label="Vendidas sin stock"
          value={formatNumero(datos.oversoldUnits)}
          hint={`en ${formatNumero(datos.oversoldOrders)} pedidos`}
        />
        <Cifra label="Stock de hoy" value={formatNumero(datos.currentStock)} hint="de los productos con control de stock" />
      </div>

      <SerieDiaria
        titulo="Stock al final de cada dia"
        descripcion="Reconstruido desde el de hoy con los movimientos guardados. Los productos borrados no cuentan."
        puntos={datos.evolution.map((d) => ({ day: d.day, value: d.stock }))}
        agregar="ultimo"
        vacio="No hay stock registrado en este periodo."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Bloque titulo="Por motivo" descripcion="Cada cambio de stock del periodo, por que se hizo.">
          {datos.byReason.length === 0 ? (
            <Vacio>Sin movimientos en este periodo.</Vacio>
          ) : (
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Motivo</TableHeaderCell>
                  <TableHeaderCell className="text-right">Cambios</TableHeaderCell>
                  <TableHeaderCell className="text-right">Entraron</TableHeaderCell>
                  <TableHeaderCell className="text-right">Salieron</TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {datos.byReason.map((r) => (
                  <TableRow key={r.reason}>
                    <TableCell>
                      {nombreDeMotivoDeStock(r.reason)}
                      {r.shortfallUnits > 0 && (
                        <span className="block text-xs text-muted-foreground">
                          {formatNumero(r.shortfallUnits)} vendidas sin stock
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumero(r.movements)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumero(r.inUnits)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumero(r.outUnits)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
          <p className="mt-2 text-xs text-muted-foreground">
            Dejar de llevar el stock de un producto cuenta como salida de lo que tenia; empezar a llevarlo, como
            entrada.
          </p>
        </Bloque>

        <Bloque titulo="Faltantes" descripcion="Unidades pagadas que no habia cuando se desconto el stock.">
          {datos.shortfallsSince == null ? (
            <Vacio>Todavia no se registran faltantes.</Vacio>
          ) : (
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt>Pendientes hoy</dt>
                <dd className="tabular-nums">
                  {formatNumero(datos.openShortfalls.units)} unidades en {formatNumero(datos.openShortfalls.orders)} pedidos
                </dd>
              </div>
              {datos.closedShortfalls.map((c) => (
                <div key={c.status} className="flex justify-between text-muted-foreground">
                  <dt>{nombreDeCierreDeFaltante(c.status)} en el periodo</dt>
                  <dd className="tabular-nums">{formatNumero(c.units)} unidades</dd>
                </div>
              ))}
            </dl>
          )}
        </Bloque>
      </div>

      <Bloque titulo="Lo que mas se movio" descripcion="Por unidades movidas en el periodo, entrando o saliendo.">
        {datos.topMoved.length === 0 ? (
          <Vacio>Sin movimientos en este periodo.</Vacio>
        ) : (
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell className="text-right">Cambios</TableHeaderCell>
                <TableHeaderCell className="text-right">Unidades movidas</TableHeaderCell>
                <TableHeaderCell className="text-right">Vendidas</TableHeaderCell>
                <TableHeaderCell />
              </tr>
            </TableHead>
            <TableBody>
              {datos.topMoved.map((p) => (
                <TableRow key={p.productId}>
                  <TableCell>{p.title ?? <span className="text-muted-foreground">Producto borrado</span>}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(p.movements)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(p.unitsMoved)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumero(p.unitsSold)}</TableCell>
                  <TableCell className="text-right">
                    {p.productId !== producto && (
                      <a href={conMotivo(p.productId)} className="text-xs underline-offset-2 hover:underline">
                        Ver solo este
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Bloque>

      <Bloque titulo="Historial de movimientos" descripcion="Del mas reciente al mas antiguo.">
        <div className="mb-3">
          <FiltroDeAnalitica
            parametro="motivo"
            etiqueta="Motivo"
            todos="Todos los motivos"
            opciones={MOTIVOS_DE_STOCK.map((m) => ({ id: m.motivo, nombre: m.nombre }))}
            base={base}
          />
        </div>
        <Historial pagina={movimientos} base={base} />
      </Bloque>
    </div>
  );
}
