import type { ProductModule } from "@/types";

/**
 * Las herramientas que el servidor MCP le ofrece a un cliente de IA.
 *
 * <h3>Por que esta lista vive aqui tambien</h3>
 *
 * La de verdad la arma el servidor MCP al arrancar, preguntandole a mezzi que
 * modulos tiene el negocio. Esta es una copia para la pantalla, y se acepta a
 * sabiendas: la alternativa era un endpoint que devolviera la lista, y eso
 * obliga a tener el servidor corriendo para poder leer que hace, que es justo
 * lo que la gente quiere saber ANTES de arrancarlo.
 *
 * Si se anade una herramienta alla, se anade aqui. La pantalla lo dice.
 */
export interface HerramientaMcp {
  nombre: string;
  que: string;
  /** null = va siempre. Si no, el modulo que la enciende. */
  modulo: ProductModule | null;
  /** true si sale del negocio: manda algo a un cliente o cambia lo que dira. */
  escribe?: boolean;
}

export const HERRAMIENTAS_MCP: readonly HerramientaMcp[] = [
  { nombre: "listar_conversaciones", que: "Que hay en la bandeja, con el id de cada hilo", modulo: null },
  { nombre: "leer_conversacion", que: "Los mensajes de un hilo, del mas viejo al mas nuevo", modulo: null },
  {
    nombre: "responder_conversacion",
    que: "Le escribe a un cliente por su canal. Sale de verdad y no se deshace",
    modulo: null,
    escribe: true,
  },
  { nombre: "listar_contactos", que: "Quien ha escrito, con su canal y su referencia", modulo: null },
  { nombre: "buscar_conocimiento", que: "Busca en lo que el negocio le enseno al agente", modulo: null },
  {
    nombre: "agregar_conocimiento",
    que: "Guarda una nota que el agente usara para contestar",
    modulo: null,
    escribe: true,
  },
  { nombre: "listar_conocimiento", que: "Los documentos y notas cargados", modulo: null },
  { nombre: "ver_agenda", que: "Las citas y reservas en un rango de fechas", modulo: "AGENDA" },
  { nombre: "listar_pqrs", que: "Peticiones, quejas y reclamos", modulo: "PQRS" },
  { nombre: "listar_vacantes", que: "Las vacantes publicadas", modulo: "VACANCIES" },
  { nombre: "listar_productos", que: "El catalogo, con precios", modulo: "CATALOG" },
];

/**
 * Si esta herramienta va a existir para este negocio.
 *
 * Sin lista de modulos se asume que si, por lo mismo que en {@code hasModule}:
 * un dato que todavia no llego no es un modulo apagado, y tratarlo asi haria
 * que la pantalla dijera que el negocio no tiene nada.
 */
export function activaPara(
  h: HerramientaMcp,
  modulos: readonly ProductModule[] | null | undefined,
): boolean {
  if (h.modulo === null) return true;
  if (!modulos) return true;
  // ver_agenda la enciende cualquiera de los dos: una reserva de mesa acaba
  // en la misma agenda que una cita.
  if (h.modulo === "AGENDA") {
    return modulos.includes("AGENDA") || modulos.includes("RESERVATIONS");
  }
  return modulos.includes(h.modulo);
}
