"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Percent, Plus, Power, Trash2 } from "lucide-react";

import { borrarPromocionAction, guardarPromocionAction, revisarPromocionAction } from "@/lib/actions/promociones";
import {
  borradorDe,
  condiciones,
  ESTADOS,
  promocionDelBorrador,
  quienes,
  resolucionDe,
  vigencia,
  type Eleccion,
  type EstadoDePromocion,
  type Promotion,
  type PromotionChange,
  type PromotionReview,
} from "@/lib/admin/promociones";
import { formatNumero } from "@/lib/format";
import { toast } from "@/lib/toast";
import { AdminEmptyState } from "@/components/admin/admin-empty-state";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/search-input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import { RevisionDePromocion } from "./revision-de-promocion";

export type PermisosDePromociones = { crear: boolean; editar: boolean; borrar: boolean };

/**
 * Tienda > Promociones: las promociones del negocio, su estado (programada,
 * vigente, vencida o desactivada), a quienes van y cuantos productos tienen.
 *
 * Activar pasa por la misma revision que guardar: si un producto ya tiene otra
 * promocion que se cruza, se decide antes. Desactivar no la necesita.
 */
export function PromocionesAdmin({
  businessId,
  promociones,
  error,
  permisos,
}: {
  businessId: string;
  promociones: Promotion[];
  error: string | null;
  permisos: PermisosDePromociones;
}) {
  const router = useRouter();
  const [texto, setTexto] = useState("");
  const [estado, setEstado] = useState<EstadoDePromocion | "">("");
  const [activando, setActivando] = useState<{ p: Promotion; revision: PromotionReview; aviso: string | null } | null>(
    null,
  );
  const [borrando, setBorrando] = useState<Promotion | null>(null);
  const [trabajando, setTrabajando] = useState<string | null>(null);

  const visibles = useMemo(() => {
    const q = normalizar(texto);
    return promociones.filter(
      (p) => (!estado || p.status === estado) && (!q || normalizar(`${p.name} ${p.description}`).includes(q)),
    );
  }, [promociones, texto, estado]);

  async function desactivar(p: Promotion) {
    setTrabajando(p.id);
    const r = await guardarPromocionAction(businessId, p.id, { active: false }, null);
    setTrabajando(null);
    if (!r.ok) {
      toast(r.mensaje, "error");
      return;
    }
    toast(`"${p.name}" quedo desactivada.`, "success");
    router.refresh();
  }

  /** Activar con todos sus datos: si falta aceptar las condiciones, se piden en la revision. */
  function cambioParaActivar(p: Promotion, aceptoVersion: string | null): PromotionChange | string {
    const promocion = promocionDelBorrador({ ...borradorDe(p), activa: true }, aceptoVersion);
    return typeof promocion === "string" ? promocion : { promotion: promocion };
  }

  async function revisarActivacion(p: Promotion, aviso: string | null = null) {
    const c = cambioParaActivar(p, null);
    if (typeof c === "string") {
      toast(c, "error");
      return;
    }
    setTrabajando(p.id);
    const r = await revisarPromocionAction(businessId, p.id, c);
    setTrabajando(null);
    if (!r.ok) {
      toast(r.mensaje, "error");
      return;
    }
    setActivando({ p, revision: r.valor, aviso });
  }

  async function activar(eleccion: Eleccion, acepto: boolean) {
    if (!activando) return;
    const { p, revision } = activando;
    const c = cambioParaActivar(p, acepto ? revision.version : null);
    if (typeof c === "string") return;
    setTrabajando(p.id);
    const r = await guardarPromocionAction(businessId, p.id, c, resolucionDe(revision, eleccion));
    setTrabajando(null);
    if (!r.ok) {
      if (r.codigo === "REVISION_DESACTUALIZADA") {
        await revisarActivacion(p, r.mensaje);
        return;
      }
      toast(r.mensaje, "error");
      return;
    }
    setActivando(null);
    toast(`"${p.name}" quedo activa.`, "success");
    router.refresh();
  }

  async function borrar(p: Promotion) {
    setTrabajando(p.id);
    const r = await borrarPromocionAction(businessId, p.id);
    setTrabajando(null);
    setBorrando(null);
    if (!r.ok) {
      toast(r.mensaje, "error");
      return;
    }
    toast(`"${p.name}" se borro. Sus productos vuelven a su precio de siempre.`, "success");
    router.refresh();
  }

  const crear = permisos.crear && (
    <Button size="sm" onClick={() => router.push("/admin/promociones/nueva")}>
      <Plus aria-hidden />
      Crear promocion
    </Button>
  );

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Promociones"
        description="Descuentos para muchos productos a la vez, con fechas y para los tipos de cliente que elijas."
        actions={crear || undefined}
      />

      {error ? (
        <Alert variant="error" className="mt-6">
          {error}
        </Alert>
      ) : promociones.length === 0 ? (
        <div className="mt-6">
          <AdminEmptyState
            icon={Percent}
            title="Todavia no hay promociones"
            description="Crea una promocion, elige sus productos con filtros y decide quienes pueden usarla. La promocion de cada producto se sigue editando en su ficha."
            action={crear || undefined}
          />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchInput
              placeholder="Buscar por nombre o descripcion"
              aria-label="Buscar promociones"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className="w-full sm:max-w-md"
            />
            <SelectNative
              aria-label="Estado"
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoDePromocion | "")}
              className="sm:w-48"
            >
              <option value="">Todos los estados</option>
              {(Object.keys(ESTADOS) as EstadoDePromocion[]).map((k) => (
                <option key={k} value={k}>
                  {ESTADOS[k].etiqueta}
                </option>
              ))}
            </SelectNative>
          </div>
          <p className="text-xs text-muted-foreground">
            {formatNumero(visibles.length)} {visibles.length === 1 ? "promocion" : "promociones"}
          </p>
          <div className="overflow-x-auto rounded-xl border border-border bg-background">
            <Table>
              <TableHead>
                <tr>
                  <TableHeaderCell>Promocion</TableHeaderCell>
                  <TableHeaderCell className="hidden md:table-cell">Vigencia</TableHeaderCell>
                  <TableHeaderCell className="hidden lg:table-cell">Quienes</TableHeaderCell>
                  <TableHeaderCell className="hidden sm:table-cell">Productos</TableHeaderCell>
                  <TableHeaderCell>Estado</TableHeaderCell>
                  <TableHeaderCell className="w-px">
                    <span className="sr-only">Acciones</span>
                  </TableHeaderCell>
                </tr>
              </TableHead>
              <TableBody>
                {visibles.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <Link href={`/admin/promociones/${p.id}`} className="block hover:opacity-80">
                        <span className="font-medium">{p.name}</span>
                        <span className="block text-xs text-muted-foreground">{condiciones(p)}</span>
                      </Link>
                    </TableCell>
                    <TableCell className="hidden text-xs md:table-cell">{vigencia(p.startsOn, p.endsOn)}</TableCell>
                    <TableCell className="hidden text-xs lg:table-cell">
                      {quienes(p.audience)}
                      {!p.audience.hasRecipients && (
                        <Badge variant="danger" className="ml-1">
                          Revisar
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="hidden tabular-nums sm:table-cell">{formatNumero(p.productCount)}</TableCell>
                    <TableCell>
                      <Badge variant={ESTADOS[p.status].tono}>{ESTADOS[p.status].etiqueta}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        {permisos.editar && p.status !== "EXPIRED" && (
                          <Button
                            variant="ghost"
                            size="sm"
                            loading={trabajando === p.id}
                            onClick={() => void (p.active ? desactivar(p) : revisarActivacion(p))}
                          >
                            <Power aria-hidden />
                            {p.active ? "Desactivar" : "Activar"}
                          </Button>
                        )}
                        {permisos.borrar && (
                          <Button variant="ghost" size="icon" aria-label={`Borrar ${p.name}`} onClick={() => setBorrando(p)}>
                            <Trash2 aria-hidden />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activando && (
        <RevisionDePromocion
          key={activando.revision.review}
          revision={activando.revision}
          activa
          pideAceptar={!(activando.p.accepted && activando.p.version === activando.revision.version)}
          aviso={activando.aviso}
          guardando={trabajando === activando.p.id}
          onCerrar={() => setActivando(null)}
          onConfirmar={(e, acepto) => void activar(e, acepto)}
        />
      )}

      {borrando && (
        <Dialog
          title={`Borrar "${borrando.name}"`}
          description={`Sus ${formatNumero(borrando.productCount)} productos vuelven a su precio de siempre. Los pedidos ya hechos conservan el precio con que se cobraron.`}
          onClose={() => setBorrando(null)}
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setBorrando(null)}>
                Cancelar
              </Button>
              <Button variant="destructive" loading={trabajando === borrando.id} onClick={() => void borrar(borrando)}>
                Borrar promocion
              </Button>
            </div>
          }
        >
          <p className="text-sm text-muted-foreground">Esto no se puede deshacer. Si solo quieres pausarla, desactivala.</p>
        </Dialog>
      )}
    </AdminScroll>
  );
}

function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .trim();
}
