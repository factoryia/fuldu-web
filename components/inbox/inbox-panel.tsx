"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Archive, ChevronLeft, FlaskConical, Inbox } from "lucide-react";

import { ConversationRow } from "./conversation-row";
import { InboxFilters, matchesFilter, resolverFiltro, valorDeFiltro } from "./inbox-filters";
import { InboxSelectBar } from "./inbox-select-bar";
import { INBOX_SELECCIONAR } from "./menu-de-bandeja";
import { INBOX_LEIDO, anotarLeida, leidasEnEstaPestana } from "./mark-read";
import { comoSeLee, NumberFilter, type NumeroDelNegocio } from "./number-filter";
import { useInboxPage, type CargarPagina } from "./use-inbox-page";
import { CONECTAR_WHATSAPP } from "@/lib/estado-de-canales";
import { conversationCanal, INBOX_CANALES, mismoCanal, type InboxCanal } from "@/lib/cuentas";
import { ARCHIVADAS, enPruebas, estadoDe, inboxHref, inboxListHref } from "@/lib/inbox-nav";
import { agenteContestaEnElChat, SIN_AGENTES, type AgentesDeLaBandeja } from "@/lib/inbox-agente";
import { EmptyState } from "@/components/ui/empty-state";
import { ButtonLink } from "@/components/ui/button-link";
import { Button } from "@/components/ui/button";
import {
  buscarEnLaBandejaAction,
  deleteConversationsAction,
  loadInboxPageAction,
  markReadManyAction,
} from "@/lib/actions/inbox";
import type { Conversation, InboxCounts, Tag } from "@/types";
import { buscaElUsuario } from "@/lib/usuario-del-contacto";

/**
 * Si al chat le queda algo del cliente por ver.
 *
 * Mira las dos cosas, y hacen falta las dos. `unread` solo es cierto cuando el
 * ULTIMO mensaje es del cliente: un chat con setenta y seis mensajes suyos que
 * termino con una respuesta nuestra desde el celular daba false, asi que el
 * boton de marcar leido ni lo tocaba y la burbuja no se iba nunca.
 */
function noLeido(c: Conversation) {
  return c.status === "OPEN" && (c.unread || (c.unreadCount ?? 0) > 0);
}

/**
 * Los digitos de un texto, si lo que se escribio es un telefono.
 *
 * El numero llega del proveedor en E.164 -+573001112233- pero nadie lo teclea
 * asi al buscarlo: se escribe "300 111 2233" o "(300) 111-2233". Comparar
 * solo los digitos hace que todas esas formas encuentren el mismo hilo.
 *
 * Se exige que el texto entero sea digitos y separadores de telefono, y al
 * menos tres digitos: si no, "pedido 3" se convertiria en una busqueda
 * numerica que coincide con casi cualquier numero.
 */
function digitosDeTelefono(texto: string) {
  if (!/^[\d\s+()-]+$/.test(texto)) return "";
  const digitos = texto.replace(/\D/g, "");
  return digitos.length >= 3 ? digitos : "";
}

/**
 * Filtros y lista de la bandeja.
 *
 * Es cliente por un limite real del App Router: **un layout no recibe
 * `searchParams`**, solo las paginas. Y la lista tiene que vivir en el layout
 * para no volver a montarse al abrir cada conversacion, que es lo que evita el
 * parpadeo y que se pierda el scroll.
 *
 * Asi que el layout trae la bandeja de abiertas del negocio -y las etiquetas
 * que el negocio ofrece como filtro- y este componente lee de la URL que se
 * esta mirando. El tipo de canal y la busqueda se aplican sobre la pagina
 * cargada. El NUMERO, la ETIQUETA y el ESTADO no: con un numero, una etiqueta
 * o Archivados, la bandeja que se pinta es la que el servidor devuelve para
 * ese filtro -su pagina y su cursor-, pedida por {@link useInboxPage}.
 * Esconder en pantalla lo que no encaja no es una bandeja filtrada; es la del
 * negocio con agujeros. `matchesFilter` sigue comprobando el estado sobre lo
 * que llega, como segunda reja.
 */
export function InboxPanel({
  conversations,
  hasMore = false,
  counts: conteosServidor,
  businessId,
  currentUserId,
  canDelete,
  teamNames,
  agentes = SIN_AGENTES,
  correoConectado = false,
  numeros = [],
  etiquetas = [],
  puedeVerPruebas = false,
  pedirWhatsapp = false,
}: {
  conversations: Conversation[];
  hasMore?: boolean;
  counts?: InboxCounts | null;
  businessId: string;
  currentUserId: string;
  canDelete: boolean;
  /** Nombre de cada miembro del equipo, por id. */
  teamNames: Record<string, string>;
  /**
   * Los agentes que contestan solos y los canales con su interruptor: con eso
   * cada fila sabe si a ESE chat le contesta un agente. Sin pasarlo, ninguno.
   */
  agentes?: AgentesDeLaBandeja;
  /** El complemento de correo esta instalado. */
  correoConectado?: boolean;
  /** Los numeros de WhatsApp conectados. Con uno solo no se ofrece elegir. */
  numeros?: NumeroDelNegocio[];
  /**
   * Las etiquetas que este negocio ofrece como filtro, del servidor.
   *
   * Son la lista contra la que se resuelve `?filtro=`, y por eso son tambien
   * la reja: solo llegan las del negocio de la sesion, asi que el id de la
   * etiqueta de otra empresa no encuentra nada aqui y ni se pide al servidor.
   */
  etiquetas?: Tag[];
  /** Si la persona puede probar el agente (PUT_AGENTES) y ver esos chats. */
  puedeVerPruebas?: boolean;
  /** El negocio aun no tiene WhatsApp y quien mira puede conectarlo. */
  pedirWhatsapp?: boolean;
}) {
  const params = useSearchParams();

  // Los chats de prueba son otra lista, sin numero, sin canal y con las
  // abiertas y las archivadas juntas: se mira que contesto el agente, no que
  // falta por atender. Sin el permiso, `?pruebas=` no hace nada.
  const pruebas = puedeVerPruebas && enPruebas(params);

  // Lo que pide la URL, resuelto contra las etiquetas de ESTE negocio. Todo lo
  // que no se reconozca -un valor inventado, uno de los filtros que se
  // quitaron, una etiqueta borrada o de otra empresa- cae a "Todos".
  const activo = resolverFiltro(params.get("filtro"), etiquetas);
  const etiqueta = activo.tipo === "etiqueta" ? activo.id : undefined;

  // El otro eje: si se mira la bandeja o los archivados. Es independiente de
  // la etiqueta -son dos preguntas distintas- y por eso vive en su propio
  // parametro; cruzarlos es cosa de matchesFilter.
  const estado = pruebas ? "abiertas" : estadoDe(params);
  const archivadas = estado === "archivadas";

  const q = params.get("q") ?? "";
  const termino = q.trim().toLowerCase();
  const digitos = digitosDeTelefono(q.trim());
  const canalParam = params.get("canal");
  const canal = !pruebas && INBOX_CANALES.some((c) => c.value === canalParam)
    ? (canalParam as InboxCanal)
    : undefined;
  // La lista sin ningun filtro puesto: si sale vacia, es que no hay chats.
  const sinFiltros =
    !pruebas && !archivadas && activo.tipo !== "etiqueta" && (!canal || canal === "whatsapp");
  const canalLabel = canal ? INBOX_CANALES.find((c) => c.value === canal)?.label : undefined;

  // El numero elegido, solo si sigue conectado: si el negocio lo desconecto,
  // un enlace guardado apuntaria a un canal que ya no esta y la lista saldria
  // vacia sin explicar por que. Sin numero valido se ven todos.
  const numeroParam = params.get("numero");
  const numero = !pruebas && numeros.some((n) => n.id === numeroParam) ? numeroParam! : undefined;
  const numeroLabel = numero ? comoSeLee(numeros.find((n) => n.id === numero)!.label) : undefined;

  // La bandeja del negocio tal como la trajo el servidor en ESTA respuesta.
  // Cambia de identidad con cada refresco, y eso es lo que le dice al hook
  // que vuelva a pedir la pagina del canal.
  const inicial = useMemo(
    () => ({ items: conversations, hasMore, counts: conteosServidor ?? null }),
    [conversations, hasMore, conteosServidor],
  );
  const cargar = useCallback<CargarPagina>(
    (opts) => loadInboxPageAction(businessId, opts),
    [businessId],
  );
  const bandeja = useInboxPage({
    businessId,
    numero,
    etiqueta,
    estado: pruebas ? undefined : estado,
    pruebas,
    inicial,
    cargar,
  });

  /*
    Lo que se marco como leido en esta pestana, con la hora en que se marco.

    Se aplica encima de lo que trae el servidor, y hace falta por dos cosas.
    Una: al abrir un hilo se marca sin pedir otra vez la bandeja, y hasta el
    siguiente refresco la fila seguiria en negrita. Dos, y es la que mas se
    nota: la lista pide diez hilos y el resto llega con "cargar mas", en
    paginas que NO se vuelven a pedir en cada refresco. Un chat de la pagina
    dos marcado como leido seguia con su burbuja para siempre, aunque en la
    base ya estuviera leido.

    La hora es para no tapar mensajes nuevos: si al hilo le llega algo
    despues de marcarlo, deja de valer y vuelve a verse sin leer.
  */
  const [leidos, setLeidos] = useState<Map<string, number>>(leidasEnEstaPestana);
  const marcarEnLocal = useCallback((ids: string[]) => {
    const ahora = Date.now();
    ids.forEach((id) => anotarLeida(id, ahora));
    setLeidos((prev) => {
      const next = new Map(prev);
      ids.forEach((id) => next.set(id, ahora));
      return next;
    });
  }, []);
  useEffect(() => {
    const onLeido = (e: Event) => {
      const id = (e as CustomEvent<{ id?: string }>).detail?.id;
      if (id) marcarEnLocal([id]);
    };
    window.addEventListener(INBOX_LEIDO, onLeido);
    return () => window.removeEventListener(INBOX_LEIDO, onLeido);
  }, [marcarEnLocal]);

  const hilos =
    leidos.size === 0
      ? bandeja.items
      : bandeja.items.map((c) => {
          const marcada = leidos.get(c.id);
          return marcada !== undefined && new Date(c.lastMessageAt).getTime() <= marcada
            ? { ...c, unread: false, unreadCount: 0 }
            : c;
        });

  // "No leídos", como en la app. El chat abierto no desaparece al leerlo.
  const [soloNoLeidos, setSoloNoLeidos] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const rutaActual = usePathname();
  const sinLeer = bandeja.counts?.sinLeer ?? hilos.filter(noLeido).length;

  const enPantalla = hilos
    .filter((c) => !soloNoLeidos || noLeido(c) || rutaActual === `/inbox/${c.id}`)
    .filter((c) =>
      matchesFilter(c, activo, pruebas && c.status === "RESOLVED" ? "archivadas" : estado),
    )
    .filter((c) => !canal || mismoCanal(conversationCanal(c), canal))
    .filter(
      (c) =>
        !termino ||
        c.displayName.toLowerCase().includes(termino) ||
        (c.lastMessagePreview ?? "").toLowerCase().includes(termino) ||
        // El telefono no siempre se ve en la fila: en cuanto el contacto tiene
        // nombre guardado, displayName deja de ser el numero y buscarlo dejaba
        // de encontrarlo. contactRef si lo tiene siempre.
        (digitos !== "" && c.contactRef.replace(/\D/g, "").includes(digitos)) ||
        // El @ de Instagram: con nombre puesto no se ve en la fila, y un
        // contacto de Instagram no tiene telefono por el que buscarlo.
        buscaElUsuario(c.contactUsername, termino),
    );

  /*
    Lo que encuentra el servidor DENTRO de los mensajes.

    El filtro de arriba solo ve lo cargado y, del contenido, solo la ultima
    linea de cada hilo: buscar un correo que alguien escribio hace tres
    semanas no encontraba nada. Esto pregunta al backend, que mira el texto de
    todos los mensajes -y la transcripcion de los audios y el asunto de los
    correos- de todo el historial.

    Los dos se suman y no se sustituyen: lo de pantalla aparece al instante
    mientras el servidor contesta, y lo del servidor trae lo que no estaba
    cargado. Sin duplicados, y en el orden en que ya venian.
  */
  const [hallados, setHallados] = useState<{ pruebas: boolean; items: Conversation[] }>({
    pruebas,
    items: [],
  });
  // Lo hallado entre los clientes no se pinta entre las pruebas, ni al reves.
  const delServidor = hallados.pruebas === pruebas ? hallados.items : [];
  useEffect(() => {
    if (termino.length < 3) {
      setHallados({ pruebas, items: [] });
      return;
    }
    let vigente = true;
    // El input ya espera ~350 ms antes de poner `q` en la URL; aqui solo un
    // respiro corto para no disparar dos veces si Enter y el debounce llegan
    // casi juntos. Cada busqueda puede recorrer mensajes del negocio.
    const t = setTimeout(async () => {
      const r = await buscarEnLaBandejaAction(businessId, termino, pruebas);
      if (vigente && r.ok) setHallados({ pruebas, items: r.items });
    }, 200);
    return () => {
      vigente = false;
      clearTimeout(t);
    };
  }, [businessId, termino, pruebas]);

  // Sin useMemo, a proposito. Estuvo memorizado por los ids de los hilos, y
  // un hilo que pasaba a leido conservaba su id: la lista seguia pintando la
  // version vieja, con la burbuja, al abrir el chat y al pulsar "Leido".
  // Juntar dos listas de decenas de hilos no cuesta nada en cada render.
  const visibles =
    soloNoLeidos || termino.length < 3 || delServidor.length === 0
      ? enPantalla
      : [...enPantalla, ...delServidor.filter((c) => !enPantalla.some((e) => e.id === c.id))];

  const router = useRouter();
  const pathname = usePathname();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const lastClicked = useRef<string | null>(null);
  const sentinel = useRef<HTMLDivElement>(null);

  // Al cambiar de lista -filtro, canal, numero o busqueda- la seleccion se
  // vacia en el mismo render, antes de pintar: lo seleccionado era de la
  // lista anterior, y arrastrarlo un render mas es marcar hilos que no se ven.
  const lista = `${estado}|${valorDeFiltro(activo)}|${canal ?? ""}|${numero ?? ""}|${q}|${pruebas}`;
  const [listaAnterior, setListaAnterior] = useState(lista);
  if (listaAnterior !== lista) {
    setListaAnterior(lista);
    setSelected(new Set());
    setError(null);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      // Un menu o un modal se lleva Escape primero. Si aqui tambien
      // navegamos, se cierran las dos capas de un golpe.
      if (
        document.querySelector("dialog[open]") ||
        document.querySelector("[role='menu']") ||
        document.querySelector("[role='dialog']")
      ) {
        return;
      }
      if (selected.size > 0) {
        setSelected(new Set());
        return;
      }
      // Como WhatsApp: Escape deja el hilo y vuelve a la lista, con el
      // mismo filtro desde el que se abrio. En movil eso enseña la lista;
      // en escritorio, el panel vacio de "elige una conversacion".
      if (pathname.startsWith("/inbox/")) {
        router.push(inboxHref(params));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, params, router, selected.size]);

  const idsVisibles = visibles.map((c) => c.id);
  const allSelected = visibles.length > 0 && idsVisibles.every((id) => selected.has(id));
  const someSelected = idsVisibles.some((id) => selected.has(id));
  const unreadVisibles = visibles.filter(noLeido);
  const unreadSelected = unreadVisibles.filter((c) => selected.has(c.id));

  function toggle(id: string, shift: boolean) {
    const ids = idsVisibles;
    if (shift && lastClicked.current) {
      const a = ids.indexOf(lastClicked.current);
      const b = ids.indexOf(id);
      if (a >= 0 && b >= 0) {
        const from = Math.min(a, b);
        const to = Math.max(a, b);
        setSelected((prev) => {
          const next = new Set(prev);
          for (let i = from; i <= to; i++) next.add(ids[i]);
          return next;
        });
        return;
      }
    }
    lastClicked.current = id;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(idsVisibles));
  }

  function marcar(ids: string[]) {
    if (ids.length === 0) return;
    setError(null);
    // Al instante y en toda la lista, tambien en las paginas de "cargar mas",
    // que el refresco de abajo no vuelve a pedir.
    marcarEnLocal(ids);
    start(async () => {
      const result = await markReadManyAction(ids);
      if (!result.ok) {
        setLeidos((prev) => {
          const next = new Map(prev);
          ids.forEach((id) => next.delete(id));
          return next;
        });
        setError(result.message);
        return;
      }
      setSelected(new Set());
      router.refresh();
    });
  }

  function eliminar() {
    const ids = [...selected];
    if (ids.length === 0) return;
    setError(null);
    start(async () => {
      const abierta = pathname.startsWith("/inbox/") ? pathname.slice("/inbox/".length) : "";
      const idAbierto = abierta.split("?")[0];
      const result = await deleteConversationsAction(
        ids,
        idAbierto && ids.includes(idAbierto) ? inboxHref(params) : undefined,
      );
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setSelected(new Set());
      router.refresh();
    });
  }

  const { hasMore: hayMas, cargandoMas, cargarMas } = bandeja;

  useEffect(() => {
    const empezar = () => setEligiendo(true);
    window.addEventListener(INBOX_SELECCIONAR, empezar);
    return () => window.removeEventListener(INBOX_SELECCIONAR, empezar);
  }, []);

  // El servidor no filtra por no leidos: se piden paginas hasta tenerlos.
  const noLeidosCargados = hilos.filter(noLeido).length;
  useEffect(() => {
    if (soloNoLeidos && hayMas && !cargandoMas && noLeidosCargados < sinLeer) void cargarMas();
  }, [soloNoLeidos, hayMas, cargandoMas, noLeidosCargados, sinLeer, cargarMas]);

  useEffect(() => {
    const nodo = sentinel.current;
    if (!nodo || !hayMas) return;
    const observador = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void cargarMas();
      },
      { rootMargin: "200px" },
    );
    observador.observe(nodo);
    return () => observador.disconnect();
  }, [hayMas, cargarMas]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="space-y-2 px-3 pb-2.5">
        <InboxFilters
          active={activo}
          estado={estado}
          etiquetas={etiquetas}
          noLeidos={{ activo: soloNoLeidos, cuantos: sinLeer, cambiar: setSoloNoLeidos }}
          query={q || undefined}
          canal={canal}
          numero={numero}
          pruebas={pruebas}
        />

        {/* Solo cuando hay mas de un numero: el propio componente lo decide. */}
        {!pruebas && (
          <NumberFilter
            numeros={numeros}
            activo={numero}
            estado={estado}
            filtro={valorDeFiltro(activo)}
            query={q || undefined}
            canal={canal}
          />
        )}
      </div>

      {/* Archivados: la primera fila de la lista, y su salida cuando se esta dentro. */}
      {(archivadas || (activo.tipo === "todas" && !q && (bandeja.counts?.archivadas ?? 0) > 0)) && (
        <Link
          href={inboxListHref({ estado: archivadas ? undefined : ARCHIVADAS, canal })}
          className="mx-2 mb-0.5 flex h-9 shrink-0 items-center gap-3.5 rounded-[10px] px-2.5 text-[13px] transition-colors hover:bg-foreground/5"
        >
          <span className="flex w-10 justify-center">
            {archivadas ? (
              <ChevronLeft className="size-4" aria-hidden />
            ) : (
              <Archive className="size-4" strokeWidth={1.4} aria-hidden />
            )}
          </span>
          <span className="flex-1">{archivadas ? "Volver a los chats" : "Archivados"}</span>
          {!archivadas && (
            <span className="text-[11px] tabular-nums text-muted-foreground">{bandeja.counts?.archivadas}</span>
          )}
        </Link>
      )}

      {(eligiendo || selected.size > 0 || error || bandeja.error) && (
        <InboxSelectBar
          selectedCount={selected.size}
          allSelected={allSelected}
          someSelected={someSelected}
          unreadCount={unreadVisibles.length}
          unreadSelected={unreadSelected.length}
          canDelete={canDelete}
          pending={pending}
          error={error ?? bandeja.error}
          onToggleAll={toggleAll}
          onMarkSelected={() => marcar(unreadSelected.map((c) => c.id))}
          onMarkAll={() => marcar(unreadVisibles.map((c) => c.id))}
          onDelete={eliminar}
          onCancel={() => {
            setEligiendo(false);
            setSelected(new Set());
          }}
        />
      )}

      <div className="flex-1 overflow-y-auto px-2 pb-4 scrollbar-none">
        {!bandeja.cargado ? (
          // La pagina de esta lista aun no llego. No se pinta la anterior
          // mientras tanto: mejor un hueco que una lista que no es.
          <p className="py-10 text-center text-sm text-muted-foreground" aria-busy="true">
            {pruebas
              ? "Cargando los chats de prueba..."
              : numeroLabel
              ? `Cargando los mensajes del ${numeroLabel}...`
              : activo.tipo === "etiqueta"
                ? `Cargando las conversaciones de ${activo.nombre}...`
                : "Cargando los mensajes..."}
          </p>
        ) : visibles.length === 0 && pruebas && !termino ? (
          <EmptyState
            icon={FlaskConical}
            title={activo.tipo === "etiqueta" ? `Sin pruebas con ${activo.nombre}` : "Sin chats de prueba"}
            description="Aqui quedan las conversaciones que hagas en Agentes, Chat de prueba. No avisan al equipo ni cuentan en los indicadores."
          />
        ) : visibles.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={
              termino
                ? "Sin resultados"
                : archivadas
                  ? activo.tipo === "etiqueta"
                    ? `Sin ${activo.nombre} archivadas`
                    : "Sin conversaciones archivadas"
                : soloNoLeidos
                  ? "Nada por aquí"
                : activo.tipo === "etiqueta"
                  ? `Sin ${activo.nombre}`
                  : numero
                  ? "Sin mensajes a este numero"
                  : canal === "gmail"
                  ? correoConectado
                    ? "Sin correos nuevos"
                    : "Correo no conectado"
                  : canal && canal !== "whatsapp"
                    ? `Sin ${canalLabel}`
                    : "Bandeja vacia"
            }
            description={
              termino
                ? archivadas
                  ? `Ninguna conversacion archivada coincide con "${q}".`
                  : `Ninguna conversacion coincide con "${q}".`
                : archivadas
                  ? activo.tipo === "etiqueta"
                    ? `Ninguna conversacion archivada lleva la etiqueta ${activo.nombre}. Las abiertas que la llevan estan en la bandeja.`
                    : "Aqui se guardan las conversaciones que resuelves. Todavia no hay ninguna."
                : activo.tipo === "etiqueta"
                  ? `Ninguna conversacion abierta lleva la etiqueta ${activo.nombre}. El agente la pone cuando el chat encaja, o la pones tu con Etiquetar.`
                  : numero
                  ? `Nadie le ha escrito al ${numeroLabel}. Los hilos del otro numero estan en "Todos".`
                  : canal === "gmail"
                  ? correoConectado
                    ? "Cuando un cliente te escriba aparece aqui. Los boletines y avisos automaticos no entran."
                    : "El correo es un complemento: se lee y se responde desde aqui, no como un chat."
                  : canal && canal !== "whatsapp"
                    ? `Este filtro solo muestra hilos de ${canalLabel}. Conecta el canal en Canales.`
                    : pedirWhatsapp
                      ? "Conecta tu WhatsApp y los mensajes de tus clientes aparecerán aquí."
                      : "Cuando un cliente escriba por WhatsApp aparecera aqui."
            }
            action={
              canal === "gmail" && !correoConectado ? (
                <ButtonLink href="/ajustes/complementos/correo">Conectar correo</ButtonLink>
              ) : pedirWhatsapp && sinFiltros && !termino ? (
                // Solo en el celular: en pantalla ancha el aviso grande esta al lado.
                <div className="md:hidden">
                  <ButtonLink href={CONECTAR_WHATSAPP}>Conectar WhatsApp</ButtonLink>
                </div>
              ) : undefined
            }
          />
        ) : (
          <>
          <ul className="space-y-0.5">
            {visibles.map((c) => (
              <ConversationRow
                key={c.id}
                conversation={c}
                currentUserId={currentUserId}
                canDelete={canDelete}
                teamNames={teamNames}
                aiActive={agenteContestaEnElChat(c, agentes)}
                selected={selected.has(c.id)}
                onToggle={toggle}
                modoSeleccion={eligiendo || selected.size > 0}
              />
            ))}
          </ul>
          {hayMas && (
            <div ref={sentinel} className="flex justify-center py-3">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                loading={cargandoMas}
                onClick={() => void cargarMas()}
              >
                Cargar mas
              </Button>
            </div>
          )}
          </>
        )}
      </div>
    </div>
  );
}
