import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, Package, ShoppingBag } from "lucide-react";

import { formatCop } from "@/lib/format";
import { relativeTime } from "@/lib/format";
import { AdminBarChart } from "@/components/admin/admin-bar-chart";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import {
  CargandoRegion,
  EnLaTiendaSkeleton,
  GraficoSkeleton,
  KpiSkeleton,
  TablaSkeleton,
} from "@/components/admin/admin-skeletons";
import { ReintentarCarga } from "@/components/admin/reintentar-carga";
import { VentasResumen } from "@/components/admin/ventas-resumen";
import { saludoSegunHora } from "@/components/inicio/dashboard-data";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/ui/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { AvisoDeInventario } from "@/components/admin/inventario/aviso-de-inventario";
import type { InboxMetrics, InventoryState, ProductSummary, SalesOverview, Wallet } from "@/types";

function formatWallet(wallet: Wallet | null) {
  if (!wallet) return "—";
  const amount = wallet.cents / 100;
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: wallet.currency || "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-background px-4 py-4 shadow-[var(--admin-shadow-sm)]">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-subtle">{hint}</p>
    </div>
  );
}

/**
 * Inicio de la Tienda.
 *
 * Cada fuente pinta cuando llega: antes un Promise.all esperaba catalogo,
 * metricas y saldo juntos, y la pantalla no ensenaba nada hasta que respondia
 * el mas lento. Las tres promesas las arranca la pagina; aqui solo se esperan,
 * cada una dentro de su Suspense con un esqueleto de su forma.
 *
 * Del catalogo llega solo lo que se pinta (GET /products/summary): antes
 * llegaban los 858 productos para contar y quedarse con ocho.
 *
 * @param resumen null si no se pudo leer: se dice y se ofrece reintentar, en vez
 *                de ensenar "0 productos" como si el catalogo estuviera vacio.
 */
export function AdminDashboard({
  nombre,
  resumen,
  metricas,
  saldo,
  ventas,
  inventario,
}: {
  nombre: string;
  /** Agotados y pocas unidades; null (o sin permiso de inventario) no pinta nada. */
  inventario?: Promise<InventoryState | null>;
  resumen: Promise<ProductSummary | null>;
  metricas: Promise<InboxMetrics>;
  saldo: Promise<Wallet | null>;
  /** Null si el servidor no respondio: la seccion lo dice. */
  ventas: Promise<SalesOverview | null>;
}) {
  const primerNombre = nombre.split(" ")[0] ?? nombre;

  return (
    <AdminScroll>
      <AdminPageHeader
        title={`${saludoSegunHora()}, ${primerNombre}`}
        description="Resumen de tu tienda y tu bandeja."
      />

      {inventario && (
        <Suspense fallback={null}>
          <AvisoDeInventario inventario={inventario} />
        </Suspense>
      )}

      <section className="mt-8 space-y-4" aria-labelledby="ventas-de-la-tienda">
        <h2 id="ventas-de-la-tienda" className="text-[15px] font-semibold">
          Ventas
        </h2>
        <Suspense
          fallback={
            <CargandoRegion etiqueta="Cargando las ventas">
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiSkeleton />
                <KpiSkeleton />
                <KpiSkeleton />
              </div>
            </CargandoRegion>
          }
        >
          <VentasDeLaTienda ventas={ventas} />
        </Suspense>
      </section>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Suspense fallback={<KpiSkeleton />}>
          <KpiProductos resumen={resumen} />
        </Suspense>
        <Suspense
          fallback={
            <>
              <KpiSkeleton />
              <KpiSkeleton />
            </>
          }
        >
          <KpisDeLaBandeja metricas={metricas} />
        </Suspense>
        <Suspense fallback={<KpiSkeleton />}>
          <KpiSaldo saldo={saldo} />
        </Suspense>
      </div>

      <section className="mt-10 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Conversaciones por dia</h2>
          <span className="text-xs text-muted-foreground">Ultimos 7 dias</span>
        </div>
        <Suspense
          fallback={
            <CargandoRegion etiqueta="Cargando las conversaciones">
              <GraficoSkeleton />
            </CargandoRegion>
          }
        >
          <ConversacionesPorDia metricas={metricas} />
        </Suspense>
      </section>

      <section className="mt-10 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Productos recientes</h2>
          <Link
            href="/admin/productos"
            className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
          >
            Ver todos
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        <Suspense
          fallback={
            <CargandoRegion etiqueta="Cargando los productos">
              <TablaSkeleton filas={5} columnas={4} miniatura />
            </CargandoRegion>
          }
        >
          <ProductosRecientes resumen={resumen} />
        </Suspense>
      </section>

      <Suspense
        fallback={
          <section className="mt-10 space-y-4" aria-hidden>
            <Skeleton className="h-4 w-24" />
            <EnLaTiendaSkeleton />
          </section>
        }
      >
        <EnLaTienda resumen={resumen} />
      </Suspense>
    </AdminScroll>
  );
}

async function KpiProductos({ resumen }: { resumen: Promise<ProductSummary | null> }) {
  const r = await resumen;
  return (
    <Kpi
      label="Productos"
      value={r ? String(r.total) : "—"}
      hint={r ? `${r.published} en la tienda` : "No se pudo cargar"}
    />
  );
}

async function VentasDeLaTienda({ ventas }: { ventas: Promise<SalesOverview | null> }) {
  return <VentasResumen ventas={await ventas} />;
}

async function KpisDeLaBandeja({ metricas }: { metricas: Promise<InboxMetrics> }) {
  const m = await metricas;
  return (
    <>
      <Kpi label="Conversaciones abiertas" value={String(m.open)} hint={`${m.newConversations} nuevas (7 dias)`} />
      {/* Decia "Resueltas (7 dias)", pero la cifra son todas las archivadas
          hasta hoy: no tiene ventana. */}
      <Kpi label="Archivadas" value={String(m.resolved)} hint="En total, no solo esta semana" />
    </>
  );
}

async function KpiSaldo({ saldo }: { saldo: Promise<Wallet | null> }) {
  const w = await saldo;
  return <Kpi label="Saldo WhatsApp" value={formatWallet(w)} hint="Para conversaciones y plantillas" />;
}

async function ConversacionesPorDia({ metricas }: { metricas: Promise<InboxMetrics> }) {
  const m = await metricas;
  return <AdminBarChart points={m.byDay} days={7} emptyMessage="Sin conversaciones en los ultimos 7 dias." />;
}

async function ProductosRecientes({ resumen }: { resumen: Promise<ProductSummary | null> }) {
  const r = await resumen;

  if (!r) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background px-4 py-4 text-sm">
        <span className="text-muted-foreground">No se pudieron cargar los productos.</span>
        <ReintentarCarga />
      </div>
    );
  }

  if (r.recent.length === 0) {
    return <p className="text-sm text-muted-foreground">Aun no tienes productos en el catalogo.</p>;
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-background">
      <Table>
        <TableHead>
          <tr>
            <TableHeaderCell>Producto</TableHeaderCell>
            <TableHeaderCell>Estado</TableHeaderCell>
            <TableHeaderCell>Precio</TableHeaderCell>
            <TableHeaderCell>Actualizado</TableHeaderCell>
          </tr>
        </TableHead>
        <TableBody>
          {r.recent.map((p) => (
            <TableRow key={p.id}>
              <TableCell>
                <Link
                  href={`/admin/productos/${p.id}`}
                  className="flex items-center gap-3 hover:opacity-80"
                >
                  <div className="relative size-8 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                    {p.imageUrl ? (
                      <Image src={p.imageUrl} alt="" fill unoptimized className="object-cover" />
                    ) : (
                      <Package className="absolute inset-0 m-auto size-3.5 text-subtle" aria-hidden />
                    )}
                  </div>
                  <span className="font-medium">{p.title}</span>
                </Link>
              </TableCell>
              <TableCell>
                <StatusBadge
                  tone={!p.published ? "hidden" : p.available ? "published" : "out"}
                  label={!p.published ? "Oculto" : p.available ? "Publicado" : "Agotado"}
                />
              </TableCell>
              <TableCell>{formatCop(p.salePriceCents ?? p.priceCents)}</TableCell>
              <TableCell className="text-muted-foreground">{relativeTime(p.updatedAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Publicados y disponibles. Sin ninguno -o sin poder leerlos- la seccion no aparece. */
async function EnLaTienda({ resumen }: { resumen: Promise<ProductSummary | null> }) {
  const r = await resumen;
  if (!r || r.inStore.length === 0) return null;
  return (
    <section className="mt-10 space-y-4">
      <h2 className="text-[15px] font-semibold">En la tienda</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {r.inStore.map((p) => (
          <div
            key={p.id}
            className="flex items-center gap-3 rounded-xl border border-border bg-background px-4 py-3"
          >
            <div className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
              {p.imageUrl ? (
                <Image src={p.imageUrl} alt="" fill unoptimized className="object-cover" />
              ) : (
                <ShoppingBag className="absolute inset-0 m-auto size-4 text-subtle" aria-hidden />
              )}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{p.title}</p>
              <p className="text-xs text-muted-foreground">{formatCop(p.priceCents)}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
