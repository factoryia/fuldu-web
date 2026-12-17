"use client";

import { Printer } from "lucide-react";

import {
  type MaestroDelDia,
  lineasDelTraslado,
} from "@/lib/documentos-del-traslado";
import { numeroCorto } from "@/lib/consolidado-como-excel";
import { Button } from "@/components/ui/button";
import type { PedidoDeAbastecimiento, TrasladoDelPedido } from "@/types";
import { fechaLarga } from "./comunes";

/**
 * La tirilla del traslado definitivo (TRA-05): lo que de verdad sale para una
 * sede, en la unidad del POS, con el espacio para la firma del conductor. Al
 * imprimir solo sale la tirilla, sin el resto de la pantalla.
 */
export function TirillaDelTraslado({
  negocio,
  pedido,
  traslado,
  maestro = null,
}: {
  /** El consolidado del dia: de ahi sale el factor para pasar paquetes a la unidad del POS. */
  maestro?: MaestroDelDia;
  negocio: string;
  pedido: PedidoDeAbastecimiento;
  traslado: TrasladoDelPedido;
}) {
  const lineas = lineasDelTraslado(pedido, maestro);
  return (
    <div className="space-y-4">
      <style>{`@media print {
        body * { visibility: hidden !important; }
        #tirilla, #tirilla * { visibility: visible !important; }
        #tirilla { position: absolute; inset: 0 auto auto 0; width: 100%; border: 0; padding: 0; }
      }`}</style>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <p className="text-sm text-muted-foreground">
          Imprímela para que el conductor la firme. Después sube la foto en
          Bodega.
        </p>
        <Button onClick={() => window.print()}>
          <Printer aria-hidden /> Imprimir
        </Button>
      </div>
      <article
        id="tirilla"
        className="mx-auto max-w-md space-y-4 rounded-xl border border-border bg-white p-5 text-sm text-black"
      >
        <header className="space-y-1 text-center">
          <p className="text-xs uppercase tracking-wide">{negocio}</p>
          <h2 className="text-lg font-semibold">Traslado {traslado.name}</h2>
          <p className="tabular-nums">
            N.º en el POS: {traslado.posNumber ?? "________"}
          </p>
        </header>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
          <dt className="font-medium">Origen</dt>
          <dd>Bodega</dd>
          <dt className="font-medium">Destino</dt>
          <dd>{pedido.sedeName}</dd>
          <dt className="font-medium">Pedido del</dt>
          <dd>{fechaLarga(pedido.orderDate)}</dd>
          <dt className="font-medium">Despachó</dt>
          <dd>{pedido.dispatchedByName ?? "—"}</dd>
        </dl>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-black text-left">
              <th className="py-1 pr-2 font-medium">Código</th>
              <th className="py-1 pr-2 font-medium">Insumo</th>
              <th className="py-1 text-right font-medium">Cantidad</th>
            </tr>
          </thead>
          <tbody>
            {lineas.map((l) => (
              <tr key={l.productRef} className="border-b border-black/20">
                <td className="py-1 pr-2 align-top tabular-nums">
                  {l.codigo ?? "—"}
                </td>
                <td className="py-1 pr-2">{l.productName}</td>
                <td className="whitespace-nowrap py-1 text-right align-top tabular-nums">
                  {numeroCorto(l.cantidad)} {(l.unit ?? "").toLowerCase()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {lineas.length === 1 ? "1 insumo" : `${lineas.length} insumos`}.
          Recibo lo que dice esta tirilla.
        </p>
        <div className="grid grid-cols-2 gap-6 pt-10">
          <p className="border-t border-black pt-1 text-center">
            Firma del conductor
          </p>
          <p className="border-t border-black pt-1 text-center">
            Nombre y fecha
          </p>
        </div>
      </article>
    </div>
  );
}
