import { formatNumero } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ExistenciaEnUbicacion, TipoDeUbicacion } from "@/types";

const TIPO: Record<TipoDeUbicacion, string> = { STORE: "Tienda", WAREHOUSE: "Bodega", VIRTUAL: "Virtual" };

/**
 * Lo que hay de un producto en cada ubicacion, con su total. Distingue "Sin registro" (nunca se registro nada ahi) de 0
 * (se registro y no quedan). La usan el panel de Inventario y la ficha del producto: una sola forma de decirlo.
 *
 * @param total null = no hay existencias que sumar (sin control y sin ningun registro)
 */
export function TablaPorUbicacion({
  titulo,
  filas,
  total,
}: {
  titulo: string;
  filas: ExistenciaEnUbicacion[];
  total: number | null;
}) {
  return (
    <div className="space-y-2">
      <div className="relative overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <caption className="sr-only">Existencias de {titulo} por ubicacion</caption>
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th scope="col" className="px-4 py-2 text-left font-medium">
                Sede o ubicacion
              </th>
              <th scope="col" className="px-4 py-2 text-right font-medium">
                Existencias
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filas.map((u) => (
              <FilaDeUbicacion key={u.ubicacionId} u={u} />
            ))}
          </tbody>
          <tfoot className="border-t border-border bg-muted/30">
            <tr>
              <th scope="row" className="px-4 py-2 text-left font-semibold">
                Total
              </th>
              <td className="px-4 py-2 text-right font-semibold tabular-nums">
                {total == null ? "—" : formatNumero(total)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">
        &quot;Sin registro&quot;: nunca se registraron existencias de este producto en esa ubicacion. Un 0 es que se
        registraron y no quedan.
      </p>
    </div>
  );
}

function FilaDeUbicacion({ u }: { u: ExistenciaEnUbicacion }) {
  const sinRegistro = u.registrada === false;
  const etiquetas = [
    u.principal ? "Principal" : null,
    u.tipo !== "STORE" ? TIPO[u.tipo] : null,
    u.vendeEnLinea ? null : "No vende en linea",
    u.activa ? null : "Inactiva",
  ].filter(Boolean);
  return (
    <tr className={cn(!u.activa && "text-muted-foreground")}>
      <td className="px-4 py-2">
        <span className="block">{u.ubicacion}</span>
        {etiquetas.length > 0 && <span className="block text-xs text-muted-foreground">{etiquetas.join(" · ")}</span>}
      </td>
      <td className="px-4 py-2 text-right tabular-nums">
        {sinRegistro ? (
          <span className="text-xs text-muted-foreground">Sin registro</span>
        ) : u.cantidad <= 0 ? (
          <span className="text-destructive">{formatNumero(u.cantidad)}</span>
        ) : (
          <span className="font-medium">{formatNumero(u.cantidad)}</span>
        )}
      </td>
    </tr>
  );
}
