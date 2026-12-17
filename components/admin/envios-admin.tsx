"use client";

import { useMemo, useState, useTransition } from "react";
import { ChevronDown, CopyPlus, MapPinPlus, Plus, Trash2, Truck } from "lucide-react";

import { guardarTarifasAction } from "@/lib/actions/envios";
import {
  DESCRIPCION_ENVIOS,
  MAXIMO_DEL_CRITERIO,
  MAXIMO_DEL_TIEMPO,
  MAXIMO_DE_LA_ZONA,
  OPERADORES,
  conCondiciones,
  filaVacia,
  filasDe,
  leerLista,
  validar,
  type FilaDeTarifa,
} from "@/lib/envios";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { ShippingRate, ShippingWeightOperator } from "@/types";

type CampoDeTexto =
  | "municipio"
  | "departamento"
  | "operador"
  | "peso"
  | "valor"
  | "gratisDesde"
  | "zona"
  | "criterio"
  | "recargo"
  | "entrega";

type CampoDeMarca = "datafono" | "qr" | "activa";

/** La regla que se agrega debajo de otra del mismo municipio: la que la completa. */
function complemento(f: FilaDeTarifa): Pick<FilaDeTarifa, "operador" | "peso"> {
  const opuesto: Record<ShippingWeightOperator, ShippingWeightOperator> = {
    ANY: "GE",
    LT: "GE",
    LE: "GT",
    GT: "LE",
    GE: "LT",
  };
  return { operador: opuesto[f.operador], peso: f.operador === "ANY" ? "" : f.peso };
}

/** Lo de la V233 de una fila, en una linea: "Zona: Perimetro urbano · Entrega: el mismo dia · Datafono y QR". */
function resumenDeCondiciones(f: FilaDeTarifa): string {
  const partes: string[] = [];
  if (f.zona?.trim()) partes.push(`Zona: ${f.zona.trim()}`);
  if (f.recargo?.trim()) partes.push(`Adicional: $${f.recargo.trim()}`);
  if (f.entrega?.trim()) partes.push(`Entrega: ${f.entrega.trim()}`);
  const pagos = [f.datafono ? "datafono" : null, f.qr ? "QR" : null].filter(Boolean);
  if (pagos.length > 0) partes.push(`Contra entrega: ${pagos.join(" y ")}`);
  if (f.activa === false) partes.push("Inactiva");
  return partes.length > 0 ? partes.join(" · ") : "Sin zona, adicional, tiempo de entrega ni pago contra entrega";
}

/**
 * Tienda > Envios: municipio, departamento, condicion de peso y valor, y por
 * fila la zona, el adicional, el tiempo de entrega, los pagos contra entrega y
 * si esta activa (V233).
 *
 * Un municipio puede tener una tarifa para cualquier peso o varias reglas por
 * peso, y una o varias zonas (una fila por regla). La tabla se guarda entera
 * con un boton: es corta, se edita de una vez, y asi una fila mala no deja
 * medio cambio guardado. Cada operacion va por su permiso (permisos v2): agregar
 * filas es POST_ENVIOS, cambiar las que ya estaban es PUT_ENVIOS y quitarlas
 * DELETE_ENVIOS. El backend compara con lo guardado y exige lo mismo.
 */
export function EnviosAdmin({
  businessId,
  tarifas,
  puedeEditar,
  puedeCrear = puedeEditar,
  puedeEliminar = puedeEditar,
}: {
  businessId: string;
  tarifas: ShippingRate[];
  /** PUT_ENVIOS: cambiar las tarifas que ya estaban guardadas. */
  puedeEditar: boolean;
  /** POST_ENVIOS: agregar tarifas. Sin pasarlo, lo mismo que puedeEditar. */
  puedeCrear?: boolean;
  /** DELETE_ENVIOS: quitar tarifas guardadas. */
  puedeEliminar?: boolean;
}) {
  // Las que ya estan guardadas: cambiarlas pide modificar; las nuevas, crear.
  const [guardadasIds, setGuardadasIds] = useState<Set<string>>(() => new Set(tarifas.map((t) => t.id)));
  const editable = (f: FilaDeTarifa) => (guardadasIds.has(f.clave) ? puedeEditar : puedeCrear);
  const quitable = (f: FilaDeTarifa) => (guardadasIds.has(f.clave) ? puedeEliminar : puedeCrear);
  const algo = puedeEditar || puedeCrear || puedeEliminar;
  const [filas, setFilas] = useState<FilaDeTarifa[]>(() => filasDe(tarifas));
  const [abiertas, setAbiertas] = useState<Set<string>>(
    () => new Set(filasDe(tarifas).filter(conCondiciones).map((f) => f.clave)),
  );
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [lista, setLista] = useState("");
  const [noLeidas, setNoLeidas] = useState<string[]>([]);
  const [cambios, setCambios] = useState(false);
  const [guardando, iniciar] = useTransition();
  // Los avisos y los tramos se ven mientras se escribe; los errores, al guardar.
  const vista = useMemo(() => validar(filas), [filas]);

  function limpiarError(clave: string) {
    setErrores((prev) => {
      if (!prev[clave]) return prev;
      const resto = { ...prev };
      delete resto[clave];
      return resto;
    });
  }

  function cambiar(clave: string, campo: CampoDeTexto, valor: string) {
    setFilas((prev) =>
      prev.map((f) => {
        if (f.clave !== clave) return f;
        if (campo === "operador") {
          const operador = valor as ShippingWeightOperator;
          return { ...f, operador, peso: operador === "ANY" ? "" : f.peso };
        }
        return { ...f, [campo]: valor };
      }),
    );
    limpiarError(clave);
    setCambios(true);
  }

  function marcar(clave: string, campo: CampoDeMarca, valor: boolean) {
    setFilas((prev) => prev.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)));
    limpiarError(clave);
    setCambios(true);
  }

  function alternar(clave: string) {
    setAbiertas((prev) => {
      const nuevas = new Set(prev);
      if (nuevas.has(clave)) nuevas.delete(clave);
      else nuevas.add(clave);
      return nuevas;
    });
  }

  function quitar(clave: string) {
    setFilas((prev) => prev.filter((f) => f.clave !== clave));
    setCambios(true);
  }

  function agregar() {
    setFilas((prev) => [...prev, filaVacia()]);
  }

  /** Otra fila del mismo municipio justo debajo: otra regla de peso de la misma zona, u otra zona. */
  function agregarDebajo(clave: string, que: "peso" | "zona") {
    const base = filas.find((f) => f.clave === clave);
    if (!base) return;
    const comun = {
      municipio: base.municipio,
      departamento: base.departamento,
      entrega: base.entrega,
      datafono: base.datafono,
      qr: base.qr,
      gratisDesde: base.gratisDesde,
    };
    const nueva =
      que === "peso"
        ? filaVacia({ ...comun, ...complemento(base), zona: base.zona, criterio: base.criterio, recargo: base.recargo })
        : filaVacia({ ...comun, zona: "" });
    setFilas((prev) => {
      const i = prev.findIndex((f) => f.clave === clave);
      return i < 0 ? prev : [...prev.slice(0, i + 1), nueva, ...prev.slice(i + 1)];
    });
    if (que === "zona" || abiertas.has(clave)) setAbiertas((a) => new Set(a).add(nueva.clave));
    setCambios(true);
  }

  function pegar() {
    const leido = leerLista(lista);
    setNoLeidas(leido.noLeidas);
    if (leido.filas.length === 0) return;
    setFilas((prev) => [...prev.filter((f) => f.municipio || f.departamento || f.valor || f.peso), ...leido.filas]);
    setLista("");
    setCambios(true);
  }

  function guardar() {
    const v = validar(filas);
    setErrores(v.errores);
    if (Object.keys(v.errores).length > 0) {
      toast.error("Revisa las filas marcadas antes de guardar.");
      return;
    }
    iniciar(async () => {
      const r = await guardarTarifasAction(businessId, v.filas);
      if (!r.ok) {
        toast.error(r.message);
        return;
      }
      const guardadas = filasDe(r.tarifas);
      setGuardadasIds(new Set(r.tarifas.map((t) => t.id)));
      setFilas(guardadas);
      setAbiertas(new Set(guardadas.filter(conCondiciones).map((f) => f.clave)));
      setCambios(false);
      toast.success(
        r.tarifas.length === 1 ? "Se guardo 1 tarifa de envio" : `Se guardaron ${r.tarifas.length} tarifas de envio`,
      );
    });
  }

  const sinTarifas = filas.length === 0;
  const columnas = "sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,15rem)_8.5rem_8.5rem_7.5rem]";

  return (
    <AdminScroll>
      <AdminPageHeader title="Envios" description={DESCRIPCION_ENVIOS} />

      {!algo && (
        <Alert className="mt-6" title="Solo lectura">
          Tu paquete de permisos no incluye crear, modificar ni eliminar tarifas de envio.
        </Alert>
      )}

      {sinTarifas && !puedeCrear ? (
        <AdminEmptyState
          icon={Truck}
          title="Aun no hay tarifas de envio"
          description="Mientras no haya tarifas, los pedidos que arme el agente quedan con el envio por confirmar."
        />
      ) : (
        <section aria-label="Tarifas de envio" className="mt-6 space-y-3">
          {sinTarifas && (
            <p className="text-sm text-muted-foreground">
              Aun no hay tarifas. Mientras no las cargues, los pedidos que arme el agente quedan con el envio por
              confirmar.
            </p>
          )}
          {filas.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <div
                className={`hidden gap-3 border-b border-border px-4 py-2 text-xs font-medium text-muted-foreground sm:grid ${columnas}`}
              >
                <span>Municipio (vacio = todo el depto.)</span>
                <span>Departamento</span>
                <span>Peso del pedido</span>
                <span className="text-right">Valor del envio</span>
                <span className="text-right">Gratis desde (opcional)</span>
                <span />
              </div>
              <ul>
                {filas.map((f, i) => {
                  const abierta = abiertas.has(f.clave);
                  const inactiva = f.activa === false;
                  return (
                    <li
                      key={f.clave}
                      className={`grid grid-cols-1 gap-2 border-b border-border px-4 py-3 last:border-b-0 sm:items-center sm:gap-3 ${columnas} ${inactiva ? "bg-muted/40" : ""}`}
                    >
                      <Input
                        aria-label={`Municipio de la fila ${i + 1}`}
                        placeholder={f.departamento.trim() ? "Todo el departamento" : "Villavicencio"}
                        value={f.municipio}
                        disabled={!editable(f)}
                        aria-invalid={errores[f.clave] ? true : undefined}
                        onChange={(e) => cambiar(f.clave, "municipio", e.target.value)}
                      />
                      <Input
                        aria-label={`Departamento de la fila ${i + 1}`}
                        placeholder="Meta"
                        value={f.departamento}
                        disabled={!editable(f)}
                        onChange={(e) => cambiar(f.clave, "departamento", e.target.value)}
                      />
                      <div className="flex min-w-0 items-center gap-2">
                        <SelectNative
                          aria-label={`Condicion de peso de la fila ${i + 1}`}
                          value={f.operador}
                          disabled={!editable(f)}
                          className={f.operador === "ANY" ? "w-full" : "w-auto min-w-0 flex-1"}
                          onChange={(e) => cambiar(f.clave, "operador", e.target.value)}
                        >
                          {OPERADORES.map((o) => (
                            <option key={o.valor} value={o.valor}>
                              {o.etiqueta}
                            </option>
                          ))}
                        </SelectNative>
                        {f.operador !== "ANY" && (
                          <>
                            <Input
                              aria-label={`Peso en kilos de la fila ${i + 1}`}
                              placeholder="2"
                              inputMode="decimal"
                              className="w-20 text-right"
                              value={f.peso}
                              disabled={!editable(f)}
                              aria-invalid={errores[f.clave] ? true : undefined}
                              onChange={(e) => cambiar(f.clave, "peso", e.target.value)}
                            />
                            <span className="text-xs text-muted-foreground">kg</span>
                          </>
                        )}
                      </div>
                      <Input
                        aria-label={`Valor del envio de la fila ${i + 1}`}
                        placeholder="Por definir"
                        inputMode="numeric"
                        className="sm:text-right"
                        value={f.valor}
                        disabled={!editable(f)}
                        aria-invalid={errores[f.clave] ? true : undefined}
                        title="Vacio = tarifa por definir: el envio queda por confirmar salvo que la compra llegue al envio gratis"
                        onChange={(e) => cambiar(f.clave, "valor", e.target.value)}
                      />
                      <Input
                        aria-label={`Envio gratis desde, fila ${i + 1}`}
                        placeholder="200.000"
                        inputMode="numeric"
                        className="sm:text-right"
                        value={f.gratisDesde ?? ""}
                        disabled={!editable(f)}
                        title="Si la compra llega a este valor (sin el envio), la tarifa sale gratis; el adicional de la zona se cobra igual"
                        onChange={(e) => cambiar(f.clave, "gratisDesde", e.target.value)}
                      />
                      {puedeCrear || quitable(f) ? (
                        <div className="flex items-center justify-end gap-1">
                          {puedeCrear && (
                          <button
                            type="button"
                            aria-label={`Agregar otra regla de peso para la fila ${i + 1}`}
                            title="Agregar otra regla de peso para este municipio"
                            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            onClick={() => agregarDebajo(f.clave, "peso")}
                          >
                            <CopyPlus className="size-4" aria-hidden />
                          </button>
                          )}
                          {puedeCrear && (
                          <button
                            type="button"
                            aria-label={`Agregar otra zona para la fila ${i + 1}`}
                            title="Agregar otra zona de este municipio"
                            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            onClick={() => agregarDebajo(f.clave, "zona")}
                          >
                            <MapPinPlus className="size-4" aria-hidden />
                          </button>
                          )}
                          {quitable(f) && (
                          <button
                            type="button"
                            aria-label={`Quitar la fila ${i + 1}`}
                            className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                            onClick={() => quitar(f.clave)}
                          >
                            <Trash2 className="size-4" aria-hidden />
                          </button>
                          )}
                        </div>
                      ) : (
                        <span />
                      )}

                      <div className="sm:col-span-full">
                        <button
                          type="button"
                          aria-expanded={abierta}
                          aria-controls={`condiciones-${f.clave}`}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-md text-left text-xs text-muted-foreground hover:text-foreground"
                          onClick={() => alternar(f.clave)}
                        >
                          <ChevronDown
                            className={`size-3.5 shrink-0 transition-transform ${abierta ? "rotate-180" : ""}`}
                            aria-hidden
                          />
                          <span className="truncate">
                            {abierta ? "Zona, entrega y pago contra entrega" : resumenDeCondiciones(f)}
                          </span>
                        </button>
                        {abierta && (
                          <div
                            id={`condiciones-${f.clave}`}
                            className="mt-2 grid grid-cols-1 gap-3 rounded-lg border border-border p-3 sm:grid-cols-[12rem_minmax(0,1fr)_8.5rem]"
                          >
                            <label className="space-y-1 text-xs text-muted-foreground">
                              <span>Zona (opcional)</span>
                              <Input
                                aria-label={`Zona de la fila ${i + 1}`}
                                placeholder="Todo el municipio"
                                maxLength={MAXIMO_DE_LA_ZONA}
                                value={f.zona ?? ""}
                                disabled={!editable(f)}
                                onChange={(e) => cambiar(f.clave, "zona", e.target.value)}
                              />
                            </label>
                            <label className="space-y-1 text-xs text-muted-foreground">
                              <span>Que direcciones cubre (el agente elige la zona con esto)</span>
                              <Input
                                aria-label={`Descripcion de la zona de la fila ${i + 1}`}
                                placeholder="Sin descripcion: el agente no puede elegir esta zona"
                                maxLength={MAXIMO_DEL_CRITERIO}
                                value={f.criterio ?? ""}
                                disabled={!editable(f) || !f.zona?.trim()}
                                onChange={(e) => cambiar(f.clave, "criterio", e.target.value)}
                              />
                            </label>
                            <label className="space-y-1 text-xs text-muted-foreground">
                              <span>Adicional de la zona</span>
                              <Input
                                aria-label={`Adicional de la zona de la fila ${i + 1}`}
                                placeholder="Sin adicional"
                                inputMode="numeric"
                                className="sm:text-right"
                                value={f.recargo ?? ""}
                                disabled={!editable(f)}
                                title="Se suma siempre, tambien cuando la tarifa sale gratis"
                                onChange={(e) => cambiar(f.clave, "recargo", e.target.value)}
                              />
                            </label>
                            <label className="space-y-1 text-xs text-muted-foreground sm:col-span-2">
                              <span>Tiempo de entrega (el agente lo dice tal cual; vacio = no promete uno)</span>
                              <Input
                                aria-label={`Tiempo de entrega de la fila ${i + 1}`}
                                placeholder="Sin tiempo: el agente no promete uno"
                                maxLength={MAXIMO_DEL_TIEMPO}
                                value={f.entrega ?? ""}
                                disabled={!editable(f)}
                                onChange={(e) => cambiar(f.clave, "entrega", e.target.value)}
                              />
                            </label>
                            <fieldset className="space-y-1 text-xs text-muted-foreground">
                              <legend>Pago al recibir</legend>
                              <label className="flex items-center gap-2 text-sm text-foreground">
                                <input
                                  type="checkbox"
                                  aria-label={`Datafono contra entrega, fila ${i + 1}`}
                                  checked={Boolean(f.datafono)}
                                  disabled={!editable(f)}
                                  onChange={(e) => marcar(f.clave, "datafono", e.target.checked)}
                                />
                                Datafono
                              </label>
                              <label className="flex items-center gap-2 text-sm text-foreground">
                                <input
                                  type="checkbox"
                                  aria-label={`QR contra entrega, fila ${i + 1}`}
                                  checked={Boolean(f.qr)}
                                  disabled={!editable(f)}
                                  onChange={(e) => marcar(f.clave, "qr", e.target.checked)}
                                />
                                Codigo QR
                              </label>
                            </fieldset>
                            <label className="flex items-center gap-2 text-sm sm:col-span-full">
                              <input
                                type="checkbox"
                                aria-label={`Fila ${i + 1} activa`}
                                checked={f.activa !== false}
                                disabled={!editable(f)}
                                onChange={(e) => marcar(f.clave, "activa", e.target.checked)}
                              />
                              <span>
                                Activa. Una inactiva se guarda, pero el agente no la usa para calcular el envio.
                              </span>
                            </label>
                          </div>
                        )}
                      </div>

                      {errores[f.clave] && (
                        <p role="alert" className="text-xs text-destructive sm:col-span-full">
                          {errores[f.clave]}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {algo && (
            <div className="flex flex-wrap items-center gap-2">
              {puedeCrear && (
                <AdminButton type="button" variant="secondary" onClick={agregar}>
                  <Plus className="size-4" aria-hidden />
                  Agregar municipio
                </AdminButton>
              )}
              <AdminButton type="button" loading={guardando} disabled={!cambios} onClick={guardar}>
                Guardar tarifas
              </AdminButton>
            </div>
          )}
        </section>
      )}

      {vista.avisos.length > 0 && (
        <Alert variant="warning" title="Revisa antes de guardar" className="mt-8 max-w-2xl">
          <ul className="list-disc space-y-1 pl-4">
            {vista.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </Alert>
      )}

      <section aria-label="Como elige el agente" className="mt-8 max-w-2xl space-y-2">
        <h2 className="text-sm font-semibold">Como elige el agente la tarifa</h2>
        <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
          <li>
            Busca el municipio (y el departamento, si lo hay). Si el municipio no tiene tarifa propia, usa la de todo su
            departamento: deja el municipio vacio y escribe el departamento. La del municipio siempre gana. Si no
            esta ni el municipio ni su departamento, el envio queda por confirmar.
          </li>
          <li>
            Si el municipio tiene zonas, las zonas lo cubren entero. Con una sola, usa esa. Con varias, le pregunta al
            cliente en cual queda su direccion con la descripcion de cada zona; si todas cobran y entregan igual esa
            compra, no pregunta. Una zona sin descripcion no la elige nunca: si el envio depende de ella, queda por
            confirmar.
          </li>
          <li>
            El envio gratis quita la tarifa; el adicional de la zona se cobra igual. Una tarifa vacia esta por definir:
            esos pedidos quedan por confirmar y tu equipo fija el envio en Pedidos.
          </li>
          <li>
            Solo ofrece datafono o QR contra entrega donde los marques, y solo promete el tiempo de entrega que
            escribas. Las filas inactivas no cuentan.
          </li>
        </ul>
      </section>

      {vista.destinos.length > 0 && (
        <section aria-label="Asi se cobra por peso" className="mt-8 max-w-2xl space-y-3">
          <h2 className="text-sm font-semibold">Asi se cobra por peso</h2>
          <p className="text-xs text-muted-foreground">
            El peso del pedido es la suma del peso de cada producto por su cantidad: ponle el peso a tus productos en
            Productos, en su ficha (&quot;Peso para el envio&quot;). Si a un producto le falta, el envio de ese pedido
            queda por confirmar.
          </p>
          <ul className="space-y-3">
            {vista.destinos.map((d) => (
              <li key={d.destino} className="rounded-xl border border-border bg-background px-4 py-3">
                <p className="text-sm font-medium">{d.destino}</p>
                <dl className="mt-2 space-y-1 text-sm">
                  {d.tramos.map((t) => (
                    <div key={t.texto} className="flex justify-between gap-4">
                      <dt className="text-muted-foreground">{t.texto}</dt>
                      <dd className={t.centavos === null ? "text-muted-foreground" : "tabular-nums"}>
                        {t.porDefinir
                          ? "Tarifa por definir"
                          : t.centavos === null
                            ? "Sin tarifa: por confirmar"
                            : formatCop(t.centavos)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
        </section>
      )}

      {puedeCrear && (
        <section aria-label="Pegar una lista" className="mt-8 max-w-2xl space-y-2">
          <h2 className="text-sm font-semibold">Pegar una lista</h2>
          <p className="text-xs text-muted-foreground">
            Una tarifa por linea: &quot;Municipio, Departamento, Valor&quot; o &quot;Municipio, Valor&quot;; para
            cobrar por peso, la condicion antes del valor: &quot;Municipio, Departamento, &lt; 2 kg, Valor&quot; (con
            punto para los decimales del peso). Para todo un departamento: &quot;Todo, Meta, 12.000&quot;. Puedes
            copiarla de una hoja de calculo. La zona, el adicional, la
            entrega y los pagos se ponen despues en cada fila.
          </p>
          <textarea
            aria-label="Lista de tarifas"
            className="min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            placeholder={"Villavicencio, Meta, < 2 kg, 8.000\nVillavicencio, Meta, >= 2 kg, 12.000\nBogota, 12.000"}
            value={lista}
            onChange={(e) => setLista(e.target.value)}
          />
          <AdminButton type="button" variant="secondary" disabled={!lista.trim()} onClick={pegar}>
            Agregar a la tabla
          </AdminButton>
          {noLeidas.length > 0 && (
            <Alert variant="warning" title="Estas lineas no se entendieron">
              {noLeidas.join(" · ")}
            </Alert>
          )}
        </section>
      )}
    </AdminScroll>
  );
}
