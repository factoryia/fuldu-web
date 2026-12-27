"use client";

import { useMemo, useState, useTransition } from "react";

import {
  guardarCategoriaDeSedeAction,
  guardarInsumoDelMaestroAction,
} from "@/lib/actions/abastecimiento";
import { CalendarioDeFrecuencia } from "@/components/abastecimiento/calendario-de-frecuencia";
import { ConversionesPendientes } from "@/components/abastecimiento/conversiones-pendientes";
import { SeccionesConPestanas } from "@/components/abastecimiento/secciones-con-pestanas";
import { conversionDeRecepcion, llegaDelProveedor } from "@/lib/conversion-de-recepcion";
import { soloCantidad, soloEntero } from "@/lib/pedido-de-abastecimiento";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type {
  CategoriaDeSede,
  InsumoDelMaestro,
  InsumoDelMaestroConEntrega,
  ModalidadDelInsumo,
} from "@/types";

const MODALIDADES: { id: ModalidadDelInsumo; titulo: string }[] = [
  { id: "KARDEX", titulo: "Kardex" },
  { id: "MANUAL", titulo: "Manual" },
  { id: "FRECUENCIA", titulo: "Frecuencia" },
];

const CATEGORIAS: CategoriaDeSede[] = ["AAA", "AA", "A"];

/** Igual que el servidor: sin tildes, minusculas, solo letras y numeros. */
export function normalizar(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** La categoria de una sede del POS como la resuelve el servidor: exacta, o el nombre mas largo contenido. */
export function categoriaDe(
  categorias: { nombre: string; categoria: CategoriaDeSede }[],
  sede: string,
): { categoria: CategoriaDeSede; por: string } | null {
  const pos = normalizar(sede);
  let mejor: { categoria: CategoriaDeSede; por: string; largo: number } | null = null;
  for (const c of categorias) {
    const k = normalizar(c.nombre);
    if (!k) continue;
    if (k === pos) return { categoria: c.categoria, por: c.nombre };
    if (` ${pos} `.includes(` ${k} `) && (!mejor || k.length > mejor.largo)) {
      mejor = { categoria: c.categoria, por: c.nombre, largo: k.length };
    }
  }
  return mejor ? { categoria: mejor.categoria, por: mejor.por } : null;
}

const fecha = (iso: string | null) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

/**
 * El maestro de abastecimiento de Al Carbon (spec v1.0 del 9 nov 2026):
 * la categoria de cada sede y, por insumo, su forma de pedido, su origen, sus
 * minimos y maximos por categoria y su frecuencia. Lo que se cambia aqui vale
 * en el siguiente calculo del pedido, sin desplegar nada (C-03).
 */
export function MaestroDeInsumos({
  businessId,
  insumos: iniciales,
  categorias: categoriasIniciales,
  sedesDelPos,
  puedeEditar,
  pestana,
  faltaConversion = false,
}: {
  businessId: string;
  insumos: InsumoDelMaestroConEntrega[];
  categorias: { nombre: string; categoria: CategoriaDeSede }[];
  sedesDelPos: string[];
  puedeEditar: boolean;
  /** La pestana con la que abre: insumos, sedes o calendario. */
  pestana?: string;
  /** Abre con los de proveedor directo que no tienen conversion (la guia de «Recibir proveedor»). */
  faltaConversion?: boolean;
}) {
  const [categorias, setCategorias] = useState(categoriasIniciales);
  const [insumos, setInsumos] = useState(iniciales);
  const [busqueda, setBusqueda] = useState("");
  const [modalidad, setModalidad] = useState<ModalidadDelInsumo | "">("");
  const [origen, setOrigen] = useState<"" | "PLANTA" | "PROVEEDOR">("");
  const [soloConNota, setSoloConNota] = useState(false);
  const [sinConversion, setSinConversion] = useState(faltaConversion);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  const filas = useMemo(() => {
    const q = normalizar(busqueda);
    return insumos.filter(
      ({ insumo: i }) =>
        (!modalidad || i.modalidad === modalidad) &&
        (!origen || i.origen === origen) &&
        (!soloConNota || !!i.nota) &&
        (!sinConversion || (llegaDelProveedor(i) && conversionDeRecepcion(i) === null)) &&
        (!q || q.split(" ").every((w) => normalizar(`${i.nombre} ${i.seccion ?? ""}`).includes(w))),
    );
  }, [insumos, busqueda, modalidad, origen, soloConNota, sinConversion]);

  const cuantos = useMemo(() => {
    const c = { KARDEX: 0, MANUAL: 0, FRECUENCIA: 0, nota: 0, sinConversion: 0 };
    for (const { insumo: i } of insumos) {
      c[i.modalidad]++;
      if (i.nota) c.nota++;
      if (llegaDelProveedor(i) && conversionDeRecepcion(i) === null) c.sinConversion++;
    }
    return c;
  }, [insumos]);

  function reemplazar(i: InsumoDelMaestro) {
    setInsumos((todos) => todos.map((x) => (x.insumo.id === i.id ? { ...x, insumo: i } : x)));
  }

  function guardarCategoria(nombre: string, categoria: string) {
    setError(null);
    start(async () => {
      const r = await guardarCategoriaDeSedeAction(businessId, nombre, categoria || null);
      if (r.ok) setCategorias(r.datos);
      else setError(r.message);
    });
  }

  return (
    <div className="space-y-8">
      {error && <Alert variant="error">{error}</Alert>}

      <SeccionesConPestanas
        inicial={pestana}
        secciones={[
          {
            id: "insumos",
            label: "Insumos",
            contenido: (
              <section className="space-y-3">
                <div>
                  <h2 className="text-sm font-medium">Insumos ({insumos.length})</h2>
                  <p className="text-sm text-muted-foreground">
                    Kardex: el sugerido sale del POS. Manual: la sede escribe lo que tiene y se pide hasta el máximo si llegó al
                    mínimo. Frecuencia: entra solo la semana que le toca la entrega (cada cuántos días, desde la última
                    entrega, en el lunes de esa semana).
                  </p>
                </div>

                {puedeEditar && (
                  <NuevoInsumo
                    businessId={businessId}
                    orden={insumos.reduce((m, x) => Math.max(m, x.insumo.orden), 0) + 1}
                    alCrear={(i) => {
                      setInsumos((todos) => [{ insumo: i, referencia: `m:${i.id}`, siguienteEntrega: null }, ...todos]);
                      setBusqueda(i.nombre);
                    }}
                  />
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    type="search"
                    placeholder="Buscar insumo"
                    aria-label="Buscar insumo"
                    className="w-64"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                  <SelectNative
                    aria-label="Forma del pedido"
                    className="w-44"
                    value={modalidad}
                    onChange={(e) => setModalidad(e.target.value as ModalidadDelInsumo | "")}
                  >
                    <option value="">Todas las formas</option>
                    {MODALIDADES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.titulo} ({cuantos[m.id]})
                      </option>
                    ))}
                  </SelectNative>
                  <SelectNative
                    aria-label="Origen"
                    className="w-48"
                    value={origen}
                    onChange={(e) => setOrigen(e.target.value as "" | "PLANTA" | "PROVEEDOR")}
                  >
                    <option value="">Planta y proveedor</option>
                    <option value="PLANTA">Planta / bodega</option>
                    <option value="PROVEEDOR">Proveedor directo</option>
                  </SelectNative>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input type="checkbox" checked={soloConNota} onChange={(e) => setSoloConNota(e.target.checked)} />
                    Solo los que hay que confirmar ({cuantos.nota})
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={sinConversion}
                      onChange={(e) => setSinConversion(e.target.checked)}
                    />
                    De proveedor, sin decir cuánto trae ({cuantos.sinConversion})
                  </label>
                </div>

                {sinConversion ? (
                  <ConversionesPendientes
                    businessId={businessId}
                    insumos={filas.map((f) => f.insumo)}
                    puedeEditar={puedeEditar}
                    alGuardar={reemplazar}
                  />
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-border bg-card">
                    <table className="w-full min-w-[1100px] text-sm">
                      <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                        <tr>
                          <th className="px-3 py-2 font-medium">Insumo</th>
                          <th className="px-2 py-2 font-medium">Forma</th>
                          <th className="px-2 py-2 font-medium">Origen</th>
                          <th className="px-2 py-2 text-center font-medium" colSpan={2}>
                            AAA máx / mín
                          </th>
                          <th className="px-2 py-2 text-center font-medium" colSpan={2}>
                            AA máx / mín
                          </th>
                          <th className="px-2 py-2 text-center font-medium" colSpan={2}>
                            A máx / mín
                          </th>
                          <th className="px-2 py-2 font-medium">Frecuencia</th>
                          <th className="px-2 py-2 font-medium">Bodega</th>
                          <th className="px-2 py-2" />
                        </tr>
                      </thead>
                      <tbody>
                        {filas.map((f) => (
                          <FilaDelMaestro
                            key={f.insumo.id}
                            businessId={businessId}
                            fila={f}
                            puedeEditar={puedeEditar}
                            alGuardar={reemplazar}
                          />
                        ))}
                      </tbody>
                    </table>
                    {filas.length === 0 && (
                      <p className="px-4 py-8 text-center text-sm text-muted-foreground">Ningún insumo con ese filtro.</p>
                    )}
                  </div>
                )}
              </section>
            ),
          },
          {
            id: "sedes",
            label: "Categoría de las sedes",
            contenido: (
              <section className="space-y-3">
                <div>
                  <h2 className="text-sm font-medium">Categoría de cada sede</h2>
                  <p className="text-sm text-muted-foreground">
                    Con la categoría (AAA, AA o A) salen el mínimo y el máximo de los insumos manuales. Criterio del Excel:
                    AAA = 100 % de la base, AA = 75 %, A = 50 %.
                  </p>
                </div>
                <div className="overflow-hidden rounded-xl border border-border bg-card">
                  <ul className="divide-y divide-border">
                    {sedesDelPos.map((sede) => {
                      const r = categoriaDe(categorias, sede);
                      return (
                        <li key={sede} className="flex flex-wrap items-center gap-3 px-4 py-2.5 text-sm">
                          <span className="min-w-0 flex-1 truncate font-medium">{sede}</span>
                          <span className="text-xs text-muted-foreground">
                            {r ? (normalizar(r.por) === normalizar(sede) ? "asignada aquí" : `por «${r.por}» del Excel`) : "sin categoría"}
                          </span>
                          <SelectNative
                            aria-label={`Categoría de ${sede}`}
                            className="w-28"
                            value={r?.categoria ?? ""}
                            disabled={!puedeEditar}
                            onChange={(e) => guardarCategoria(sede, e.target.value)}
                          >
                            <option value="">—</option>
                            {CATEGORIAS.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </SelectNative>
                        </li>
                      );
                    })}
                  </ul>
                </div>
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer underline underline-offset-4">
                    Categorías cargadas del Excel ({categoriasIniciales.length})
                  </summary>
                  <p className="mt-2">
                    {categorias.map((c) => `${c.nombre}: ${c.categoria}`).join(" · ")}
                  </p>
                </details>
              </section>
            ),
          },
          {
            id: "calendario",
            label: "Calendario",
            contenido: (
              <CalendarioDeFrecuencia insumos={insumos.map((x) => x.insumo)} />
            ),
          },
        ]}
      />
    </div>
  );
}

/**
 * Agregar un insumo al maestro (QA Al Carbon, 10 nov 2026: no habia como). Se
 * crea con lo basico; los minimos, maximos y la frecuencia se llenan en su fila.
 */
function NuevoInsumo({
  businessId,
  orden,
  alCrear,
}: {
  businessId: string;
  orden: number;
  alCrear: (i: InsumoDelMaestro) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [unidad, setUnidad] = useState("");
  const [seccion, setSeccion] = useState("");
  const [modalidad, setModalidad] = useState<ModalidadDelInsumo>("MANUAL");
  const [origen, setOrigen] = useState<"PLANTA" | "PROVEEDOR">("PLANTA");
  const [error, setError] = useState<string | null>(null);
  const [creando, start] = useTransition();

  if (!abierto) {
    return (
      <Button size="sm" variant="outline" onClick={() => setAbierto(true)}>
        Agregar insumo
      </Button>
    );
  }

  function crear() {
    if (!nombre.trim()) {
      setError("Escribe el nombre del insumo.");
      return;
    }
    setError(null);
    start(async () => {
      const r = await guardarInsumoDelMaestroAction(businessId, {
        nombre: nombre.trim(),
        seccion: seccion.trim() || null,
        origen,
        modalidad,
        unidad: unidad.trim() || null,
        unidadBodega: null,
        factor: null,
        maxAaa: null,
        minAaa: null,
        maxAa: null,
        minAa: null,
        maxA: null,
        minA: null,
        cantidadPorEntrega: null,
        frecuenciaDias: null,
        fechaBase: null,
        posRef: null,
        nota: null,
        habilitado: true,
        orden,
      });
      if (!r.ok) {
        setError(r.message);
        return;
      }
      alCrear(r.datos);
      setNombre("");
      setUnidad("");
      setSeccion("");
      setAbierto(false);
    });
  }

  return (
    <div className="space-y-2 rounded-xl border border-border bg-card p-3">
      <p className="text-sm font-medium">Insumo nuevo</p>
      <div className="flex flex-wrap items-end gap-2">
        <Input
          aria-label="Nombre del insumo nuevo"
          placeholder="Nombre (ej. Aceite galón x 5 litros)"
          className="w-72"
          value={nombre}
          maxLength={255}
          onChange={(e) => setNombre(e.target.value)}
        />
        <Input
          aria-label="Unidad del insumo nuevo"
          placeholder="Unidad (kilo, und…)"
          className="w-36"
          value={unidad}
          maxLength={80}
          onChange={(e) => setUnidad(e.target.value)}
        />
        <Input
          aria-label="Sección del insumo nuevo"
          placeholder="Sección (opcional)"
          className="w-40"
          value={seccion}
          maxLength={80}
          onChange={(e) => setSeccion(e.target.value)}
        />
        <SelectNative
          aria-label="Forma del insumo nuevo"
          className="w-36"
          value={modalidad}
          onChange={(e) => setModalidad(e.target.value as ModalidadDelInsumo)}
        >
          {MODALIDADES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.titulo}
            </option>
          ))}
        </SelectNative>
        <SelectNative
          aria-label="Origen del insumo nuevo"
          className="w-36"
          value={origen}
          onChange={(e) => setOrigen(e.target.value as "PLANTA" | "PROVEEDOR")}
        >
          <option value="PLANTA">Planta</option>
          <option value="PROVEEDOR">Proveedor</option>
        </SelectNative>
        <Button size="sm" onClick={crear} loading={creando}>
          Crear
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setAbierto(false)} disabled={creando}>
          Cancelar
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Después de crearlo, llena en su fila los mínimos y máximos por categoría (o la frecuencia) y pulsa Guardar.
      </p>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

type Edicion = Record<
  | "maxAaa"
  | "minAaa"
  | "maxAa"
  | "minAa"
  | "maxA"
  | "minA"
  | "frecuenciaDias"
  | "cantidadPorEntrega"
  | "factor",
  string
> & {
  modalidad: ModalidadDelInsumo;
  origen: "PLANTA" | "PROVEEDOR";
  fechaBase: string;
  unidadBodega: string;
};

const LIMITES = ["maxAaa", "minAaa", "maxAa", "minAa", "maxA", "minA"] as const;

function aEdicion(i: InsumoDelMaestro): Edicion {
  const t = (n: number | null) => (n === null || n === undefined ? "" : String(n));
  return {
    modalidad: i.modalidad,
    origen: i.origen,
    maxAaa: t(i.maxAaa),
    minAaa: t(i.minAaa),
    maxAa: t(i.maxAa),
    minAa: t(i.minAa),
    maxA: t(i.maxA),
    minA: t(i.minA),
    frecuenciaDias: t(i.frecuenciaDias),
    cantidadPorEntrega: t(i.cantidadPorEntrega),
    factor: t(i.factor),
    fechaBase: i.fechaBase ?? "",
    unidadBodega: i.unidadBodega ?? "",
  };
}

const numero = (s: string): number | null => {
  const t = s.trim().replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};

function FilaDelMaestro({
  businessId,
  fila,
  puedeEditar,
  alGuardar,
}: {
  businessId: string;
  fila: InsumoDelMaestroConEntrega;
  puedeEditar: boolean;
  alGuardar: (i: InsumoDelMaestro) => void;
}) {
  const i = fila.insumo;
  const [e, setE] = useState<Edicion>(() => aEdicion(i));
  const [error, setError] = useState<string | null>(null);
  const [guardando, start] = useTransition();
  const cambiado = JSON.stringify(e) !== JSON.stringify(aEdicion(i));

  function guardar() {
    const nums = Object.fromEntries(
      (["maxAaa", "minAaa", "maxAa", "minAa", "maxA", "minA", "frecuenciaDias", "cantidadPorEntrega", "factor"] as const).map(
        (k) => [k, numero(e[k])],
      ),
    ) as Record<string, number | null>;
    if (Object.values(nums).some((n) => n !== null && (Number.isNaN(n) || n < 0))) {
      setError("Revisa los números: van sin letras y sin negativos.");
      return;
    }
    setError(null);
    start(async () => {
      const r = await guardarInsumoDelMaestroAction(businessId, {
        ...i,
        modalidad: e.modalidad,
        origen: e.origen,
        maxAaa: nums.maxAaa ?? null,
        minAaa: nums.minAaa ?? null,
        maxAa: nums.maxAa ?? null,
        minAa: nums.minAa ?? null,
        maxA: nums.maxA ?? null,
        minA: nums.minA ?? null,
        frecuenciaDias: nums.frecuenciaDias === null ? null : Math.round(nums.frecuenciaDias ?? 0),
        cantidadPorEntrega: nums.cantidadPorEntrega ?? null,
        factor: nums.factor ?? null,
        fechaBase: e.fechaBase || null,
        unidadBodega: e.unidadBodega.trim() || null,
      });
      if (r.ok) alGuardar(r.datos);
      else setError(r.message);
    });
  }

  const celda = "h-8 w-16 rounded-md border border-border bg-background px-1.5 text-right text-xs tabular-nums disabled:opacity-60";
  const manual = e.modalidad === "MANUAL";
  const frecuencia = e.modalidad === "FRECUENCIA";

  return (
    <tr className={cn("border-t align-top", cambiado && "bg-[var(--warning,#b45309)]/5")}>
      <td className="max-w-[18rem] px-3 py-2">
        <span className="block truncate font-medium" title={i.nombre}>
          {i.nombre}
        </span>
        <span className="block text-xs text-muted-foreground">
          {[i.seccion, i.unidad].filter(Boolean).join(" · ")}
        </span>
        {i.nota && (
          <span className="mt-0.5 block text-xs text-[var(--warning,#b45309)]" title={i.nota}>
            Por confirmar: {i.nota}
          </span>
        )}
        {error && <span className="mt-0.5 block text-xs text-destructive">{error}</span>}
      </td>
      <td className="px-2 py-2">
        <SelectNative
          aria-label={`Forma de ${i.nombre}`}
          className="h-8 w-32 text-xs"
          value={e.modalidad}
          disabled={!puedeEditar}
          onChange={(ev) => setE({ ...e, modalidad: ev.target.value as ModalidadDelInsumo })}
        >
          {MODALIDADES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.titulo}
            </option>
          ))}
        </SelectNative>
      </td>
      <td className="px-2 py-2">
        <SelectNative
          aria-label={`Origen de ${i.nombre}`}
          className="h-8 w-32 text-xs"
          value={e.origen}
          disabled={!puedeEditar}
          onChange={(ev) => setE({ ...e, origen: ev.target.value as "PLANTA" | "PROVEEDOR" })}
        >
          <option value="PLANTA">Planta</option>
          <option value="PROVEEDOR">Proveedor</option>
        </SelectNative>
      </td>
      {LIMITES.map((k) => (
        <td key={k} className="px-1 py-2">
          <input
            aria-label={`${k} de ${i.nombre}`}
            inputMode="decimal"
            className={cn(celda, !manual && "opacity-50")}
            value={e[k]}
            disabled={!puedeEditar}
            onChange={(ev) => setE({ ...e, [k]: soloCantidad(ev.target.value) })}
          />
        </td>
      ))}
      <td className="px-2 py-2">
        {frecuencia ? (
          <div className="flex flex-col gap-1 text-xs">
            <label className="flex items-center gap-1">
              cada
              <input
                aria-label={`Frecuencia en días de ${i.nombre}`}
                inputMode="numeric"
                className={celda}
                value={e.frecuenciaDias}
                disabled={!puedeEditar}
                onChange={(ev) => setE({ ...e, frecuenciaDias: soloEntero(ev.target.value) })}
              />
              días
            </label>
            <label className="flex items-center gap-1">
              desde
              <input
                type="date"
                aria-label={`Última entrega de ${i.nombre}`}
                className="h-8 rounded-md border border-border bg-background px-1.5 text-xs"
                value={e.fechaBase}
                disabled={!puedeEditar}
                onChange={(ev) => setE({ ...e, fechaBase: ev.target.value })}
              />
            </label>
            <label className="flex items-center gap-1">
              manda
              <input
                aria-label={`Cantidad por entrega de ${i.nombre}`}
                inputMode="decimal"
                className={celda}
                value={e.cantidadPorEntrega}
                disabled={!puedeEditar}
                onChange={(ev) => setE({ ...e, cantidadPorEntrega: soloCantidad(ev.target.value) })}
              />
            </label>
            <span className="text-muted-foreground">Siguiente: {fecha(fila.siguienteEntrega)}</span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
      <td className="px-2 py-2">
        <div className="flex flex-col gap-1 text-xs">
          <input
            aria-label={`Presentación de bodega de ${i.nombre}`}
            placeholder="paquete"
            className="h-8 w-24 rounded-md border border-border bg-background px-1.5 text-xs"
            value={e.unidadBodega}
            disabled={!puedeEditar}
            onChange={(ev) => setE({ ...e, unidadBodega: ev.target.value })}
          />
          <label className="flex items-center gap-1" title="Cuántas unidades de inventario trae una de bodega (10 paquetes x 20 porciones = 200)">
            ×
            <input
              aria-label={`Factor de ${i.nombre}`}
              inputMode="decimal"
              placeholder="20"
              className={celda}
              value={e.factor}
              disabled={!puedeEditar}
              onChange={(ev) => setE({ ...e, factor: soloCantidad(ev.target.value) })}
            />
          </label>
          {i.unidadCompra && (
            <span className="text-muted-foreground" title="Del consolidador en Excel">
              se compra en {i.unidadCompra}
              {i.compraEnBodega === false ? " (por unidad)" : ""}
            </span>
          )}
        </div>
      </td>
      <td className="px-2 py-2">
        {puedeEditar && cambiado && (
          <Button size="sm" onClick={guardar} loading={guardando}>
            Guardar
          </Button>
        )}
      </td>
    </tr>
  );
}
