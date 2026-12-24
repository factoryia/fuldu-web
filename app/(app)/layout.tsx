import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import {
  currentConversationAccess,
  getBusiness,
} from "@/lib/api";
import { brandCssVars, panelName } from "@/lib/apariencia";
import { COOKIE_SIDEBAR_PRINCIPAL, railContraido } from "@/lib/shell-sidebar";
import {
  channelsOf,
  inboxCountsOf,
  notificationsOf,
  setupOf,
} from "@/lib/server-data";
import { getAccess } from "@/lib/access";
import { can } from "@/lib/permissions";
import { getSupportSession, getUser } from "@/lib/session";
import { BandaDeSoporte } from "@/components/layout/banda-de-soporte";
import { Brand } from "@/components/layout/nav-links";
import { MobileNav } from "@/components/layout/mobile-nav";
import { UserMenu } from "@/components/layout/user-menu";
import { DuuFlotante } from "@/components/shell/duu-flotante";
import { BotonBuscar } from "@/components/shell/boton-buscar";
import { IconRail } from "@/components/shell/icon-rail";
import { ShellNav } from "@/components/shell/shell-nav";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import { SuperadminShell } from "@/components/superadmin/superadmin-shell";
import type { ConversationAccess, ProductModule, Role } from "@/types";
import type { InboxCanal } from "@/lib/cuentas";
import type { Permission } from "@/lib/permissions";

/**
 * Shell de la zona privada.
 *
 * Server Component: lee la sesion en el servidor. El middleware ya bloquea el
 * acceso sin cookie; esta segunda comprobacion cubre el caso de una cookie
 * presente pero ilegible, y da el usuario a la cabecera sin pedirlo al cliente.
 *
 * La aplicacion se apoya sobre un fondo gris y tiene las esquinas superiores
 * redondeadas: es lo que la hace leerse como una pieza y no como la pagina
 * entera. Debajo de `lg` el rail y la navegacion se esconden y queda la barra
 * movil, porque cuatro columnas no caben en un telefono.
 *
 * <h3>Por que las insignias van en Suspense</h3>
 *
 * Tras el login ("Comprobando..." / "Entrando...") Next no suelta el formulario
 * hasta que el layout de destino termina. Pedir conteos de bandeja + canales
 * ahi sumaba decenas de segundos con el servidor cargado. El cascaron pinta
 * con ceros y las cifras llegan cuando pueden.
 */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");

  /*
    La sesion de soporte cambia que panel se pinta, no quien eres.

    Un super admin ve el panel de plataforma; el mismo super admin dentro de una
    sesion de soporte ve el panel del negocio en el que entro, porque es lo que
    ha venido a mirar. Lo que NO cambia es `user`: su id, su correo y su rol
    siguen siendo los suyos, el menu de usuario sigue diciendo su nombre y la
    banda de arriba lo repite en todas las pantallas.

    El rol que se le pasa a la navegacion si cambia -mas abajo- y es decoracion:
    decide que entradas de menu se pintan. La reja no esta aqui. Vive en el
    backend, que comprueba la sesion contra la base en cada peticion y rechaza
    cualquier escritura mientras sea de solo lectura, mire lo que mire el menu.
  */
  const soporte = await getSupportSession();

  /*
    Y en que va el permiso para leer las conversaciones.

    No sale de la cookie sino del backend, y a proposito: el dueno puede
    conceder o retirar en cualquier momento, y una copia guardada al entrar
    diria lo que era verdad hace veinte minutos. Es una peticion mas por
    pantalla, solo dentro de una sesion de soporte, y es lo que permite que la
    banda pase de "esperando" a "autorizados" al navegar.

    Un fallo aqui no puede tumbar el panel: sin respuesta se pinta "cerrados",
    que es el valor por defecto y el mas prudente de los tres.
  */
  let chatsDeSoporte: ConversationAccess | null = null;
  if (soporte) {
    try {
      chatsDeSoporte = await currentConversationAccess();
    } catch {
      /* la banda dira "cerrados", que es lo que hay que suponer sin respuesta */
    }
  }

  if (user.role === "SUPER_ADMIN" && !soporte) {
    return <SuperadminShell user={user}>{children}</SuperadminShell>;
  }

  // Dentro de una sesion de soporte el menu es el del negocio. Sin esto,
  // ShellNav se apaga entero para un SUPER_ADMIN y la pantalla a la que se
  // acaba de entrar no tendria por donde navegarse.
  const rolDelPanel: Role = soporte ? "BUSINESS_OWNER" : user.role;

  /*
    Camino critico: acceso + marca (y onboarding). Sin insignias ni canales:
    esos van en Suspense para no retener el aterrizaje del login.
  */
  let modules: ProductModule[] = [];
  let logoUrl: string | null = null;
  let brandName = "fuldu";
  let accentColor: string | null = null;
  let faltaConfigurar = false;

  const [access, branding] = await Promise.all([
    getAccess(),
    (async () => {
      if (user.role === "BUSINESS_OWNER") {
        try {
          const setup = await setupOf();
          return {
            faltaConfigurar: !setup.completed,
            modules: setup.modules ?? [],
            logoUrl: setup.logoUrl,
            brandName: panelName(setup.displayName, setup.name),
            accentColor: setup.accentColor,
          };
        } catch {
          return null;
        }
      }
      if (user.businessId) {
        try {
          const business = await getBusiness(user.businessId);
          return {
            faltaConfigurar: false,
            modules: business.modules ?? [],
            logoUrl: business.logoUrl ?? null,
            brandName: panelName(business.displayName, business.name),
            accentColor: business.accentColor ?? null,
          };
        } catch {
          return null;
        }
      }
      return null;
    })(),
  ]);

  if (branding) {
    faltaConfigurar = branding.faltaConfigurar;
    modules = branding.modules;
    logoUrl = branding.logoUrl;
    brandName = branding.brandName;
    accentColor = branding.accentColor;
  }

  // Fuera del try: redirect() lanza internamente y el catch se lo tragaria.
  if (faltaConfigurar) redirect("/onboarding");

  const sinLeerPorCanal: Partial<Record<InboxCanal, number>> = {};
  const contraidoInicial = railContraido(
    (await cookies()).get(COOKIE_SIDEBAR_PRINCIPAL)?.value,
  );

  return (
    <div
      id="app-shell"
      className="sa-shell flex h-dvh max-h-dvh min-h-0 flex-col overflow-hidden bg-page"
      style={brandCssVars(accentColor)}
    >
      {soporte && <BandaDeSoporte sesion={soporte} chats={chatsDeSoporte} />}

      <div className="flex h-full min-h-0 flex-1 overflow-hidden bg-page">
        <Suspense
          fallback={
            <IconRail
              modules={modules}
              logoUrl={logoUrl}
              brandName={brandName}
              role={rolDelPanel}
              permissions={access.permissions}
              avisosSinLeer={0}
              userName={user.name}
              userEmail={user.email}
              contraidoInicial={contraidoInicial}
            />
          }
        >
          <IconRailConAvisos
            businessId={user.businessId}
            modules={modules}
            logoUrl={logoUrl}
            brandName={brandName}
            role={rolDelPanel}
            permissions={access.permissions}
            userName={user.name}
            userEmail={user.email}
            contraidoInicial={contraidoInicial}
          />
        </Suspense>

        <div className="panel-app flex min-h-0 min-w-0 flex-1 overflow-hidden bg-background lg:my-2.5 lg:mr-2.5 lg:rounded-[22px] lg:border lg:border-foreground/[0.08]">
        <Suspense
          fallback={
            <ShellNav
              sinLeer={0}
              sinLeerPorCanal={sinLeerPorCanal}
              archivadas={0}
              modules={modules}
              role={rolDelPanel}
              permissions={access.permissions}
              correoConectado={false}
            />
          }
        >
          <ShellNavConContadores
            businessId={user.businessId}
            modules={modules}
            role={rolDelPanel}
            permissions={access.permissions}
            sinLeerPorCanal={sinLeerPorCanal}
          />
        </Suspense>

        <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
          <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border px-4 lg:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <Suspense
                fallback={
                  <MobileNav
                    role={rolDelPanel}
                    permissions={access.permissions}
                    modules={modules}
                    sinLeer={0}
                    sinLeerPorCanal={sinLeerPorCanal}
                    archivadas={0}
                    correoConectado={false}
                    logoUrl={logoUrl}
                    brandName={brandName}
                  />
                }
              >
                <MobileNavConContadores
                  businessId={user.businessId}
                  role={rolDelPanel}
                  permissions={access.permissions}
                  modules={modules}
                  sinLeerPorCanal={sinLeerPorCanal}
                  logoUrl={logoUrl}
                  brandName={brandName}
                />
              </Suspense>
              <Brand logoUrl={logoUrl} name={brandName} />
            </div>
            <div className="flex items-center gap-1">
              <BotonBuscar />
              <ThemeToggle className="flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" />
              <UserMenu user={user} />
            </div>
          </header>

          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">{children}</main>
        </div>
        </div>
      </div>
      {user.businessId && can(access, "POST_ASISTENTE") && <DuuFlotante businessId={user.businessId} />}
    </div>
  );
}

async function IconRailConAvisos({
  businessId,
  modules,
  logoUrl,
  brandName,
  role,
  permissions,
  userName,
  userEmail,
  contraidoInicial,
}: {
  businessId: string | null | undefined;
  modules: ProductModule[];
  logoUrl: string | null;
  brandName: string;
  role: Role;
  permissions: readonly string[];
  userName: string;
  userEmail: string;
  contraidoInicial: boolean;
}) {
  const [avisosSinLeer, { sinLeer }] = await Promise.all([
    notificationsOf()
      .then((n) => n.unread)
      .catch(() => 0),
    contadoresDe(businessId),
  ]);
  return (
    <IconRail
      modules={modules}
      logoUrl={logoUrl}
      brandName={brandName}
      role={role}
      permissions={permissions}
      avisosSinLeer={avisosSinLeer}
      sinLeer={sinLeer}
      userName={userName}
      userEmail={userEmail}
      contraidoInicial={contraidoInicial}
    />
  );
}

async function contadoresDe(businessId: string | null | undefined) {
  if (!businessId) return { sinLeer: 0, archivadas: 0, correoConectado: false };
  const [counts, canales] = await Promise.all([
    inboxCountsOf(businessId).catch(() => null),
    channelsOf(businessId).catch(() => []),
  ]);
  return {
    sinLeer: counts?.sinLeer ?? 0,
    archivadas: counts?.archivadas ?? 0,
    correoConectado: canales.some((c) => c.provider === "EMAIL"),
  };
}

async function ShellNavConContadores({
  businessId,
  modules,
  role,
  permissions,
  sinLeerPorCanal,
}: {
  businessId: string | null | undefined;
  modules: ProductModule[];
  role: Role;
  permissions: readonly Permission[];
  sinLeerPorCanal: Partial<Record<InboxCanal, number>>;
}) {
  const { sinLeer, archivadas, correoConectado } = await contadoresDe(businessId);
  return (
    <ShellNav
      sinLeer={sinLeer}
      sinLeerPorCanal={sinLeerPorCanal}
      archivadas={archivadas}
      modules={modules}
      role={role}
      permissions={permissions}
      correoConectado={correoConectado}
    />
  );
}

async function MobileNavConContadores({
  businessId,
  role,
  permissions,
  modules,
  sinLeerPorCanal,
  logoUrl,
  brandName,
}: {
  businessId: string | null | undefined;
  role: Role;
  permissions: readonly Permission[];
  sinLeerPorCanal: Partial<Record<InboxCanal, number>>;
  modules: ProductModule[];
  logoUrl: string | null;
  brandName: string;
}) {
  const { sinLeer, archivadas, correoConectado } = await contadoresDe(businessId);
  return (
    <MobileNav
      role={role}
      permissions={permissions}
      modules={modules}
      sinLeer={sinLeer}
      sinLeerPorCanal={sinLeerPorCanal}
      archivadas={archivadas}
      correoConectado={correoConectado}
      logoUrl={logoUrl}
      brandName={brandName}
    />
  );
}
