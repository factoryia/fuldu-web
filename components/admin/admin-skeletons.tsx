import { cn } from "@/lib/utils";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Skeleton } from "@/components/ui/skeleton";

/*
  Esqueletos de la Tienda (/admin).

  Cada uno imita la pantalla que reemplaza con las mismas medidas: cabecera de
  AdminPageHeader, controles de 40 px (h-10), encabezado de tabla de 44 px
  (h-11) y filas de 56 px (h-14). Asi, cuando llegan los datos, nada salta.

  Al hacer clic en la Tienda Next pinta el loading.tsx de la ruta al instante
  (lo precarga con el enlace); sin estos archivos la pantalla anterior se quedaba
  quieta hasta que el servidor terminaba.
*/

/**
 * Anuncia la carga a los lectores de pantalla: el esqueleto en si es decorado.
 * `aria-busy` marca la region mientras dura.
 */
export function CargandoRegion({
  etiqueta,
  children,
  className,
}: {
  etiqueta: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{etiqueta}</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}

/** Titulo, descripcion y, a la derecha, los botones de AdminPageHeader. */
export function CabeceraSkeleton({
  acciones = 0,
  descripcion = true,
  volver = false,
}: {
  acciones?: number;
  descripcion?: boolean;
  volver?: boolean;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 space-y-2">
        {volver && <Skeleton className="h-3 w-16" />}
        <Skeleton className="h-7 w-48 max-w-full" />
        {descripcion && <Skeleton className="h-4 w-72 max-w-full" />}
      </div>
      {acciones > 0 && (
        <div className="flex shrink-0 gap-2">
          {Array.from({ length: acciones }, (_, i) => (
            <Skeleton key={i} className="h-10 w-36 rounded-full" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Buscador a la izquierda y selectores a la derecha, como AdminToolbar. */
export function BarraDeFiltrosSkeleton({ selectores = 0 }: { selectores?: number }) {
  return (
    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
      <Skeleton className="h-10 w-full rounded-lg sm:max-w-xs" />
      {selectores > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {Array.from({ length: selectores }, (_, i) => (
            <Skeleton key={i} className="h-10 w-[150px] rounded-lg" />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Una tabla con sus filas. `miniatura` es la foto del producto a la izquierda
 * de la primera columna; `paginacion`, la barra de abajo de la Tienda.
 */
export function TablaSkeleton({
  filas = 6,
  columnas = 4,
  miniatura = false,
  checkbox = false,
  paginacion = false,
  className,
}: {
  filas?: number;
  columnas?: number;
  miniatura?: boolean;
  checkbox?: boolean;
  paginacion?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-xl border border-border bg-background", className)}>
      <div className="flex h-11 items-center gap-4 border-b border-border px-4">
        {checkbox && <Skeleton className="size-4 shrink-0 rounded" />}
        <div className="min-w-0 flex-1">
          <Skeleton className="h-3 w-20" />
        </div>
        {Array.from({ length: columnas - 1 }, (_, i) => (
          <Skeleton key={i} className={cn("hidden h-3 shrink-0 sm:block", i === 0 ? "w-20" : "w-16")} />
        ))}
      </div>
      <div className="divide-y divide-border">
        {Array.from({ length: filas }, (_, i) => (
          <div key={i} className="flex h-14 items-center gap-4 px-4">
            {checkbox && <Skeleton className="size-4 shrink-0 rounded" />}
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {miniatura && <Skeleton className="size-10 shrink-0 rounded-lg" />}
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-48 max-w-full" />
                <Skeleton className="h-3 w-32 max-w-full" />
              </div>
            </div>
            {Array.from({ length: columnas - 1 }, (_, c) => (
              <Skeleton
                key={c}
                className={cn("hidden h-4 shrink-0 sm:block", c === 0 ? "w-20 rounded-full" : "w-16")}
              />
            ))}
          </div>
        ))}
      </div>
      {paginacion && (
        <div className="mx-4 mb-4 mt-7 flex items-center justify-between border-t border-border pt-4">
          <Skeleton className="h-3 w-20" />
          <div className="flex gap-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="size-8 rounded-lg" />
            ))}
          </div>
          <Skeleton className="hidden h-8 w-24 rounded-lg sm:block" />
        </div>
      )}
    </div>
  );
}

/** Pantalla generica de la Tienda: cabecera, buscador y una tabla. */
export function AdminPaginaSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando la pantalla">
        <CabeceraSkeleton />
        <BarraDeFiltrosSkeleton />
        <TablaSkeleton className="mt-6" filas={6} columnas={4} />
      </CargandoRegion>
    </AdminScroll>
  );
}

/** Tienda > Productos: botones, filtros, tabla con fotos y paginacion. */
export function ProductosSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando productos">
        <CabeceraSkeleton acciones={2} descripcion={false} />
        <BarraDeFiltrosSkeleton selectores={5} />
        <TablaSkeleton className="mt-6" filas={6} columnas={5} miniatura checkbox paginacion />
      </CargandoRegion>
    </AdminScroll>
  );
}

/** Tienda > Inventario. */
export function InventarioSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando inventario">
        <CabeceraSkeleton />
        <BarraDeFiltrosSkeleton />
        <TablaSkeleton className="mt-6" filas={8} columnas={6} miniatura paginacion />
      </CargandoRegion>
    </AdminScroll>
  );
}

/** El detalle de un producto: foto grande a la izquierda, precio y datos a la derecha. */
export function ProductoDetalleSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando el producto">
        <CabeceraSkeleton volver acciones={2} descripcion={false} />
        <div className="mt-6 flex flex-col gap-6 lg:flex-row">
          <div className="w-full max-w-xs space-y-2">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <div className="flex gap-2">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="size-12 rounded-lg" />
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
        <div className="mt-8 flex gap-4 border-b border-border pb-2">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-4 w-20" />
          ))}
        </div>
        <div className="mt-6 max-w-2xl space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </CargandoRegion>
    </AdminScroll>
  );
}

/** Agregar o editar un producto: secciones de campos y la columna lateral. */
export function ProductoFormularioSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando el formulario">
        <CabeceraSkeleton volver acciones={2} descripcion={false} />
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-0">
          <div className="space-y-8 lg:pr-8">
            {[3, 2, 2].map((campos, s) => (
              <div key={s} className="space-y-4 rounded-xl border border-border bg-background p-5">
                <Skeleton className="h-4 w-28" />
                {Array.from({ length: campos }, (_, i) => (
                  <div key={i} className="space-y-1.5">
                    <Skeleton className="h-3 w-24" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="space-y-4 lg:border-l lg:border-border lg:pl-8">
            <Skeleton className="aspect-square w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </CargandoRegion>
    </AdminScroll>
  );
}

/* ----------------------------------------------------------- Inicio */

/** Las cuatro tarjetas de cifras del Inicio. */
export function KpiSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-background px-4 py-4 shadow-[var(--admin-shadow-sm)]",
        className,
      )}
    >
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-3 h-6 w-16" />
      <Skeleton className="mt-2 h-3 w-28" />
    </div>
  );
}

/** El grafico de conversaciones por dia (AdminBarChart: barras de 112 px y etiquetas). */
export function GraficoSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-background px-4 pb-4 pt-4">
      <div className="flex h-28 items-end gap-1 sm:gap-2">
        {[45, 70, 30, 85, 55, 65, 40].map((alto, i) => (
          <Skeleton key={i} className="min-w-0 flex-1 rounded-sm" style={{ height: `${alto}%` }} />
        ))}
      </div>
      <div className="mt-2 flex gap-1 sm:gap-2">
        {Array.from({ length: 7 }, (_, i) => (
          <Skeleton key={i} className="h-2.5 min-w-0 flex-1" />
        ))}
      </div>
    </div>
  );
}

/** Las tres tarjetas de "En la tienda". */
export function EnLaTiendaSkeleton() {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {Array.from({ length: 3 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3">
          <Skeleton className="size-9 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-28 max-w-full" />
            <Skeleton className="h-3 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** El Inicio completo: lo que se ve antes de que llegue la primera cifra. */
export function InicioSkeleton() {
  return (
    <AdminScroll>
      <CargandoRegion etiqueta="Cargando el resumen de tu tienda">
        <CabeceraSkeleton />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <KpiSkeleton key={i} />
          ))}
        </div>
        <div className="mt-10 space-y-4">
          <Skeleton className="h-4 w-44" />
          <GraficoSkeleton />
        </div>
        <div className="mt-10 space-y-4">
          <Skeleton className="h-4 w-40" />
          <TablaSkeleton filas={5} columnas={4} miniatura />
        </div>
      </CargandoRegion>
    </AdminScroll>
  );
}
