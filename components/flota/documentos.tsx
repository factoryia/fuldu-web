"use client";

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";

import { addDocumentoAction, deleteDocumentoAction, getArchivoAction, getDocumentosAction } from "@/lib/actions/flota";
import { DOCUMENTOS, fechaCorta, reemplazados } from "@/lib/flota";
import { AvisoBadge } from "@/components/flota/aviso-badge";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AvisoDeFlota, DocumentoDeFlota, DuenoDeDocumento, TipoDeDocumentoDeFlota } from "@/types";

const MAXIMO = 10 * 1024 * 1024;

/**
 * Los documentos de un vehiculo o de un conductor.
 *
 * No se editan: al renovar se agrega el nuevo y el anterior queda como
 * historia. El archivo es privado: cada apertura pide un enlace de 5 minutos.
 */
export function DocumentosDeFicha({
  businessId,
  dueno,
  id,
  nombre,
  avisos,
  puedeEditar,
  onCerrar,
}: {
  businessId: string;
  dueno: DuenoDeDocumento;
  id: string;
  nombre: string;
  avisos: readonly AvisoDeFlota[];
  puedeEditar: boolean;
  onCerrar: () => void;
}) {
  const [documentos, setDocumentos] = useState<DocumentoDeFlota[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [agregando, setAgregando] = useState(false);
  const [porQuitar, setPorQuitar] = useState<string | null>(null);
  const [ocupado, startTransition] = useTransition();

  useEffect(() => {
    let vivo = true;
    getDocumentosAction(businessId, dueno, id).then((r) => {
      if (!vivo) return;
      if (r.ok) setDocumentos(r.datos);
      else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, dueno, id]);

  const viejos = useMemo(() => reemplazados(documentos ?? []), [documentos]);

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
      if (r.ok) setDocumentos((antes) => antes?.filter((d) => d.id !== documentoId) ?? null);
      else setError(r.message);
    });
  }

  return (
    <Dialog title={`Documentos de ${nombre}`} onClose={onCerrar} size="lg">
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}
        {avisos.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {avisos.map((a) => (
              <AvisoBadge key={a.documento} aviso={a} conDocumento />
            ))}
          </div>
        )}

        {documentos === null ? (
          !error && <p className="text-sm text-muted-foreground">Cargando…</p>
        ) : documentos.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay documentos cargados.</p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {documentos.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                <div className="min-w-0 flex-1 basis-48">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    {d.etiqueta}
                    {viejos.has(d.id) && <Badge>Anterior</Badge>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {[d.vence ? `Vence ${fechaCorta(d.vence)}` : "Sin vencimiento", d.entidad, d.numero]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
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
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-muted-foreground"
                        aria-label={`Quitar ${d.etiqueta}`}
                        onClick={() => setPorQuitar(d.id)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        {puedeEditar &&
          documentos !== null &&
          (agregando ? (
            <NuevoDocumento
              businessId={businessId}
              dueno={dueno}
              id={id}
              onCancelar={() => setAgregando(false)}
              onAgregado={(d) => {
                setDocumentos((antes) => [d, ...(antes ?? [])]);
                setAgregando(false);
              }}
            />
          ) : (
            <Button variant="outline" onClick={() => setAgregando(true)}>
              <Plus aria-hidden />
              Agregar documento
            </Button>
          ))}
      </div>
    </Dialog>
  );
}

function NuevoDocumento({
  businessId,
  dueno,
  id,
  onCancelar,
  onAgregado,
}: {
  businessId: string;
  dueno: DuenoDeDocumento;
  id: string;
  onCancelar: () => void;
  onAgregado: (d: DocumentoDeFlota) => void;
}) {
  const [tipo, setTipo] = useState<TipoDeDocumentoDeFlota>(DOCUMENTOS[dueno][0].tipo);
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
    setError(null);
    startTransition(async () => {
      const r = await addDocumentoAction(businessId, dueno, id, datos);
      if (r.ok) onAgregado(r.datos);
      else setError(r.message);
    });
  }

  return (
    <form onSubmit={guardar} aria-label="Nuevo documento" className="grid gap-4 rounded-xl border border-border p-4 sm:grid-cols-2">
      {error && (
        <Alert variant="error" className="sm:col-span-2">
          {error}
        </Alert>
      )}
      <Field label="Documento" htmlFor="doc-tipo">
        <SelectNative name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value as TipoDeDocumentoDeFlota)}>
          {DOCUMENTOS[dueno].map((d) => (
            <option key={d.tipo} value={d.tipo}>
              {d.label}
            </option>
          ))}
        </SelectNative>
      </Field>
      {tipo === "OTRO" && (
        <Field label="¿Cuál? *" htmlFor="doc-nombre">
          <Input name="nombre" required maxLength={80} />
        </Field>
      )}
      <Field label={exigeVencimiento ? "Vence *" : "Vence"} htmlFor="doc-vence">
        <Input name="vence" type="date" required={exigeVencimiento} />
      </Field>
      <Field label="Expedido" htmlFor="doc-expedido">
        <Input name="expedido" type="date" />
      </Field>
      <Field label="Número" htmlFor="doc-numero">
        <Input name="numero" maxLength={60} />
      </Field>
      <Field label="Entidad" htmlFor="doc-entidad">
        <Input name="entidad" maxLength={120} />
      </Field>
      <Field label="Archivo" htmlFor="doc-archivo" hint="PDF o foto, hasta 10 MB." className="sm:col-span-2">
        <input ref={archivo} name="file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className="block w-full text-sm" />
      </Field>
      <div className="flex justify-end gap-2 sm:col-span-2">
        <Button variant="ghost" type="button" onClick={onCancelar}>
          Cancelar
        </Button>
        <Button type="submit" loading={guardando}>
          Guardar documento
        </Button>
      </div>
    </form>
  );
}
