import Link from "next/link";
import { PackageX } from "lucide-react";

import { formatNumero } from "@/lib/format";
import type { InventoryState } from "@/types";

/**
 * El aviso del Inicio de la Tienda: cuantos productos estan agotados y cuantos
 * tienen pocas unidades, con el enlace a esa lista en Inventario. Sale de las
 * mismas cifras de Inventario (GET /inventory): no hay otra cuenta.
 *
 * Sin nada que atender (o sin poder leerlo) no pinta nada.
 */
export async function AvisoDeInventario({ inventario }: { inventario: Promise<InventoryState | null> }) {
  const e = await inventario;
  if (!e || (e.outOfStock === 0 && e.lowStock === 0)) return null;
  return (
    <section
      aria-label="Aviso de inventario"
      className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl border border-border bg-background px-4 py-3"
    >
      <span className="inline-flex items-center gap-2 text-sm font-medium">
        <PackageX className="size-4 text-destructive" aria-hidden />
        Inventario
      </span>
      {e.outOfStock > 0 && (
        <Link href="/admin/inventario?stock=agotado" className="text-sm hover:underline">
          <span className="font-semibold text-destructive tabular-nums">{formatNumero(e.outOfStock)}</span>{" "}
          {e.outOfStock === 1 ? "producto agotado" : "productos agotados"}
        </Link>
      )}
      {e.lowStock > 0 && (
        <Link href="/admin/inventario?stock=pocas" className="text-sm hover:underline">
          <span className="font-semibold text-amber-600 tabular-nums dark:text-amber-400">
            {formatNumero(e.lowStock)}
          </span>{" "}
          {e.lowStock === 1 ? "producto con pocas unidades" : "productos con pocas unidades"}
        </Link>
      )}
    </section>
  );
}
