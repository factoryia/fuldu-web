import type { ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { RefreshCw } from "lucide-react";

import {
  BackendError,
  getAusenciasLucia,
  getDuplicadosLucia,
  getEventosConciliacionLucia,
  getGruposDeVariantesLucia,
  getHistorialKitsLucia,
  getHistorialLucia,
  getOperacionesDeVariantesLucia,
  getIdentificacionLucia,
  getPanoramaLucia,
  getPendientesConciliacionLucia,
  getResumenIdentificacionLucia,
  getSombraIdentificacionLucia,
  getInformeDeStockLucia,
  getStockDesdeLucia,
  getStockRechazadoConciliacionLucia,
  getUnionesConciliacionLucia,
  getVariantesConciliacionLucia,
} from "@/lib/api";
import { requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { ReintentarCarga } from "@/components/admin/reintentar-carga";
import { CatalogoDesdeLucia } from "@/components/productos/lucia/catalogo-desde-lucia";
import { ConciliacionDeLucia } from "@/components/productos/lucia/conciliacion-de-lucia";
import { DuplicadosDeLucia } from "@/components/productos/lucia/duplicados-de-lucia";
import { HistorialDeConciliacionLucia } from "@/components/productos/lucia/historial-de-conciliacion";
import { IdentificacionEnLucia } from "@/components/productos/lucia/identificacion-en-lucia";
import { KitsDesdeLucia } from "@/components/productos/lucia/kits-desde-lucia";
import { PanelDeVariantes } from "@/components/productos/lucia/panel-de-variantes";
import { InformeDeStockLucia } from "@/components/productos/lucia/informe-de-stock-lucia";
import { StockDesdeLucia } from "@/components/productos/lucia/stock-desde-lucia";
import { VistasDeLucia, type VistaDeLucia } from "@/components/productos/lucia/vistas-de-lucia";

export const metadata = { title: "Catalogo desde Lucia" };

const VISTAS: VistaDeLucia[] = [
  "sincronizacion",
  "identificacion",
  "conciliacion",
  "duplicados",
  "variantes",
  "kits",
  "historial",
];

/** Una lectura que puede fallar sin tumbar la pantalla: null y el resto sigue. */
function opcional<T>(leer: () => Promise<T>): Promise<T | null> {
  return withValidSession(leer).catch((e) => {
    unstable_rethrow(e);
    return null;
  });
}

function mensaje(e: unknown, porDefecto: string): string {
  unstable_rethrow(e);
  return e instanceof BackendError ? e.message : porDefecto;
}

/**
 * Tienda > Productos > Catalogo desde Lucia (V241).
 *
 * Cargas masivas del catalogo: IMPORT_PRODUCTOS, como el CSV y las variantes.
 * El backend lo vuelve a exigir en cada llamada (y vincular o crear piden
 * ademas editar o crear productos).
 *
 * Vistas (?vista=): la sincronizacion de siempre; identificacion (Fase 1, solo
 * lee); conciliacion, duplicados e historial (Fase 2); variantes (Fase 2B).
 */
export default async function CatalogoDesdeLuciaPage({
  searchParams,
}: {
  searchParams: Promise<{ vista?: string }>;
}) {
  const access = await requirePage("IMPORT_PRODUCTOS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const { vista } = await searchParams;
  const activa: VistaDeLucia = VISTAS.includes(vista as VistaDeLucia) ? (vista as VistaDeLucia) : "sincronizacion";
  const permisos = { vincular: can(access, "PUT_PRODUCTOS"), crear: can(access, "POST_PRODUCTOS") };
  const deVariantes = {
    separar: permisos.vincular,
    crear: permisos.crear,
    repartir: can(access, "PUT_INVENTARIO"),
  };

  let contenido: ReactNode;
  let descripcion =
    "Vincula cada producto de fuldu con su id en Lucia y actualiza nombre, precio, costo, categoria y marca desde la exportacion oficial. Fotos, descripciones y promociones de fuldu no se tocan.";
  switch (activa) {
    case "identificacion":
      descripcion =
        "Cuantos productos sabe identificar Lucia, cuales no y por que. Corregir un vinculo pasa por una vista previa y no mueve inventario.";
      contenido = <Identificacion businessId={businessId} puedeCorregir={permisos.vincular} />;
      break;
    case "conciliacion":
      descripcion =
        "Resuelve las referencias de Lucia que quedaron pendientes en importaciones ya aplicadas, sin volver a subir el archivo.";
      contenido = <Conciliacion businessId={businessId} permisos={permisos} />;
      break;
    case "duplicados":
      descripcion = "Productos creados desde Lucia que se parecen a uno que ya estaba.";
      contenido = <Duplicados businessId={businessId} />;
      break;
    case "variantes":
      descripcion =
        "Separa un producto generico en las referencias de Lucia de cada tono, talla o presentacion, y reparte sus unidades.";
      contenido = <Variantes businessId={businessId} permisos={deVariantes} />;
      break;
    case "kits":
      descripcion =
        "Importa la composicion de los kits y combos desde el reporte Listado de Combos/Kits de Lucia. Los productos ya tienen que estar vinculados; sus unidades salen de las de sus componentes.";
      contenido = <Kits businessId={businessId} />;
      break;
    case "historial":
      descripcion =
        "Las decisiones de conciliacion, las uniones de duplicados y las separaciones de variantes, con quien, cuando y por que.";
      contenido = <Historial businessId={businessId} />;
      break;
    default:
      contenido = <Sincronizacion businessId={businessId} conStock={can(access, "IMPORT_INVENTARIO")} />;
  }

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Catalogo desde Lucia"
        description={descripcion}
        backHref="/admin/productos"
        backLabel="Productos"
      />
      <div className="mt-4">
        <VistasDeLucia activa={activa} />
      </div>
      {contenido}
    </AdminScroll>
  );
}

function NoSePudo({ descripcion }: { descripcion: string }) {
  return (
    <div className="mt-6">
      <AdminEmptyState icon={RefreshCw} title="No se pudo cargar" description={descripcion} action={<ReintentarCarga />} />
    </div>
  );
}

/** Subir la exportacion, novedades e importaciones. Los duplicados tienen su propia vista. */
async function Sincronizacion({ businessId, conStock }: { businessId: string; conStock: boolean }) {
  const datos = await Promise.all([
    withValidSession(() => getPanoramaLucia(businessId)),
    withValidSession(() => getHistorialLucia(businessId, 0, 20)),
    withValidSession(() => getAusenciasLucia(businessId, "ABIERTA", 0, 25)),
  ]).catch((e) => mensaje(e, "No se pudo cargar la sincronizacion con Lucia."));
  // El stock que manda Lucia es carga de inventario: IMPORT_INVENTARIO (V247).
  const stockLucia = conStock ? await opcional(() => getStockDesdeLucia(businessId)) : null;
  // El ultimo cruce con Lucia, si el servidor lo tiene: asi no se pierde al recargar la pagina.
  const informeDeStock = stockLucia ? await opcional(() => getInformeDeStockLucia(businessId)) : null;
  return (
    <>
      {stockLucia ? (
        <div className="mt-6 space-y-6">
          <StockDesdeLucia businessId={businessId} inicial={stockLucia} />
          <InformeDeStockLucia businessId={businessId} inicial={informeDeStock} />
        </div>
      ) : null}
      {typeof datos === "string" ? (
        <NoSePudo descripcion={datos} />
      ) : (
        <div className="mt-6">
          <CatalogoDesdeLucia
            businessId={businessId}
            panorama={datos[0]}
            historialInicial={datos[1]}
            novedadesIniciales={datos[2]}
            duplicadosIniciales={null}
          />
        </div>
      )}
    </>
  );
}

/** Resumen, primera pagina y modo sombra, a la vez. */
async function Identificacion({ businessId, puedeCorregir }: { businessId: string; puedeCorregir: boolean }) {
  // La sombra aparte: si no se puede cargar, el diagnostico sigue.
  const pidiendoSombra = opcional(() => getSombraIdentificacionLucia(businessId, 30));
  const datos = await Promise.all([
    withValidSession(() => getResumenIdentificacionLucia(businessId)),
    withValidSession(() => getIdentificacionLucia(businessId, new URLSearchParams(), 0, 25)),
  ]).catch((e) => mensaje(e, "No se pudo cargar el diagnostico de identificacion."));
  const sombra = await pidiendoSombra;
  if (typeof datos === "string") return <NoSePudo descripcion={datos} />;
  return (
    <div className="mt-6">
      <IdentificacionEnLucia
        businessId={businessId}
        resumen={datos[0]}
        inicial={datos[1]}
        sombra={sombra}
        puedeCorregir={puedeCorregir}
      />
    </div>
  );
}

/** Pendientes y, aparte, el stock rechazado de la ultima carga (si falla, la lista sigue). */
async function Conciliacion({
  businessId,
  permisos,
}: {
  businessId: string;
  permisos: { vincular: boolean; crear: boolean };
}) {
  const pidiendoStock = opcional(() => getStockRechazadoConciliacionLucia(businessId));
  const pendientes = await withValidSession(() =>
    getPendientesConciliacionLucia(businessId, new URLSearchParams(), 0, 25),
  ).catch((e) => mensaje(e, "No se pudieron cargar las referencias pendientes."));
  const stock = await pidiendoStock;
  if (typeof pendientes === "string") return <NoSePudo descripcion={pendientes} />;
  return (
    <div className="mt-6">
      <ConciliacionDeLucia businessId={businessId} inicial={pendientes} stock={stock} permisos={permisos} />
    </div>
  );
}

/** Posibles duplicados (Fase 0): "Es este" sin cambios. */
async function Duplicados({ businessId }: { businessId: string }) {
  const duplicados = await opcional(() => getDuplicadosLucia(businessId, 0, 24));
  const sinNada = duplicados === null || duplicados.sugerencias.total === 0;
  return (
    <div className="mt-6 space-y-6">
      {duplicados && <DuplicadosDeLucia businessId={businessId} inicial={duplicados} />}
      {sinNada && (
        <p className="text-sm text-muted-foreground">
          {duplicados === null ? "No se pudieron cargar los duplicados." : "No hay posibles duplicados por revisar."}
        </p>
      )}
    </div>
  );
}

/** Genericos por separar (de la conciliacion) y grupos de variantes, cada uno por su lado (Fase 2B). */
async function Variantes({
  businessId,
  permisos,
}: {
  businessId: string;
  permisos: { separar: boolean; crear: boolean; repartir: boolean };
}) {
  const [genericos, grupos] = await Promise.all([
    opcional(() => getVariantesConciliacionLucia(businessId)),
    opcional(() => getGruposDeVariantesLucia(businessId)),
  ]);
  return (
    <div className="mt-6">
      <PanelDeVariantes businessId={businessId} genericos={genericos} grupos={grupos} permisos={permisos} />
    </div>
  );
}

/** Kits y combos (V307): subir el reporte, la vista previa pendiente y las importaciones. */
async function Kits({ businessId }: { businessId: string }) {
  const [panorama, historial] = await Promise.all([
    opcional(() => getPanoramaLucia(businessId)),
    opcional(() => getHistorialKitsLucia(businessId, 0, 20)),
  ]);
  return (
    <div className="mt-6">
      <KitsDesdeLucia
        businessId={businessId}
        empresaSugerida={panorama?.empresaSugerida ?? null}
        historial={historial ?? []}
      />
    </div>
  );
}

async function Historial({ businessId }: { businessId: string }) {
  const [eventos, uniones, variantes] = await Promise.all([
    opcional(() => getEventosConciliacionLucia(businessId, 0, 25)),
    opcional(() => getUnionesConciliacionLucia(businessId, 0, 25)),
    opcional(() => getOperacionesDeVariantesLucia(businessId, 0, 25)),
  ]);
  return (
    <div className="mt-6">
      <HistorialDeConciliacionLucia
        businessId={businessId}
        eventosIniciales={eventos}
        unionesIniciales={uniones}
        variantesIniciales={variantes}
      />
    </div>
  );
}
