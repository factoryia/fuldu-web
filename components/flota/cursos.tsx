"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";

import { addDocumentoAction, deleteDocumentoAction, getArchivoAction } from "@/lib/actions/flota";
import { confirmar } from "@/lib/confirmar";
import { fechaCorta, masMeses, reemplazados, vigencia } from "@/lib/flota";
import { DocumentoForm, MAXIMO } from "@/components/flota/documentos";
import { VigenciaBadge } from "@/components/flota/vigencia";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "@/components/ui/table";
import type { DocumentoDeFlota, ElementoDeCatalogo } from "@/types";

/** Los cursos y certificaciones de un conductor. Cada uno es un documento suyo, y su carne es otro. */
export function CursosDelConductor({
  businessId,
  id,
  documentos,
  catalogo,
  hoy,
  puedeEditar,
}: {
  businessId: string;
  id: string;
  documentos: readonly DocumentoDeFlota[];
  catalogo: readonly ElementoDeCatalogo[];
  hoy: string;
  puedeEditar: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [editando, setEditando] = useState<DocumentoDeFlota | null>(null);
  const [ocupado, startTransition] = useTransition();

  const cursos = documentos.filter((d) => d.categoria === "CURSOS");
  const viejos = reemplazados(cursos);
  const vigentes = cursos.filter((d) => !viejos.has(d.id)).map((d) => vigencia([d], d.tipo, hoy).nivel);
  const resumen = (
    [
      ["AL_DIA", "vigentes"],
      ["POR_VENCER", "por vencer"],
      ["VENCIDO", "vencidos"],
      ["SIN_FECHA", "sin vencimiento"],
    ] as const
  )
    .map(([nivel, label]) => [vigentes.filter((n) => n === nivel).length, label] as const)
    .filter(([n]) => n > 0);

  function abrir(documentoId: string) {
    setError(null);
    startTransition(async () => {
      const r = await getArchivoAction(businessId, "CONDUCTOR", documentoId);
      if (r.ok) window.open(r.datos.url, "_blank", "noopener,noreferrer");
      else setError(r.message);
    });
  }

  async function quitar(d: DocumentoDeFlota) {
    const si = await confirmar({
      titulo: `Quitar ${d.etiqueta}`,
      detalle: "Se borra con su archivo. No se puede deshacer.",
      accion: "Quitar",
      peligro: true,
    });
    if (!si) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteDocumentoAction(businessId, "CONDUCTOR", d.id);
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <section aria-label="Cursos y certificaciones" className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">Cursos y certificaciones</h2>
          {resumen.length > 0 && (
            <p className="text-xs tabular-nums text-muted-foreground">{resumen.map(([n, label]) => `${n} ${label}`).join(" · ")}</p>
          )}
        </div>
        {puedeEditar && (
          <Button size="sm" variant="outline" onClick={() => setAgregando(true)}>
            <Plus aria-hidden />
            Agregar curso
          </Button>
        )}
      </header>
      {error && (
        <Alert variant="error" className="m-4">
          {error}
        </Alert>
      )}
      {cursos.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Todavía no hay cursos registrados.</p>
      ) : (
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Curso</TableHeaderCell>
              <TableHeaderCell>Entidad</TableHeaderCell>
              <TableHeaderCell>N°</TableHeaderCell>
              <TableHeaderCell>Expedición</TableHeaderCell>
              <TableHeaderCell>Vence</TableHeaderCell>
              <TableHeaderCell className="relative">
                <span className="sr-only">Acciones</span>
              </TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {cursos.map((d) => (
              <TableRow key={d.id}>
                <TableCell>
                  <span className="font-medium">{d.etiqueta}</span> {viejos.has(d.id) && <Badge>Anterior</Badge>}
                  {d.notas && <span className="block max-w-64 text-xs text-muted-foreground">{d.notas}</span>}
                </TableCell>
                <TableCell>{d.entidad ?? "—"}</TableCell>
                <TableCell>{d.numero ?? "—"}</TableCell>
                <TableCell className="whitespace-nowrap tabular-nums">{d.expedido ? fechaCorta(d.expedido) : "—"}</TableCell>
                <TableCell>{d.vence ? <VigenciaBadge vigencia={vigencia([d], d.tipo, hoy)} /> : <span className="whitespace-nowrap text-muted-foreground">No vence</span>}</TableCell>
                <TableCell>
                  <span className="flex justify-end">
                    {d.conArchivo && (
                      <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Abrir ${d.etiqueta}`} disabled={ocupado} onClick={() => abrir(d.id)}>
                        <ExternalLink aria-hidden />
                      </Button>
                    )}
                    {puedeEditar && (
                      <>
                        <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Editar ${d.etiqueta}`} onClick={() => setEditando(d)}>
                          <Pencil aria-hidden />
                        </Button>
                        <Button size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={`Quitar ${d.etiqueta}`} disabled={ocupado} onClick={() => quitar(d)}>
                          <Trash2 aria-hidden />
                        </Button>
                      </>
                    )}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {agregando && <CursoForm businessId={businessId} id={id} catalogo={catalogo} hoy={hoy} onCerrar={() => setAgregando(false)} />}
      {editando && <DocumentoForm businessId={businessId} dueno="CONDUCTOR" id={id} documento={editando} onCerrar={() => setEditando(null)} />}
    </section>
  );
}

const ARCHIVO =
  "block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-solid file:border-border file:bg-background file:px-3 file:py-2 file:text-sm file:font-medium";

function CursoForm({
  businessId,
  id,
  catalogo,
  hoy,
  onCerrar,
}: {
  businessId: string;
  id: string;
  catalogo: readonly ElementoDeCatalogo[];
  hoy: string;
  onCerrar: () => void;
}) {
  const cursos = catalogo.filter((e) => e.clase === "CURSO" && e.activo);
  const [cursoId, setCursoId] = useState(cursos[0]?.id ?? "");
  const curso = cursos.find((c) => c.id === cursoId);
  const [expedido, setExpedido] = useState("");
  // null: la calcula la duracion del curso. Lo que se escriba a mano manda.
  const [venceAMano, setVenceAMano] = useState<string | null>(null);
  const vence = venceAMano ?? (curso?.meses && expedido ? masMeses(expedido, curso.meses) : "");
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  // Si falla el carne, el curso ya quedo: volver a guardar no lo repite.
  const cursoGuardado = useRef(false);

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!curso) return;
    const datos = new FormData(e.currentTarget);
    const archivos = [datos.get("file"), datos.get("carneArchivo")].filter((a): a is File => a instanceof File);
    if (archivos.some((a) => a.size > MAXIMO)) {
      setError("El archivo pesa más de 10 MB.");
      return;
    }
    const conCarne = String(datos.get("carneNumero") ?? "").trim() || (datos.get("carneArchivo") as File | null)?.size;
    const documento = (tipo: "CURSO" | "CARNE_CURSO", campos: Record<string, FormDataEntryValue | null>) => {
      const f = new FormData();
      f.set("tipo", tipo);
      f.set("nombre", curso.nombre);
      f.set("categoria", "CURSOS");
      for (const [campo, valor] of Object.entries({ entidad: datos.get("entidad"), expedido, vence, ...campos })) {
        if (valor) f.set(campo, valor);
      }
      return addDocumentoAction(businessId, "CONDUCTOR", id, f);
    };
    setError(null);
    startTransition(async () => {
      if (!cursoGuardado.current) {
        const r = await documento("CURSO", { numero: datos.get("numero"), notas: datos.get("notas"), file: datos.get("file") });
        if (!r.ok) return setError(r.message);
        cursoGuardado.current = true;
      }
      if (conCarne) {
        const r = await documento("CARNE_CURSO", { numero: datos.get("carneNumero"), file: datos.get("carneArchivo") });
        if (!r.ok) return setError(`El curso quedó guardado, pero el carné no: ${r.message}`);
      }
      onCerrar();
    });
  }

  return (
    <Dialog
      title="Agregar curso"
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-curso" loading={guardando} disabled={!curso}>
            Guardar curso
          </Button>
        </div>
      }
    >
      <form id="flota-curso" onSubmit={guardar} aria-label="Curso" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Curso" htmlFor="curso-tipo">
          <SelectNative value={cursoId} onChange={(e) => setCursoId(e.target.value)}>
            {cursos.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </SelectNative>
        </Field>
        <Field label="Entidad certificadora" htmlFor="curso-entidad">
          <Input className="h-10" name="entidad" maxLength={120} />
        </Field>
        <Field label="N° de certificado" htmlFor="curso-numero">
          <Input className="h-10" name="numero" maxLength={60} />
        </Field>
        <Field label="Fecha de expedición" htmlFor="curso-expedido">
          <Input className="h-10" type="date" max={hoy} value={expedido} onChange={(e) => setExpedido(e.target.value)} />
        </Field>
        <Field
          label="Fecha de vencimiento"
          htmlFor="curso-vence"
          hint={curso?.meses ? `Se repite cada ${curso.meses} meses.` : "Este curso no vence; déjala vacía si es el caso."}
        >
          <Input className="h-10" type="date" value={vence} onChange={(e) => setVenceAMano(e.target.value)} />
        </Field>
        <Field label="Soporte" htmlFor="curso-soporte" hint="PDF o foto, hasta 10 MB.">
          <input name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className={ARCHIVO} />
        </Field>
        <Field label={curso?.conCarne ? "N° de carné *" : "N° de carné"} htmlFor="curso-carne">
          <Input className="h-10" name="carneNumero" maxLength={60} required={curso?.conCarne} />
        </Field>
        <Field label="Foto del carné" htmlFor="curso-carne-foto">
          <input name="carneArchivo" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className={ARCHIVO} />
        </Field>
        <Field label="Observaciones" htmlFor="curso-notas" className="sm:col-span-2">
          <textarea name="notas" rows={2} maxLength={500} className="admin-control h-auto w-full py-2" />
        </Field>
        <p className="text-xs text-muted-foreground sm:col-span-2">
          ¿Falta un curso? Agrégalo en{" "}
          <Link href="/flota/listas" className="underline">
            Listas
          </Link>
          .
        </p>
      </form>
    </Dialog>
  );
}
