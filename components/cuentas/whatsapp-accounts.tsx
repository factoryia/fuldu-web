"use client";

import type { AgentChannel } from "@/types";

import { Fragment, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Copy, FileText, MoreHorizontal, Plus, Search } from "lucide-react";

import { CrearCanalWhatsApp } from "@/components/cuentas/crear-canal-whatsapp";
import { NumerosDisponibles } from "@/components/cuentas/numeros-disponibles";
import { TODO_EN_CANALES, type PuedeEnCanales } from "@/components/cuentas/permisos-de-canales";
import { IntegrationPanel } from "@/components/integracion/integration-panel";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { loadWhatsAppNumbersAction } from "@/lib/actions/meta";
import { formatWhatsApp } from "@/lib/format";
import { AgenteDelCanal } from "./agente-del-canal";
import { DisconnectChannel } from "./disconnect-channel";
import {
  PLAN_LABEL,
  type InboxChannel,
  type Integration,
  type MetaNumberCandidate,
  type MetaSetup,
  type SubscriptionPlan,
  type WhatsAppNumber,
} from "@/types";

/**
 * Las bandejas de WhatsApp, como lista de cuentas.
 *
 * La unidad es el canal (un numero), agrupado bajo la cuenta de WhatsApp
 * Business. Crear canal abre el cruce de Meta: Cloud API o coexistencia.
 */
export function WhatsAppAccounts({
  businessId,
  businessName,
  wabaId,
  channels,
  numbers,
  candidates,
  integration,
  plan,
  limit,
  meta,
  agentes,
  puede = TODO_EN_CANALES,
  abrirAlEntrar = false,
}: {
  puede?: PuedeEnCanales;
  /** Llega desde "Conectar WhatsApp": la ventana sale abierta si aun no hay numero. */
  abrirAlEntrar?: boolean;
  businessId: string;
  businessName: string;
  wabaId: string | null;
  channels: InboxChannel[];
  numbers: WhatsAppNumber[];
  /** Los numeros de la cuenta vinculada, conectados o no. Vacio sin cuenta. */
  candidates: MetaNumberCandidate[];
  integration: Integration;
  plan: SubscriptionPlan;
  limit: number;
  meta: MetaSetup;
  /** Los agentes encendidos del negocio, para decir quien contesta por cada numero. */
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [crear, setCrear] = useState(abrirAlEntrar && puede.crear && channels.length === 0);
  const [error, setError] = useState<string | null>(null);
  const [fichas, setFichas] = useState(numbers);
  // true justo despues de que el dialogo dejara la eleccion del numero
  // pendiente: la cuenta quedo vinculada y hay que decir cual conectar.
  const [elegir, setElegir] = useState(false);

  useEffect(() => {
    setFichas(numbers);
  }, [numbers]);

  useEffect(() => {
    let cancelado = false;
    void loadWhatsAppNumbersAction(businessId).then((vivos) => {
      if (!cancelado && vivos.length > 0) setFichas(vivos);
    });
    return () => {
      cancelado = true;
    };
  }, [businessId]);

  const query = q.trim().toLowerCase();
  const libres = Math.max(0, limit - channels.length);

  const fichaPorCanal = useMemo(() => {
    const mapa = new Map<string, WhatsAppNumber>();
    for (const n of fichas) {
      mapa.set(n.channelId, n);
      if (n.phoneNumberId) mapa.set(n.phoneNumberId, n);
    }
    return mapa;
  }, [fichas]);

  const filtrados = useMemo(() => {
    if (!query) return channels;
    const nombre = businessName.toLowerCase();
    const waba = (wabaId ?? "").toLowerCase();
    return channels.filter((c) => {
      const ficha = fichaPorCanal.get(c.id) ?? (c.accountRef ? fichaPorCanal.get(c.accountRef) : undefined);
      const telefono = (ficha?.displayNumber ?? c.senderRef ?? "").toLowerCase();
      const verificado = (ficha?.verifiedName ?? "").toLowerCase();
      const id = (c.accountRef ?? "").toLowerCase();
      return (
        telefono.includes(query) ||
        verificado.includes(query) ||
        id.includes(query) ||
        nombre.includes(query) ||
        waba.includes(query)
      );
    });
  }, [channels, query, businessName, wabaId, fichaPorCanal]);

  const deYcloud = filtrados.filter((c) => c.provider === "YCLOUD");

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Cuentas de WhatsApp</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tus números, quién responde en cada uno y cómo agregar otro.
          </p>
        </div>
        {puede.crear && (
          <Button
            type="button"
            disabled={libres <= 0}
            title={libres <= 0 ? `Ya usas los ${limit} numeros de este plan` : undefined}
            onClick={() => setCrear(true)}
          >
            <Plus aria-hidden />
            Crear canal
          </Button>
        )}
      </div>

      {channels.length > 5 && (
        <div className="relative mt-4 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por número o nombre"
            aria-label="Buscar cuentas de WhatsApp"
            className="h-9 pl-9"
          />
        </div>
      )}

      {error && (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {channels.length === 0 && (
        <p className="mt-8 text-sm text-muted-foreground">
          Todavia no hay un canal. Crea uno para empezar a recibir en Chats.
        </p>
      )}
      {filtrados.length === 0 && channels.length > 0 && (
        <p className="mt-8 text-sm text-muted-foreground">Ninguna cuenta coincide.</p>
      )}

      {filtrados.length > 0 && (
        <section className="mt-5 overflow-hidden rounded-2xl border border-border bg-card">
          <TablaNumeros
            businessId={businessId}
            canales={filtrados}
            fichas={fichaPorCanal}
            agentes={agentes}
            onError={setError}
            puede={puede}
          />
        </section>
      )}

      {channels.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          {channels.length} de {limit} números del plan {PLAN_LABEL[plan]}
          {wabaId && (
            <>
              {" · ID de WABA "}
              {wabaId}
              <CopiarId valor={wabaId} />
            </>
          )}
        </p>
      )}

      {deYcloud.length > 0 && (
        <details className="mt-4 rounded-2xl border border-border bg-card">
          <summary className="cursor-pointer px-5 py-3 text-sm font-medium">Configuración de YCloud</summary>
          <div className="border-t border-border p-4 sm:p-6">
            <IntegrationPanel business={integration} />
          </div>
        </details>
      )}

      {puede.crear && (elegir || candidates.some((c) => c.channelId === null)) && (
        <div className="mt-4">
          <NumerosDisponibles
            businessId={businessId}
            candidatos={candidates}
            coexistence={meta.coexistence}
            destacado={elegir}
            onConectado={() => {
              setElegir(false);
              router.refresh();
            }}
            onError={setError}
          />
        </div>
      )}

      {crear && (
        <CrearCanalWhatsApp
          businessId={businessId}
          setup={meta}
          integration={integration}
          onClose={() => {
            setCrear(false);
          }}
          onConnected={() => {
            setCrear(false);
            router.refresh();
          }}
          onAmbiguous={() => {
            // La cuenta quedo vinculada y ningun numero se conecto. Al
            // refrescar, la pagina trae los numeros de la cuenta y el bloque
            // de arriba pide elegir uno.
            setCrear(false);
            setElegir(true);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

/** La insignia azul de cuenta verificada de WhatsApp. */
function InsigniaWhatsApp() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logos/whatsapp-verified.png"
      alt="Verificado por WhatsApp"
      width={16}
      height={16}
      className="size-4 shrink-0"
    />
  );
}

function CopiarId({ valor, etiqueta = "Copiar ID de WABA" }: { valor: string; etiqueta?: string }) {
  const [ok, setOk] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(valor).then(() => {
          setOk(true);
          window.setTimeout(() => setOk(false), 1500);
        });
      }}
      aria-label={ok ? "ID copiado" : etiqueta}
      className="ml-1 inline-flex size-4 align-text-bottom text-muted-foreground transition-colors hover:text-foreground"
    >
      {ok ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}

function TablaNumeros({
  businessId,
  canales,
  fichas,
  agentes,
  onError,
  puede = TODO_EN_CANALES,
}: {
  businessId: string;
  canales: InboxChannel[];
  fichas: Map<string, WhatsAppNumber>;
  agentes?: { id: string; name: string; channel: AgentChannel | null }[];
  onError: (mensaje: string) => void;
  puede?: PuedeEnCanales;
}) {
  const [menu, setMenu] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[15px]">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-[13px] text-muted-foreground">
            <th className="px-5 py-3 font-medium">Número</th>
            <th className="hidden px-5 py-3 font-medium md:table-cell">Nombre verificado</th>
            <th className="px-5 py-3 font-medium">Estado</th>
            <th className="px-5 py-3 font-medium">Agente</th>
            <th className="px-5 py-3 font-medium">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {canales.map((canal) => {
            const ficha = fichas.get(canal.id) ?? (canal.accountRef ? fichas.get(canal.accountRef) : undefined);
            const telefono = ficha?.displayNumber ?? canal.senderRef
              ?? (canal.provider === "YCLOUD" ? canal.accountRef : null);
            const verificado = ficha?.verifiedName ?? null;
            const idMeta = canal.provider === "META" ? canal.accountRef : null;
            const desde = new Date(canal.connectedAt).toLocaleDateString("es-CO", {
              day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota",
            });

            return (
              <Fragment key={canal.id}>
              <tr className="border-b border-border last:border-0">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    {ficha?.profilePictureUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={ficha.profilePictureUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="size-12 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logos/channels/whatsapp.svg" alt="" className="size-6" />
                      </span>
                    )}
                    <div className="min-w-0">
                      {telefono ? (
                        <p className="flex items-center gap-1.5 truncate font-medium tabular-nums tracking-tight">
                          <span className="truncate">{formatWhatsApp(telefono)}</span>
                          {verificado && <InsigniaWhatsApp />}
                        </p>
                      ) : (
                        <p className="truncate text-muted-foreground">Sin numero</p>
                      )}
                      <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
                        {canal.provider === "YCLOUD" ? "YCloud · " : ""}Desde el {desde}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="hidden px-5 py-3.5 md:table-cell">
                  {verificado ? (
                    <span className="truncate">{verificado}</span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center gap-1.5 text-sm">
                    <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                    Conectado
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  {/* Apagarlo no desconecta: los mensajes siguen llegando. */}
                  {puede.cambiar && (
                    <AgenteDelCanal
                      interruptor
                      businessId={businessId}
                      channelId={canal.id}
                      encendido={canal.agentEnabled ?? true}
                      agentes={agentes}
                    />
                  )}
                </td>
                <td className="px-3 py-3.5 text-right">
                  <button
                    type="button"
                    aria-label="Más opciones"
                    aria-expanded={menu === canal.id}
                    onClick={() => setMenu((v) => (v === canal.id ? null : canal.id))}
                    className="inline-flex size-8 items-center justify-center rounded-lg text-[#3988e5] hover:bg-accent"
                  >
                    <MoreHorizontal className="size-4" aria-hidden />
                  </button>
                </td>
              </tr>
              {menu === canal.id && (
                <tr className="border-b border-border last:border-0">
                  <td colSpan={5} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-end gap-4 text-xs text-muted-foreground">
                      {idMeta && (
                        <span className="mr-auto">
                          ID del número {idMeta}
                          <CopiarId valor={idMeta} etiqueta="Copiar ID del numero" />
                        </span>
                      )}
                      <Link href="/plantillas" className="inline-flex items-center gap-1.5 hover:text-foreground">
                        <FileText className="size-3.5" aria-hidden />
                        Gestionar plantillas
                      </Link>
                      {puede.quitar && (
                        <DisconnectChannel businessId={businessId} channelId={canal.id} onError={onError} />
                      )}
                    </div>
                  </td>
                </tr>
              )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
