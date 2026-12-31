import type { LucideIcon } from "lucide-react";
import {
  Building2,
  CreditCard,
  Headphones,
  Layers,
  LayoutDashboard,
  Megaphone,
  ScrollText,
  ShieldUser,
  Wallet,
  Webhook,
  Wrench,
} from "lucide-react";

/**
 * Las secciones de quien administra la plataforma.
 *
 * Fuente unica: la consumen el rail de escritorio ({@code IconRail}) y el menu
 * de movil ({@code NavLinks}). Estaban escritas por separado y el resultado fue
 * justo el que se espera de dos listas del mismo menu: en movil habia una fila
 * de Negocios y en escritorio no habia nada, asi que a Planes solo se llegaba
 * tecleando la URL. Es el mismo criterio de {@code lib/admin/nav.ts} para la
 * tienda.
 *
 * <b>No son las pantallas de un negocio.</b> Un super admin no tiene bandeja,
 * ni equipo, ni ajustes propios: administra la plataforma y las cuentas de los
 * demas. Por eso esta lista no comparte ni una fila con la del cliente.
 *
 * El `grupo` es de la barra lateral, que separa lo que se mira todos los dias
 * de lo que se administra de vez en cuando. Lo lleva la fila y no una segunda
 * lista porque una seccion nueva escrita solo en el sidebar es exactamente como
 * se volvieron a separar estas listas la vez anterior.
 */
export type SuperAdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  grupo: "principal" | "administracion";
};

export const SUPERADMIN_NAV: readonly SuperAdminNavItem[] = [
  /* Primero Plataforma: es donde aterriza al entrar y responde la pregunta
     general -cuantos clientes hay y cuanto se movio-. Negocios y Planes son
     las dos formas de bajar al detalle. */
  { href: "/plataforma", label: "Plataforma", icon: LayoutDashboard, grupo: "principal" },
  { href: "/negocios", label: "Negocios", icon: Building2, grupo: "principal" },
  /* Soporte va con lo que se mira a diario y no con lo que se administra: es
     la cola de trabajo del dia, no un catalogo que se toca de vez en cuando. */
  { href: "/superadmin/soporte", label: "Soporte", icon: Headphones, grupo: "principal" },
  /* Suscripciones va con lo diario: quien pago, quien esta en mora y cuanto
     entra al mes. Es donde se reintenta un cobro o se cancela. */
  {
    href: "/superadmin/suscripciones",
    label: "Suscripciones",
    icon: CreditCard,
    grupo: "principal",
  },
  { href: "/superadmin/planes", label: "Planes", icon: Layers, grupo: "administracion" },
  /* Accesos va con lo que se administra y no con lo que se mira a diario: no
     es una cifra del negocio, es la bitacora de quien intento entrar a mezzi.
     Se consulta cuando hay algo que investigar. */
  { href: "/superadmin/accesos", label: "Accesos", icon: ScrollText, grupo: "administracion" },
  /* Las cuentas que administran la plataforma. Junto a Accesos porque las dos
     responden quien puede entrar aqui: una lo que paso, la otra quien tiene la
     llave. */
  {
    href: "/superadmin/administradores",
    label: "Superadmins",
    icon: ShieldUser,
    grupo: "administracion",
  },
  /* Las campanas de plantillas de toda la plataforma: si se envia, a que
     negocios y en que horario. Se administra de vez en cuando, con cuidado. */
  { href: "/superadmin/campanas", label: "Campanas", icon: Megaphone, grupo: "administracion" },
  /* El catalogo de herramientas de los agentes de clientes: que publica la
     plataforma y como lo clasifica. Se administra de vez en cuando, como
     Campanas: vale para todos los negocios a la vez. */
  { href: "/superadmin/herramientas", label: "Herramientas", icon: Wrench, grupo: "administracion" },
  /* El saldo estimado de las cuentas de OpenAI: se anota al recargar y de ahi
     sale el correo que avisa antes de que se acabe. */
  { href: "/superadmin/ia", label: "Cuentas de IA", icon: Wallet, grupo: "administracion" },
  /* Webhooks es diagnostico: se mira cuando un canal conectado no trae
     mensajes, para saber si Meta nos manda algo antes de buscar en el codigo. */
  { href: "/superadmin/webhooks", label: "Webhooks", icon: Webhook, grupo: "administracion" },
] as const;

/** Donde aterriza un super admin. Lo mismo que decide la raiz de la aplicacion. */
export const SUPERADMIN_INICIO = "/plataforma";

/**
 * Si la ruta actual pertenece a esta seccion.
 *
 * Incluye las subrutas -{@code /negocios/{id}} enciende Negocios- pero exige
 * que la barra este ahi: sin ella, un futuro {@code /negocios-archivados}
 * encenderia Negocios sin serlo. Es la misma regla que ya usan
 * {@code activoRuta} y el sidebar de la tienda; vive aqui para que escritorio y
 * movil no puedan responder distinto a la misma pregunta.
 */
export function seccionActiva(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
