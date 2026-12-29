import type { PackPermissions, Role } from "@/types";

/**
 * Lo que un paquete puede dar a un asesor: una operacion sobre una seccion
 * (permisos v2). El dueno y el super admin no usan paquete: pueden todo lo que el
 * negocio tenga encendido.
 *
 * Cada nombre es `<OPERACION>_<SECCION>`: GET es consultar, POST crear, PUT
 * modificar y DELETE eliminar. Las especiales (cambiar el estado de un pedido,
 * importar un archivo, publicar un sitio) tienen su propio nombre.
 *
 * Que permiso es de que modulo y bajo que area va NO se decide aqui: lo dice
 * el backend (`GET /packs/permissions`), que valida contra lo mismo al guardar
 * y cierra cada endpoint con lo mismo. Aqui solo vive como se llama cada cosa
 * en pantalla; `PermisosEnLaPantallaTest` (backend) falla si falta un nombre.
 */
export const PERMISSIONS = [
  "GET_CHATS", "POST_CHATS", "PUT_CHATS", "DELETE_CHATS", "IMPORT_CHATS",
  "VIEW_EQUIPO_CHATS",
  "GET_ETIQUETAS", "POST_ETIQUETAS", "PUT_ETIQUETAS", "DELETE_ETIQUETAS",
  "GET_RESPUESTAS_RAPIDAS", "POST_RESPUESTAS_RAPIDAS", "PUT_RESPUESTAS_RAPIDAS", "DELETE_RESPUESTAS_RAPIDAS",
  "GET_SEGUIMIENTO", "POST_SEGUIMIENTO", "DELETE_SEGUIMIENTO",
  "GET_ANALITICA",
  "GET_AGENDA", "POST_AGENDA", "PUT_AGENDA", "DELETE_AGENDA",
  "GET_RESERVAS", "POST_RESERVAS", "PUT_RESERVAS", "DELETE_RESERVAS", "STATUS_RESERVAS", "IMPORT_RESERVAS",
  "GET_DECORACIONES", "POST_DECORACIONES", "PUT_DECORACIONES", "DELETE_DECORACIONES",
  "GET_AJUSTES_RESERVAS", "PUT_AJUSTES_RESERVAS",
  "GET_HORARIO", "POST_HORARIO", "PUT_HORARIO", "DELETE_HORARIO",
  "GET_EVENTOS", "POST_EVENTOS", "PUT_EVENTOS", "DELETE_EVENTOS",
  "GET_PQRS", "POST_PQRS", "PUT_PQRS", "DELETE_PQRS", "RESEND_PQRS",
  "GET_AREAS_PQRS", "POST_AREAS_PQRS", "PUT_AREAS_PQRS", "DELETE_AREAS_PQRS",
  "GET_CORREOS_PQRS", "PUT_CORREOS_PQRS",
  "GET_VACANTES", "POST_VACANTES", "PUT_VACANTES", "DELETE_VACANTES",
  "GET_SEDES", "POST_SEDES", "PUT_SEDES", "DELETE_SEDES", "IMPORT_SEDES",
  "GET_CAMPANAS", "POST_CAMPANAS", "PUT_CAMPANAS", "DELETE_CAMPANAS",
  "GET_ABASTECIMIENTO", "PUT_ABASTECIMIENTO",
  "GET_PEDIDOS_ABASTECIMIENTO", "POST_PEDIDOS_ABASTECIMIENTO", "APPROVE_PEDIDOS_ABASTECIMIENTO",
  "DISPATCH_PEDIDOS_ABASTECIMIENTO", "ALL_PEDIDOS_ABASTECIMIENTO",
  "GET_SEDES_DEL_EQUIPO", "PUT_SEDES_DEL_EQUIPO",
  "GET_LIMITES_STOCK", "PUT_LIMITES_STOCK",
  "GET_PROFESIOGRAMAS", "PUT_PROFESIOGRAMAS",
  "GET_VEHICULOS", "POST_VEHICULOS", "PUT_VEHICULOS",
  "GET_CONDUCTORES", "POST_CONDUCTORES", "PUT_CONDUCTORES",
  "GET_CONTRATOS", "POST_CONTRATOS", "PUT_CONTRATOS",
  "GET_PROGRAMACION", "POST_PROGRAMACION", "PUT_PROGRAMACION",
  "GET_MIS_SERVICIOS", "PUT_MIS_SERVICIOS",
  "GET_PRODUCTOS", "POST_PRODUCTOS", "PUT_PRODUCTOS", "DELETE_PRODUCTOS", "IMPORT_PRODUCTOS",
  "GET_COSTOS_PRODUCTOS", "PUT_COSTOS_PRODUCTOS",
  "GET_COLECCIONES", "POST_COLECCIONES", "PUT_COLECCIONES", "DELETE_COLECCIONES",
  "GET_PRIORIDADES", "PUT_PRIORIDADES", "DELETE_PRIORIDADES",
  "GET_PROMOCIONES", "POST_PROMOCIONES", "PUT_PROMOCIONES", "DELETE_PROMOCIONES",
  "GET_CONDICIONES_COMERCIALES", "POST_CONDICIONES_COMERCIALES", "PUT_CONDICIONES_COMERCIALES",
  "STATUS_CONDICIONES_COMERCIALES",
  "GET_INVENTARIO", "PUT_INVENTARIO", "IMPORT_INVENTARIO", "TRANSFER_INVENTARIO",
  "GET_UBICACIONES", "POST_UBICACIONES", "PUT_UBICACIONES",
  "GET_REGLAS_DESPACHO", "PUT_REGLAS_DESPACHO", "SIMULATE_REGLAS_DESPACHO",
  "GET_PEDIDOS", "POST_PEDIDOS", "PUT_PEDIDOS", "STATUS_PEDIDOS", "CONFIRM_PAGO_PEDIDOS",
  "GET_CLIENTES", "POST_CLIENTES", "PUT_CLIENTES", "DELETE_CLIENTES", "IMPORT_CLIENTES",
  "GET_VENTAS",
  "GET_ENVIOS", "POST_ENVIOS", "PUT_ENVIOS", "DELETE_ENVIOS",
  "GET_PAGOS", "PUT_PAGOS", "DELETE_PAGOS",
  "GET_CONFIG_TIENDA", "PUT_CONFIG_TIENDA",
  "GET_FACTURACION_TIENDA", "POST_FACTURACION_TIENDA", "PUT_FACTURACION_TIENDA", "DELETE_FACTURACION_TIENDA",
  "GET_SITIOS", "POST_SITIOS", "PUT_SITIOS", "DELETE_SITIOS", "PUBLISH_SITIOS",
  "GET_DOMINIOS", "POST_DOMINIOS", "PUT_DOMINIOS", "DELETE_DOMINIOS",
  "GET_PUBLICACIONES", "POST_PUBLICACIONES", "PUT_PUBLICACIONES", "IMPORT_PUBLICACIONES",
  "GET_RESPUESTA_AUTOMATICA", "PUT_RESPUESTA_AUTOMATICA",
  "GET_PLANTILLAS", "POST_PLANTILLAS", "PUT_PLANTILLAS", "DELETE_PLANTILLAS",
  "GET_AUTOMATIZACION", "POST_AUTOMATIZACION", "PUT_AUTOMATIZACION",
  "GET_EXCLUSIONES", "POST_EXCLUSIONES", "PUT_EXCLUSIONES", "DELETE_EXCLUSIONES",
  "GET_ENVIOS_MASIVOS", "POST_ENVIOS_MASIVOS", "PUT_ENVIOS_MASIVOS",
  "GET_LISTAS_DIFUSION", "POST_LISTAS_DIFUSION", "PUT_LISTAS_DIFUSION", "DELETE_LISTAS_DIFUSION",
  "IMPORT_LISTAS_DIFUSION",
  "GET_AGENTES", "POST_AGENTES", "PUT_AGENTES", "DELETE_AGENTES",
  "GET_CAMPOS_AGENTE", "POST_CAMPOS_AGENTE", "PUT_CAMPOS_AGENTE", "DELETE_CAMPOS_AGENTE",
  "GET_SEGUIMIENTOS_AGENTE", "PUT_SEGUIMIENTOS_AGENTE",
  "GET_HERRAMIENTAS_AGENTE", "PUT_HERRAMIENTAS_AGENTE",
  "GET_CONOCIMIENTO", "POST_CONOCIMIENTO", "PUT_CONOCIMIENTO", "DELETE_CONOCIMIENTO",
  "GET_APRENDIZAJES", "POST_APRENDIZAJES", "PUT_APRENDIZAJES", "DELETE_APRENDIZAJES",
  "GET_ESTILO", "POST_ESTILO", "PUT_ESTILO", "DELETE_ESTILO",
  "GET_EQUIPO", "POST_EQUIPO", "PUT_EQUIPO", "DELETE_EQUIPO",
  "GET_PAQUETES", "POST_PAQUETES", "PUT_PAQUETES", "DELETE_PAQUETES",
  "GET_ASISTENTE", "POST_ASISTENTE",
  "GET_ASISTENTE_CANALES", "POST_ASISTENTE_CANALES", "PUT_ASISTENTE_CANALES", "DELETE_ASISTENTE_CANALES",
  "GET_ASISTENTE_AJUSTES", "PUT_ASISTENTE_AJUSTES", "DELETE_ASISTENTE_AJUSTES",
  "GET_NEGOCIO", "PUT_NEGOCIO",
  "GET_CANALES", "POST_CANALES", "PUT_CANALES", "DELETE_CANALES",
  "GET_INTEGRACIONES", "POST_INTEGRACIONES", "PUT_INTEGRACIONES", "DELETE_INTEGRACIONES", "SYNC_INTEGRACIONES",
  "GET_LLAVES_API", "POST_LLAVES_API", "DELETE_LLAVES_API",
  "GET_MODELO_IA", "PUT_MODELO_IA", "DELETE_MODELO_IA",
  "GET_AJUSTES_CONVERSACIONES", "PUT_AJUSTES_CONVERSACIONES",
  "GET_TRATAMIENTO_DATOS", "PUT_TRATAMIENTO_DATOS",
  "GET_AVISOS", "PUT_AVISOS",
  "GET_APRENDIZAJE_VOZ", "PUT_APRENDIZAJE_VOZ",
  "GET_CORREOS_ENVIADOS",
  "GET_FACTURACION", "POST_FACTURACION", "PUT_FACTURACION", "DELETE_FACTURACION",
  "GET_SOPORTE", "POST_SOPORTE", "GRANT_SOPORTE",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Las cuatro de siempre, como se leen en Equipo. */
export const OPERACION_LABEL = {
  GET: "Consultar",
  POST: "Crear",
  PUT: "Modificar",
  DELETE: "Eliminar",
} as const;

export type Operacion = keyof typeof OPERACION_LABEL | "ESPECIAL";

/** Cada area del menu, en Equipo. */
export const AREA_LABEL: Record<string, string> = {
  CHATS: "Chats",
  SEGUIMIENTO: "Seguimiento",
  ANALITICA: "Analitica",
  AGENDA: "Agenda",
  RESERVAS: "Reservas",
  EVENTOS: "Eventos",
  PQRS: "PQRS",
  VACANTES: "Trabaja con nosotros",
  SEDES: "Sedes",
  CAMPANAS: "Campanas por anuncio",
  ABASTECIMIENTO: "Abastecimiento",
  PROFESIOGRAMAS: "Profesiogramas",
  FLOTA: "Flota",
  TIENDA: "Tienda",
  SITIOS: "Sitios",
  PUBLICACIONES: "Publicaciones",
  PLANTILLAS: "Plantillas",
  AGENTES: "Agentes",
  CONOCIMIENTO: "Conocimiento",
  EQUIPO: "Equipo",
  ASISTENTE: "Asistente",
  AJUSTES: "Ajustes",
};

/** Cada seccion (submodulo), en Equipo. */
export const SECCION_LABEL: Record<string, string> = {
  CHATS: "Conversaciones",
  ETIQUETAS: "Etiquetas",
  RESPUESTAS_RAPIDAS: "Respuestas rapidas",
  SEGUIMIENTO: "Seguimientos",
  ANALITICA: "Indicadores",
  AGENDA: "Citas",
  RESERVAS: "Reservas",
  DECORACIONES: "Decoraciones",
  AJUSTES_RESERVAS: "Reglas, confirmacion y formulario",
  HORARIO: "Horario y dias cerrados",
  EVENTOS: "Eventos",
  PQRS: "Casos",
  AREAS_PQRS: "Areas",
  CORREOS_PQRS: "Correos de aviso",
  VACANTES: "Vacantes",
  SEDES: "Sedes",
  CAMPANAS: "Reglas por anuncio",
  ABASTECIMIENTO: "Pedido sugerido y ajustes",
  PEDIDOS_ABASTECIMIENTO: "Pedidos de las sedes",
  SEDES_DEL_EQUIPO: "Sede de cada persona",
  LIMITES_STOCK: "Minimos y maximos",
  PROFESIOGRAMAS: "Profesiogramas",
  VEHICULOS: "Vehiculos y sus documentos",
  CONDUCTORES: "Conductores y sus documentos",
  CONTRATOS: "Clientes, contratos y requisitos",
  PROGRAMACION: "Programacion de servicios",
  MIS_SERVICIOS: "Mis servicios (para conductores)",
  PRODUCTOS: "Productos",
  COSTOS_PRODUCTOS: "Costos de productos",
  COLECCIONES: "Colecciones",
  PRIORIDADES: "Prioridades",
  PROMOCIONES: "Promociones",
  CONDICIONES_COMERCIALES: "Condiciones comerciales",
  INVENTARIO: "Inventario",
  UBICACIONES: "Ubicaciones de inventario",
  PEDIDOS: "Pedidos",
  CLIENTES: "Clientes y tipos de cliente",
  VENTAS: "Ventas y analitica",
  ENVIOS: "Tarifas de envio",
  REGLAS_DESPACHO: "Reglas de despacho",
  PAGOS: "Medios de pago",
  CONFIG_TIENDA: "Apariencia de la tienda",
  FACTURACION_TIENDA: "Facturacion en Lucia",
  SITIOS: "Proyectos",
  DOMINIOS: "Dominios",
  PUBLICACIONES: "Publicaciones y comentarios",
  RESPUESTA_AUTOMATICA: "Respuesta automatica en Instagram",
  PLANTILLAS: "Plantillas de WhatsApp",
  AUTOMATIZACION: "Automatizacion y permisos de contacto",
  EXCLUSIONES: "Bajas de contacto",
  ENVIOS_MASIVOS: "Envios masivos",
  LISTAS_DIFUSION: "Listas de difusion",
  AGENTES: "Agentes de IA",
  CAMPOS_AGENTE: "Datos que recopila el agente",
  SEGUIMIENTOS_AGENTE: "Seguimiento automatico del agente",
  HERRAMIENTAS_AGENTE: "Herramientas del agente",
  CONOCIMIENTO: "Documentos",
  APRENDIZAJES: "Aprendizajes",
  ESTILO: "Como hablamos",
  EQUIPO: "Integrantes",
  PAQUETES: "Paquetes de permisos",
  ASISTENTE: "Usar el asistente",
  ASISTENTE_CANALES: "Celulares y herramientas del asistente",
  ASISTENTE_AJUSTES: "Resumen diario y tono del asistente",
  NEGOCIO: "Perfil del negocio",
  CANALES: "Cuentas y canales",
  INTEGRACIONES: "Complementos e integraciones",
  LLAVES_API: "Llaves de API y MCP",
  MODELO_IA: "Modelo de IA propio",
  AJUSTES_CONVERSACIONES: "Cierre y retoma de conversaciones",
  TRATAMIENTO_DATOS: "Tratamiento de datos",
  AVISOS: "Avisos y escalamiento",
  APRENDIZAJE_VOZ: "Aprendizaje de la voz",
  CORREOS_ENVIADOS: "Correos enviados",
  FACTURACION: "Plan, suscripcion y saldo",
  SOPORTE: "Soporte tecnico",
};

/** Las especiales: su seccion y como se leen. */
export const ESPECIAL: Record<string, { seccion: string; label: string }> = {
  IMPORT_CHATS: { seccion: "CHATS", label: "Importar conversaciones de Meta" },
  VIEW_EQUIPO_CHATS: { seccion: "CHATS", label: "Ver los chats del equipo con el asistente" },
  STATUS_RESERVAS: { seccion: "RESERVAS", label: "Cambiar estado, mesa y asistencia" },
  IMPORT_RESERVAS: { seccion: "RESERVAS", label: "Importar del formulario" },
  RESEND_PQRS: { seccion: "PQRS", label: "Reenviar el aviso al area" },
  IMPORT_SEDES: { seccion: "SEDES", label: "Importar sedes" },
  APPROVE_PEDIDOS_ABASTECIMIENTO: { seccion: "PEDIDOS_ABASTECIMIENTO", label: "Aprobar o rechazar" },
  DISPATCH_PEDIDOS_ABASTECIMIENTO: { seccion: "PEDIDOS_ABASTECIMIENTO", label: "Despachar" },
  ALL_PEDIDOS_ABASTECIMIENTO: { seccion: "PEDIDOS_ABASTECIMIENTO", label: "Pedir y ver por todas las sedes" },
  IMPORT_PRODUCTOS: { seccion: "PRODUCTOS", label: "Importar catalogo (CSV y Excel)" },
  IMPORT_INVENTARIO: { seccion: "INVENTARIO", label: "Cargar stock desde Excel" },
  TRANSFER_INVENTARIO: { seccion: "INVENTARIO", label: "Trasladar entre ubicaciones" },
  SIMULATE_REGLAS_DESPACHO: { seccion: "REGLAS_DESPACHO", label: "Simular asignaciones" },
  STATUS_PEDIDOS: { seccion: "PEDIDOS", label: "Cambiar estado (despacho, entrega, cancelacion)" },
  CONFIRM_PAGO_PEDIDOS: { seccion: "PEDIDOS", label: "Validar pagos (confirmar o rechazar comprobantes)" },
  STATUS_CONDICIONES_COMERCIALES: { seccion: "CONDICIONES_COMERCIALES", label: "Activar y desactivar" },
  IMPORT_CLIENTES: { seccion: "CLIENTES", label: "Importar clientes desde Excel" },
  PUBLISH_SITIOS: { seccion: "SITIOS", label: "Publicar" },
  IMPORT_PUBLICACIONES: { seccion: "PUBLICACIONES", label: "Importar comentarios y diagnostico" },
  IMPORT_LISTAS_DIFUSION: { seccion: "LISTAS_DIFUSION", label: "Importar contactos" },
  SYNC_INTEGRACIONES: { seccion: "INTEGRACIONES", label: "Sincronizar la tienda externa" },
  GRANT_SOPORTE: { seccion: "SOPORTE", label: "Autorizar a soporte a leer los chats" },
};

/** La operacion de un permiso: el prefijo, o ESPECIAL. */
export function operacionDe(permission: string): Operacion {
  const prefijo = permission.slice(0, permission.indexOf("_"));
  return prefijo in OPERACION_LABEL ? (prefijo as Operacion) : "ESPECIAL";
}

/** La seccion de un permiso, o null si esta version no lo conoce. */
export function seccionDe(permission: string): string | null {
  if (ESPECIAL[permission]) return ESPECIAL[permission].seccion;
  const op = operacionDe(permission);
  if (op === "ESPECIAL") return null;
  const seccion = permission.slice(op.length + 1);
  return SECCION_LABEL[seccion] ? seccion : null;
}

/** Lo que dice la casilla dentro de su seccion: "Consultar", "Crear"... o la especial. */
export function etiquetaCorta(permission: string): string {
  const op = operacionDe(permission);
  if (op !== "ESPECIAL") return OPERACION_LABEL[op];
  return ESPECIAL[permission]?.label ?? permission;
}

/** Como se lee suelto: "Productos: crear". Uno que esta version no conoce sale con su nombre. */
export function etiquetaDePermiso(permission: string): string {
  const seccion = seccionDe(permission);
  if (!seccion) return permission;
  const corta = etiquetaCorta(permission);
  return `${SECCION_LABEL[seccion]}: ${corta.charAt(0).toLowerCase()}${corta.slice(1)}`;
}

export type SeccionDelPaquete = {
  section: string;
  label: string;
  /** Las cuatro de siempre que tiene esta seccion, en orden. */
  crud: { name: string; operation: keyof typeof OPERACION_LABEL }[];
  especiales: { name: string; label: string }[];
};

export type AreaDelPaquete = { area: string; label: string; sections: SeccionDelPaquete[] };

/**
 * El arbol del formulario de un paquete, con los nombres puestos.
 *
 * Sale entero del backend: que secciones hay en este negocio y que
 * operaciones tiene cada una. Aqui solo se le ponen nombres y se separan las
 * especiales de las cuatro de siempre para pintarlas en columnas.
 */
export function arbolDelPaquete(disponibles: PackPermissions | null): AreaDelPaquete[] {
  if (!disponibles) return [];
  return disponibles.areas.map((a) => ({
    area: a.area,
    label: AREA_LABEL[a.area] ?? a.area,
    sections: a.sections.map((s) => ({
      section: s.section,
      label: SECCION_LABEL[s.section] ?? s.section,
      crud: s.permissions
        .filter((p) => p.operation !== "ESPECIAL")
        .map((p) => ({ name: p.name, operation: p.operation as keyof typeof OPERACION_LABEL })),
      especiales: s.permissions
        .filter((p) => p.operation === "ESPECIAL")
        .map((p) => ({ name: p.name, label: ESPECIAL[p.name]?.label ?? p.name })),
    })),
  }));
}

/** Todos los nombres de una seccion o de un area: para "seleccionar todo". */
export function nombresDe(nodo: AreaDelPaquete | SeccionDelPaquete): string[] {
  if ("sections" in nodo) return nodo.sections.flatMap(nombresDe);
  return [...nodo.crud.map((p) => p.name), ...nodo.especiales.map((p) => p.name)];
}

/**
 * Los permisos del paquete que valen en este negocio.
 *
 * Un paquete puede guardar permisos de un modulo apagado: se conservan por si
 * se enciende, pero hoy no dan nada. Sin los permisos del negocio se cuentan
 * todos.
 */
export function permisosVigentes(
  permissions: readonly string[],
  disponibles: PackPermissions | null,
): string[] {
  if (!disponibles) return [...permissions];
  const valen = new Set(
    disponibles.areas.flatMap((a) => a.sections.flatMap((s) => s.permissions.map((p) => p.name))),
  );
  return permissions.filter((p) => valen.has(p));
}

export type Access = {
  role: Role | null;
  permissions: readonly Permission[];
};

export function hasPermission(
  role: Role | null | undefined,
  permissions: readonly string[] | undefined,
  permission: Permission,
): boolean {
  if (!role) return false;
  if (role !== "AGENT") return true;
  return permissions?.includes(permission) ?? false;
}

export function can(access: Access, permission: Permission): boolean {
  return hasPermission(access.role, access.permissions, permission);
}

/** Si tiene al menos uno: para lo que abre con cualquiera de varios (los cruces). */
export function canAny(access: Access, ...permissions: Permission[]): boolean {
  return permissions.some((p) => can(access, p));
}

/**
 * Lo que una pantalla puede hacer sobre una seccion: consultar, crear,
 * modificar y eliminar por separado. Para no pasarle a cada componente un
 * solo "puedeEditar" que mezcla las tres escrituras.
 */
export type Puede = { consultar: boolean; crear: boolean; modificar: boolean; eliminar: boolean };

export function puedeEn(access: Access, seccion: string): Puede {
  const si = (op: string) => (PERMISSIONS as readonly string[]).includes(`${op}_${seccion}`)
    && can(access, `${op}_${seccion}` as Permission);
  return { consultar: si("GET"), crear: si("POST"), modificar: si("PUT"), eliminar: si("DELETE") };
}
