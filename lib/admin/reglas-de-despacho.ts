/**
 * Reglas de despacho por destino (motor de asignacion, Fase 1, V305): los tipos que devuelve
 * `/api/businesses/{id}/inventory/dispatch-rules` y lo que la pantalla necesita para armar el cuerpo del PUT.
 *
 * Solo para el equipo: nada de esto se muestra al cliente ni viaja a la tienda publica.
 */

export type PoliticaDeAsignacion = "CONSOLIDAR_PRIMERO" | "CERCANIA_PRIMERO";

export type AlcanceDeRegla =
  | "MUNICIPIO_Y_DEPARTAMENTO"
  | "MUNICIPIO"
  | "DEPARTAMENTO"
  | "PREDETERMINADA"
  | "SIN_DESTINO";

export type DispatchGroup = { id: string; name: string; active: boolean; locations: string[] };

export type DispatchRule = {
  id: string;
  scope: AlcanceDeRegla;
  municipality: string;
  department: string;
  destinationKey: string;
  label: string;
  active: boolean;
  groups: string[];
  /** Solo en la respuesta: lo que esta regla no prioriza y se usaria al final (grupos desactivados, otros, sin grupo). */
  fallback?: string[];
};

export type DispatchLocation = {
  id: string;
  nombre: string;
  activa: boolean;
  enLinea: boolean;
  principal: boolean;
  prioridad: number;
  elegible: boolean;
  grupo: string | null;
};

export type DispatchDestination = { etiqueta: string; municipio: string | null; departamento: string | null; llave: string };

export type DispatchStatus = {
  stage: "NO_AUTORIZADO" | "AUTORIZADO" | "CONFIGURADO";
  authorized: boolean;
  catalogEnabled: boolean;
  businessActive: boolean;
  inventoryMode: "SIN_UBICACIONES" | "ACTIVAS" | "CON_LUCIA" | "VIEJAS";
  inventoryCompatible: boolean;
  configured: boolean;
  complete: boolean;
  operational: string;
  activationAvailable: boolean;
  reviewRequired: boolean;
  pending: string[];
  warnings: string[];
};

export type DispatchRules = {
  settings: {
    policy: PoliticaDeAsignacion;
    multiLocation: boolean | null;
    splitLines: boolean | null;
    version: number;
    updatedAt: string | null;
    mode: string;
    reviewRequired: boolean;
  };
  groups: DispatchGroup[];
  rules: DispatchRule[];
  locations: DispatchLocation[];
  destinations: DispatchDestination[];
  status: DispatchStatus;
};

export type DispatchRulesRequest = {
  version: number;
  policy: PoliticaDeAsignacion;
  multiLocation: boolean | null;
  splitLines: boolean | null;
  groups: { id: string; name: string; active: boolean; locations: string[] }[];
  rules: {
    id: string;
    scope: AlcanceDeRegla;
    municipality: string;
    department: string;
    label: string;
    active: boolean;
    groups: string[];
  }[];
};

export type DispatchSimulationRequest = {
  destinationKey?: string | null;
  municipality?: string | null;
  department?: string | null;
  lines: { productId: string; quantity: number }[];
};

export type DispatchSimulation = {
  rule: string;
  ruleId: string | null;
  configVersion: number;
  policy: PoliticaDeAsignacion;
  destinationKey: string | null;
  multiLocation: boolean;
  splitLines: boolean;
  coverage: "COMPLETA" | "PARCIAL" | "SIN_EXISTENCIAS" | "NO_VERIFICABLE";
  viability: "VIABLE" | "INVIABLE_POR_EXISTENCIAS" | "INVIABLE_POR_POLITICA" | "NO_VERIFICABLE";
  viable: boolean;
  reason: string;
  locationsUsed: string[];
  order: { locationId: string; locationName: string; group: string | null; fallback: boolean }[];
  lines: {
    productId: string;
    title: string | null;
    sku: string | null;
    requested: number;
    assigned: number;
    missing: number;
    unverified: number;
    eligible: number;
    reason: "SIN_EXISTENCIAS" | "EXISTENCIAS_INSUFICIENTES" | "RESTRICCION_LOGISTICA" | "POR_VERIFICAR" | null;
    takes: { locationId: string; locationName: string; quantity: number; available: number }[];
  }[];
  warnings: string[];
  notice: string;
};

export const ALCANCES: { id: AlcanceDeRegla; label: string; pideMunicipio: boolean; pideDepartamento: boolean }[] = [
  { id: "MUNICIPIO_Y_DEPARTAMENTO", label: "Municipio y departamento", pideMunicipio: true, pideDepartamento: true },
  { id: "MUNICIPIO", label: "Municipio (cualquier departamento)", pideMunicipio: true, pideDepartamento: false },
  { id: "DEPARTAMENTO", label: "Todo un departamento", pideMunicipio: false, pideDepartamento: true },
  { id: "PREDETERMINADA", label: "Demas destinos (regla por defecto)", pideMunicipio: false, pideDepartamento: false },
  { id: "SIN_DESTINO", label: "Pedidos sin destino confirmado", pideMunicipio: false, pideDepartamento: false },
];

export const POLITICAS: { id: PoliticaDeAsignacion; label: string; detalle: string }[] = [
  {
    id: "CONSOLIDAR_PRIMERO",
    label: "Enviar desde una sola ubicacion que tenga todo",
    detalle: "Se busca, en el orden del destino, una ubicacion con el pedido completo. Si no hay, se reparte.",
  },
  {
    id: "CERCANIA_PRIMERO",
    label: "Enviar desde la ubicacion prioritaria y completar desde otra",
    detalle: "Cada producto sale de la primera ubicacion del orden del destino que lo tenga.",
  },
];

export const MOTIVO_DE_FALTANTE: Record<string, string> = {
  SIN_EXISTENCIAS: "Sin existencias en ninguna ubicacion disponible",
  EXISTENCIAS_INSUFICIENTES: "No hay unidades suficientes",
  RESTRICCION_LOGISTICA: "Hay unidades, pero la configuracion no deja combinarlas",
  POR_VERIFICAR: "No se pudieron leer las existencias",
};

export const COBERTURA: Record<DispatchSimulation["coverage"], string> = {
  COMPLETA: "Cobertura completa",
  PARCIAL: "Cobertura parcial",
  SIN_EXISTENCIAS: "Sin existencias asignables",
  NO_VERIFICABLE: "Por verificar",
};

/** El cuerpo del PUT a partir de lo que hay en pantalla. */
export function cuerpoDeReglas(r: {
  version: number;
  policy: PoliticaDeAsignacion;
  multiLocation: boolean | null;
  splitLines: boolean | null;
  groups: DispatchGroup[];
  rules: DispatchRule[];
}): DispatchRulesRequest {
  return {
    version: r.version,
    policy: r.policy,
    multiLocation: r.multiLocation,
    // Sin varias ubicaciones no se parten unidades: el backend lo rechazaria.
    splitLines: r.multiLocation === false ? false : r.splitLines,
    groups: r.groups.map((g) => ({ id: g.id, name: g.name.trim(), active: g.active, locations: g.locations })),
    rules: r.rules.map((x) => ({
      id: x.id,
      scope: x.scope,
      municipality: x.municipality,
      department: x.department,
      label: x.label,
      active: x.active,
      groups: x.groups,
    })),
  };
}

/** Mueve un elemento de una lista una posicion arriba (-1) o abajo (+1). */
export function mover<T>(lista: T[], indice: number, paso: -1 | 1): T[] {
  const destino = indice + paso;
  if (destino < 0 || destino >= lista.length) return lista;
  const copia = [...lista];
  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];
  return copia;
}
