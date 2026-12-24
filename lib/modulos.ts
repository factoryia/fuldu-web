import type { BusinessCategory, ProductModule } from "@/types";

/**
 * Modulos opcionales del producto.
 *
 * No son las areas de PQRS. Son las pantallas que aparecen o no en el menu:
 * un restaurante (Al Carbon) nace con PQRS y vacantes; un desarrollador, no.
 * Chats, agentes y plantillas son el nucleo y no se apagan.
 */
export type { ProductModule } from "@/types";

export const PRODUCT_MODULES = [
  {
    id: "PERSONAL_ASSISTANTS" as const,
    label: "Asistentes personales",
    description: "Asistentes individuales con preferencias y conversaciones privadas.",
    soloPlataforma: true,
    aparte: true,
  },
  {
    id: "PQRS" as const,
    label: "PQRS",
    description: "Quejas, reclamos y sugerencias. Lo usa un restaurante o un comercio que atiende al publico.",
  },
  {
    id: "VACANCIES" as const,
    label: "Trabaja con nosotros",
    description: "Vacantes y postulaciones. Lo usa quien contrata por WhatsApp.",
  },
  {
    id: "AGENDA" as const,
    label: "Agenda",
    description: "Citas y reservas. Lo usa quien agenda turnos, no quien solo responde chats.",
  },
  {
    id: "CATALOG" as const,
    label: "Productos",
    description: "Catalogo de productos y tienda publica con pedido por WhatsApp. Lo usa quien vende algo con precio.",
  },
  {
    id: "RESERVATIONS" as const,
    label: "Reservas de mesa",
    description: "Horario, reservas con personas y decoracion, y ligue a eventos. Lo usa un sitio con mesas.",
  },
  {
    id: "BRANCHES" as const,
    label: "Sedes",
    description: "Tus sedes por ciudad, con direccion y barrios que atiende. El agente le dice al cliente cual le queda cerca.",
  },
  {
    id: "SITES" as const,
    label: "Sitios",
    description: "Describe la pagina que quieres (landing o tienda) y la IA la arma. La ves en vivo y pides cambios por chat.",
  },
  {
    id: "CAMPAIGNS" as const,
    label: "Campañas",
    description: "El agente cambia de enfoque segun el anuncio del que llega el cliente. Por ahora solo lo activa la plataforma.",
    soloPlataforma: true,
  },
  {
    id: "SUPPLY" as const,
    label: "Abastecimiento",
    description: "Qué pedir en cada sede y cuánto le alcanza, con control y stock, a partir de su sistema POS. Por ahora solo lo activa la plataforma.",
    soloPlataforma: true,
  },
  {
    id: "PROFESIOGRAMAS" as const,
    label: "Profesiogramas",
    description: "Qué exámenes lleva cada cargo según el profesiograma vigente de la empresa, leído de la intranet y validado por una persona. Por ahora solo lo activa la plataforma.",
    soloPlataforma: true,
  },
  {
    id: "AI_CUSTOMER_TYPES" as const,
    label: "Clasificacion inteligente de clientes",
    description: "La IA lee conversaciones de WhatsApp y sugiere el tipo de cliente segun los criterios en modo Sugerencia; cada sugerencia la aprueba una persona. Solo lo activa la plataforma.",
    soloPlataforma: true,
    // Tiene su propio interruptor en la ficha del negocio: no va en la lista de modulos.
    aparte: true,
  },
  {
    id: "DISPATCH" as const,
    label: "Asignacion y despacho por destino",
    description: "Reglas por destino para decidir desde que ubicaciones de inventario se abastece un pedido, con simulador. Autorizarlo no cambia todavia el descuento de las ventas. Solo lo activa la plataforma.",
    soloPlataforma: true,
    // Interruptor propio en la ficha del negocio: no va en la lista de modulos.
    aparte: true,
  },
  {
    id: "KITS" as const,
    label: "Venta de kits y combos",
    description: "Vende los kits y combos importados de Lucia, con sus unidades calculadas desde sus componentes. Sin el, los kits se importan y se ven en el panel, pero no se venden. Solo lo activa la plataforma.",
    soloPlataforma: true,
  },
  {
    id: "EVENTS" as const,
    label: "Eventos",
    description: "Lo que organizas: talleres, conciertos, ferias. El agente cuenta los que vienen y calla los que ya pasaron.",
  },
  {
    id: "ANALYTICS" as const,
    label: "Analítica",
    description: "Cuánto se tarda en contestar, cuánto entra y quién responde. Solo lo activa la plataforma.",
    soloPlataforma: true,
  },
  {
    id: "FLEET" as const,
    label: "Flota",
    description: "Vehículos, conductores y sus documentos, con aviso de lo que se vence. Lo usa una empresa de transporte. Solo lo activa la plataforma.",
    soloPlataforma: true,
  },
] as const;

/**
 * Lo que se enciende al elegir un rubro. El dueno puede marcar o desmarcar
 * despues: esto solo es la sugerencia, no un candado.
 */
export const MODULES_FOR_CATEGORY: Record<BusinessCategory, readonly ProductModule[]> = {
  RESTAURANT: ["PQRS", "VACANCIES", "AGENDA", "CATALOG", "BRANCHES"],
  RETAIL: ["PQRS", "AGENDA", "CATALOG"],
  HEALTH: ["PQRS", "AGENDA"],
  SERVICES: ["AGENDA"],
  EDUCATION: ["PQRS", "AGENDA"],
  REAL_ESTATE: ["PQRS", "AGENDA", "CATALOG"],
  // Sin FLEET: ese lo enciende la plataforma.
  TRANSPORT: ["PQRS"],
  OTHER: [],
};

export function modulesForCategory(category: BusinessCategory | null): ProductModule[] {
  return [...(MODULES_FOR_CATEGORY[category ?? "OTHER"] ?? [])];
}

export function hasModule(
  modules: readonly ProductModule[] | null | undefined,
  id: ProductModule,
): boolean {
  // Sin lista, TODO encendido. No es lo mismo "este negocio apago PQRS" que
  // "el backend todavia no manda el campo": lo segundo pasa con un despliegue
  // a medias, y tratarlo como lo primero le borra tres secciones del menu a
  // todo el mundo sin que nadie haya apagado nada. Un dato que falta no puede
  // quitar funciones.
  if (modules == null) return true;
  return modules.includes(id);
}

/**
 * Si solo la plataforma puede encenderlo.
 *
 * El negocio no lo ve entre sus casillas: es la forma de probar un modulo con
 * un cliente antes de ofrecerselo a todos. Campañas empieza asi, con MvL.
 */
/**
 * Si tiene su propio interruptor y no se guarda con la lista de modulos (la
 * clasificacion inteligente). Ni la plataforma ni el negocio lo cambian
 * guardando la lista: el backend lo conserva como estaba.
 */
export function seControlaAparte(id: ProductModule): boolean {
  return PRODUCT_MODULES.some((m) => m.id === id && "aparte" in m && m.aparte);
}

export function esSoloPlataforma(id: ProductModule): boolean {
  return PRODUCT_MODULES.some((m) => m.id === id && "soloPlataforma" in m && m.soloPlataforma);
}
