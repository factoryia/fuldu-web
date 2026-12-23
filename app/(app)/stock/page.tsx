import { Boxes } from "lucide-react";

import {
  BackendError,
  consultarAbastecimiento,
  getAbastecimientoEstado,
  getAjustesDeAbastecimiento,
  getLimitesDeStock,
  getProveedoresDeRecepcion,
  getSedesDeRecepcion,
  listarSedesDeUsuarios,
  listTeam,
} from "@/lib/api";
import { getAccess, requirePage } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { businessHasModule } from "@/lib/require-module";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { ButtonLink } from "@/components/ui/button-link";
import { CaminoDePasos } from "@/components/abastecimiento/camino-de-pasos";
import { EmptyState } from "@/components/ui/empty-state";
import { InventarioSemanal } from "@/components/inventario/inventario-semanal";
import { SedesYAjustes } from "@/components/abastecimiento/sedes-y-ajustes";
import { ConfiguracionDeRecepcion } from "@/components/abastecimiento/configuracion-de-recepcion";
import { SeccionesConPestanas, type Seccion } from "@/components/abastecimiento/secciones-con-pestanas";
import type {
  InventarioDeLaSemana,
  LimiteDeStock,
  ProveedorDeRecepcion,
  SedeDeRecepcion,
  SedeDeUsuario,
  SedePos,
  TeamMember,
} from "@/types";

export const metadata = { title: "Stock" };

/** La sede con la que abre la pantalla: Florida, la unica con POS completo hoy. */
function sedePorDefecto(sedes: SedePos[]): SedePos | undefined {
  return sedes.find((s) => /florida/i.test(s.sede)) ?? sedes[0];
}

/**
 * Stock: por sede y por semana de pedido (domingo a domingo), lo que dice
 * el POS y el kardex de cada producto contra su minimo y su maximo, leido del
 * POS del restaurante por el orquestador de integraciones. Solo lo activa la
 * plataforma (modulo SUPPLY).
 */
export default async function StockPage({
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
          icon={Boxes}
          title="Stock no está activo"
          description="Conecta el sistema POS de tu restaurante para calcular el pedido de cada sede. Lo activa el equipo de fuldu."
        />
      </PageContainer>
    );
  }

  await requirePage("GET_LIMITES_STOCK");

  let error: string | null = null;
  let sedes: SedePos[] = [];
  let inicial: InventarioDeLaSemana | null = null;
  let limites: LimiteDeStock[] = [];
  // Quien asigna sedes o ajusta el umbral ve tambien quien pide por cada sede
  // y desde cuando se justifica. Cambiar minimos y maximos es aparte (permisos v2).
  const acceso = await getAccess();
  const administra = can(acceso, "PUT_SEDES_DEL_EQUIPO") || can(acceso, "PUT_ABASTECIMIENTO");
  let equipo: TeamMember[] = [];
  let asignaciones: SedeDeUsuario[] = [];
  let umbral = 30;
  // Recepcion de proveedor (REC-02, REC-03): que sedes reciben y los proveedores.
  const configuraRecepcion = can(acceso, "PUT_ABASTECIMIENTO");
  let sedesQueReciben: SedeDeRecepcion[] = [];
  let proveedores: ProveedorDeRecepcion[] = [];
  try {
    const { configurado } = await withValidSession(() =>
      getAbastecimientoEstado(businessId),
    );
    if (!configurado) {
      error =
        "Este negocio todavía no tiene su sistema POS conectado a Abastecimiento. Lo conecta el equipo de fuldu.";
    } else {
      sedes = await withValidSession(() =>
        consultarAbastecimiento<SedePos[]>(businessId, "sedes"),
      );
      const sede = sedePorDefecto(sedes);
      if (sede) {
        [inicial, limites] = await Promise.all([
          withValidSession(() =>
            consultarAbastecimiento<InventarioDeLaSemana>(
              businessId,
              "inventario",
              { sede: sede.idalmacen },
            ),
          ).catch(() => null),
          withValidSession(() =>
            getLimitesDeStock(businessId, String(sede.idalmacen)),
          ).catch(() => []),
        ]);
      }
      if (administra) {
        [equipo, asignaciones, umbral] = await Promise.all([
          withValidSession(() => listTeam(businessId)).catch(() => []),
          withValidSession(() => listarSedesDeUsuarios(businessId)).catch(
            () => [],
          ),
          withValidSession(() => getAjustesDeAbastecimiento(businessId))
            .then((a) => a.umbralJustificacionPct)
            .catch(() => 30),
        ]);
      }
      if (configuraRecepcion) {
        [sedesQueReciben, proveedores] = await Promise.all([
          withValidSession(() => getSedesDeRecepcion(businessId)).catch(() => []),
          withValidSession(() => getProveedoresDeRecepcion(businessId)).catch(() => []),
        ]);
      }
    }
  } catch (e) {
    error =
      e instanceof BackendError ? e.message : "No se pudo consultar el POS.";
  }

  const sedesDeRestaurante = sedes.filter((s) => !/planta|bodega/i.test(s.sede));
  const secciones: Seccion[] = [
    {
      id: "inventario",
      label: "Inventario",
      contenido: (
        <InventarioSemanal
          businessId={businessId}
          sedes={sedes}
          sedeInicial={String(sedePorDefecto(sedes)?.idalmacen ?? "")}
          inicial={inicial}
          limitesIniciales={limites}
          puedeEditar={can(acceso, "PUT_LIMITES_STOCK")}
        />
      ),
    },
  ];
  if (administra) {
    secciones.push({
      id: "pedidos",
      label: "Pedidos",
      contenido: (
        <SedesYAjustes
          businessId={businessId}
          sedes={sedesDeRestaurante}
          equipo={equipo}
          asignaciones={asignaciones}
          umbralInicial={umbral}
        />
      ),
    });
  }
  if (configuraRecepcion) {
    secciones.push({
      id: "recepcion",
      label: "Recepción de proveedor",
      contenido: (
        <ConfiguracionDeRecepcion
          businessId={businessId}
          sedes={sedesDeRestaurante}
          sedesQueReciben={sedesQueReciben}
          proveedores={proveedores}
        />
      ),
    });
  }

  return (
    <PageContainer>
      <PageHeader
        title="Stock"
        description="Lo que hay en cada sede según el POS y el kardex, semana por semana, y lo que se gasta."
        action={
          <ButtonLink href="/stock/maestro" variant="outline" size="sm">
            Maestro de insumos
          </ButtonLink>
        }
      />
      <CaminoDePasos actual="stock" />
      {error ? (
        <Alert variant="error">{error}</Alert>
      ) : (
        <SeccionesConPestanas secciones={secciones} inicial={ver} />
      )}
    </PageContainer>
  );
}
