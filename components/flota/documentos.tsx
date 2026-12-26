"use client";

import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";

import { addDocumentoAction, deleteDocumentoAction, getArchivoAction, updateDocumentoAction } from "@/lib/actions/flota";
import {
  CATEGORIA,
  CATEGORIA_DE_TIPO,
  CATEGORIAS_DE_LICENCIA,
  DOCUMENTOS,
  esFoto,
  esPoliza,
  fechaCorta,
  miles,
  nombreDe,
  pideNombre,
  reemplazados,
} from "@/lib/flota";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { CategoriaDeDocumento, DocumentoDeFlota, DuenoDeDocumento, TipoDeDocumentoDeFlota } from "@/types";

export const MAXIMO = 10 * 1024 * 1024;

/**
 * Los documentos de un vehiculo o de un conductor, sin las fotos ni los cursos, que tienen su seccion.
 *
 * Al renovar se agrega el nuevo y el anterior queda como historia; editar es
 * para corregir un dato mal escrito. El archivo es privado: cada apertura pide
 * un enlace de 5 minutos.
 */
export function DocumentosDeFicha({
  businessId,
  dueno,
  id,
  documentos: todos,
  puedeEditar,
}: {
  businessId: string;
  dueno: DuenoDeDocumento;
  id: string;
  documentos: readonly DocumentoDeFlota[];
  puedeEditar: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [formulario, setFormulario] = useState<DocumentoDeFlota | "nuevo" | null>(null);
  const [porQuitar, setPorQuitar] = useState<string | null>(null);
  const [categoria, setCategoria] = useState<CategoriaDeDocumento | null>(null);
  const [ocupado, startTransition] = useTransition();

  const documentos = useMemo(() => todos.filter((d) => !esFoto(d) && d.categoria !== "CURSOS"), [todos]);
  const viejos = useMemo(() => reemplazados(documentos), [documentos]);
  const visibles = categoria ? documentos.filter((d) => d.categoria === categoria) : documentos;

  function abrir(documentoId: string) {
    setError(null);
    startTransition(async () => {
      const r = await getArchivoAction(businessId, dueno, documentoId);
      if (r.ok) window.open(r.datos.url, "_blank", "noopener,noreferrer");
      else setError(r.message);
    });
  }

  function quitar(documentoId: string) {
    setError(null);
    startTransition(async () => {
      const r = await deleteDocumentoAction(businessId, dueno, documentoId);
      setPorQuitar(null);
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <section aria-label="Documentos" className="rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h2 className="text-sm font-semibold">Documentos</h2>
        {puedeEditar && (
          <Button size="sm" variant="outline" onClick={() => setFormulario("nuevo")}>
            <Plus aria-hidden />
            Agregar documento
          </Button>
        )}
      </header>
      {error && (
        <Alert variant="error" className="m-4">
          {error}
        </Alert>
      )}
      {dueno === "CONDUCTOR" && (
        <div role="group" aria-label="Categoría" className="flex flex-wrap gap-1.5 border-b border-border px-4 py-3">
          {([null, ...Object.keys(CATEGORIA).filter((c) => c !== "CURSOS")] as (CategoriaDeDocumento | null)[]).map((c) => (
            <button
              key={c ?? "todas"}
              type="button"
              aria-pressed={categoria === c}
              onClick={() => setCategoria(c)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                categoria === c ? "border-foreground bg-foreground text-background" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {c ? CATEGORIA[c] : "Todos"}{" "}
              <span className="tabular-nums opacity-70">
                {c ? documentos.filter((d) => d.categoria === c).length : documentos.length}
              </span>
            </button>
          ))}
        </div>
      )}

      {visibles.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">
          {categoria ? "Nada cargado en esta categoría." : "Todavía no hay documentos cargados."}
        </p>
      ) : (
        <ul className="divide-y divide-border">
          {visibles.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-48">
                <p className="flex flex-wrap items-center gap-2 font-medium">
                  {d.etiqueta}
                  {viejos.has(d.id) && <Badge>Anterior</Badge>}
                  {d.categoriasLicencia.map((c) => (
                    <Badge key={c}>{c}</Badge>
                  ))}
                </p>
                <p className="text-xs text-muted-foreground">
                  {[
                    d.vence ? `Vence ${fechaCorta(d.vence)}` : "Sin vencimiento",
                    d.expedido && `Expedido ${fechaCorta(d.expedido)}`,
                    d.entidad,
                    d.numero && `N° ${d.numero}`,
                    d.cobertura != null && `Cobertura $${miles(d.cobertura)}`,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {d.notas && <p className="mt-1 whitespace-pre-wrap text-xs text-muted-foreground">{d.notas}</p>}
              </div>
              {porQuitar === d.id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">No se puede deshacer.</span>
                  <Button size="sm" variant="ghost" onClick={() => setPorQuitar(null)}>
                    Cancelar
                  </Button>
                  <Button size="sm" variant="destructive" loading={ocupado} onClick={() => quitar(d.id)}>
                    Quitar
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-1">
                  {d.conArchivo && (
                    <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => abrir(d.id)} title={d.archivoNombre ?? undefined}>
                      <ExternalLink aria-hidden />
                      Abrir
                    </Button>
                  )}
                  {puedeEditar && (
                    <>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Editar ${d.etiqueta}`}
                        onClick={() => setFormulario(d)}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Quitar ${d.etiqueta}`}
                        onClick={() => setPorQuitar(d.id)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {formulario && (
        <DocumentoForm
          businessId={businessId}
          dueno={dueno}
          id={id}
          documento={formulario === "nuevo" ? null : formulario}
          categoriaInicial={categoria}
          onCerrar={() => setFormulario(null)}
        />
      )}
    </section>
  );
}

export function DocumentoForm({
  businessId,
  dueno,
  id,
  documento,
  categoriaInicial = null,
  tipoInicial,
  onCerrar,
}: {
  businessId: string;
  dueno: DuenoDeDocumento;
  id: string;
  /** null para agregar uno. */
  documento: DocumentoDeFlota | null;
  categoriaInicial?: CategoriaDeDocumento | null;
  tipoInicial?: TipoDeDocumentoDeFlota;
  onCerrar: () => void;
}) {
  const deTipo = (t: TipoDeDocumentoDeFlota) => CATEGORIA_DE_TIPO[t] ?? "DOCUMENTOS_PERSONALES";
  // Agregando desde una categoria, el primero que le toca; si no hay uno propio, "Otro".
  const [tipo, setTipo] = useState<TipoDeDocumentoDeFlota>(
    documento?.tipo ??
      tipoInicial ??
      (categoriaInicial ? DOCUMENTOS[dueno].find((d) => d.tipo !== "OTRO" && deTipo(d.tipo) === categoriaInicial)?.tipo ?? "OTRO" : DOCUMENTOS[dueno][0].tipo),
  );
  const [categoria, setCategoria] = useState<CategoriaDeDocumento>(documento?.categoria ?? categoriaInicial ?? deTipo(tipo));
  const [error, setError] = useState<string | null>(null);
  const [guardando, startTransition] = useTransition();
  const archivo = useRef<HTMLInputElement>(null);
  const exigeVencimiento = DOCUMENTOS[dueno].some((d) => d.tipo === tipo && d.vence);

  function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    if ((archivo.current?.files?.[0]?.size ?? 0) > MAXIMO) {
      setError("El archivo pesa más de 10 MB.");
      return;
    }
    const texto = (campo: string) => String(datos.get(campo) ?? "").trim() || null;
    const cobertura = texto("cobertura");
    setError(null);
    startTransition(async () => {
      const r = documento
        ? await updateDocumentoAction(businessId, dueno, documento.id, {
            tipo,
            nombre: texto("nombre"),
            numero: texto("numero"),
            entidad: texto("entidad"),
            expedido: texto("expedido"),
            vence: texto("vence"),
            cobertura: cobertura == null ? null : Number(cobertura),
            notas: texto("notas"),
            categoriasLicencia: datos.getAll("categoriasLicencia").map(String),
            categoria: dueno === "CONDUCTOR" ? categoria : null,
          })
        : await addDocumentoAction(businessId, dueno, id, datos);
      if (r.ok) onCerrar();
      else setError(r.message);
    });
  }

  return (
    <Dialog
      title={documento ? "Editar documento" : "Agregar documento"}
      description={documento ? "Para corregir un dato. Si lo renovaste, agrega el nuevo: el anterior queda como historia." : undefined}
      onClose={onCerrar}
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" type="button" onClick={onCerrar}>
            Cancelar
          </Button>
          <Button type="submit" form="flota-documento" loading={guardando}>
            {documento ? "Guardar cambios" : "Guardar documento"}
          </Button>
        </div>
      }
    >
      <form id="flota-documento" onSubmit={guardar} aria-label="Documento" className="grid gap-4 sm:grid-cols-2">
        {error && (
          <Alert variant="error" className="sm:col-span-2">
            {error}
          </Alert>
        )}
        <Field label="Tipo de documento" htmlFor="doc-tipo">
          <SelectNative
            name="tipo"
            value={tipo}
            onChange={(e) => {
              const nuevo = e.target.value as TipoDeDocumentoDeFlota;
              setTipo(nuevo);
              if (nuevo !== "OTRO") setCategoria(deTipo(nuevo));
            }}
          >
            {DOCUMENTOS[dueno].map((d) => (
              <option key={d.tipo} value={d.tipo}>
                {d.label}
              </option>
            ))}
          </SelectNative>
        </Field>
        {dueno === "CONDUCTOR" && (
          <Field label="Categoría" htmlFor="doc-categoria">
            <SelectNative name="categoria" value={categoria} onChange={(e) => setCategoria(e.target.value as CategoriaDeDocumento)}>
              {Object.entries(CATEGORIA).map(([valor, label]) => (
                <option key={valor} value={valor}>
                  {label}
                </option>
              ))}
            </SelectNative>
          </Field>
        )}
        {pideNombre(tipo) && (
          <Field label="¿Cuál? *" htmlFor="doc-nombre">
            <Input className="h-10" name="nombre" required maxLength={80} placeholder={tipo === "OTRO" ? "Extintor, contrato..." : "Manejo defensivo..."} defaultValue={documento ? nombreDe(documento) : ""} />
          </Field>
        )}
        <Field label="Número" htmlFor="doc-numero">
          <Input className="h-10" name="numero" maxLength={60} defaultValue={documento?.numero ?? ""} />
        </Field>
        <Field label="Entidad emisora" htmlFor="doc-entidad">
          <Input
            className="h-10"
            name="entidad"
            maxLength={120}
            placeholder={dueno === "VEHICULO" ? "Aseguradora, CDA..." : "Organismo de tránsito, IPS..."}
            defaultValue={documento?.entidad ?? ""}
          />
        </Field>
        <Field label="Fecha de expedición" htmlFor="doc-expedido">
          <Input className="h-10" name="expedido" type="date" defaultValue={documento?.expedido ?? ""} />
        </Field>
        <Field label={exigeVencimiento ? "Fecha de vencimiento *" : "Fecha de vencimiento"} htmlFor="doc-vence">
          <Input className="h-10" name="vence" type="date" required={exigeVencimiento} defaultValue={documento?.vence ?? ""} />
        </Field>
        {esPoliza(tipo) && (
          <Field label="Monto de cobertura ($)" htmlFor="doc-cobertura">
            <Input className="h-10" name="cobertura" type="number" min={0} max={1e15} placeholder="0" defaultValue={documento?.cobertura ?? ""} />
          </Field>
        )}
        {tipo === "LICENCIA_CONDUCCION" && (
          <fieldset className="sm:col-span-2">
            <legend className="mb-2 text-sm font-medium">Categorías de la licencia</legend>
            <div className="flex flex-wrap gap-2">
              {CATEGORIAS_DE_LICENCIA.map((c) => (
                <label
                  key={c}
                  className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-sm has-checked:border-foreground has-checked:bg-accent"
                >
                  <input type="checkbox" name="categoriasLicencia" value={c} defaultChecked={documento?.categoriasLicencia.includes(c)} />
                  {c}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <Field label="Notas" htmlFor="doc-notas" className="sm:col-span-2">
          <textarea name="notas" rows={2} maxLength={500} placeholder="Observaciones..." defaultValue={documento?.notas ?? ""} className="admin-control h-auto w-full py-2" />
        </Field>
        {!documento && (
          <Field label="Archivo" htmlFor="doc-archivo" hint="PDF o foto, hasta 10 MB." className="sm:col-span-2">
            <input ref={archivo} name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-solid file:border-border file:bg-background file:px-3 file:py-2 file:text-sm file:font-medium" />
          </Field>
        )}
      </form>
    </Dialog>
  );
}
