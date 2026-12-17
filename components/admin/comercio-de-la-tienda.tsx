import { Aviso, Bloque, ErrorDeCarga, Vacio } from "@/components/analitica/bloques";
import { duracion } from "@/components/analitica/duracion";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { UrlPagination } from "@/components/ui/url-pagination";
import {
  avisoDeCaptura,
  nombreDeCanalDeVenta,
  nombreDeEstadoDePedido,
  porcentaje,
} from "@/lib/analitica";
import { formatMoneda, formatNumero } from "@/lib/format";
import type { AnalyticsPage, CommerceAnalytics, CommerceProductRow } from "@/types";

const ORDEN_DE_ESTADOS = ["PENDING", "PAID", "FULFILLED", "CANCELLED"];

function Cifra({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-background px-4 py-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-lg font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Margen({ datos }: { datos: CommerceAnalytics }) {
  const plata = (c: number) => formatMoneda(c, datos.currency);
  const m = datos.margin;
  if (!datos.marginAllowed || m == null) {
    return <p className="text-sm text-muted-foreground">El margen lo ve quien tiene permiso de Costos de productos.</p>;
  }
  if (m.coverage == null) return <Vacio>Sin ventas en este periodo.</Vacio>;
  return (
    <div className="space-y-3">
      {m.partial && (
        <Aviso>
          Solo el {porcentaje(m.coverage)} de lo vendido en productos tiene costo registrado: el margen es el de esas
          ventas, no el de todas. Carga el costo de los productos para que cubra mas.
        </Aviso>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Cifra label="Margen bruto" value={plata(m.marginCents)} hint={`${porcentaje(m.marginRate)} de esas ventas`} />
        <Cifra label="Ventas con costo" value={plata(m.revenueWithCostCents)} />
        <Cifra label="Costo de lo vendido" value={plata(m.costCents)} hint="el costo guardado al venderse" />
        <Cifra label="Cobertura del costo" value={porcentaje(m.coverage)} hint="de las ventas de productos" />
      </div>
    </div>
  );
}

function PorCanal({ datos }: { datos: CommerceAnalytics }) {
  const plata = (c: number) => formatMoneda(c, datos.currency);
  if (datos.byChannel.length === 0) return <Vacio>Sin ventas en este periodo.</Vacio>;
  return (
    <Table>
      <TableHead>
        <tr>
          <TableHeaderCell>Canal</TableHeaderCell>
          <TableHeaderCell className="text-right">Ventas</TableHeaderCell>
          <TableHeaderCell className="text-right">Cobrado</TableHeaderCell>
          <TableHeaderCell className="text-right">Productos</TableHeaderCell>
          {datos.marginAllowed && <TableHeaderCell className="text-right">Margen</TableHeaderCell>}
          {datos.marginAllowed && <TableHeaderCell className="text-right">Con costo</TableHeaderCell>}
        </tr>
      </TableHead>
      <TableBody>
        {datos.byChannel.map((c) => (
          <TableRow key={`${c.origin}-${c.provider}`}>
            <TableCell>{nombreDeCanalDeVenta(c.origin, c.provider)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumero(c.sales)}</TableCell>
            <TableCell className="text-right tabular-nums">{plata(c.totalCents)}</TableCell>
            <TableCell className="text-right tabular-nums">{plata(c.productsCents)}</TableCell>
            {datos.marginAllowed && (
              <TableCell className="text-right tabular-nums">
                {c.marginCents == null || c.coverage === 0 ? "—" : plata(c.marginCents)}
              </TableCell>
            )}
            {datos.marginAllowed && <TableCell className="text-right tabular-nums">{porcentaje(c.coverage)}</TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Creados({ datos }: { datos: CommerceAnalytics }) {
  if (datos.created.length === 0) return <Vacio>No se crearon pedidos en este periodo.</Vacio>;
  const canales = [...new Set(datos.created.map((c) => c.origin ?? ""))];
  const estados = ORDEN_DE_ESTADOS.filter((e) => datos.created.some((c) => c.status === e)).concat(
    [...new Set(datos.created.map((c) => c.status))].filter((e) => !ORDEN_DE_ESTADOS.includes(e)),
  );
  const cuantos = (origen: string, estado: string) =>
    datos.created.find((c) => (c.origin ?? "") === origen && c.status === estado)?.orders ?? 0;
  return (
    <Table>
      <TableHead>
        <tr>
          <TableHeaderCell>Canal</TableHeaderCell>
          {estados.map((e) => (
            <TableHeaderCell key={e} className="text-right">
              {nombreDeEstadoDePedido(e)}
            </TableHeaderCell>
          ))}
        </tr>
      </TableHead>
      <TableBody>
        {canales.map((o) => (
          <TableRow key={o || "sin"}>
            <TableCell>{nombreDeCanalDeVenta(o || null, null)}</TableCell>
            {estados.map((e) => (
              <TableCell key={e} className="text-right tabular-nums">
                {formatNumero(cuantos(o, e))}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function Productos({
  datos,
  pagina,
  base,
}: {
  datos: CommerceAnalytics;
  pagina: AnalyticsPage<CommerceProductRow> | null;
  base: string;
}) {
  const plata = (c: number) => formatMoneda(c, datos.currency);
  if (pagina == null) return <ErrorDeCarga que="los productos vendidos" />;
  if (pagina.total === 0) return <Vacio>No se vendieron productos en este periodo.</Vacio>;
  return (
    <>
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell className="text-right">Unidades</TableHeaderCell>
            <TableHeaderCell className="text-right">Vendido</TableHeaderCell>
            {datos.marginAllowed && <TableHeaderCell className="text-right">Costo</TableHeaderCell>}
            {datos.marginAllowed && <TableHeaderCell className="text-right">Margen</TableHeaderCell>}
          </tr>
        </TableHead>
        <TableBody>
          {pagina.items.map((p) => {
            const parcial = p.coverage != null && p.coverage < 1;
            return (
              <TableRow key={p.productId}>
                <TableCell>{p.title ?? <span className="text-muted-foreground">Producto borrado</span>}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumero(p.units)}</TableCell>
                <TableCell className="text-right tabular-nums">{plata(p.revenueCents)}</TableCell>
                {datos.marginAllowed && (
                  <TableCell className="text-right tabular-nums">
                    {p.coverage === 0 || p.costCents == null ? (
                      <span className="text-muted-foreground">sin costo</span>
                    ) : (
                      plata(p.costCents)
                    )}
                  </TableCell>
                )}
                {datos.marginAllowed && (
                  <TableCell className="text-right tabular-nums">
                    {p.coverage === 0 || p.marginCents == null ? "—" : plata(p.marginCents)}
                    {parcial && p.coverage !== 0 && (
                      <span className="block text-xs text-muted-foreground">
                        de {porcentaje(p.coverage)} con costo
                      </span>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="mt-3">
        <UrlPagination page={pagina.page} size={pagina.size} total={pagina.total} basePath={base} />
      </div>
    </>
  );
}

/**
 * La parte comercial de la analitica de la Tienda: margen, canales, pedidos,
 * cancelaciones, entregas, faltantes y productos. Todo en la moneda principal
 * del negocio, sin mezclar otras, y con la misma definicion de venta que
 * Ventas y Finanzas (pagado o entregado, por la fecha del pago).
 */
export function ComercioDeLaTienda({
  datos,
  productos,
  base,
}: {
  datos: CommerceAnalytics | null;
  productos: AnalyticsPage<CommerceProductRow> | null;
  base: string;
}) {
  if (datos == null) return <ErrorDeCarga que="el detalle comercial" />;
  const aviso = avisoDeCaptura(datos.dataSince, datos.period.from, "costo, canal, entregas y cancelaciones");
  const x = datos.cancellations;
  const e = datos.deliveries;
  const f = datos.shortfalls;
  return (
    <div className="space-y-4">
      {aviso && <Aviso>{aviso}</Aviso>}

      <Bloque
        titulo="Margen bruto"
        descripcion={`Ventas de productos (sin envio) menos su costo, en ${datos.currency}. Solo de las lineas que tienen costo: ingresos y costo salen de las mismas.`}
      >
        <Margen datos={datos} />
      </Bloque>

      <Bloque titulo="Ventas por canal" descripcion="Por donde llego cada pedido pagado o entregado en el periodo.">
        <PorCanal datos={datos} />
      </Bloque>

      <Bloque titulo="Pedidos creados" descripcion="Los creados en el periodo, en cualquier moneda, por su estado de hoy.">
        <Creados datos={datos} />
      </Bloque>

      <div className="grid gap-4 lg:grid-cols-3">
        <Bloque titulo="Cancelaciones" descripcion="Por la fecha en que se cancelaron.">
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt>Antes de pagarse</dt>
              <dd className="tabular-nums">{formatNumero(x.beforePayment)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Despues de pagarse</dt>
              <dd className="tabular-nums">{formatNumero(x.afterPayment)}</dd>
            </div>
            {x.withoutDate > 0 && (
              <p className="text-xs text-muted-foreground">
                Ademas, {formatNumero(x.withoutDate)} creados en el periodo estan cancelados sin fecha de cancelacion
                (de antes de que se guardara).
              </p>
            )}
          </dl>
        </Bloque>
        <Bloque titulo="Entregas" descripcion="Entregados en el periodo, desde el pago.">
          <p className="text-lg font-semibold tabular-nums">{formatNumero(e.delivered)}</p>
          <p className="text-xs text-muted-foreground">
            {e.secondsP50 == null
              ? "sin tiempos de entrega aun"
              : `mediana ${duracion(e.secondsP50)}; 9 de cada 10 en ${duracion(e.secondsP90 ?? e.secondsP50)}`}
          </p>
        </Bloque>
        <Bloque titulo="Faltantes" descripcion="Unidades pagadas que no habia en stock.">
          <p className="text-lg font-semibold tabular-nums">{formatNumero(f.openUnits)}</p>
          <p className="text-xs text-muted-foreground">
            pendientes hoy en {formatNumero(f.openOrders)} pedidos; {formatNumero(f.detectedUnits)} unidades
            detectadas en el periodo
          </p>
        </Bloque>
      </div>

      <Bloque
        titulo="Productos vendidos"
        descripcion="De mas a menos vendido. Un producto borrado conserva el nombre con el que se vendio."
      >
        <Productos datos={datos} pagina={productos} base={base} />
      </Bloque>
    </div>
  );
}
