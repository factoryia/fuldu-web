import {
  BackendError,
  getSegmentationOptions,
  listConversations,
  listCustomerCities,
  listCustomers,
  listCustomerAgents,
  listCustomerTypes,
  listTypeSuggestions,
  registeredCustomerPhones,
} from "@/lib/api";
import { requirePage } from "@/lib/access";
import { clientesDeConversaciones } from "@/lib/admin/catalogo";
import { filtrosDeLaUrl, pareceTelefonoDeWhatsapp, type SugerenciaDeChat } from "@/lib/admin/clientes";
import { can } from "@/lib/permissions";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { ClientesAdmin } from "@/components/admin/clientes/clientes-admin";

export const metadata = { title: "Clientes" };

/**
 * Tienda > Clientes: el registro de clientes del negocio (V268).
 *
 * Los filtros y la pagina viven en la URL y el listado sale del backend ya
 * filtrado y paginado: buscar no se limita a lo que hay en pantalla. Ver lo
 * abre GET_CLIENTES o GET_PEDIDOS (como antes de que existiera la seccion).
 *
 * Las sugerencias "desde tus chats" son lo que antes era toda la pantalla
 * (chats con senal de compra o interes): las que aun no estan registradas se
 * proponen, y solo se registran si alguien lo decide.
 */
export default async function ClientesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const acceso = await requirePage("GET_CLIENTES", "GET_PEDIDOS");
  const user = await getUser();
  const businessId = user!.businessId!;
  const { filtros, page, size } = filtrosDeLaUrl(await searchParams);

  const permisos = {
    crear: can(acceso, "POST_CLIENTES"),
    editar: can(acceso, "PUT_CLIENTES"),
    borrar: can(acceso, "DELETE_CLIENTES"),
    importar: can(acceso, "IMPORT_CLIENTES"),
    // Enviar crea una lista de difusion y se sigue en Envios masivos.
    enviar: can(acceso, "POST_LISTAS_DIFUSION") && can(acceso, "GET_ENVIOS_MASIVOS"),
    // Asignar el agente de IA de cada cliente es modificar clientes (V269).
    asignar: can(acceso, "PUT_CLIENTES"),
    // El historial del tipo dice quien del equipo decidio que (V275): pide ver clientes.
    // Tambien las sugerencias de clasificacion de la IA (V285).
    historial: can(acceso, "GET_CLIENTES"),
    // Los pedidos vinculados a cada cliente (V295): son pedidos, piden lo mismo que Pedidos.
    pedidos: can(acceso, "GET_PEDIDOS"),
  };

  const [pagina, tipos, ciudades, canales, sugerencias, agentes, clasificacion] = await Promise.all([
    withValidSession(() => listCustomers(businessId, { ...filtros, page, size })).catch((e: unknown) =>
      e instanceof BackendError ? e.message : "No se pudieron cargar los clientes.",
    ),
    withValidSession(() => listCustomerTypes(businessId)).catch(() => []),
    withValidSession(() => listCustomerCities(businessId)).catch(() => []),
    permisos.enviar
      ? withValidSession(() => getSegmentationOptions(businessId))
          .then((o) => o.channels)
          .catch(() => [])
      : Promise.resolve([]),
    permisos.crear ? sugerenciasDeChats(businessId) : Promise.resolve([]),
    // Para el filtro y para asignar: si falla, sin agentes (la tabla igual dice el de cada uno).
    withValidSession(() => listCustomerAgents(businessId)).catch(() => []),
    // Para el boton de sugerencias: cuantas esperan y si la plataforma tiene
    // encendida la clasificacion inteligente. Si falla, se ensena el boton sin numero.
    permisos.historial
      ? withValidSession(() => listTypeSuggestions(businessId, { status: "PROPOSED", size: 1 }))
          .then((p) => ({ pendientes: p.pending, habilitada: p.enabled ?? true }))
          .catch(() => ({ pendientes: 0, habilitada: true }))
      : Promise.resolve({ pendientes: 0, habilitada: false }),
  ]);

  return (
    <ClientesAdmin
      businessId={businessId}
      pagina={pagina}
      filtros={filtros}
      tipos={tipos}
      ciudades={ciudades}
      canales={canales}
      sugerencias={sugerencias}
      agentes={agentes}
      sugerenciasDeTipoPendientes={clasificacion.pendientes}
      clasificacionHabilitada={clasificacion.habilitada}
      permisos={permisos}
    />
  );
}

/**
 * Los chats con senal de compra o interes (la heuristica de antes, sobre los
 * ultimos 200) cuyo telefono aun no es de un cliente. Si algo falla no se
 * sugiere nada: es una ayuda, no el listado.
 */
async function sugerenciasDeChats(businessId: string): Promise<SugerenciaDeChat[]> {
  try {
    const conversaciones = await withValidSession(() => listConversations(businessId, 200));
    const candidatos = clientesDeConversaciones(conversaciones).filter((c) => pareceTelefonoDeWhatsapp(c.ref));
    if (candidatos.length === 0) return [];
    const registrados = new Set(
      await withValidSession(() => registeredCustomerPhones(businessId, candidatos.map((c) => c.ref))),
    );
    return candidatos
      .filter((c) => !registrados.has(c.ref))
      .map((c) => ({
        conversationId: c.id,
        nombre: c.nombre,
        telefono: c.ref,
        estado: c.estado,
        ultimoContacto: c.ultimoContacto,
      }));
  } catch {
    return [];
  }
}
