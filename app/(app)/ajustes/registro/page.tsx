import { AlertTriangle, ScrollText, SearchX, ShieldCheck } from "lucide-react";

import { listAccessLog, listAuditEvents } from "@/lib/api";
import { getAccess } from "@/lib/access";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { EmptyState } from "@/components/ui/empty-state";
import { AuditLogFilters } from "@/components/ajustes/audit-log-filters";
import { AuditLogTable } from "@/components/ajustes/audit-log-table";
import { AccessLogFilters } from "@/components/ajustes/access-log-filters";
import { AccessLogTable } from "@/components/ajustes/access-log-table";
import { RegistroExport } from "@/components/ajustes/registro-export";
import { RegistroTabs, vistaDe } from "@/components/ajustes/registro-tabs";

export const metadata = { title: "Ajustes · Registro" };

type Filtros = {
  /** Que pestana: "actividad" (por defecto) o "accesos". */
  vista?: string;
  /** Actividad: "user:<id>" o "type:SISTEMA". */
  persona?: string;
  module?: string;
  /** Accesos: el id de la persona, que aqui no necesita prefijo. */
  userId?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: string;
};

/**
 * El Registro del negocio, en dos pestanas.
 *
 * <b>Actividad</b> es la auditoria (audit_events): quien cambio que.
 * <b>Accesos</b> es el registro de entradas (auth_events): quien entro, quien
 * lo intento y no pudo.
 *
 * Son dos bitacoras, dos tablas y dos endpoints, y comparten pantalla porque
 * para el dueno son la misma pregunta -"que ha pasado en mi negocio"- vista por
 * dos lados. Lo que NO comparten es una sola consulta: cada pestana pide la
 * suya, y solo la suya. Pedir las dos siempre significaria traer decenas de
 * miles de filas con correos e IPs para ensenar una mitad.
 *
 * Los filtros y la pagina viven en la URL y viajan al backend en cada carga. No
 * se traen los eventos del negocio para filtrarlos aqui: ademas de inservible
 * con volumen, esos eventos llevan datos personales que no tienen por que salir
 * del servidor si no se van a mostrar.
 *
 * La reja del frontend es para no ofrecer lo que no se puede usar. La de verdad
 * esta en el backend, que rechaza la peticion aunque alguien llame a la API
 * directamente.
 */
export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<Filtros>;
}) {
  const user = await getUser();
  const filtros = await searchParams;
  const vista = vistaDe(filtros.vista);

  // Solo el rol: el registro no se da con un paquete (permisos v2).
  if (!user?.businessId || (await getAccess()).role === "AGENT") {
    return (
      <PageContainer>
        <div className="mx-auto max-w-md">
          <EmptyState
            icon={ShieldCheck}
            title="Solo el dueno ve el registro"
            description="Guarda quien hizo cada cambio y quien entro, con su correo y desde que direccion. Por eso no esta abierto al equipo."
          />
        </div>
      </PageContainer>
    );
  }

  const titulo = vista === "accesos" ? "Registro de accesos" : "Registro de actividad";
  const descripcion = vista === "accesos" ? DESCRIPCION_ACCESOS : DESCRIPCION_ACTIVIDAD;

  // Del <input type="date"> viene "2026-08-28", sin hora. Se manda como el
  // instante local de ese dia, y "hasta" incluye el dia entero: quien filtra
  // "hasta el 28" espera ver lo del 28, no lo anterior a su medianoche. Es el
  // mismo criterio en las dos pestanas.
  const from = filtros.from ? `${filtros.from}T00:00:00Z` : undefined;
  const to = filtros.to ? `${filtros.to}T23:59:59Z` : undefined;
  const page = Number(filtros.page ?? 0) || 0;

  if (vista === "accesos") {
    const hayFiltros = Boolean(
      filtros.userId || filtros.action || filtros.from || filtros.to,
    );

    let pagina;
    try {
      pagina = await withValidSession(() =>
        listAccessLog(user.businessId!, {
          userId: filtros.userId,
          action: filtros.action,
          from,
          to,
          page,
        }),
      );
    } catch {
      return (
        <Marco
          titulo={titulo}
          descripcion={descripcion}
          vista={vista}
          businessId={user.businessId!}
        >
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
      <Marco
        titulo={titulo}
        descripcion={descripcion}
        vista={vista}
        businessId={user.businessId!}
      >
        <AccessLogFilters actors={pagina.actors} vista="accesos" />

        {pagina.items.length === 0 ? (
          <div className="rounded-xl border border-border bg-card">
            {hayFiltros ? (
              <EmptyState
                icon={SearchX}
                title="No encontramos accesos con estos filtros"
                description="Prueba con un rango de fechas mas amplio, otro evento, u otra persona."
              />
            ) : (
              <EmptyState
                icon={ScrollText}
                title="Todavia no hay accesos registrados"
                description="Cuando alguien entre, salga o falle al intentarlo, aparecera aqui."
              />
            )}
          </div>
        ) : (
          <AccessLogTable pagina={pagina} />
        )}
      </Marco>
    );
  }

  // "user:<id>" o "type:SISTEMA": un solo desplegable para personas y para los
  // que no lo son, porque para quien mira es la misma pregunta -quien fue- y
  // dos selectores para eso serian dos sitios donde equivocarse.
  const persona = filtros.persona ?? "";
  const actorUserId = persona.startsWith("user:") ? persona.slice(5) : undefined;
  const actorType = persona.startsWith("type:") ? persona.slice(5) : undefined;

  const hayFiltros = Boolean(
    persona || filtros.module || filtros.action || filtros.from || filtros.to,
  );

  let pagina;
  try {
    pagina = await withValidSession(() =>
      listAuditEvents(user.businessId!, {
        actorUserId,
        actorType,
        module: filtros.module,
        action: filtros.action,
        from,
        to,
        page,
      }),
    );
  } catch {
    return (
      <Marco
        titulo={titulo}
        descripcion={descripcion}
        vista={vista}
        businessId={user.businessId!}
      >
        <div className="rounded-xl border border-border bg-card">
          <EmptyState
            icon={AlertTriangle}
            title="No pudimos cargar el registro de actividad"
            description="Vuelve a intentarlo en un momento. Los eventos siguen guardados: esto solo afecta a la consulta."
          />
        </div>
      </Marco>
    );
  }

  return (
    <Marco
      titulo={titulo}
      descripcion={descripcion}
      vista={vista}
      businessId={user.businessId!}
    >
      <AuditLogFilters actors={pagina.actors} actions={pagina.actions} />

      {pagina.items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card">
          {hayFiltros ? (
            <EmptyState
              icon={SearchX}
              title="No encontramos eventos con estos filtros"
              description="Prueba con un rango de fechas mas amplio, otro modulo, u otra persona."
            />
          ) : (
            <EmptyState
              icon={ScrollText}
              title="No hay eventos de auditoria"
              description="Cuando alguien cambie permisos, borre una conversacion o conecte un canal, aparecera aqui."
            />
          )}
        </div>
      ) : (
        <AuditLogTable pagina={pagina} />
      )}
    </Marco>
  );
}

/**
 * El marco comun: cabecera, pestanas y el hueco de la pestana activa.
 *
 * Existe para que las cuatro salidas de la pagina -las dos listas y los dos
 * errores- no repitan la cabecera cada una. Sin el, un error de Accesos podia
 * acabar pintandose sin pestanas y dejando al dueno sin forma de volver.
 */
function Marco({
  titulo,
  descripcion,
  vista,
  businessId,
  children,
}: {
  titulo: string;
  descripcion: string;
  vista: "actividad" | "accesos";
  businessId: string;
  children: React.ReactNode;
}) {
  return (
    <PageContainer>
      {/*
        El boton de descarga va en la cabecera y no dentro de una pestana: el
        archivo trae las dos bitacoras, asi que ofrecerlo desde una sola diria
        que se lleva solo esa. Y va tambien en las salidas de error, a
        proposito: que la consulta de la pantalla no cargue no significa que los
        eventos no esten, y es justo cuando alguien mas necesita poder
        llevarselos.
      */}
      <PageHeader
        title={titulo}
        description={descripcion}
        action={<RegistroExport businessId={businessId} />}
      />

      <div className="space-y-4">
        <RegistroTabs activa={vista} />
        {children}
      </div>
    </PageContainer>
  );
}

const DESCRIPCION_ACTIVIDAD =
  "Quien hizo que en este negocio, cuando y desde donde. Se guarda solo: no se puede editar ni borrar, tampoco desde aqui.";

const DESCRIPCION_ACCESOS =
  "Quien entro, quien lo intento y no pudo, y quien salio. Nunca se guarda la contrasena que se probo.";
