"use client";

import { conLoQueSale, soloNumeroDeTraslado } from "@/lib/traslado-del-pedido";
import { useEffect, useRef, useState } from "react";
import { Check, Download, Printer, Upload } from "lucide-react";

import type { AccionesDeTraslado } from "@/lib/acciones-de-abastecimiento";
import {
  ESTADO_DEL_TRASLADO,
  type MaestroDelDia,
  hojaParaDigitar,
  textoDeLoQueFalta,
} from "@/lib/documentos-del-traslado";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Input } from "@/components/ui/input";
import type {
  DocumentoDelTraslado,
  PedidoDeAbastecimiento,
  TrasladoDelPedido,
} from "@/types";

const cuando = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function descargar(nombre: string, texto: string) {
  const url = URL.createObjectURL(
    new Blob([texto], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Bodega · documentos y envio del traslado (reunion del 11 nov 2026; TRA-01 a
 * TRA-06). Por cada sede: el numero que dio el POS, la tirilla para que firme
 * el conductor, las fotos de la tirilla firmada y de la planilla de calidad, y
 * «Enviar traslado», que solo se enciende con todo completo. Mezzi todavia no
 * escribe en el POS: el auxiliar digita el traslado alla con la hoja que se
 * descarga aqui.
 */
export function TrasladosDeBodega({
  businessId,
  pedidos,
  maestro = null,
  puedeDespachar,
  acciones,
  tirillaEn = (pedidoId) => `/bodega/tirilla/${pedidoId}`,
}: {
  businessId: string;
  /** Los pedidos del dia que la bodega trabaja, ya leidos con sus lineas. */
  pedidos: PedidoDeAbastecimiento[];
  /** El consolidado del dia: de ahi sale el factor para pasar paquetes a la unidad del POS. */
  maestro?: MaestroDelDia;
  puedeDespachar: boolean;
  acciones: AccionesDeTraslado;
  /** Donde se abre la tirilla para imprimir; null = no hay (demostracion). */
  tirillaEn?: ((pedidoId: string) => string) | null;
}) {
  const [traslados, setTraslados] = useState<Record<string, TrasladoDelPedido>>(
    {},
  );
  const [error, setError] = useState<string | null>(null);
  // El estado del traslado depende del estado del pedido: se vuelve a leer cuando cambia.
  const porLeer = pedidos.map((p) => `${p.id}:${p.status}`).join(",");

  useEffect(() => {
    let vivo = true;
    const ids = porLeer ? porLeer.split(",").map((x) => x.split(":")[0]!) : [];
    void Promise.all(ids.map((id) => acciones.verTraslado(businessId, id))).then(
      (rs) => {
        if (!vivo) return;
        const leidos: Record<string, TrasladoDelPedido> = {};
        let fallo: string | null = null;
        for (const r of rs) {
          if (r.ok) leidos[r.datos.orderId] = r.datos;
          else fallo ??= r.message;
        }
        setTraslados((t) => ({ ...t, ...leidos }));
        setError(fallo);
      },
    );
    return () => {
      vivo = false;
    };
  }, [businessId, porLeer, acciones]);

  const enviados = pedidos.filter(
    (p) => traslados[p.id]?.status === "ENVIADO",
  ).length;

  return (
    <aside className="space-y-4" aria-label="Documentos y envío del traslado">
      <div className="space-y-1">
        <h2 className="text-base font-medium">Traslados al POS</h2>
        <p className="text-sm text-muted-foreground">
          {pedidos.length === 0
            ? "Sin sedes en este despacho."
            : `Enviados ${enviados} de ${pedidos.length}. Se envía con el número del POS, la tirilla firmada y la planilla de calidad.`}
        </p>
      </div>
      {error && <Alert variant="error">{error}</Alert>}
      {pedidos.map((p) => {
        const t = traslados[p.id];
        return t ? (
          <Traslado
            key={p.id}
            businessId={businessId}
            pedido={p}
            traslado={t}
            maestro={maestro}
            puedeDespachar={puedeDespachar}
            acciones={acciones}
            tirilla={tirillaEn ? tirillaEn(p.id) : null}
            alCambiar={(n) => setTraslados((ts) => ({ ...ts, [p.id]: n }))}
          />
        ) : (
          <section
            key={p.id}
            className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground"
          >
            {p.sedeName}: leyendo el traslado…
          </section>
        );
      })}
    </aside>
  );
}

function Traslado({
  businessId,
  pedido,
  traslado,
  maestro,
  puedeDespachar,
  acciones,
  tirilla,
  alCambiar,
}: {
  businessId: string;
  pedido: PedidoDeAbastecimiento;
  traslado: TrasladoDelPedido;
  maestro: MaestroDelDia;
  puedeDespachar: boolean;
  acciones: AccionesDeTraslado;
  tirilla: string | null;
  alCambiar: (t: TrasladoDelPedido) => void;
}) {
  const [numero, setNumero] = useState(traslado.posNumber ?? "");
  const [ocupado, setOcupado] = useState<
    "numero" | DocumentoDelTraslado | "envio" | null
  >(null);
  const [confirmando, setConfirmando] = useState(false);
  const estado = ESTADO_DEL_TRASLADO[traslado.status];
  const enviado = traslado.status === "ENVIADO";
  const despachado = conLoQueSale(pedido);
  const edita = puedeDespachar && !enviado;
  const sede = pedido.sedeName;

  async function hacer(
    que: NonNullable<typeof ocupado>,
    llamada: () => ReturnType<AccionesDeTraslado["verTraslado"]>,
    listo: string,
  ) {
    setOcupado(que);
    const r = await llamada();
    setOcupado(null);
    setConfirmando(false);
    if (r.ok) {
      alCambiar(r.datos);
      toast.success(listo);
    } else toast.error(r.message);
  }

  return (
    <section
      aria-label={`Traslado de ${sede}`}
      className="space-y-4 rounded-xl border border-border bg-card p-4"
    >
      <div className="space-y-1">
        <h3 className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
          <span className="min-w-0 truncate">{sede}</span>
          <Badge variant={estado.tono}>{estado.texto}</Badge>
        </h3>
        <p className="text-xs text-muted-foreground">
          {traslado.name}
          {traslado.posNumber ? ` · POS ${traslado.posNumber}` : ""}
          {traslado.sentAt
            ? ` · enviado el ${cuando(traslado.sentAt)}${traslado.sentByName ? ` por ${traslado.sentByName}` : ""}`
            : ""}
        </p>
      </div>

      <div className="space-y-2">
        <label
          htmlFor={`numero-${pedido.id}`}
          className="block text-sm font-medium"
        >
          1 · Número del traslado en el POS
        </label>
        {edita ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void hacer(
                "numero",
                () => acciones.registrarNumero(businessId, pedido.id, numero),
                "Número guardado.",
              );
            }}
          >
            <Input
              id={`numero-${pedido.id}`}
              inputMode="numeric"
              autoComplete="off"
              maxLength={20}
              placeholder="Ej. 24639"
              value={numero}
              onChange={(e) =>
                setNumero(soloNumeroDeTraslado(e.target.value))
              }
            />
            <Button
              type="submit"
              variant="outline"
              loading={ocupado === "numero"}
              disabled={
                !numero.trim() ||
                numero.trim() === (traslado.posNumber ?? "") ||
                ocupado !== null
              }
            >
              Guardar
            </Button>
          </form>
        ) : (
          <p id={`numero-${pedido.id}`} className="text-sm tabular-nums">
            {traslado.posNumber ?? "Sin número"}
          </p>
        )}
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() =>
            descargar(
              `${traslado.name}-${pedido.orderDate}.csv`,
              hojaParaDigitar(pedido, traslado, maestro),
            )
          }
        >
          <Download aria-hidden /> Descargar para digitar en el POS
        </Button>
        {!despachado && (
          <p className="text-xs text-muted-foreground">
            Trae lo aprobado. Al registrar el despacho cambia a lo que de verdad
            sale.
          </p>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">
          2 · Tirilla firmada por el conductor
        </p>
        {!despachado ? (
          <p className="text-xs text-muted-foreground">
            Se imprime al registrar el despacho, con las cantidades definitivas.
          </p>
        ) : (
          <>
            {tirilla && (
              <ButtonLink
                href={tirilla}
                target="_blank"
                variant="outline"
                size="sm"
                className="w-full"
              >
                <Printer aria-hidden /> Imprimir tirilla
              </ButtonLink>
            )}
            <Documento
              nombre={`tirilla firmada de ${sede}`}
              subir="Subir foto de la tirilla"
              url={traslado.slipUrl}
              cuando={traslado.slipAt}
              edita={edita}
              ocupado={ocupado === "tirilla"}
              bloqueado={ocupado !== null}
              alElegir={(archivo) =>
                void hacer(
                  "tirilla",
                  () =>
                    acciones.subirDocumento(
                      businessId,
                      pedido.id,
                      "tirilla",
                      archivo,
                    ),
                  "Tirilla guardada.",
                )
              }
            />
          </>
        )}
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">3 · Planilla de calidad</p>
        {!despachado ? (
          <p className="text-xs text-muted-foreground">
            Lote, proveedor, paquetes y temperatura. Se sube al registrar el
            despacho.
          </p>
        ) : (
          <Documento
            nombre={`planilla de calidad de ${sede}`}
            subir="Subir foto de la planilla"
            url={traslado.qualityUrl}
            cuando={traslado.qualityAt}
            edita={edita}
            ocupado={ocupado === "calidad"}
            bloqueado={ocupado !== null}
            alElegir={(archivo) =>
              void hacer(
                "calidad",
                () =>
                  acciones.subirDocumento(
                    businessId,
                    pedido.id,
                    "calidad",
                    archivo,
                  ),
                "Planilla guardada.",
              )
            }
          />
        )}
      </div>

      {!enviado && (
        <div className="space-y-2 border-t border-border pt-3">
          {confirmando ? (
            <>
              <p className="text-sm font-medium">
                ¿Ya lo enviaste en el POS con el número {traslado.posNumber}? No
                se puede cambiar después.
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
                  loading={ocupado === "envio"}
                  onClick={() =>
                    void hacer(
                      "envio",
                      () => acciones.enviarTraslado(businessId, pedido.id),
                      `Traslado de ${sede} enviado.`,
                    )
                  }
                >
                  Sí, enviar
                </Button>
              </div>
            </>
          ) : (
            <Button
              size="lg"
              className="w-full"
              disabled={
                !puedeDespachar || traslado.missing.length > 0 || ocupado !== null
              }
              onClick={() => setConfirmando(true)}
            >
              Enviar traslado
            </Button>
          )}
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {!puedeDespachar
              ? "Solo quien tiene permiso de despachar envía el traslado."
              : (textoDeLoQueFalta(traslado.missing) ??
                "Todo completo. Envíalo en el POS y márcalo aquí.")}
          </p>
        </div>
      )}
    </section>
  );
}

/** Un documento del traslado: el boton para subir la foto y el enlace para verla. */
function Documento({
  nombre,
  subir,
  url,
  cuando: subidoEl,
  edita,
  ocupado,
  bloqueado,
  alElegir,
}: {
  nombre: string;
  subir: string;
  url: string | null;
  cuando: string | null;
  edita: boolean;
  ocupado: boolean;
  bloqueado: boolean;
  alElegir: (archivo: File) => void;
}) {
  const campo = useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-1.5">
      {url && (
        <p className="flex items-center gap-1.5 text-xs text-[var(--success)]">
          <Check className="size-3.5" aria-hidden />
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2"
          >
            Ver la {nombre.split(" de ")[0]}
          </a>
          {subidoEl && (
            <span className="text-muted-foreground">· {cuando(subidoEl)}</span>
          )}
        </p>
      )}
      {edita && (
        <>
          <input
            ref={campo}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
            aria-label={`Archivo de la ${nombre}`}
            className="sr-only"
            onChange={(e) => {
              const archivo = e.target.files?.[0];
              e.target.value = "";
              if (archivo) alElegir(archivo);
            }}
          />
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            loading={ocupado}
            disabled={bloqueado}
            onClick={() => campo.current?.click()}
          >
            <Upload aria-hidden /> {url ? "Cambiar la foto" : subir}
          </Button>
        </>
      )}
      {!url && !edita && (
        <p className="text-xs text-muted-foreground">Sin subir.</p>
      )}
    </div>
  );
}
