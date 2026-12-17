import { redirect } from "next/navigation";
import { AlertTriangle, ScrollText, SearchX } from "lucide-react";

import { listPlatformAccessLog } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";
import { AccessLogFilters } from "@/components/ajustes/access-log-filters";
import { AccessLogTable } from "@/components/ajustes/access-log-table";

export const metadata = { title: "Accesos" };

type Filtros = {
  action?: string;
  from?: string;
  to?: string;
  page?: string;
};

/**
 * El registro de accesos de la plataforma, para quien administra mezzi.
 *
 * <b>Es la otra mitad de {@code /ajustes/registro}, no la misma pantalla con
 * mas alcance.</b> Alli un dueno ve quien entro a SU negocio; aqui salen las
 * filas que no son de ningun negocio: los intentos contra correos que no tienen
 * cuenta -alguien probando cuales existen- y la actividad del super admin, que
 * no tiene negocio propio. Ninguna de las dos cosas pertenece a un cliente, y
 * por eso no se puede ver desde el panel de ninguno.
 *
 * Que un super admin entre a un negocio es otra cosa y queda registrado alli,
 * marcado como soporte. Esta pantalla no lo muestra ni puede: el endpoint no
 * acepta un businessId ni por parametro ni por filtro.
 *
 * <h3>Para que sirve</h3>
 *
 * Para ver de un vistazo una racha de intentos fallidos contra correos que no
 * existen -que es como se ve alguien tanteando cuentas- sin tener que abrir la
 * base de datos. Por eso cada fila lleva el correo que se tecleo, el motivo del
 * fallo, la hora, la IP y el dispositivo, que es lo que el backend guarda.
 *
 * <h3>Se reutiliza la pantalla del negocio</h3>
 *
 * La tabla y los filtros son los mismos componentes. Lo unico que cambia es lo
 * que el endpoint de plataforma sabe hacer: <b>no hay filtro de persona</b>
 * porque estas filas no tienen cuenta detras, asi que no se le pasa la lista y
 * el desplegable no se pinta. Ofrecerlo vacio seria prometer un filtro que no
 * puede filtrar nada.
 *
 * <h3>Sobre el guardia de aqui</h3>
 *
 * Es de experiencia, no de seguridad. Quien no sea super admin no deberia ver
 * esta pantalla, pero quien la abra a mano se encuentra un 403 del backend, que
 * es donde vive el permiso de verdad: {@code PlatformAccessLogController} lo
 * comprueba en la clase y en el metodo. Mismo montaje que {@code /plataforma} y
 * {@code /superadmin/planes}.
 */
export default async function AccesosPlataformaPage({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  const user = await getUser();
  // A la raiz y no a una ruta fija: es ella la que sabe donde aterriza cada
  // rol, y repetir esa decision aqui seria tener dos sitios que se contradicen.
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  const filtros = await searchParams;

  // Del <input type="date"> viene "2026-08-28", sin hora. Mismo criterio que en
  // el registro del negocio: "hasta" incluye el dia entero, porque quien filtra
  // "hasta el 28" espera ver lo del 28 y no lo anterior a su medianoche.
  const from = filtros.from ? `${filtros.from}T00:00:00Z` : undefined;
  const to = filtros.to ? `${filtros.to}T23:59:59Z` : undefined;
  const page = Number(filtros.page ?? 0) || 0;
  const hayFiltros = Boolean(filtros.action || filtros.from || filtros.to);

  let pagina;
  try {
    pagina = await withValidSession(() =>
      listPlatformAccessLog({ action: filtros.action, from, to, page }),
    );
  } catch {
    // El fallo se pinta dentro de la pantalla y no se deja subir a error.tsx:
    // los filtros siguen ahi y quien mira puede probar otro rango sin volver a
    // navegar. La frontera del segmento queda para lo que no tiene arreglo
    // desde aqui, como el backend caido.
    return (
      <Marco>
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={AlertTriangle}
            title="No pudimos cargar el registro de accesos"
            description="Vuelve a intentarlo en un momento. Los eventos siguen guardados: esto solo afecta a la consulta."
          />
        </div>
      </Marco>
    );
  }

  return (
    <Marco>
      {/* Sin `actors`: en plataforma no hay personas que filtrar. */}
      <AccessLogFilters />

      {pagina.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          {hayFiltros ? (
            <EmptyState
              icon={SearchX}
              title="No encontramos accesos con estos filtros"
              description="Prueba con un rango de fechas mas amplio u otro evento."
            />
          ) : (
            <EmptyState
              icon={ScrollText}
              title="Todavia no hay accesos de plataforma"
              description="Aqui apareceran los intentos contra correos sin cuenta y la actividad de quien administra la plataforma."
            />
          )}
        </div>
      ) : (
        <AccessLogTable pagina={pagina} />
      )}
    </Marco>
  );
}

/**
 * Cabecera y hueco, para que las tres salidas -lista, vacio y error- no repitan
 * el titulo cada una ni se pinten con formas distintas.
 */
function Marco({ children }: { children: React.ReactNode }) {
  return (
    <PageContainer>
      <PageHeader
        title="Registro de accesos"
        description="Los accesos que no son de ningun negocio: intentos contra correos sin cuenta y la actividad de quien administra la plataforma. Nunca se guarda la contrasena que se probo."
      />

      <div className="space-y-4">{children}</div>
    </PageContainer>
  );
}
