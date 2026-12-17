"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { BadgePercent, Pencil, Plus, Power, Trash2 } from "lucide-react";

import {
  cambiarEstadoCondicionAction,
  crearCondicionAction,
  editarCondicionAction,
  vistaPreviaCondicionAction,
} from "@/lib/actions/condiciones-comerciales";
import {
  borradorDe,
  borradorVacio,
  centavosDe,
  paraQuienes,
  POLITICAS,
  solicitudDe,
  type BorradorDeCondicion,
  type CommercialCondition,
  type CommercialConditionPreview,
  type CustomerTypeOption,
  type PoliticaDePromociones,
} from "@/lib/admin/condiciones-comerciales";
import { formatCop } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { ProgramaMayoristaCard } from "@/components/admin/condiciones-comerciales/programa-mayorista-card";
import type { WholesaleProgram } from "@/types";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";

export type PermisosDeCondiciones = { crear: boolean; editar: boolean; activar: boolean };

/**
 * Tienda > Condiciones comerciales (Fase 2): minimos de compra y descuentos por
 * tramo para los tipos de cliente que se elijan, sobre el precio del catalogo
 * general.
 *
 * Todo lo calcula el servidor: la vista previa usa el mismo calculo que el
 * pedido. Una condicion nueva nace inactiva; activarla es aparte y pide su
 * propio permiso. En esta fase ningun canal la aplica todavia: se configura y
 * se prueba aqui.
 */
export function CondicionesComercialesAdmin({
  businessId,
  condiciones,
  tipos,
  error,
  permisos,
  programa,
}: {
  businessId: string;
  condiciones: CommercialCondition[];
  tipos: CustomerTypeOption[];
  error: string | null;
  permisos: PermisosDeCondiciones;
  /** El programa mayorista abierto del negocio (Fase 3); sin el, o en un negocio que no lo tiene, no se pinta. */
  programa?: WholesaleProgram | null;
}) {
  const router = useRouter();
  const [editando, setEditando] = useState<CommercialCondition | "nueva" | null>(null);
  const [trabajando, setTrabajando] = useState<string | null>(null);

  async function cambiarEstado(c: CommercialCondition) {
    setTrabajando(c.id);
    const r = await cambiarEstadoCondicionAction(businessId, c.id, !c.active, c.version);
    setTrabajando(null);
    if (!r.ok) {
      toast(r.mensaje, "error");
      if (r.codigo === "CONDITION_OUTDATED") router.refresh();
      return;
    }
    toast(`"${c.name}" quedo ${r.valor.active ? "activa" : "inactiva"}.`, "success");
    router.refresh();
  }

  const crear = permisos.crear && (
    <Button size="sm" onClick={() => setEditando("nueva")}>
      <Plus aria-hidden />
      Crear condicion
    </Button>
  );

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Condiciones comerciales"
        description="Minimos de compra y descuentos por tramo para los tipos de cliente que elijas, sobre el precio del catalogo general."
        actions={crear || undefined}
      />

      <Alert variant="info" className="mt-6" title="Donde se aplican">
        Mientras la condicion este activa y vigente. Dirigida a tipos de cliente, en los pedidos de esos clientes
        que tu equipo crea desde Tienda &gt; Pedidos y en los que hacen por el chat. Como condicion del programa
        mayorista abierto, en cualquier compra que alcance el minimo: por la tienda, los sitios, el chat y el panel.
        Una condicion inactiva no impide comprar: esos pedidos van a precio general.
      </Alert>

      {!error && programa?.available && (
        <ProgramaMayoristaCard
          businessId={businessId}
          programa={programa}
          tipos={tipos}
          condiciones={condiciones}
          permisos={{ editar: permisos.editar, activar: permisos.activar }}
        />
      )}

      {error ? (
        <Alert variant="error" className="mt-4">
          {error}
        </Alert>
      ) : condiciones.length === 0 ? (
        <div className="mt-6">
          <AdminEmptyState
            icon={BadgePercent}
            title="Todavia no hay condiciones comerciales"
            description="Crea una condicion para un tipo de cliente: su minimo de compra y los descuentos por tramo."
            action={crear || undefined}
          />
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-background">
          <Table>
            <TableHead>
              <tr>
                <TableHeaderCell>Condicion</TableHeaderCell>
                <TableHeaderCell className="hidden md:table-cell">Para quienes</TableHeaderCell>
                <TableHeaderCell className="hidden sm:table-cell">Minimo</TableHeaderCell>
                <TableHeaderCell className="hidden lg:table-cell">Tramos</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell className="w-px">
                  <span className="sr-only">Acciones</span>
                </TableHeaderCell>
              </tr>
            </TableHead>
            <TableBody>
              {condiciones.map((c) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <span className="font-medium">{c.name}</span>
                    <span className="block text-xs text-muted-foreground">
                      Prioridad {c.priority} · Promociones: {POLITICAS[c.promotionPolicy].etiqueta.toLowerCase()} · v
                      {c.version}
                    </span>
                    {!c.priceModeAvailable && (
                      <Badge variant="warning" className="mt-1">
                        Precio base no disponible
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="hidden text-xs md:table-cell">{paraQuienes(c, tipos)}</TableCell>
                  <TableCell className="hidden text-xs tabular-nums sm:table-cell">
                    {c.initialMinimumCents ? formatCop(c.initialMinimumCents) : "Sin minimo"}
                  </TableCell>
                  <TableCell className="hidden text-xs lg:table-cell">
                    {c.tiers.length === 0
                      ? "Sin tramos"
                      : c.tiers.map((t) => `${t.name} ${t.discountLabel ?? ""} desde ${formatCop(t.fromCents)}`).join(" · ")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.active ? "success" : "neutral"}>{c.active ? "Activa" : "Inactiva"}</Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {permisos.editar && (
                        <Button variant="ghost" size="sm" onClick={() => setEditando(c)}>
                          <Pencil aria-hidden />
                          Editar
                        </Button>
                      )}
                      {permisos.activar && (
                        <Button
                          variant="ghost"
                          size="sm"
                          loading={trabajando === c.id}
                          onClick={() => void cambiarEstado(c)}
                        >
                          <Power aria-hidden />
                          {c.active ? "Desactivar" : "Activar"}
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {editando && (
        <EditorDeCondicion
          businessId={businessId}
          condicion={editando === "nueva" ? null : editando}
          tipos={tipos}
          onCerrar={() => setEditando(null)}
          onGuardada={() => {
            setEditando(null);
            router.refresh();
          }}
        />
      )}
    </AdminScroll>
  );
}

/** Crear o editar una condicion, con la vista previa del servidor. No cambia si esta activa. */
export function EditorDeCondicion({
  businessId,
  condicion,
  tipos,
  onCerrar,
  onGuardada,
}: {
  businessId: string;
  condicion: CommercialCondition | null;
  tipos: CustomerTypeOption[];
  onCerrar: () => void;
  onGuardada: () => void;
}) {
  const id = useId();
  const [b, setB] = useState<BorradorDeCondicion>(() => (condicion ? borradorDe(condicion) : borradorVacio()));
  const [guardando, setGuardando] = useState(false);
  const [problema, setProblema] = useState<string | null>(null);
  const [subtotal, setSubtotal] = useState("");
  const [vista, setVista] = useState<CommercialConditionPreview | null>(null);
  const [calculando, setCalculando] = useState(false);

  function cambiar(parte: Partial<BorradorDeCondicion>) {
    setB((actual) => ({ ...actual, ...parte }));
    setVista(null);
  }

  function cambiarTramo(i: number, parte: Partial<BorradorDeCondicion["tramos"][number]>) {
    cambiar({ tramos: b.tramos.map((t, j) => (j === i ? { ...t, ...parte } : t)) });
  }

  async function guardar() {
    const solicitud = solicitudDe(b, condicion?.active ?? false);
    if (typeof solicitud === "string") {
      setProblema(solicitud);
      return;
    }
    setProblema(null);
    setGuardando(true);
    const r = condicion
      ? await editarCondicionAction(businessId, condicion.id, solicitud, condicion.version)
      : await crearCondicionAction(businessId, solicitud);
    setGuardando(false);
    if (!r.ok) {
      setProblema(r.mensaje);
      return;
    }
    toast(condicion ? `"${r.valor.name}" quedo guardada (v${r.valor.version}).` : `"${r.valor.name}" quedo creada, inactiva.`, "success");
    onGuardada();
  }

  async function calcular() {
    const solicitud = solicitudDe(b, false);
    if (typeof solicitud === "string") {
      setProblema(solicitud);
      return;
    }
    const elegible = centavosDe(subtotal);
    if (elegible === null || subtotal.trim() === "") {
      setProblema("Escribe el subtotal elegible en pesos para la vista previa.");
      return;
    }
    setProblema(null);
    setCalculando(true);
    const r = await vistaPreviaCondicionAction(businessId, {
      conditionId: condicion?.id ?? null,
      draft: solicitud,
      eligibleSubtotalCents: elegible,
    });
    setCalculando(false);
    if (!r.ok) {
      setProblema(r.mensaje);
      return;
    }
    setVista(r.valor);
  }

  return (
    <Dialog
      title={condicion ? `Editar "${condicion.name}"` : "Crear condicion comercial"}
      description={
        condicion
          ? `Version ${condicion.version}. Los pedidos ya creados conservan la condicion con que se cotizaron.`
          : "Nace inactiva: activala desde el listado cuando este lista."
      }
      size="lg"
      onClose={onCerrar}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button loading={guardando} onClick={() => void guardar()}>
            Guardar
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {problema && <Alert variant="error">{problema}</Alert>}

        <Field label="Nombre" htmlFor={`${id}-nombre`}>
          <Input value={b.name} maxLength={80} onChange={(e) => cambiar({ name: e.target.value })} />
        </Field>
        <Field label="Descripcion interna (opcional)" htmlFor={`${id}-descripcion`}>
          <Input value={b.description} maxLength={500} onChange={(e) => cambiar({ description: e.target.value })} />
        </Field>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Para quienes</legend>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox checked={b.paraTodos} onChange={(e) => cambiar({ paraTodos: e.target.checked })} />
            Todos los clientes, tambien los que no se identifican
          </label>
          {!b.paraTodos && (
            <div className="grid gap-1.5 pl-1 sm:grid-cols-2">
              {tipos.map((t) => (
                <label key={t.id} className="flex items-center gap-2 text-sm">
                  <Checkbox
                    checked={b.tipos.includes(t.id)}
                    onChange={(e) =>
                      cambiar({ tipos: e.target.checked ? [...b.tipos, t.id] : b.tipos.filter((x) => x !== t.id) })
                    }
                  />
                  {t.name}
                </label>
              ))}
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={b.sinTipo} onChange={(e) => cambiar({ sinTipo: e.target.checked })} />
                Clientes sin tipo que ya compraron
              </label>
              <label className="flex items-center gap-2 text-sm">
                <Checkbox checked={b.nuevos} onChange={(e) => cambiar({ nuevos: e.target.checked })} />
                Clientes nuevos
              </label>
            </div>
          )}
          <p className="text-xs text-muted-foreground">
            El tipo sale del registro de clientes. Un pedido grande no convierte a nadie en mayorista.
          </p>
        </fieldset>

        <Field
          label="Precio base"
          htmlFor={`${id}-modo`}
          hint="Lista propia por producto y ajuste porcentual llegaran en una fase siguiente."
        >
          <SelectNative value={b.modo} disabled onChange={() => undefined}>
            <option value="GENERAL">Catalogo general</option>
            {b.modo !== "GENERAL" && <option value={b.modo}>{b.modo} (no disponible todavia)</option>}
          </SelectNative>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Minimo de la compra inicial ($)" htmlFor={`${id}-inicial`} hint="Sin envio. Vacio o 0: sin minimo.">
            <Input
              inputMode="numeric"
              value={b.minimoInicial}
              onChange={(e) => cambiar({ minimoInicial: e.target.value })}
            />
          </Field>
          <Field
            label="Minimo de cada recompra ($)"
            htmlFor={`${id}-recompra`}
            hint="Se guarda ya; detectar las recompras es de la permanencia mensual."
          >
            <Input
              inputMode="numeric"
              value={b.minimoRecompra}
              onChange={(e) => cambiar({ minimoRecompra: e.target.value })}
            />
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Tramos de descuento</legend>
          <p className="text-xs text-muted-foreground">
            Sobre el subtotal elegible, sin envio. Los montos son inclusivos: desde ese valor aplica el tramo.
          </p>
          {b.tramos.map((t, i) => (
            <div key={i} className="grid grid-cols-[1fr_1fr_6rem_auto] items-end gap-2">
              <Field label="Nombre" htmlFor={`${id}-tramo-${i}-nombre`}>
                <Input value={t.name} maxLength={40} onChange={(e) => cambiarTramo(i, { name: e.target.value })} />
              </Field>
              <Field label="Desde ($)" htmlFor={`${id}-tramo-${i}-desde`}>
                <Input inputMode="numeric" value={t.desde} onChange={(e) => cambiarTramo(i, { desde: e.target.value })} />
              </Field>
              <Field label="Descuento %" htmlFor={`${id}-tramo-${i}-pct`}>
                <Input
                  inputMode="decimal"
                  value={t.porcentaje}
                  onChange={(e) => cambiarTramo(i, { porcentaje: e.target.value })}
                />
              </Field>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Quitar el tramo ${t.name || i + 1}`}
                onClick={() => cambiar({ tramos: b.tramos.filter((_, j) => j !== i) })}
              >
                <Trash2 aria-hidden />
              </Button>
            </div>
          ))}
          {b.tramos.length < 10 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => cambiar({ tramos: [...b.tramos, { name: "", desde: "", porcentaje: "0" }] })}
            >
              <Plus aria-hidden />
              Agregar tramo
            </Button>
          )}
        </fieldset>

        <Field label="Ofertas y promociones de cada producto" htmlFor={`${id}-politica`}>
          <SelectNative
            value={b.politica}
            onChange={(e) => cambiar({ politica: e.target.value as PoliticaDePromociones })}
          >
            {(Object.keys(POLITICAS) as PoliticaDePromociones[]).map((k) => (
              <option key={k} value={k}>
                {POLITICAS[k].etiqueta}
              </option>
            ))}
          </SelectNative>
        </Field>
        <p className="text-xs text-muted-foreground" aria-label="Como funciona la politica">
          {POLITICAS[b.politica].detalle}
        </p>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Prioridad" htmlFor={`${id}-prioridad`} hint="1 es la primera.">
            <Input inputMode="numeric" value={b.prioridad} onChange={(e) => cambiar({ prioridad: e.target.value })} />
          </Field>
          <Field label="Desde (opcional)" htmlFor={`${id}-desde`}>
            <Input type="date" value={b.desde} onChange={(e) => cambiar({ desde: e.target.value })} />
          </Field>
          <Field label="Hasta (opcional)" htmlFor={`${id}-hasta`}>
            <Input type="date" value={b.hasta} onChange={(e) => cambiar({ hasta: e.target.value })} />
          </Field>
        </div>

        <section aria-label="Vista previa" className="space-y-3 rounded-xl border border-border p-4">
          <h3 className="text-sm font-medium">Vista previa</h3>
          <p className="text-xs text-muted-foreground">
            La calcula el servidor con lo que tienes escrito, sin guardarlo, igual que un pedido.
          </p>
          <div className="flex items-end gap-2">
            <Field label="Subtotal elegible ($)" htmlFor={`${id}-subtotal`} className="flex-1">
              <Input inputMode="numeric" value={subtotal} onChange={(e) => setSubtotal(e.target.value)} />
            </Field>
            <Button variant="outline" loading={calculando} onClick={() => void calcular()}>
              Calcular
            </Button>
          </div>
          {vista && <ResultadoDeVista vista={vista} />}
        </section>
      </div>
    </Dialog>
  );
}

function ResultadoDeVista({ vista }: { vista: CommercialConditionPreview }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm" aria-label="Resultado de la vista previa">
      <dt className="text-muted-foreground">Minimo</dt>
      <dd className="tabular-nums">{vista.minimumCents ? formatCop(vista.minimumCents) : "Sin minimo"}</dd>
      {vista.missingCents > 0 && (
        <>
          <dt className="text-muted-foreground">Le falta</dt>
          <dd className="tabular-nums text-destructive">{formatCop(vista.missingCents)}</dd>
        </>
      )}
      <dt className="text-muted-foreground">Tramo</dt>
      <dd>{vista.tier ? `${vista.tier.name} (${vista.tier.discountLabel})` : "Ninguno"}</dd>
      <dt className="text-muted-foreground">Descuento</dt>
      <dd className="tabular-nums">{formatCop(vista.cartDiscountCents)}</dd>
      <dt className="font-medium">Total antes de envio</dt>
      <dd className="font-medium tabular-nums">{formatCop(vista.totalCents)}</dd>
      <dt className="text-muted-foreground">Se puede pedir</dt>
      <dd>{vista.orderable ? "Si" : "No"}</dd>
    </dl>
  );
}
