import Link from "next/link";
import { ClipboardList } from "lucide-react";

import {
  BackendError,
  consultarAbastecimiento,
  getAbastecimientoEstado,
  getMaestroDeInsumos,
  getMiSedeDeAbastecimiento,
  getMisSedesDeRecepcion,
  getPedidoSugerido,
  getProveedoresDeRecepcion,
  getSedesDeRecepcion,
} from "@/lib/api";
import { getUser } from "@/lib/session";
import { getAccess, requirePage } from "@/lib/access";
import { conversionDeRecepcion, llegaDelProveedor } from "@/lib/conversion-de-recepcion";
import { can } from "@/lib/permissions";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { CaminoDePasos } from "@/components/abastecimiento/camino-de-pasos";
import { EmptyState } from "@/components/ui/empty-state";
import { AbastecimientoDeSede } from "@/components/abastecimiento/abastecimiento-de-sede";
import type { PreparacionDeRecepcion } from "@/components/abastecimiento/guia-de-recepcion";
import { ConRecibirProveedor } from "@/components/abastecimiento/recepcion-de-proveedor";
import type {
  InsumoDelMaestro,
  InsumoDelMaestroConEntrega,
  PedidoSugerido,
  SedePos,
  SedeDeRecepcion,
} from "@/types";

export const metadata = { title: "Abastecimiento" };

/** La sede con la que abre la pantalla: Florida, la unica con POS completo hoy. */
function sedePorDefecto(sedes: SedePos[]): SedePos | undefined {
  return sedes.find((s) => /florida/i.test(s.sede)) ?? sedes[0];
}

/**
 * Abastecimiento: lo que cada sede tiene que pedir ya, lo que pide el dia de
 * pedido y lo que le alcanza, con el pedido para confirmar. Lo que se pasa del
 * maximo se justifica y el pedido llega a Control. Solo lo activa la plataforma
 * (modulo SUPPLY).
 */
export default async function AbastecimientoPage({
  searchParams,
}: {
  searchParams: Promise<{ ver?: string }>;
}) {
  const { ver } = await searchParams;
  const user = await getUser();
  const businessId = user?.businessId;

  if (!businessId || !(await businessHasModule(businessId, "SUPPLY"))) {
    return (
      <PageContainer>
        <EmptyState
          icon={ClipboardList}
          title="Abastecimiento no está activo"
          description="Conecta el sistema POS de tu restaurante para calcular el pedido de cada sede. Lo activa el equipo de fuldu."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_ABASTECIMIENTO");

  let error: string | null = null;
  let sedes: SedePos[] = [];
  let inicial: PedidoSugerido | null = null;
  let sinSede = false;
  let frecuencias: InsumoDelMaestro[] = [];
  let secciones: Record<string, string> = {};
  // REC-03: «Recibir proveedor» solo donde quien entra puede recibir. No depende
  // del POS: si no carga (o no tiene permiso), la pestana no aparece.
  const sedesQueRecibe: SedeDeRecepcion[] = await withValidSession(() =>
    getMisSedesDeRecepcion(businessId),
  )
    .then((m) => m.sedes)
    .catch(() => []);
  // Quien configura la recepcion ve la pestana siempre, con lo que falta.
  const configuraRecepcion = can(await getAccess(), "PUT_ABASTECIMIENTO");
  let preparacion: PreparacionDeRecepcion | null = null;
  try {
    const { configurado } = await withValidSession(() =>
      getAbastecimientoEstado(businessId),
    );
    if (!configurado) {
      error =
        "Este negocio todavía no tiene su sistema POS conectado a Abastecimiento. Lo conecta el equipo de fuldu.";
    } else {
      const [todas, mia] = await Promise.all([
        withValidSession(() =>
          consultarAbastecimiento<SedePos[]>(businessId, "sedes"),
        ),
        withValidSession(() => getMiSedeDeAbastecimiento(businessId)),
      ]);
      // Quien no administra solo ve y pide por su sede (ABA-05); sin sede, se le dice a quien pedirsela.
      sedes = mia.administra
        ? todas.filter((s) => !/planta|bodega/i.test(s.sede))
        : todas.filter((s) => String(s.idalmacen) === mia.sede);
      sinSede = !mia.administra && sedes.length === 0;
      // El calendario de los de frecuencia y las secciones del conteo: si el
      // maestro no carga, el pedido igual sale.
      const [leido, quePreparo] = await Promise.all([
        withValidSession(() => getMaestroDeInsumos(businessId)).catch(
          (): InsumoDelMaestroConEntrega[] | null => null,
        ),
        // Si no se puede leer, no se dice que falta algo que quiza ya esta.
        configuraRecepcion
          ? Promise.all([
              withValidSession(() => getSedesDeRecepcion(businessId)),
              withValidSession(() => getProveedoresDeRecepcion(businessId)),
            ]).catch(() => null)
          : null,
      ]);
      const maestro = leido ?? [];
      if (quePreparo) {
        const directos = maestro.map((x) => x.insumo).filter(llegaDelProveedor);
        preparacion = {
          sedes: quePreparo[0].length,
          proveedores: quePreparo[1].filter((p) => p.enabled).length,
          productos: leido && {
            total: directos.length,
            sinConversion: directos.filter((i) => conversionDeRecepcion(i) === null).length,
          },
        };
      }
      frecuencias = maestro
        .map((x) => x.insumo)
        .filter((i) => i.modalidad === "FRECUENCIA");
      secciones = Object.fromEntries(
        maestro.flatMap((x) =>
          x.insumo.seccion ? [[x.referencia, x.insumo.seccion]] : [],
        ),
      );
      const sede = sedePorDefecto(sedes);
      if (sede) {
        inicial = await withValidSession(() =>
          getPedidoSugerido(businessId, String(sede.idalmacen)),
        ).catch(() => null);
      }
    }
  } catch (e) {
    error =
      e instanceof BackendError ? e.message : "No se pudo consultar el POS.";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Abastecimiento"
        description="Qué pedir ya, qué pedir el día de pedido y qué alcanza, según el POS y los mínimos y máximos de cada insumo."
        action={
          <Link
            href="/abastecimiento/demo"
            className="text-sm text-muted-foreground underline underline-offset-4"
          >
            Ver demostración con datos de ejemplo
          </Link>
        }
      />
      <CaminoDePasos actual="abastecimiento" />
      <ConRecibirProveedor
        businessId={businessId}
        sedes={sedesQueRecibe}
        preparacion={preparacion}
        inicial={ver}
      >
        {error ? (
          <Alert variant="error">{error}</Alert>
        ) : sinSede ? (
          <Alert variant="warning" title="Todavía no tienes una sede asignada">
            Cada persona envía el pedido de su sede. Pídele a quien administra
            el negocio que te asigne la tuya en Stock, en «Quién pide por cada
            sede».
          </Alert>
        ) : (
          <AbastecimientoDeSede
            businessId={businessId}
            sedes={sedes}
            sedeInicial={String(sedePorDefecto(sedes)?.idalmacen ?? "")}
            inicial={inicial}
            frecuencias={frecuencias}
            secciones={secciones}
          />
        )}
      </ConRecibirProveedor>
    </PageContainer>
  );
}
