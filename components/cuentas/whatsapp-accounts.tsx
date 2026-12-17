"use client";

import type { AgentChannel } from "@/types";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Copy, FileText, Plus, Search } from "lucide-react";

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
}: {
  puede?: PuedeEnCanales;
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
  const [crear, setCrear] = useState(false);
  // "Crear canal" abierto ya en YCloud, desde la fila de YCloud de la pagina.
  const [crearYcloud, setCrearYcloud] = useState(false);
  const [abierto, setAbierto] = useState(true);
  const [ycloudAbierto, setYcloudAbierto] = useState(true);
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

  const deMeta = filtrados.filter((c) => c.provider === "META");
  const deYcloud = filtrados.filter((c) => c.provider === "YCLOUD");

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Cuentas de WhatsApp</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Agrega cuentas de WhatsApp Business (WABA) y configura tus numeros aqui.{" "}
        <a
          href="https://developers.facebook.com/docs/whatsapp/cloud-api/get-started"
          target="_blank"
          rel="noreferrer"
          className="text-primary hover:underline"
        >
          Mas informacion
        </a>
        .
      </p>

      <div className={puede.crear ? "mt-6" : "hidden"}>
        <Button
          type="button"
          disabled={libres <= 0}
          title={
            libres <= 0
              ? `Ya usas los ${limit} numeros de este plan`
              : undefined
          }
          onClick={() => setCrear(true)}
        >
          <Plus aria-hidden />
          Crear canal
        </Button>
        {libres <= 0 && (
          <p className="mt-2 text-xs text-muted-foreground">
            Ya usas los {limit} numeros del plan {PLAN_LABEL[plan]}.
          </p>
        )}
      </div>

      <div className="relative mt-3 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar por nombre de la empresa / ID de WABA / numero"
          aria-label="Buscar cuentas de WhatsApp"
          className="h-9 pl-9"
        />
      </div>

      {error && (
        <div className="mt-4">
          <Alert variant="error">{error}</Alert>
        </div>
      )}

      {filtrados.length === 0 && channels.length === 0 && (
        <p className="mt-10 text-sm text-muted-foreground">
          Todavia no hay un canal. Crea uno para empezar a recibir en Chats.
        </p>
      )}

      {filtrados.length === 0 && channels.length > 0 && (
        <p className="mt-10 text-sm text-muted-foreground">Ninguna cuenta coincide.</p>
      )}

      <div className="mt-6 space-y-4">
        {deMeta.length > 0 && (
          <CuentaCard
            titulo={businessName}
            wabaId={wabaId}
            metaLine={`Limite de numeros: ${limit} · plan ${PLAN_LABEL[plan]}`}
            acciones={
              <Link
                href="/plantillas"
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline"
              >
                <FileText className="size-3.5" aria-hidden />
                Gestionar plantillas
              </Link>
            }
            abierto={abierto}
            onToggle={() => setAbierto((v) => !v)}
          >
            <TablaNumeros
              businessId={businessId}
              canales={deMeta}
              fichas={fichaPorCanal}
              agentes={agentes}
              onError={setError}
              puede={puede}
            />
          </CuentaCard>
        )}

        {deYcloud.length > 0 && (
          <CuentaCard
            titulo="YCloud"
            wabaId={null}
            metaLine="Numeros conectados por API key"
            abierto={ycloudAbierto}
            onToggle={() => setYcloudAbierto((v) => !v)}
          >
            <TablaNumeros
              businessId={businessId}
              canales={deYcloud}
              fichas={fichaPorCanal}
              agentes={agentes}
              onError={setError}
              puede={puede}
            />
            <div className="border-t border-border p-4 sm:p-6">
              <IntegrationPanel business={integration} />
            </div>
          </CuentaCard>
        )}

        {deYcloud.length === 0 && puede.crear && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border p-4">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logos/ycloud.png" alt="" className="h-6 w-auto" />
              <div>
                <p className="text-sm font-medium">YCloud</p>
                <p className="text-xs text-muted-foreground">
                  ¿El numero esta en YCloud? Conectalo con tu API key; el webhook
                  lo registramos nosotros.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setCrearYcloud(true);
                setCrear(true);
              }}
            >
              Conectar con YCloud
            </Button>
          </div>
        )}
      </div>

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
          enYcloud={crearYcloud}
          onClose={() => {
            setCrear(false);
            setCrearYcloud(false);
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

function CuentaCard({
  titulo,
  wabaId,
  metaLine,
  acciones,
  abierto,
  onToggle,
  children,
}: {
  titulo: string;
  wabaId: string | null;
  metaLine: string;
  acciones?: ReactNode;
  abierto: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-start justify-between gap-3 px-5 py-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">
            {titulo}
            {wabaId && (
              <span className="ml-2 font-normal text-muted-foreground">
                (ID de WABA: {wabaId}
                <CopiarId valor={wabaId} />)
              </span>
            )}
          </p>
          <p className="mt-2 text-xs text-muted-foreground">{metaLine}</p>
        </div>
        <div className="flex shrink-0 items-center gap-4 pt-0.5">
          {acciones}
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={abierto}
            aria-label={abierto ? "Ocultar numeros" : "Mostrar numeros"}
            className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            <ChevronDown
              className={`size-4 transition-transform duration-150 ${abierto ? "rotate-180" : ""}`}
              aria-hidden
            />
          </button>
        </div>
      </div>
      {abierto && <div className="border-t border-border">{children}</div>}
    </section>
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
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <thead>
          <tr className="border-b border-border text-xs text-muted-foreground">
            <th className="px-5 py-3 font-medium">Numero de WhatsApp Business</th>
            <th className="px-5 py-3 font-medium">Nombre verificado</th>
            <th className="px-5 py-3 font-medium">Estado</th>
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

            return (
              <tr key={canal.id} className="border-b border-border last:border-0">
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logos/channels/whatsapp.svg"
                        alt=""
                        width={16}
                        height={16}
                        className="size-4"
                      />
                    </span>
                    <div className="min-w-0">
                      {telefono ? (
                        <p className="flex items-center gap-1.5 truncate font-medium tabular-nums tracking-tight">
                          <span className="truncate">{formatWhatsApp(telefono)}</span>
                          {verificado && <InsigniaWhatsApp />}
                        </p>
                      ) : (
                        <p className="truncate text-muted-foreground">Sin numero</p>
                      )}
                      {verificado ? (
                        <p className="mt-0.5 truncate text-sm text-foreground">
                          {verificado}
                        </p>
                      ) : null}
                      {idMeta && (
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <span className="truncate">ID {idMeta}</span>
                          <CopiarId valor={idMeta} etiqueta="Copiar ID del numero" />
                        </p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5">
                  {verificado ? (
                    <p className="flex items-center gap-1.5 truncate text-sm">
                      <InsigniaWhatsApp />
                      <span className="truncate">{verificado}</span>
                    </p>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs">
                    <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
                    Conectado
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <div className="flex items-center justify-end gap-2">
                    {/* Quien contesta por este numero. Apagarlo no lo
                        desconecta: los mensajes siguen llegando. */}
                    {puede.cambiar && (
                      <AgenteDelCanal
                        businessId={businessId}
                        channelId={canal.id}
                        encendido={canal.agentEnabled ?? true}
                        agentes={agentes}
                      />
                    )}
                    {puede.quitar && (
                      <DisconnectChannel
                        businessId={businessId}
                        channelId={canal.id}
                        onError={onError}
                      />
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
