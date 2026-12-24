"use client";

import { Fragment, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Sparkles,
  Upload,
} from "lucide-react";

import { confirmar } from "@/lib/confirmar";
import {
  guardarLimitesAction,
  inventarioDeLaSemanaAction,
  limitesDeStockAction,
} from "@/lib/actions/abastecimiento";
import {
  aUnidadDeLimite,
  aUnidadDelPos,
  cantidad,
  unidadCorta,
  unidadDeLimite,
} from "@/lib/inventario";
import {
  aCsv,
  evaluar,
  existencia,
  leerCsv,
  numero,
  proponer,
  type EstadoDeStock,
  type Limite,
} from "@/lib/minimos-y-maximos";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { coincideOpcion, SelectConBusqueda } from "@/components/ui/select-con-busqueda";
import { Spinner } from "@/components/ui/spinner";
import type {
  InventarioDeLaSemana,
  LimiteDeStock,
  ProductoDeInventario,
  SedePos,
} from "@/types";

const DIA = 24 * 60 * 60 * 1000;

const MESES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

/** "10 ago 2026" (o "10 ago" sin el año). Corto y sin depender del navegador. */
function fecha(iso: string | null | undefined, conAnio = true): string {
  if (!iso) return "—";
  const [a, m, d] = iso.split("-").map(Number);
  return `${d} ${MESES[(m ?? 1) - 1]}${conAnio ? ` ${a}` : ""}`;
}

function masDias(iso: string, dias: number): string {
  return new Date(new Date(`${iso}T00:00:00Z`).getTime() + dias * DIA)
    .toISOString()
    .slice(0, 10);
}

function hoyIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
  }).format(new Date());
}

/**
 * Kardex no lleva minimo ni maximo (Al Carbon, reunion del 11 nov 2026, tarea
 * 1): el sugerido es lo que salio menos lo que hay. Los minimos y maximos de
 * los insumos manuales viven en el maestro, por categoria de sede. Lo de esta
 * pantalla queda detras de este interruptor por si se vuelve a pedir.
 */
const MIN_MAX_KARDEX = false;

const FILTROS: { id: EstadoDeStock | "todos"; titulo: string }[] = [
  { id: "todos", titulo: "Todos" },
  { id: "pedir", titulo: "Pedir" },
  { id: "sin-limites", titulo: "Falta definir" },
  { id: "sobra", titulo: "Sobra" },
  { id: "ok", titulo: "Bien" },
];

const ESTADO: Record<EstadoDeStock, { texto: string; clase: string }> = {
  pedir: {
    texto: "Pedir",
    clase: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
  },
  ok: {
    texto: "Bien",
    clase:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300",
  },
  sobra: {
    texto: "Sobra",
    clase: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
  },
  "sin-limites": {
    texto: "Falta definir",
    clase: "bg-muted text-muted-foreground",
  },
};

/** Lo guardado en mezzi, por idproducto. */
function aMapa(limites: LimiteDeStock[]): Map<number, Limite> {
  return new Map(
    limites.map((l) => [
      Number(l.productRef),
      {
        min: l.min,
        max: l.max,
        habilitado: l.enabled ?? true,
        contado: l.counted ?? false,
      },
    ]),
  );
}

/**
 * Un producto "con movimiento" es uno que importa hoy: tiene algo en el
 * inventario, se consume, o ya tiene minimo o maximo. Los demas -cientos de
 * codigos viejos en cero, o nombres que son solo signos- tapan lo importante y
 * quedan detras de un boton.
 */
function conMovimiento(
  p: ProductoDeInventario,
  limite: Limite | undefined,
): boolean {
  if (!/[\p{L}\p{N}]/u.test(p.producto)) return false;
  return (
    (existencia(p) ?? 0) > 0 ||
    (p.existencia_pos ?? 0) > 0 ||
    (p.consumo_semanal ?? 0) > 0 ||
    p.entradas > 0 ||
    p.salidas > 0 ||
    p.recibido_planta > 0 ||
    limite?.min != null ||
    limite?.max != null ||
    limite?.habilitado === false ||
    limite?.contado === true
  );
}

/** Sin minimo, sin maximo, pedido y sin contar a mano: guardarlo es quitarlo. */
const vacio = (l: Limite) =>
  l.min === null && l.max === null && l.habilitado !== false && !l.contado;

const iguales = (a: Limite | undefined, b: Limite | undefined) =>
  (a?.min ?? null) === (b?.min ?? null) &&
  (a?.max ?? null) === (b?.max ?? null) &&
  (a?.habilitado ?? true) === (b?.habilitado ?? true) &&
  (a?.contado ?? false) === (b?.contado ?? false);

/**
 * El inventario de una sede en la semana de pedido (domingo a domingo): lo que
 * dice el POS, lo que dice el kardex, lo que entro y salio, y contra eso el
 * minimo y el maximo de cada producto. Al Carbon, 21 de octubre de 2026.
 */
export function InventarioSemanal({
  businessId,
  sedes,
  sedeInicial,
  inicial,
  limitesIniciales,
  puedeEditar = true,
}: {
  businessId: string;
  sedes: SedePos[];
  sedeInicial: string;
  inicial: InventarioDeLaSemana | null;
  limitesIniciales: LimiteDeStock[];
  /** PUT_LIMITES_STOCK (permisos v2): sin el, los minimos y maximos se ven pero no se cambian. */
  puedeEditar?: boolean;
}) {
  const [sede, setSede] = useState(sedeInicial);
  const [datos, setDatos] = useState(inicial);
  const [guardados, setGuardados] = useState(() => aMapa(limitesIniciales));
  const [cambios, setCambios] = useState<Map<number, Limite>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<EstadoDeStock | "todos">("todos");
  const [busqueda, setBusqueda] = useState("");
  const [verTodos, setVerTodos] = useState(false);
  const [conDetalle, setConDetalle] = useState<Set<number>>(new Set());
  const [problemas, setProblemas] = useState<string[]>([]);
  const [cargando, startCarga] = useTransition();
  const [guardando, startGuardado] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);

  const limiteDe = (id: number) =>
    cambios.has(id) ? cambios.get(id) : guardados.get(id);

  function cargar(nuevaSede: string, desde?: string, conLimites = false) {
    startCarga(async () => {
      const [inv, lim] = await Promise.all([
        inventarioDeLaSemanaAction(businessId, { sede: nuevaSede, desde }),
        conLimites
          ? limitesDeStockAction(businessId, nuevaSede)
          : Promise.resolve(null),
      ]);
      if (!inv.ok) {
        setError(inv.message);
        setDatos(null);
        return;
      }
      setError(null);
      setDatos(inv.datos);
      if (lim) {
        if (lim.ok) setGuardados(aMapa(lim.datos));
        else toast.error(lim.message);
      }
    });
  }

  async function cambiarSede(nueva: string) {
    if (
      cambios.size &&
      !(await confirmar({
        titulo: "¿Descartar los cambios?",
        detalle: "Tienes mínimos y máximos sin guardar en esta sede.",
        accion: "Descartar",
        cancelar: "Seguir editando",
        peligro: true,
      }))
    )
      return;
    setSede(nueva);
    setCambios(new Map());
    setProblemas([]);
    cargar(nueva, undefined, true);
  }

  const semana = datos?.semana.desde;
  const irASemana = (desde: string) => cargar(sede, desde);

  const filas = useMemo(() => {
    if (!datos) return [];
    const q = busqueda.trim().toLowerCase();
    return datos.productos
      .map((p) => ({ p, ...evaluar(p, limiteDe(p.idproducto)) }))
      .filter(
        (f) =>
          (verTodos || q || conMovimiento(f.p, limiteDe(f.p.idproducto))) &&
          (filtro === "todos" || f.estado === filtro) &&
          (!q || coincideOpcion(f.p.producto, q) || f.p.codigo?.includes(q)),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos, busqueda, filtro, verTodos, cambios, guardados]);

  const cuantos = useMemo(() => {
    const c: Record<string, number> = {
      todos: 0,
      pedir: 0,
      "sin-limites": 0,
      sobra: 0,
      ok: 0,
    };
    for (const p of datos?.productos ?? []) {
      if (!verTodos && !conMovimiento(p, limiteDe(p.idproducto))) continue;
      c.todos!++;
      c[evaluar(p, limiteDe(p.idproducto)).estado]!++;
    }
    return c;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [datos, verTodos, cambios, guardados]);

  const ocultos = useMemo(
    () =>
      (datos?.productos ?? []).filter(
        (p) => !conMovimiento(p, limiteDe(p.idproducto)),
      ).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [datos, cambios, guardados],
  );

  function alternarDetalle(id: number) {
    setConDetalle((s) => {
      const copia = new Set(s);
      if (copia.has(id)) copia.delete(id);
      else copia.add(id);
      return copia;
    });
  }

  function editar(
    p: ProductoDeInventario,
    campo: "min" | "max",
    texto: string,
  ) {
    const escrito = numero(texto);
    if (Number.isNaN(escrito) || (escrito !== null && escrito < 0)) return;
    // Se escribe en kilos si el POS cuenta en gramos; se guarda en gramos.
    const n = aUnidadDelPos(escrito, unidadDeLimite(p.unidad).factor);
    const actual = limiteDe(p.idproducto) ?? { min: null, max: null };
    const nuevo = { ...actual, [campo]: n };
    setCambios((m) => {
      const copia = new Map(m);
      if (iguales(nuevo, guardados.get(p.idproducto)))
        copia.delete(p.idproducto);
      else copia.set(p.idproducto, nuevo);
      return copia;
    });
  }

  /** ABA-06 y ABA-07: si la sede pide el insumo y si se cuenta a mano. */
  function marcar(
    p: ProductoDeInventario,
    campo: "habilitado" | "contado",
    valor: boolean,
  ) {
    const actual = limiteDe(p.idproducto) ?? { min: null, max: null };
    const nuevo = { ...actual, [campo]: valor };
    setCambios((m) => {
      const copia = new Map(m);
      if (iguales(nuevo, guardados.get(p.idproducto)))
        copia.delete(p.idproducto);
      else copia.set(p.idproducto, nuevo);
      return copia;
    });
  }

  function proponerTodos() {
    if (!datos) return;
    const propuestos = new Map(cambios);
    let n = 0;
    for (const p of datos.productos) {
      const l = limiteDe(p.idproducto);
      if (l && (l.min !== null || l.max !== null)) continue;
      const prop = proponer(p.consumo_semanal);
      if (!prop) continue;
      propuestos.set(p.idproducto, prop);
      n++;
    }
    setCambios(propuestos);
    toast.success(
      n
        ? `Propuse mínimo y máximo para ${n} productos sin límites, con su consumo. Revísalos y guarda.`
        : "No hay productos sin límites con consumo para proponer.",
    );
  }

  function descargar() {
    if (!datos) return;
    const limites = new Map(
      datos.productos.map((p) => [
        p.idproducto,
        limiteDe(p.idproducto) ?? { min: null, max: null },
      ]),
    );
    const blob = new Blob([aCsv(datos.productos, limites)], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `minimos-y-maximos-${datos.sede.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importar(f: File) {
    if (!datos) return;
    const r = leerCsv(await f.text(), datos.productos);
    setProblemas(r.problemas);
    const nuevos = new Map(cambios);
    let n = 0;
    for (const fila of r.filas) {
      const l = { min: fila.min, max: fila.max };
      if (iguales(l, guardados.get(fila.idproducto)))
        nuevos.delete(fila.idproducto);
      else {
        nuevos.set(fila.idproducto, l);
        n++;
      }
    }
    setCambios(nuevos);
    if (n)
      toast.success(`Se cargaron ${n} cambios de la hoja. Revísalos y guarda.`);
    else if (!r.problemas.length)
      toast.success("La hoja no trae cambios frente a lo guardado.");
  }

  function guardar() {
    if (!datos || !cambios.size) return;
    const nombre = new Map(
      datos.productos.map((p) => [p.idproducto, p.producto]),
    );
    const filasAGuardar = [...cambios].map(([id, l]) => ({
      productRef: String(id),
      productName: nombre.get(id) ?? null,
      min: l.min,
      max: l.max,
      enabled: l.habilitado ?? true,
      counted: l.contado ?? false,
    }));
    startGuardado(async () => {
      const r = await guardarLimitesAction(businessId, sede, filasAGuardar);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      setGuardados((g) => {
        const copia = new Map(g);
        for (const [id, l] of cambios) {
          if (vacio(l)) copia.delete(id);
          else copia.set(id, l);
        }
        return copia;
      });
      setCambios(new Map());
      toast.success(
        `Guardados ${r.datos.guardados} productos${r.datos.quitados ? `, quitados ${r.datos.quitados}` : ""}.`,
      );
    });
  }

  const viejos =
    datos?.datos_hasta &&
    (new Date(`${hoyIso()}T00:00:00Z`).getTime() -
      new Date(`${datos.datos_hasta}T00:00:00Z`).getTime()) /
      DIA >
      14;

  return (
    <div className="space-y-4 pb-20">
      <div className="flex flex-wrap items-end gap-3">
        <label className="space-y-1">
          <span className="text-xs font-medium text-muted-foreground">
            Sede
          </span>
          <SelectConBusqueda
            aria-label="Sede"
            value={sede}
            opciones={sedes.map((s) => ({ value: String(s.idalmacen), label: s.sede }))}
            onChange={cambiarSede}
            className="min-w-56"
          />
        </label>

        {datos && (
          <div className="space-y-1">
            <span className="text-xs font-medium text-muted-foreground">
              Semana de pedido (domingo a domingo)
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label="Semana anterior"
                disabled={cargando}
                onClick={() => irASemana(masDias(semana!, -7))}
              >
                <ChevronLeft aria-hidden />
              </Button>
              <SelectNative
                aria-label="Semana"
                value={semana}
                onChange={(e) => irASemana(e.target.value)}
                className="min-w-64"
              >
                {[...new Set([semana!, ...datos.semanas_con_datos])]
                  .sort()
                  .reverse()
                  .map((d) => (
                    <option key={d} value={d}>
                      Dom {fecha(d, false)} → dom {fecha(masDias(d, 7))}
                      {datos.semanas_con_datos.includes(d)
                        ? ""
                        : " (sin movimientos)"}
                    </option>
                  ))}
              </SelectNative>
              <Button
                variant="outline"
                size="icon"
                aria-label="Semana siguiente"
                disabled={cargando}
                onClick={() => irASemana(masDias(semana!, 7))}
              >
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        )}
        {cargando && <Spinner className="mb-2" />}
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {datos && (
        <>
          <div
            role="note"
            className={cn(
              "flex gap-2 rounded-lg border p-3 text-sm",
              viejos
                ? "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
                : "bg-muted/40",
            )}
          >
            {viejos && (
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            )}
            <div>
              <p className="font-medium">
                Los datos del POS llegan hasta el {fecha(datos.datos_hasta)}
                {viejos
                  ? ` — hoy es ${fecha(hoyIso())}. El POS conectado es una copia: no está en vivo.`
                  : "."}
              </p>
              <p className="mt-0.5 text-xs opacity-80">
                «Se gasta por semana» es lo que la sede vendió según el Kardex
                (salidas por consumo), promedio de las últimas{" "}
                {datos.semanas_de_consumo} semanas. Es la misma base del pedido
                sugerido en Abastecimiento; los traslados de la planta no
                cuentan.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {MIN_MAX_KARDEX && FILTROS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filtro === f.id}
                onClick={() => setFiltro(f.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  filtro === f.id
                    ? "border-foreground bg-foreground text-background"
                    : "hover:bg-muted",
                )}
              >
                {f.titulo}{" "}
                <span className="tabular-nums opacity-70">
                  {cuantos[f.id] ?? 0}
                </span>
              </button>
            ))}
            <Input
              type="search"
              aria-label="Buscar producto"
              placeholder="Buscar producto o código…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="ml-auto h-8 w-56"
            />
          </div>

          {MIN_MAX_KARDEX && (
          <div className="flex flex-wrap gap-2">
            {puedeEditar && (
              <Button variant="outline" size="sm" onClick={proponerTodos}>
                <Sparkles aria-hidden /> Proponer mín/máx con el consumo
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={descargar}>
              <Download aria-hidden /> Descargar hoja (Excel)
            </Button>
            {puedeEditar && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => archivo.current?.click()}
              >
                <Upload aria-hidden /> Importar mín/máx
              </Button>
            )}
            <input
              ref={archivo}
              type="file"
              accept=".csv,text/csv"
              aria-label="Archivo de mínimos y máximos"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) void importar(f);
              }}
            />
          </div>
          )}

          {problemas.length > 0 && (
            <Alert
              variant="warning"
              title={`${problemas.length} filas de la hoja no se cargaron`}
            >
              <ul className="mt-1 list-disc pl-4 text-xs">
                {problemas.slice(0, 10).map((p) => (
                  <li key={p}>{p}</li>
                ))}
                {problemas.length > 10 && (
                  <li>y {problemas.length - 10} más.</li>
                )}
              </ul>
            </Alert>
          )}

          {MIN_MAX_KARDEX ? (
          <p className="text-xs text-muted-foreground">
            <b className="font-medium text-foreground">Pedir</b>: hay menos del
            mínimo. <b className="font-medium text-foreground">Bien</b>: está
            entre el mínimo y el máximo.{" "}
            <b className="font-medium text-foreground">Sobra</b>: pasa del
            máximo. <b className="font-medium text-foreground">Falta definir</b>
            : todavía no tiene mínimo ni máximo.
          </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Lo que pide cada sede sale de lo que se gastó menos lo que hay, sin mínimo ni máximo. Aquí marcas si la
              sede pide el producto y si se cuenta a mano. Los mínimos y máximos de los insumos manuales están en el{" "}
              <b className="font-medium text-foreground">Maestro de insumos</b>, por categoría de sede.
            </p>
          )}

          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Producto</th>
                  <th className="px-3 py-2 text-right font-medium">
                    En el POS
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    En el kardex
                  </th>
                  <th className="px-3 py-2 text-right font-medium">
                    Se gasta por semana
                  </th>
                  {MIN_MAX_KARDEX && <th className="px-3 py-2 font-medium">Mínimo</th>}
                  {MIN_MAX_KARDEX && <th className="px-3 py-2 font-medium">Máximo</th>}
                  <th className="px-3 py-2 font-medium">{MIN_MAX_KARDEX ? "Qué hacer" : "En el pedido"}</th>
                </tr>
              </thead>
              <tbody>
                {filas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={MIN_MAX_KARDEX ? 7 : 5}
                      className="px-3 py-8 text-center text-muted-foreground"
                    >
                      No hay productos con ese filtro.
                    </td>
                  </tr>
                ) : (
                  filas.map(({ p, estado, pedir }) => {
                    const l = limiteDe(p.idproducto);
                    const sinGuardar = cambios.has(p.idproducto);
                    const u = p.unidad;
                    const hayMovimientos =
                      p.entradas > 0 || p.salidas > 0 || p.recibido_planta > 0;
                    const abierto = conDetalle.has(p.idproducto);
                    return (
                      <Fragment key={p.idproducto}>
                        <tr
                          className={cn(
                            "border-t",
                            sinGuardar && "bg-sky-50/60 dark:bg-sky-950/30",
                          )}
                        >
                          <td className="px-3 py-2">
                            <div className="font-medium">{p.producto}</div>
                            <div className="text-xs text-muted-foreground">
                              {p.codigo ?? p.idproducto} · {unidadCorta(u)}
                              {hayMovimientos && (
                                <button
                                  type="button"
                                  aria-expanded={abierto}
                                  onClick={() => alternarDetalle(p.idproducto)}
                                  className="ml-2 inline-flex items-center gap-0.5 underline underline-offset-2 hover:text-foreground"
                                >
                                  movimientos
                                  <ChevronDown
                                    className={cn(
                                      "size-3 transition-transform",
                                      abierto && "rotate-180",
                                    )}
                                    aria-hidden
                                  />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                            {p.existencia_pos === null
                              ? "—"
                              : cantidad(p.existencia_pos, u)}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                            {p.kardex_saldo === null ? (
                              <span className="text-muted-foreground">
                                sin kardex
                              </span>
                            ) : (
                              <>
                                {cantidad(p.kardex_saldo, u)}
                                <div className="text-[11px] text-muted-foreground">
                                  al {fecha(p.kardex_fecha, false)}
                                </div>
                              </>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                            {p.consumo_semanal === null
                              ? "—"
                              : cantidad(p.consumo_semanal, u)}
                          </td>
                          {MIN_MAX_KARDEX && (
                          <td className="px-3 py-2">
                            <LimiteInput
                              etiqueta={`Mínimo de ${p.producto}`}
                              unidad={unidadDeLimite(u).etiqueta}
                              valor={aUnidadDeLimite(l?.min ?? null, unidadDeLimite(u).factor)}
                              onCambio={(t) => editar(p, "min", t)}
                            />
                          </td>
                          )}
                          {MIN_MAX_KARDEX && (
                          <td className="px-3 py-2">
                            <LimiteInput
                              etiqueta={`Máximo de ${p.producto}`}
                              unidad={unidadDeLimite(u).etiqueta}
                              valor={aUnidadDeLimite(l?.max ?? null, unidadDeLimite(u).factor)}
                              onCambio={(t) => editar(p, "max", t)}
                            />
                          </td>
                          )}
                          <td className="px-3 py-2">
                            {MIN_MAX_KARDEX && (
                            <span
                              className={cn(
                                "inline-block rounded-md px-1.5 py-0.5 text-xs font-medium",
                                ESTADO[estado].clase,
                              )}
                            >
                              {ESTADO[estado].texto}
                            </span>
                            )}
                            {MIN_MAX_KARDEX && estado === "pedir" && (
                              <div className="mt-0.5 text-xs font-semibold tabular-nums">
                                {cantidad(pedir, u)}
                              </div>
                            )}
                            <label className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={l?.habilitado !== false}
                                onChange={(e) =>
                                  marcar(p, "habilitado", e.target.checked)
                                }
                              />
                              La sede lo pide
                            </label>
                            <label className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <input
                                type="checkbox"
                                checked={l?.contado === true}
                                onChange={(e) =>
                                  marcar(p, "contado", e.target.checked)
                                }
                              />
                              Se cuenta a mano
                            </label>
                          </td>
                        </tr>
                        {abierto && (
                          <tr className="bg-muted/30 text-xs text-muted-foreground">
                            <td colSpan={MIN_MAX_KARDEX ? 7 : 5} className="px-3 py-2">
                              En esta semana: entró{" "}
                              <b className="font-medium text-foreground">
                                {cantidad(p.entradas, u)}
                              </b>
                              , salió{" "}
                              <b className="font-medium text-foreground">
                                {cantidad(p.salidas, u)}
                              </b>{" "}
                              y llegó de la planta{" "}
                              <b className="font-medium text-foreground">
                                {cantidad(p.recibido_planta, u)}
                              </b>
                              .
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {(ocultos > 0 || verTodos) && (
            <button
              type="button"
              onClick={() => setVerTodos((v) => !v)}
              className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              {verTodos
                ? "Ocultar los productos sin movimiento"
                : `Mostrar también los ${ocultos} productos sin movimiento (en cero y sin consumo)`}
            </button>
          )}
        </>
      )}

      {puedeEditar && cambios.size > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-20 mx-auto flex w-fit items-center gap-3 rounded-full border bg-background px-4 py-2 shadow-lg">
          <span className="text-sm">
            {cambios.size} {cambios.size === 1 ? "cambio" : "cambios"} sin
            guardar
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCambios(new Map())}
            disabled={guardando}
          >
            Descartar
          </Button>
          <Button size="sm" onClick={guardar} disabled={guardando}>
            {guardando ? "Guardando…" : MIN_MAX_KARDEX ? "Guardar mínimos y máximos" : "Guardar cambios"}
          </Button>
        </div>
      )}
    </div>
  );
}

/**
 * Un numero editable: muestra lo que hay y avisa al salir del campo o con
 * Enter. Va en la unidad que se escribe -kilos si el POS cuenta en gramos,
 * ver unidadDeLimite- y la dice al lado.
 */
function LimiteInput({
  etiqueta,
  unidad,
  valor,
  onCambio,
}: {
  etiqueta: string;
  unidad: string;
  valor: number | null;
  onCambio: (texto: string) => void;
}) {
  const [texto, setTexto] = useState(
    valor === null ? "" : String(valor).replace(".", ","),
  );
  // Si el valor guardado cambia desde afuera (proponer, importar, descartar),
  // el campo lo sigue: se ajusta al renderizar, no en un efecto.
  const [previo, setPrevio] = useState(valor);
  if (valor !== previo) {
    setPrevio(valor);
    setTexto(valor === null ? "" : String(valor).replace(".", ","));
  }
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <input
        aria-label={etiqueta}
        inputMode="decimal"
        value={texto}
        placeholder="—"
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => onCambio(texto)}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        }}
        className="h-8 w-20 rounded-md border border-border bg-background px-2 text-right text-sm tabular-nums"
      />
      <span className="text-xs text-muted-foreground">{unidad}</span>
    </span>
  );
}
