"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bot,
  FileSpreadsheet,
  ListFilter,
  MessageCircle,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Tags,
  Trash2,
  Users,
} from "lucide-react";

import {
  alternar,
  alternarPagina,
  claveDeFiltros,
  cuantosElegidos,
  estaElegido,
  estadoDeLaPagina,
  filtrosDelPanel,
  hayFiltros,
  NADIE,
  ORIGEN,
  POR_PAGINA,
  telefonoLegible,
  urlDeFiltros,
  type SeleccionDeClientes,
  type SugerenciaDeChat,
} from "@/lib/admin/clientes";
import { borrarClienteAction } from "@/lib/actions/clientes";
import { formatCop, formatNumero } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Pagination } from "@/components/ui/pagination";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type {
  Customer,
  CustomerAgentOption,
  CustomerAgentRef,
  CustomerCity,
  CustomerFilters,
  CustomerPage,
  CustomerType,
  SegmentChannel,
} from "@/types";
import { AsignarAgenteDialog } from "./asignar-agente-dialog";
import { ClienteDialog } from "./cliente-dialog";
import { EnviarPlantillaDialog } from "./enviar-plantilla-dialog";
import { ImportarClientesDialog } from "./importar-clientes-dialog";
import { SugerenciasDialog } from "./sugerencias-dialog";
import { SugerenciasDeTipoDialog } from "./sugerencias-de-tipo-dialog";
import { TiposDeClienteDialog } from "./tipos-de-cliente-dialog";

export type PermisosDeClientes = {
  crear: boolean;
  editar: boolean;
  borrar: boolean;
  importar: boolean;
  /** Crear la lista de difusion y seguir en Envios masivos. */
  enviar: boolean;
  /** Asignar o quitar el agente de IA de los elegidos (PUT_CLIENTES). */
  asignar: boolean;
  /**
   * Ver el historial del tipo de cada cliente y las sugerencias de
   * clasificacion de la IA (GET_CLIENTES; no basta GET_PEDIDOS). Decidirlas es
   * modificar clientes (editar); si registran al contacto, crear.
   */
  historial?: boolean;
  /** Ver los pedidos vinculados a cada cliente (V295): pide GET_PEDIDOS, como Pedidos. */
  pedidos?: boolean;
};

type Abierto =
  | null
  | { tipo: "tipos" }
  | { tipo: "cliente"; cliente: Customer | null }
  | { tipo: "importar" }
  | { tipo: "enviar" }
  | { tipo: "agente" }
  | { tipo: "sugerencias" }
  | { tipo: "clasificacion" }
  | { tipo: "borrar"; cliente: Customer };

/**
 * Tienda > Clientes (V268).
 *
 * Los filtros y la pagina van en la URL: el servidor filtra y pagina, asi que
 * "todos los que coinciden" son todos los del negocio que cumplen los filtros,
 * no los que se ven. La seleccion se lleva aqui entre paginas y, para "todos
 * los que coinciden", viaja como los filtros mas los desmarcados; el servidor
 * la vuelve a resolver con el negocio de la sesion. Cambiar los filtros
 * empieza una seleccion nueva, y se dice.
 *
 * "Enviar plantilla" no envia: deja a los elegidos en una lista de difusion
 * nueva y lleva a Plantillas, donde se elige la plantilla y se confirma.
 */
export function ClientesAdmin({
  businessId,
  pagina,
  filtros,
  tipos,
  ciudades,
  canales,
  sugerencias,
  agentes = [],
  sugerenciasDeTipoPendientes = 0,
  clasificacionHabilitada = true,
  permisos,
}: {
  businessId: string;
  /** La pagina pedida, o el error del backend en palabras. */
  pagina: CustomerPage | string;
  filtros: CustomerFilters;
  tipos: CustomerType[];
  ciudades: CustomerCity[];
  canales: SegmentChannel[];
  sugerencias: SugerenciaDeChat[];
  /** Los agentes de IA que se pueden asignar (los de WhatsApp del negocio). */
  agentes?: CustomerAgentOption[];
  /** Las sugerencias de clasificacion de la IA pendientes (V285). */
  sugerenciasDeTipoPendientes?: number;
  /**
   * Si la plataforma tiene encendida la clasificacion inteligente para este
   * negocio. Apagada y sin pendientes, el boton no se ensena.
   */
  clasificacionHabilitada?: boolean;
  permisos: PermisosDeClientes;
}) {
  // Con casillas si se puede hacer algo con los elegidos.
  const conSeleccion = permisos.enviar || permisos.asignar;
  const router = useRouter();
  const pathname = usePathname();
  const [navegando, startNavegacion] = useTransition();
  const [abierto, setAbierto] = useState<Abierto>(null);

  const error = typeof pagina === "string" ? pagina : null;
  const filas = typeof pagina === "string" ? [] : pagina.items;
  const total = typeof pagina === "string" ? 0 : pagina.total;
  const numero = typeof pagina === "string" ? 1 : pagina.page;
  const tamano = typeof pagina === "string" ? POR_PAGINA : pagina.size;
  const paginas = Math.max(1, Math.ceil(total / tamano));

  // Los filtros de la URL son la verdad; el panel y la busqueda son borradores.
  const clave = claveDeFiltros(filtros);
  const [claveVista, setClaveVista] = useState(clave);
  const [texto, setTexto] = useState(filtros.q ?? "");
  const [borrador, setBorrador] = useState<CustomerFilters>(filtros);
  const [panelAbierto, setPanelAbierto] = useState(filtrosDelPanel(filtros) > 0);
  const [seleccion, setSeleccion] = useState<SeleccionDeClientes>(NADIE);
  const [aviso, setAviso] = useState<string | null>(null);

  // Filtros nuevos = seleccion nueva: "todos los que coinciden" con otros
  // filtros seria otra gente. Se ajusta al pintar, sin un efecto de por medio.
  if (clave !== claveVista) {
    setClaveVista(clave);
    setTexto(filtros.q ?? "");
    setBorrador(filtros);
    const habia = cuantosElegidos(seleccion, total);
    if (habia > 0) {
      setSeleccion(NADIE);
      setAviso(`Cambiaron los filtros: se quito la seleccion anterior (${formatNumero(habia)}).`);
    }
  }

  const ir = useCallback(
    (nuevos: CustomerFilters, page = 1, size = tamano) => {
      startNavegacion(() => router.push(`${pathname}${urlDeFiltros(nuevos, page, size)}`, { scroll: false }));
    },
    [pathname, router, tamano],
  );

  // La busqueda general se aplica sola al dejar de escribir.
  useEffect(() => {
    if (texto.trim() === (filtros.q ?? "").trim()) return;
    const t = window.setTimeout(() => ir({ ...filtros, q: texto }), 450);
    return () => window.clearTimeout(t);
  }, [texto, filtros, ir]);

  const idsDeLaPagina = filas.map((c) => c.id);
  const estadoPagina = estadoDeLaPagina(seleccion, idsDeLaPagina);
  const elegidos = cuantosElegidos(seleccion, total);
  const sinNadaRegistrado = !error && total === 0 && !hayFiltros(filtros);
  const tiposPorId = new Map(tipos.map((t) => [t.id, t]));

  function elegirPagina(marcar: boolean) {
    setAviso(null);
    setSeleccion((s) => alternarPagina(s, idsDeLaPagina, marcar));
  }

  async function borrar(cliente: Customer) {
    const r = await borrarClienteAction(businessId, cliente.id);
    if (!r.ok) {
      toast(r.mensaje, "error");
      return;
    }
    toast(`${cliente.name} ya no esta en tus clientes.`, "success");
    setSeleccion((s) => (estaElegido(s, cliente.id) ? alternar(s, cliente.id) : s));
    setAbierto(null);
    router.refresh();
  }

  const acciones = (
    <>
      <Button variant="outline" size="sm" onClick={() => setAbierto({ tipo: "tipos" })}>
        <Tags aria-hidden />
        Gestionar tipos de clientes
      </Button>
      {permisos.historial && (clasificacionHabilitada || sugerenciasDeTipoPendientes > 0) && (
        <Button variant="outline" size="sm" onClick={() => setAbierto({ tipo: "clasificacion" })}>
          <Sparkles aria-hidden />
          Sugerencias de clasificacion
          {sugerenciasDeTipoPendientes > 0 && (
            <span className="rounded-full bg-primary-solid px-1.5 text-[11px] font-medium tabular-nums text-primary-foreground">
              {sugerenciasDeTipoPendientes}
            </span>
          )}
        </Button>
      )}
      {permisos.importar && (
        <Button variant="outline" size="sm" onClick={() => setAbierto({ tipo: "importar" })}>
          <FileSpreadsheet aria-hidden />
          Importar clientes
        </Button>
      )}
      {permisos.crear && (
        <Button size="sm" onClick={() => setAbierto({ tipo: "cliente", cliente: null })}>
          <Plus aria-hidden />
          Nuevo cliente
        </Button>
      )}
    </>
  );

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Clientes"
        description="Tu registro de clientes: quienes compraron, los que agregas a mano o importas, con su tipo, NIT o cedula y ciudad."
        actions={acciones}
      />

      {sugerencias.length > 0 && permisos.crear && (
        <div className="mt-4 flex flex-col gap-2 rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p className="text-muted-foreground">
            <MessageCircle className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
            {sugerencias.length === 1
              ? "1 persona de tus chats pregunto por productos o compro y no esta en tus clientes."
              : `${formatNumero(sugerencias.length)} personas de tus chats preguntaron por productos o compraron y no estan en tus clientes.`}
          </p>
          <Button variant="outline" size="sm" onClick={() => setAbierto({ tipo: "sugerencias" })}>
            Revisar y agregar
          </Button>
        </div>
      )}

      {!sinNadaRegistrado && (
        <div className="mt-6 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput
              placeholder="Buscar por nombre, telefono, correo, NIT o ciudad"
              aria-label="Buscar clientes"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") ir({ ...filtros, q: texto });
              }}
              className="w-full sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={panelAbierto ? "secondary" : "outline"}
                size="sm"
                aria-expanded={panelAbierto}
                aria-controls="filtros-de-clientes"
                onClick={() => setPanelAbierto((v) => !v)}
              >
                <ListFilter aria-hidden />
                Filtros
                {filtrosDelPanel(filtros) > 0 && <Badge className="ml-0.5">{filtrosDelPanel(filtros)}</Badge>}
              </Button>
              {hayFiltros(filtros) && (
                <Button variant="ghost" size="sm" onClick={() => ir({})}>
                  Limpiar filtros
                </Button>
              )}
            </div>
          </div>

          {panelAbierto && (
            <form
              id="filtros-de-clientes"
              className="grid gap-3 rounded-xl border border-border bg-background p-4 sm:grid-cols-2 lg:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                ir({ ...borrador, q: texto });
              }}
            >
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Tipo de cliente</span>
                <SelectNative
                  value={borrador.type ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, type: e.target.value || undefined }))}
                >
                  <option value="">Todos</option>
                  <option value="none">Sin tipo</option>
                  {tipos.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </SelectNative>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Ciudad</span>
                <SelectNative
                  value={borrador.city ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, city: e.target.value || undefined }))}
                >
                  <option value="">Todas</option>
                  {/* Una ciudad del filtro que ya no tiene clientes sigue elegible. */}
                  {borrador.city && !ciudades.some((c) => c.name === borrador.city) && (
                    <option value={borrador.city}>{borrador.city}</option>
                  )}
                  {ciudades.map((c) => (
                    <option key={c.key} value={c.name}>
                      {c.name} ({formatNumero(c.customers)})
                    </option>
                  ))}
                </SelectNative>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Agente asignado</span>
                <SelectNative
                  value={borrador.agent ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, agent: e.target.value || undefined }))}
                >
                  <option value="">Todos</option>
                  <option value="none">Sin agente asignado</option>
                  {/* Un agente del filtro que ya no se ofrece (dejo WhatsApp) sigue elegible. */}
                  {borrador.agent && borrador.agent !== "none" && !agentes.some((a) => a.agent.id === borrador.agent) && (
                    <option value={borrador.agent}>Otro agente</option>
                  )}
                  {agentes.map((a) => (
                    <option key={a.agent.id} value={a.agent.id}>
                      {a.agent.name} ({formatNumero(a.customers)})
                    </option>
                  ))}
                </SelectNative>
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Nombre</span>
                <Input
                  value={borrador.name ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, name: e.target.value }))}
                  placeholder="Parte del nombre"
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">NIT o cedula</span>
                <Input
                  value={borrador.document ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, document: e.target.value }))}
                  placeholder="Con o sin puntos"
                  inputMode="text"
                />
              </label>
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Telefono o correo</span>
                <Input
                  value={borrador.contact ?? ""}
                  onChange={(e) => setBorrador((b) => ({ ...b, contact: e.target.value }))}
                  placeholder="3001234567 o ana@correo.com"
                />
              </label>
              <div className="flex items-end gap-2">
                <Button type="submit" size="sm" loading={navegando}>
                  Aplicar filtros
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setBorrador({});
                    ir({});
                  }}
                >
                  Limpiar
                </Button>
              </div>
            </form>
          )}

          {aviso && (
            <Alert variant="info" className="text-sm">
              {aviso}
            </Alert>
          )}

          {conSeleccion && total > 0 && (
            <BarraDeSeleccion
              elegidos={elegidos}
              total={total}
              seleccion={seleccion}
              paginaCompleta={estadoPagina.todos}
              filtrado={hayFiltros(filtros)}
              onTodos={() => {
                setAviso(null);
                setSeleccion({ modo: "todos", excluidos: new Set() });
              }}
              onQuitar={() => {
                setAviso(null);
                setSeleccion(NADIE);
              }}
              onEnviar={permisos.enviar ? () => setAbierto({ tipo: "enviar" }) : undefined}
              onAsignar={permisos.asignar ? () => setAbierto({ tipo: "agente" }) : undefined}
            />
          )}
        </div>
      )}

      {error ? (
        <Alert variant="error" className="mt-6">
          {error}
        </Alert>
      ) : sinNadaRegistrado ? (
        <div className="mt-6">
          <AdminEmptyState
            icon={Users}
            title="Todavia no hay clientes registrados"
            description="Quien compra en tu tienda o por el chat queda aqui solo. Tambien puedes agregarlos a mano o importar tu base desde un Excel."
            action={<div className="flex flex-wrap justify-center gap-2">{acciones}</div>}
          />
        </div>
      ) : filas.length === 0 ? (
        <div className="mt-8 space-y-3 text-sm text-muted-foreground">
          <p>Ningun cliente coincide con los filtros.</p>
          <Button variant="outline" size="sm" onClick={() => ir({})}>
            Limpiar filtros
          </Button>
        </div>
      ) : (
        <div className={navegando ? "opacity-60 transition-opacity" : undefined} aria-busy={navegando}>
          <p className="mt-4 text-xs text-muted-foreground">
            {formatNumero(total)} {total === 1 ? "cliente" : "clientes"}
            {hayFiltros(filtros) ? " con estos filtros" : ""}
          </p>
          <div className="mt-2 overflow-x-auto rounded-xl border border-border bg-background">
            <Table>
              <TableHead>
                <tr>
                  {conSeleccion && (
                    <TableHeaderCell className="w-10">
                      <Checkbox
                        aria-label="Elegir todos los de esta pagina"
                        checked={estadoPagina.todos}
                        indeterminate={estadoPagina.algunos}
                        onChange={() => elegirPagina(!estadoPagina.todos)}
                      />
                    </TableHeaderCell>
                  )}
                  <TableHeaderCell>Cliente</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">NIT o cedula</TableHeaderCell>
                  <TableHeaderCell className="hidden sm:table-cell">Contacto</TableHeaderCell>
                  <TableHeaderCell className="hidden lg:table-cell">Ciudad</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">Agente</TableHeaderCell>
                  <TableHeaderCell className="hidden lg:table-cell">Pedidos</TableHeaderCell>
                  <TableHeaderCell className="w-px">
                    <span className="sr-only">Acciones</span>
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {filas.map((c) => {
                  const tipo = c.type ? (tiposPorId.get(c.type.id)?.name ?? c.type.name) : null;
                  return (
                    <TableRow key={c.id}>
                      {conSeleccion && (
                        <TableCell>
                          <Checkbox
                            aria-label={`Elegir a ${c.name}`}
                            checked={estaElegido(seleccion, c.id)}
                            onChange={() => {
                              setAviso(null);
                              setSeleccion((s) => alternar(s, c.id));
                            }}
                          />
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="min-w-[10rem]">
                          <p className="font-medium text-foreground">{c.name}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                            {tipo && <Badge>{tipo}</Badge>}
                            <span>{ORIGEN[c.source] ?? c.source}</span>
                          </p>
                          {/* En el celular el contacto va aqui: la columna no cabe. */}
                          {c.phone && (
                            <p className="mt-0.5 text-xs tabular-nums text-muted-foreground sm:hidden">
                              {telefonoLegible(c.phone)}
                            </p>
                          )}
                          {/* Y el agente, hasta que aparece su columna. */}
                          {c.agent && (
                            <p className="mt-0.5 text-xs md:hidden">
                              <AgenteDelCliente agente={c.agent} />
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap font-mono text-xs md:table-cell">
                        {c.document ?? "—"}
                      </TableCell>
                      <TableCell className="hidden text-xs sm:table-cell">
                        {c.phone || c.email ? (
                          <div className="space-y-0.5">
                            {c.phone && <p className="tabular-nums">{telefonoLegible(c.phone)}</p>}
                            {c.email && <p className="max-w-[14rem] truncate text-muted-foreground">{c.email}</p>}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">Sin contacto</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">{c.city ?? "—"}</TableCell>
                      <TableCell className="hidden text-xs md:table-cell">
                        {c.agent ? (
                          <AgenteDelCliente agente={c.agent} />
                        ) : (
                          <span className="text-muted-foreground">Sin agente</span>
                        )}
                      </TableCell>
                      <TableCell className="hidden text-xs text-muted-foreground lg:table-cell">
                        {c.orders
                          ? `${c.orders.count} · ${formatCop(c.orders.paidCents)} pagado`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {c.conversationId && (
                            <Link
                              href={`/inbox/${c.conversationId}`}
                              className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                              aria-label={`Abrir el chat de ${c.name}`}
                              title="Abrir el chat"
                            >
                              <MessageCircle className="size-4" aria-hidden />
                            </Link>
                          )}
                          {permisos.editar && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Editar a ${c.name}`}
                              title="Editar"
                              onClick={() => setAbierto({ tipo: "cliente", cliente: c })}
                            >
                              <Pencil aria-hidden />
                            </Button>
                          )}
                          {permisos.borrar && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Eliminar a ${c.name}`}
                              title="Eliminar"
                              onClick={() => setAbierto({ tipo: "borrar", cliente: c })}
                            >
                              <Trash2 aria-hidden />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {paginas > 1 || tamano !== POR_PAGINA ? (
            <Pagination
              className="mt-4"
              page={numero}
              totalPages={paginas}
              pageSize={tamano}
              onPageChange={(p) => ir(filtros, p)}
              onPageSizeChange={(s) => ir(filtros, 1, s)}
            />
          ) : null}
        </div>
      )}

      {abierto?.tipo === "tipos" && (
        <TiposDeClienteDialog
          businessId={businessId}
          tipos={tipos}
          permisos={permisos}
          onClose={() => setAbierto(null)}
        />
      )}
      {abierto?.tipo === "cliente" && (
        <ClienteDialog
          businessId={businessId}
          cliente={abierto.cliente}
          tipos={tipos}
          ciudades={ciudades}
          verHistorial={Boolean(permisos.historial)}
          verPedidos={Boolean(permisos.pedidos)}
          permisosDeSugerencias={{ decidir: permisos.editar, registrar: permisos.crear }}
          onClose={() => setAbierto(null)}
        />
      )}
      {abierto?.tipo === "clasificacion" && (
        <SugerenciasDeTipoDialog
          businessId={businessId}
          tipos={tipos}
          permisos={{ decidir: permisos.editar, registrar: permisos.crear }}
          onClose={() => setAbierto(null)}
        />
      )}
      {abierto?.tipo === "importar" && (
        <ImportarClientesDialog
          businessId={businessId}
          puedeCrearTipos={permisos.crear}
          onClose={() => setAbierto(null)}
        />
      )}
      {abierto?.tipo === "enviar" && (
        <EnviarPlantillaDialog
          businessId={businessId}
          seleccion={seleccion}
          filtros={filtros}
          elegidos={elegidos}
          canales={canales}
          onClose={() => setAbierto(null)}
        />
      )}
      {abierto?.tipo === "agente" && (
        <AsignarAgenteDialog
          businessId={businessId}
          seleccion={seleccion}
          filtros={filtros}
          elegidos={elegidos}
          agentes={agentes}
          onClose={() => setAbierto(null)}
          onHecho={() => setSeleccion(NADIE)}
        />
      )}
      {abierto?.tipo === "sugerencias" && (
        <SugerenciasDialog businessId={businessId} sugerencias={sugerencias} onClose={() => setAbierto(null)} />
      )}
      {abierto?.tipo === "borrar" && (
        <Dialog
          title={`Eliminar a ${abierto.cliente.name}`}
          description="Sale del registro de clientes. Sus pedidos y su chat no se tocan."
          onClose={() => setAbierto(null)}
        >
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAbierto(null)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={() => void borrar(abierto.cliente)}>
              Eliminar
            </Button>
          </div>
        </Dialog>
      )}
    </AdminScroll>
  );
}

/**
 * Cuantos van elegidos y como elegir todos los que coinciden con los filtros,
 * aunque esten en otras paginas.
 */
function BarraDeSeleccion({
  elegidos,
  total,
  seleccion,
  paginaCompleta,
  filtrado,
  onTodos,
  onQuitar,
  onEnviar,
  onAsignar,
}: {
  elegidos: number;
  total: number;
  seleccion: SeleccionDeClientes;
  paginaCompleta: boolean;
  filtrado: boolean;
  onTodos: () => void;
  onQuitar: () => void;
  /** Sin la funcion no se ofrece: falta el permiso. */
  onEnviar?: () => void;
  onAsignar?: () => void;
}) {
  const todos = seleccion.modo === "todos";
  const paraQue =
    onEnviar && onAsignar
      ? "enviarles una plantilla o asignarles un agente"
      : onAsignar
        ? "asignarles un agente"
        : "enviarles una plantilla";
  return (
    <div
      className="flex flex-col gap-2 rounded-xl border border-border bg-muted/40 px-4 py-2.5 text-sm sm:flex-row sm:items-center sm:justify-between"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium">
          {elegidos === 0
            ? `Elige clientes para ${paraQue}`
            : todos
              ? `${formatNumero(elegidos)} elegidos de los ${formatNumero(total)} ${filtrado ? "que coinciden con los filtros" : "clientes"}`
              : `${formatNumero(elegidos)} ${elegidos === 1 ? "cliente elegido" : "clientes elegidos"}`}
        </span>
        {!todos && total > 0 && (paginaCompleta || elegidos > 0) && elegidos < total && (
          <button type="button" className="text-primary underline-offset-2 hover:underline" onClick={onTodos}>
            Elegir los {formatNumero(total)} {filtrado ? "que coinciden con los filtros" : "clientes"}
          </button>
        )}
        {elegidos > 0 && (
          <button
            type="button"
            className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            onClick={onQuitar}
          >
            Quitar la seleccion
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {onAsignar && (
          <Button size="sm" variant={onEnviar ? "outline" : "primary"} onClick={onAsignar} disabled={elegidos === 0}>
            <Bot aria-hidden />
            Asignar agente
          </Button>
        )}
        {onEnviar && (
          <Button size="sm" onClick={onEnviar} disabled={elegidos === 0}>
            <Send aria-hidden />
            Enviar plantilla
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * El agente asignado al cliente. Si esta apagado, sin respuesta automatica o
 * ya no atiende WhatsApp se dice: la asignacion queda, pero hoy no atiende.
 */
function AgenteDelCliente({ agente }: { agente: CustomerAgentRef }) {
  const motivo = !agente.handlesWhatsapp ? "no atiende WhatsApp" : !agente.active ? "apagado" : null;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      <Bot className="size-3.5 text-muted-foreground" aria-hidden />
      <span className={motivo ? "text-muted-foreground" : "text-foreground"}>{agente.name}</span>
      {motivo && <span className="text-amber-700 dark:text-amber-400">({motivo})</span>}
    </span>
  );
}
