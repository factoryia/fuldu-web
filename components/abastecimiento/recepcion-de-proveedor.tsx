"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Camera, Download, FileText, Trash2, Upload } from "lucide-react";

import {
  ACCIONES_DE_RECEPCION,
  type AccionesDeRecepcion,
  type Resultado,
} from "@/lib/acciones-de-abastecimiento";
import { hojaDeLaCompra, nombreDeLaHoja } from "@/lib/compra-para-digitar";
import { soloNumeros } from "@/lib/pedido-de-abastecimiento";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
  GuiaDeRecepcion,
  listoParaRecibir,
  type PreparacionDeRecepcion,
} from "@/components/abastecimiento/guia-de-recepcion";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import { Spinner } from "@/components/ui/spinner";
import { Tabs } from "@/components/ui/tabs";
import type {
  EstadoDeRecepcion,
  InsumoDeRecepcion,
  LineaDeRecepcion,
  ProveedorDeRecepcion,
  RecepcionDeProveedor,
  SedeDeRecepcion,
} from "@/types";

/** Lo que admite el servidor (REC-04). */
const PESO_MAXIMO = 15 * 1024 * 1024;
const TIPOS = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];

const ESTADO: Record<
  EstadoDeRecepcion,
  { texto: string; variante: "warning" | "success" | "danger" }
> = {
  POR_REVISAR: { texto: "Por revisar", variante: "warning" },
  RECIBIDA: { texto: "Recibida, falta el POS", variante: "warning" },
  REGISTRADA: { texto: "Registrada en el POS", variante: "success" },
  ANULADA: { texto: "Anulada", variante: "danger" },
};

const cuando = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

const fechaDeFactura = (iso: string | null) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("es-CO", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Sin fecha";

/** 12.5 → «12,5»; 3200 → «3.200». */
export const numero = (n: number) =>
  n.toLocaleString("es-CO", { maximumFractionDigits: 3 });

export const pesos = (n: number) =>
  `$${n.toLocaleString("es-CO", { maximumFractionDigits: 2 })}`;

/** Lo que se escribe en un campo: «12,5» → 12.5; vacio → null. */
function leerNumero(v: string): number | null {
  const limpio = v.trim().replace(",", ".");
  if (!limpio || limpio === ".") return null;
  const n = Number(limpio);
  return Number.isFinite(n) ? n : null;
}

const enCampo = (n: number | null) => (n == null ? "" : String(n).replace(".", ","));

/** «Leído: TOMATE CHONTO X KG · 12,5 kg · $3.200» (REC-05). */
export function textoLeido(l: LineaDeRecepcion): string | null {
  if (!l.readDescription) return null;
  const partes = [l.readDescription];
  if (l.readQuantity != null)
    partes.push(`${numero(l.readQuantity)}${l.readUnit ? ` ${l.readUnit}` : ""}`);
  if (l.readUnitPrice != null) partes.push(pesos(l.readUnitPrice));
  return `Leído: ${partes.join(" · ")}`;
}

/** «12,5 Kilo → 12,5 KILO» / «10 Kl → 40 PORCION 250 GR» (REC-07). */
export function textoDeConversion(l: LineaDeRecepcion): string | null {
  if (l.quantity == null || l.posQuantity == null || !l.itemId) return null;
  return `${numero(l.quantity)} ${l.invoiceUnit ?? ""} → ${numero(l.posQuantity)} ${l.posUnit ?? ""}`
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Recibir proveedor (spec recepcion-de-proveedor.md, REC-03 a REC-08 y
 * REC-12). La sede toma la foto de la factura; Mezzi la lee y propone cada
 * linea con el insumo del maestro y su cantidad en la unidad del POS. Quien
 * recibe confirma o corrige linea por linea y recibe. Recibida no cambia: un
 * error se corrige anulando con razon y recibiendo de nuevo.
 */
export function RecepcionDeProveedorDeSede({
  businessId,
  sedes,
  acciones = ACCIONES_DE_RECEPCION,
}: {
  businessId: string;
  /** Donde puede recibir quien entra (GET /mis-sedes). */
  sedes: SedeDeRecepcion[];
  acciones?: AccionesDeRecepcion;
}) {
  const [sede, setSede] = useState(sedes[0]?.sede ?? "");
  const [proveedores, setProveedores] = useState<ProveedorDeRecepcion[]>([]);
  const [insumos, setInsumos] = useState<InsumoDeRecepcion[]>([]);
  const [recientes, setRecientes] = useState<RecepcionDeProveedor[] | null>(null);
  const [abierta, setAbierta] = useState<RecepcionDeProveedor | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [abriendo, setAbriendo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const foto = useRef<HTMLInputElement>(null);
  const archivo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let vivo = true;
    void Promise.all([acciones.proveedores(businessId), acciones.insumos(businessId)]).then(
      ([p, i]) => {
        if (!vivo) return;
        if (p.ok) setProveedores(p.datos);
        if (i.ok) setInsumos(i.datos);
        const fallo = !p.ok ? p.message : !i.ok ? i.message : null;
        if (fallo) setError(fallo);
      },
    );
    return () => {
      vivo = false;
    };
  }, [businessId, acciones]);

  useEffect(() => {
    if (!sede) return;
    let vivo = true;
    void acciones.recientes(businessId, sede).then((r) => {
      if (!vivo) return;
      if (r.ok) setRecientes(r.datos);
      else setError(r.message);
    });
    return () => {
      vivo = false;
    };
  }, [businessId, sede, acciones]);

  /** La recepcion cambio en el servidor: se ve y la lista la refleja. */
  function alCambiar(r: RecepcionDeProveedor) {
    setAbierta(r);
    setRecientes((rs) =>
      rs ? [r, ...rs.filter((x) => x.id !== r.id)] : [r],
    );
  }

  async function subir(elegido: File) {
    setError(null);
    if (elegido.size > PESO_MAXIMO) {
      setError("El archivo pesa más de 15 MB. Toma la foto de nuevo o sube un PDF más liviano.");
      return;
    }
    if (elegido.type && !TIPOS.includes(elegido.type)) {
      setError("Sube una foto (JPG, PNG, WEBP o HEIC) o un PDF.");
      return;
    }
    setLeyendo(true);
    const r = await acciones.subirFactura(businessId, sede, elegido);
    setLeyendo(false);
    if (r.ok) alCambiar(r.datos);
    else setError(r.message);
  }

  async function abrir(id: string) {
    setAbriendo(id);
    const r = await acciones.ver(businessId, id);
    setAbriendo(null);
    if (r.ok) setAbierta(r.datos);
    else setError(r.message);
  }

  if (abierta) {
    return (
      <div className="space-y-4 max-sm:pb-[calc(6rem+env(safe-area-inset-bottom))]">
        <Button variant="ghost" size="sm" onClick={() => setAbierta(null)}>
          <ArrowLeft aria-hidden /> Volver a las recepciones
        </Button>
        <RevisionDeRecepcion
          key={abierta.id}
          businessId={businessId}
          recepcion={abierta}
          proveedores={proveedores}
          insumos={insumos}
          acciones={acciones}
          alCambiar={alCambiar}
        />
      </div>
    );
  }

  const nombreDeSede = sedes.find((s) => s.sede === sede)?.sedeName ?? sede;

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-xl border border-border bg-card p-4">
        <div className="space-y-1">
          <h2 className="text-base font-medium">Recibir proveedor</h2>
          <p className="text-sm text-muted-foreground">
            Toma la foto de la factura. Mezzi la lee y te propone cada insumo
            con su cantidad en el POS. Tú revisas y recibes.
          </p>
        </div>
        {sedes.length > 1 && (
          <div className="space-y-1.5">
            <label htmlFor="sede-de-recepcion" className="text-sm font-medium">
              Sede
            </label>
            <SelectNative
              id="sede-de-recepcion"
              value={sede}
              disabled={leyendo}
              onChange={(e) => {
                setSede(e.target.value);
                setRecientes(null);
              }}
            >
              {sedes.map((s) => (
                <option key={s.sede} value={s.sede}>
                  {s.sedeName}
                </option>
              ))}
            </SelectNative>
          </div>
        )}
        {leyendo ? (
          <div
            role="status"
            className="flex items-center gap-3 rounded-lg border border-border bg-muted p-4 text-sm"
          >
            <Spinner className="size-5" />
            <div>
              <p className="font-medium">Leyendo la factura…</p>
              <p className="text-muted-foreground">
                Puede tardar hasta un minuto. No cierres esta pantalla.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              ref={foto}
              type="file"
              accept="image/*,application/pdf"
              capture="environment"
              aria-label="Foto de la factura"
              className="sr-only"
              onChange={(e) => {
                const elegido = e.target.files?.[0];
                e.target.value = "";
                if (elegido) void subir(elegido);
              }}
            />
            <input
              ref={archivo}
              type="file"
              accept="image/*,application/pdf"
              aria-label="Archivo de la factura"
              className="sr-only"
              onChange={(e) => {
                const elegido = e.target.files?.[0];
                e.target.value = "";
                if (elegido) void subir(elegido);
              }}
            />
            {/* En celular, apilados y a todo el ancho; el de la foto, bien alto. */}
            <Button
              size="lg"
              className="flex-1 max-sm:h-14 max-sm:w-full max-sm:flex-none max-sm:text-base max-sm:[&_svg]:size-5"
              disabled={!sede}
              onClick={() => foto.current?.click()}
            >
              <Camera aria-hidden /> Tomar foto de la factura
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="flex-1 max-sm:h-12 max-sm:w-full max-sm:flex-none max-sm:text-base"
              disabled={!sede}
              onClick={() => archivo.current?.click()}
            >
              <Upload aria-hidden /> Subir foto o PDF
            </Button>
          </div>
        )}
        {error && <Alert variant="error">{error}</Alert>}
      </section>

      <section className="space-y-3" aria-label="Recepciones recientes">
        <h3 className="text-sm font-medium">Recientes en {nombreDeSede}</h3>
        {recientes === null ? (
          <p className="text-sm text-muted-foreground">Leyendo las recepciones…</p>
        ) : recientes.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Todavía no hay recepciones en esta sede.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {recientes.map((r) => {
              const estado = ESTADO[r.status];
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => void abrir(r.id)}
                    disabled={abriendo !== null}
                    className="flex w-full items-center justify-between gap-3 p-3 text-left text-sm hover:bg-muted disabled:opacity-60"
                  >
                    <span className="min-w-0 space-y-0.5">
                      <span className="block truncate font-medium">
                        {r.supplier?.name ?? r.readSupplier ?? "Sin proveedor"}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {r.invoiceNumber ? `Factura ${r.invoiceNumber}` : "Sin número"} ·{" "}
                        {fechaDeFactura(r.invoiceDate)} ·{" "}
                        {r.lines.length === 1 ? "1 línea" : `${r.lines.length} líneas`}
                      </span>
                    </span>
                    {abriendo === r.id ? (
                      <Spinner />
                    ) : (
                      <Badge variant={estado.variante}>{estado.texto}</Badge>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

type Ocupado =
  | "factura"
  | "agregar"
  | "recibir"
  | "anular"
  | "registrar"
  | "soporte"
  | `linea:${string}`
  | null;

/** Una recepcion abierta: la factura al lado del encabezado y las lineas. */
function RevisionDeRecepcion({
  businessId,
  recepcion,
  proveedores,
  insumos,
  acciones,
  alCambiar,
}: {
  businessId: string;
  recepcion: RecepcionDeProveedor;
  proveedores: ProveedorDeRecepcion[];
  insumos: InsumoDeRecepcion[];
  acciones: AccionesDeRecepcion;
  alCambiar: (r: RecepcionDeProveedor) => void;
}) {
  const [ocupado, setOcupado] = useState<Ocupado>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [razon, setRazon] = useState("");
  const edita = recepcion.status === "POR_REVISAR";
  const noLeida = recepcion.reading === "NO_LEIDA";
  const estado = ESTADO[recepcion.status];
  const id = recepcion.id;

  async function hacer(
    que: NonNullable<Ocupado>,
    llamada: () => Promise<Resultado<RecepcionDeProveedor>>,
    listo: string,
  ): Promise<boolean> {
    setOcupado(que);
    const r = await llamada();
    setOcupado(null);
    if (r.ok) {
      alCambiar(r.datos);
      toast.success(listo);
      return true;
    }
    toast.error(r.message);
    return false;
  }

  const formularioDeLinea = edita && (
    <AgregarLinea
      insumos={insumos}
      destacado={noLeida}
      ocupado={ocupado === "agregar"}
      bloqueado={ocupado !== null}
      alAgregar={(linea) =>
        hacer("agregar", () => acciones.agregarLinea(businessId, id, linea), "Línea agregada.")
      }
    />
  );

  return (
    <section aria-label="Recepción de proveedor" className="space-y-4">
      <div className="space-y-1">
        <h2 className="flex flex-wrap items-center gap-2 text-base font-medium">
          {recepcion.sedeName}
          <Badge variant={estado.variante}>{estado.texto}</Badge>
        </h2>
        <p className="text-xs text-muted-foreground">
          Subida {recepcion.createdByName ? `por ${recepcion.createdByName} ` : ""}el{" "}
          {cuando(recepcion.createdAt)}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Factura recepcion={recepcion} />

        <div className="space-y-4">
          {noLeida && edita && (
            <Alert variant="warning" title="No pude leer la factura. Escribe lo que llegó.">
              Elige el proveedor, el número y agrega cada insumo abajo.
            </Alert>
          )}

          <Encabezado
            key={`${recepcion.supplier?.id}:${recepcion.invoiceNumber}:${recepcion.invoiceDate}`}
            recepcion={recepcion}
            proveedores={proveedores}
            edita={edita}
            ocupado={ocupado === "factura"}
            bloqueado={ocupado !== null}
            alGuardar={(factura) =>
              void hacer(
                "factura",
                () => acciones.guardarFactura(businessId, id, factura),
                "Factura guardada.",
              )
            }
          />

          {noLeida && formularioDeLinea}

          <div className="space-y-2">
            <h3 className="text-sm font-medium">
              Lo que llegó{" "}
              <span className="font-normal text-muted-foreground">
                ({recepcion.lines.length === 1 ? "1 línea" : `${recepcion.lines.length} líneas`})
              </span>
            </h3>
            {recepcion.lines.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sin líneas todavía.</p>
            ) : (
              <ul className="space-y-2">
                {recepcion.lines.map((l) => (
                  <Linea
                    key={`${l.id}:${l.itemId}:${l.quantity}:${l.unitPrice}`}
                    linea={l}
                    insumos={insumos}
                    edita={edita}
                    ocupado={ocupado === `linea:${l.id}`}
                    bloqueado={ocupado !== null}
                    alCorregir={(linea) =>
                      void hacer(
                        `linea:${l.id}`,
                        () => acciones.corregirLinea(businessId, id, l.id, linea),
                        "Línea guardada.",
                      )
                    }
                    alQuitar={() =>
                      void hacer(
                        `linea:${l.id}`,
                        () => acciones.quitarLinea(businessId, id, l.id),
                        "Línea quitada.",
                      )
                    }
                  />
                ))}
              </ul>
            )}
          </div>

          {!noLeida && formularioDeLinea}

          {edita && (
            <div className="space-y-2 border-t border-border pt-3">
              {recepcion.missing.length > 0 && (
                <div className="text-sm" aria-live="polite">
                  <p className="font-medium">Falta para recibir:</p>
                  <ul className="list-disc pl-5 text-muted-foreground">
                    {recepcion.missing.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
              {confirmando ? (
                <>
                  <p className="text-sm font-medium">
                    ¿Recibir esta factura? Después no se cambia: un error se
                    corrige anulando.
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={ocupado !== null}
                      onClick={() => setConfirmando(false)}
                    >
                      Cancelar
                    </Button>
                    <Button
                      className="flex-1"
                      loading={ocupado === "recibir"}
                      onClick={() =>
                        void hacer(
                          "recibir",
                          () => acciones.recibir(businessId, id),
                          "Recepción recibida.",
                        ).then(() => setConfirmando(false))
                      }
                    >
                      Sí, recibir
                    </Button>
                  </div>
                </>
              ) : (
                <Button
                  size="lg"
                  className="w-full"
                  disabled={recepcion.missing.length > 0 || ocupado !== null}
                  onClick={() => setConfirmando(true)}
                >
                  Recibir
                </Button>
              )}
            </div>
          )}

          {recepcion.status === "RECIBIDA" && (
            <>
              <Alert variant="success" title="Recibida">
                {recepcion.receivedByName ? `Por ${recepcion.receivedByName}` : "Recibida"}
                {recepcion.receivedAt ? ` el ${cuando(recepcion.receivedAt)}` : ""}. Ya
                no se cambia; si hay un error, anúlala y recibe de nuevo.
              </Alert>
              <RegistrarEnElPos
                recepcion={recepcion}
                ocupado={ocupado === "registrar"}
                bloqueado={ocupado !== null}
                alRegistrar={(numero, desprendible) =>
                  hacer(
                    "registrar",
                    () => acciones.registrarEnElPos(businessId, id, numero, desprendible),
                    "Compra registrada en el POS.",
                  )
                }
              />
            </>
          )}

          {recepcion.status === "REGISTRADA" && (
            <CompraRegistrada
              recepcion={recepcion}
              ocupado={ocupado === "soporte"}
              bloqueado={ocupado !== null}
              alPedirSoporte={async () => {
                setOcupado("soporte");
                const r = await acciones.soporte(businessId, id);
                setOcupado(null);
                if (r.ok) window.open(r.datos.url, "_blank", "noopener");
                else toast.error(r.message);
              }}
            />
          )}

          {recepcion.status === "ANULADA" && (
            <Alert variant="error" title="Anulada">
              {recepcion.voidedByName ? `Por ${recepcion.voidedByName}` : "Anulada"}
              {recepcion.voidedAt ? ` el ${cuando(recepcion.voidedAt)}` : ""}
              {recepcion.voidReason ? `: ${recepcion.voidReason}` : "."}
            </Alert>
          )}

          {recepcion.status !== "ANULADA" &&
            recepcion.status !== "REGISTRADA" &&
            (anulando ? (
              <form
                className="space-y-2 rounded-lg border border-border p-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!razon.trim()) return;
                  void hacer(
                    "anular",
                    () => acciones.anular(businessId, id, razon.trim()),
                    "Recepción anulada.",
                  ).then((ok) => ok && setAnulando(false));
                }}
              >
                <label htmlFor="razon-para-anular" className="block text-sm font-medium">
                  ¿Por qué se anula?
                </label>
                <textarea
                  id="razon-para-anular"
                  required
                  maxLength={500}
                  rows={2}
                  value={razon}
                  onChange={(e) => setRazon(e.target.value)}
                  className="admin-control w-full"
                  placeholder="Ej. La cantidad del tomate quedó mal."
                />
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={ocupado !== null}
                    onClick={() => {
                      setAnulando(false);
                      setRazon("");
                    }}
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant="destructive"
                    className="flex-1"
                    loading={ocupado === "anular"}
                    disabled={!razon.trim() || ocupado !== null}
                  >
                    Anular recepción
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                variant={edita ? "ghost" : "outline"}
                size="sm"
                disabled={ocupado !== null}
                onClick={() => setAnulando(true)}
              >
                Anular
              </Button>
            ))}
        </div>
      </div>
    </section>
  );
}

function descargarHoja(nombre: string, texto: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * REC-13 y REC-14: la hoja para digitar la compra en el POS y, ya digitada, el
 * numero de la entrada con la foto del desprendible. Sin los dos no se registra.
 */
function RegistrarEnElPos({
  recepcion,
  ocupado,
  bloqueado,
  alRegistrar,
}: {
  recepcion: RecepcionDeProveedor;
  ocupado: boolean;
  bloqueado: boolean;
  alRegistrar: (numero: string, desprendible: File) => Promise<boolean>;
}) {
  const [numeroPos, setNumeroPos] = useState("");
  const [desprendible, setDesprendible] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sinCodigo = recepcion.lines.filter((l) => l.posQuantity != null && !l.posCode).length;

  function elegir(archivo: File | null) {
    setError(null);
    if (!archivo) return setDesprendible(null);
    if (!TIPOS.includes(archivo.type)) {
      setDesprendible(null);
      return setError("Sube una foto (JPG, PNG) o un PDF del desprendible.");
    }
    if (archivo.size > PESO_MAXIMO) {
      setDesprendible(null);
      return setError("El archivo pesa más de 15 MB.");
    }
    setDesprendible(archivo);
  }

  return (
    <section
      aria-label="Registrar en el POS"
      className="space-y-3 rounded-lg border border-border p-3"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-medium">Registrar la compra en el POS</h3>
        <p className="text-xs text-muted-foreground">
          Descarga la hoja, digita la compra en el POS y escribe aquí el número de
          la entrada con la foto del desprendible.
        </p>
      </div>
      <Button
        variant="outline"
        className="w-full"
        onClick={() => descargarHoja(nombreDeLaHoja(recepcion), hojaDeLaCompra(recepcion))}
      >
        <Download aria-hidden /> Descargar para digitar en el POS
      </Button>
      {sinCodigo > 0 && (
        <p className="text-xs text-muted-foreground">
          {sinCodigo === 1
            ? "1 insumo no tiene código del POS en el maestro: búscalo por nombre."
            : `${sinCodigo} insumos no tienen código del POS en el maestro: búscalos por nombre.`}
        </p>
      )}
      <form
        className="space-y-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!numeroPos.trim()) return setError("Escribe el número de la entrada que dio el POS.");
          if (!desprendible) return setError("Sube la foto del desprendible del POS.");
          void alRegistrar(numeroPos.trim(), desprendible);
        }}
      >
        <label htmlFor="numero-del-pos" className="block text-sm font-medium">
          Número de la entrada en el POS
        </label>
        <Input
          id="numero-del-pos"
          value={numeroPos}
          maxLength={40}
          onChange={(e) => {
            setError(null);
            setNumeroPos(e.target.value);
          }}
          placeholder="Ej. EC-5501"
        />
        <label htmlFor="desprendible-del-pos" className="block text-sm font-medium">
          Foto del desprendible
        </label>
        <input
          id="desprendible-del-pos"
          type="file"
          accept={TIPOS.join(",")}
          className="block w-full text-sm"
          onChange={(e) => elegir(e.target.files?.[0] ?? null)}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="w-full"
          loading={ocupado}
          disabled={bloqueado || !numeroPos.trim() || !desprendible}
        >
          Registrar en el POS
        </Button>
      </form>
    </section>
  );
}

/** REC-14 y REC-15: la compra ya digitada, con el desprendible y el soporte en PDF. */
function CompraRegistrada({
  recepcion,
  ocupado,
  bloqueado,
  alPedirSoporte,
}: {
  recepcion: RecepcionDeProveedor;
  ocupado: boolean;
  bloqueado: boolean;
  alPedirSoporte: () => Promise<void>;
}) {
  const registro = recepcion.posEntry;
  return (
    <div className="space-y-3">
      <Alert variant="success" title={`Registrada en el POS${registro ? `: entrada ${registro.posNumber}` : ""}`}>
        {registro?.registeredByName ? `Por ${registro.registeredByName}` : "Registrada"}
        {registro ? ` el ${cuando(registro.registeredAt)}` : ""}. Ya no se cambia
        en Mezzi.
      </Alert>
      <div className="flex flex-wrap gap-2">
        {registro?.supportUrl ? (
          <a
            href={registro.supportUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm underline underline-offset-2"
          >
            <FileText className="size-4" aria-hidden /> Soporte en PDF
          </a>
        ) : (
          <Button
            variant="outline"
            loading={ocupado}
            disabled={bloqueado}
            onClick={() => void alPedirSoporte()}
          >
            <FileText aria-hidden /> Armar el soporte en PDF
          </Button>
        )}
        {registro?.slipUrl && (
          <a
            href={registro.slipUrl}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 text-sm underline underline-offset-2"
          >
            Ver el desprendible
          </a>
        )}
      </div>
    </div>
  );
}

/** La foto de la factura, o el enlace al PDF. */
function Factura({ recepcion }: { recepcion: RecepcionDeProveedor }) {
  const url = recepcion.invoiceUrl;
  if (!url) {
    return (
      <div className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
        La factura no está disponible ahora.
      </div>
    );
  }
  if (recepcion.invoiceMime === "application/pdf") {
    return (
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 self-start rounded-xl border border-border p-4 text-sm underline underline-offset-2"
      >
        <FileText className="size-4" aria-hidden /> Abrir el PDF de la factura
      </a>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block self-start">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt="Foto de la factura"
        className="max-h-[70vh] w-full rounded-xl border border-border object-contain"
      />
    </a>
  );
}

/** Proveedor, numero y fecha de la factura. */
function Encabezado({
  recepcion,
  proveedores,
  edita,
  ocupado,
  bloqueado,
  alGuardar,
}: {
  recepcion: RecepcionDeProveedor;
  proveedores: ProveedorDeRecepcion[];
  edita: boolean;
  ocupado: boolean;
  bloqueado: boolean;
  alGuardar: (f: { supplierId: string | null; invoiceNumber: string | null; invoiceDate: string | null }) => void;
}) {
  const [proveedor, setProveedor] = useState(recepcion.supplier?.id ?? "");
  const [numeroDeFactura, setNumero] = useState(recepcion.invoiceNumber ?? "");
  const [fecha, setFecha] = useState(recepcion.invoiceDate ?? "");
  const leido = recepcion.readSupplier
    ? `Leído: ${recepcion.readSupplier}${recepcion.readNit ? ` · NIT ${recepcion.readNit}` : ""}`
    : null;

  if (!edita) {
    return (
      <dl className="grid gap-2 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-3">
        <div>
          <dt className="text-xs text-muted-foreground">Proveedor</dt>
          <dd>{recepcion.supplier?.name ?? "Sin proveedor"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Factura</dt>
          <dd>{recepcion.invoiceNumber ?? "Sin número"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Fecha</dt>
          <dd>{fechaDeFactura(recepcion.invoiceDate)}</dd>
        </div>
      </dl>
    );
  }

  const cambio =
    proveedor !== (recepcion.supplier?.id ?? "") ||
    numeroDeFactura.trim() !== (recepcion.invoiceNumber ?? "") ||
    fecha !== (recepcion.invoiceDate ?? "");
  const opciones = proveedores.filter((p) => p.enabled || p.id === recepcion.supplier?.id);

  return (
    <form
      className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        alGuardar({
          supplierId: proveedor || null,
          invoiceNumber: numeroDeFactura.trim() || null,
          invoiceDate: fecha || null,
        });
      }}
    >
      <div className="space-y-1.5 sm:col-span-3">
        <label htmlFor="proveedor-de-recepcion" className="text-sm font-medium">
          Proveedor
        </label>
        <SelectNative
          id="proveedor-de-recepcion"
          value={proveedor}
          onChange={(e) => setProveedor(e.target.value)}
        >
          <option value="">Elige el proveedor</option>
          {opciones.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.nit ? ` · NIT ${p.nit}` : ""}
            </option>
          ))}
        </SelectNative>
        {leido && <p className="text-xs text-muted-foreground">{leido}</p>}
      </div>
      <div className="space-y-1.5">
        <label htmlFor="numero-de-factura" className="text-sm font-medium">
          Número de factura
        </label>
        <Input
          id="numero-de-factura"
          autoComplete="off"
          maxLength={40}
          value={numeroDeFactura}
          onChange={(e) => setNumero(e.target.value)}
        />
      </div>
      <div className="min-w-0 space-y-1.5">
        <label htmlFor="fecha-de-factura" className="text-sm font-medium">
          Fecha
        </label>
        <Input
          id="fecha-de-factura"
          type="date"
          // En iOS la fecha se sale del recuadro si conserva su apariencia nativa.
          className="max-sm:block max-sm:min-w-0 max-sm:max-w-full max-sm:appearance-none"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
        />
      </div>
      <div className="flex items-end">
        <Button
          type="submit"
          variant="outline"
          className="w-full"
          loading={ocupado}
          disabled={!cambio || bloqueado}
        >
          Guardar factura
        </Button>
      </div>
    </form>
  );
}

/** Una linea: lo leido al lado del insumo elegido y su cantidad en el POS. */
function Linea({
  linea: l,
  insumos,
  edita,
  ocupado,
  bloqueado,
  alCorregir,
  alQuitar,
}: {
  linea: LineaDeRecepcion;
  insumos: InsumoDeRecepcion[];
  edita: boolean;
  ocupado: boolean;
  bloqueado: boolean;
  alCorregir: (l: { itemId: string | null; quantity: number | null; unitPrice: number | null }) => void;
  alQuitar: () => void;
}) {
  const [cantidad, setCantidad] = useState(enCampo(l.quantity));
  const [precio, setPrecio] = useState(enCampo(l.unitPrice));
  const leido = textoLeido(l);
  const conversion = textoDeConversion(l);
  const n = l.position;
  const cambio =
    leerNumero(cantidad) !== l.quantity || leerNumero(precio) !== l.unitPrice;
  // El insumo de la linea puede estar deshabilitado en el maestro: igual se ve.
  const opciones =
    l.itemId && !insumos.some((i) => i.id === l.itemId)
      ? [...insumos, { id: l.itemId, name: l.itemName ?? "Insumo", invoiceUnit: l.invoiceUnit } as InsumoDeRecepcion]
      : insumos;

  const guardar = (itemId: string | null) =>
    alCorregir({ itemId, quantity: leerNumero(cantidad), unitPrice: leerNumero(precio) });

  return (
    <li
      data-atencion={l.attention ? "" : undefined}
      aria-label={`Línea ${n}`}
      className={cn(
        "space-y-2 rounded-xl border bg-card p-3 text-sm",
        l.attention ? "border-amber-600 bg-amber-500/5" : "border-border",
      )}
    >
      <p className="text-xs text-muted-foreground">{leido ?? "Escrita a mano"}</p>

      {edita ? (
        <form
          className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_8rem_auto]"
          onSubmit={(e) => {
            e.preventDefault();
            guardar(l.itemId);
          }}
        >
          <SelectNative
            className="max-sm:col-span-2"
            aria-label={`Insumo de la línea ${n}`}
            value={l.itemId ?? ""}
            disabled={bloqueado}
            onChange={(e) => guardar(e.target.value || null)}
          >
            <option value="">Elige el insumo</option>
            {opciones.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
                {i.invoiceUnit ? ` (${i.invoiceUnit})` : ""}
              </option>
            ))}
          </SelectNative>
          <label className="min-w-0 max-sm:space-y-1 sm:contents">
            <span className="block text-xs text-muted-foreground sm:hidden">Cantidad</span>
            <Input
              aria-label={`Cantidad de la línea ${n}${l.invoiceUnit ? ` en ${l.invoiceUnit}` : ""}`}
              inputMode="decimal"
              autoComplete="off"
              placeholder={l.invoiceUnit ?? "Cantidad"}
              value={cantidad}
              onChange={(e) => setCantidad(soloNumeros(e.target.value))}
            />
          </label>
          <label className="min-w-0 max-sm:space-y-1 sm:contents">
            <span className="block text-xs text-muted-foreground sm:hidden">Precio</span>
            <Input
              aria-label={`Precio unitario de la línea ${n}`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="Precio"
              value={precio}
              onChange={(e) => setPrecio(soloNumeros(e.target.value))}
            />
          </label>
          <div className="flex gap-1 max-sm:col-span-2">
            {cambio && (
              <Button type="submit" variant="outline" loading={ocupado} disabled={bloqueado}>
                Guardar
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Quitar la línea ${n}`}
              disabled={bloqueado}
              onClick={alQuitar}
            >
              <Trash2 aria-hidden />
            </Button>
          </div>
        </form>
      ) : (
        <p className="font-medium">
          {l.itemName ?? "Sin insumo"}
          {l.quantity != null && (
            <span className="font-normal text-muted-foreground">
              {" "}
              · {numero(l.quantity)} {l.invoiceUnit ?? ""}
              {l.unitPrice != null ? ` · ${pesos(l.unitPrice)}` : ""}
            </span>
          )}
        </p>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {conversion && (
          <span className="tabular-nums">
            En el POS: <span className="font-medium">{conversion}</span>
          </span>
        )}
        {l.correctedByName && (
          <span className="text-muted-foreground">Corregido por {l.correctedByName}</span>
        )}
      </div>
      {l.attention && (
        <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
          Necesita tu atención: {l.attention}
        </p>
      )}
    </li>
  );
}

/** Una linea escrita a mano. Destacada cuando Mezzi no pudo leer la factura (REC-06). */
function AgregarLinea({
  insumos,
  destacado,
  ocupado,
  bloqueado,
  alAgregar,
}: {
  insumos: InsumoDeRecepcion[];
  destacado: boolean;
  ocupado: boolean;
  bloqueado: boolean;
  alAgregar: (l: { itemId: string | null; quantity: number | null; unitPrice: number | null }) => Promise<boolean>;
}) {
  const [insumo, setInsumo] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [precio, setPrecio] = useState("");
  const unidad = insumos.find((i) => i.id === insumo)?.invoiceUnit;

  return (
    <form
      aria-label="Agregar una línea"
      className={cn(
        "space-y-2 rounded-xl border p-3",
        destacado ? "border-foreground bg-card" : "border-dashed border-border",
      )}
      onSubmit={(e) => {
        e.preventDefault();
        void alAgregar({
          itemId: insumo || null,
          quantity: leerNumero(cantidad),
          unitPrice: leerNumero(precio),
        }).then((ok) => {
          if (!ok) return;
          setInsumo("");
          setCantidad("");
          setPrecio("");
        });
      }}
    >
      <p className="text-sm font-medium">Agregar una línea</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_7rem_8rem_auto]">
        <SelectNative
          className="max-sm:col-span-2"
          aria-label="Insumo de la línea nueva"
          value={insumo}
          onChange={(e) => setInsumo(e.target.value)}
        >
          <option value="">Elige el insumo</option>
          {insumos.map((i) => (
            <option key={i.id} value={i.id}>
              {i.name}
              {i.invoiceUnit ? ` (${i.invoiceUnit})` : ""}
            </option>
          ))}
        </SelectNative>
        <label className="min-w-0 max-sm:space-y-1 sm:contents">
          <span className="block text-xs text-muted-foreground sm:hidden">Cantidad</span>
          <Input
            aria-label="Cantidad de la línea nueva"
            inputMode="decimal"
            autoComplete="off"
            placeholder={unidad ?? "Cantidad"}
            value={cantidad}
            onChange={(e) => setCantidad(soloNumeros(e.target.value))}
          />
        </label>
        <label className="min-w-0 max-sm:space-y-1 sm:contents">
          <span className="block text-xs text-muted-foreground sm:hidden">Precio</span>
          <Input
            aria-label="Precio unitario de la línea nueva"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Precio"
            value={precio}
            onChange={(e) => setPrecio(soloNumeros(e.target.value))}
          />
        </label>
        <Button
          className="max-sm:col-span-2"
          type="submit"
          variant="outline"
          loading={ocupado}
          disabled={!insumo || !leerNumero(cantidad) || bloqueado}
        >
          Agregar
        </Button>
      </div>
    </form>
  );
}

/**
 * La pantalla de Abastecimiento con «Recibir proveedor» al lado del pedido: para
 * quien puede recibir en alguna sede (REC-03) y para quien lo configura, que ve
 * lo que falta. A los demas, sin sedes, el pedido les queda solo y sin pestanas.
 */
export function ConRecibirProveedor({
  businessId,
  sedes,
  preparacion = null,
  inicial,
  children,
}: {
  businessId: string;
  sedes: SedeDeRecepcion[];
  /** Solo para quien edita Abastecimiento; null si no lo es o no se pudo leer. */
  preparacion?: PreparacionDeRecepcion | null;
  /** El `ver` de la direccion: «recibir» abre en esa pestana. */
  inicial?: string;
  /** Lo de siempre: el pedido de la sede. */
  children: React.ReactNode;
}) {
  const [pestana, setPestana] = useState<"pedido" | "recibir">(
    inicial === "recibir" ? "recibir" : "pedido",
  );
  if (sedes.length === 0 && !preparacion) return <>{children}</>;

  function cambiar(id: string) {
    setPestana(id as "pedido" | "recibir");
    // En la direccion, para volver aqui con «atras» despues de resolver un paso.
    const params = new URLSearchParams(window.location.search);
    params.set("ver", id);
    window.history.replaceState(null, "", `${window.location.pathname}?${params}`);
  }

  return (
    <div className="space-y-4">
      <Tabs
        className="pt-4"
        tabs={[
          { id: "pedido", label: "Pedido de la sede" },
          { id: "recibir", label: "Recibir proveedor" },
        ]}
        active={pestana}
        onChange={cambiar}
      />
      {/* El pedido no se desmonta: lo contado no se pierde al ir a recibir. */}
      <div hidden={pestana !== "pedido"}>{children}</div>
      {pestana === "recibir" && (
        <>
          {preparacion && <LoQueFalta preparacion={preparacion} recibe={sedes.length > 0} />}
          {sedes.length > 0 && <RecepcionDeProveedorDeSede businessId={businessId} sedes={sedes} />}
        </>
      )}
    </div>
  );
}

function LoQueFalta({
  preparacion,
  recibe,
}: {
  preparacion: PreparacionDeRecepcion;
  /** Si quien entra puede recibir en alguna sede. */
  recibe: boolean;
}) {
  const sinConversion = preparacion.productos?.sinConversion ?? 0;
  if (!listoParaRecibir(preparacion)) return <GuiaDeRecepcion preparacion={preparacion} />;
  return (
    <>
      {!recibe && (
        <Alert title="Todo está listo, pero tú no recibes en ninguna sede">
          Recibe quien tiene asignada una sede activa. Asígnala en{" "}
          <Link href="/stock?ver=pedidos" className="underline underline-offset-4">
            Stock, en «Pedidos»
          </Link>
          .
        </Alert>
      )}
      {sinConversion > 0 && (
        <p className="text-sm text-muted-foreground">
          {sinConversion === 1
            ? "A 1 producto le falta decir cuánto trae."
            : `A ${sinConversion} productos les falta decir cuánto traen.`}{" "}
          <Link href="/stock/maestro?conversion=falta" className="underline underline-offset-4">
            Completar productos
          </Link>
        </p>
      )}
    </>
  );
}
