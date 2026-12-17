"use client";

import { useActionState, useMemo, useState } from "react";
import { CreditCard } from "lucide-react";

import {
  desconectarPasarelaAction,
  guardarPasarelaAction,
  type PasarelaState,
} from "@/lib/actions/pasarelas";
import {
  camposDePasarela,
  pasarelaDe,
  pasarelasVisibles,
  type CampoDePasarela,
  type PaymentProviderConfig,
  type PaymentProviderId,
} from "@/lib/admin/pasarelas";
import { AdminButton } from "@/components/admin/admin-button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { CopyField } from "@/components/integracion/copy-field";
import { Dialog } from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/search-input";
import { StatusBadge } from "@/components/ui/status-badge";
import { useActionToast } from "@/hooks/use-action-toast";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";

function PasarelaCard({
  nombre,
  descripcion,
  accion,
}: {
  nombre: string;
  descripcion: string;
  accion: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background px-5 py-4">
      <div className="flex min-w-0 items-start gap-3">
        <CreditCard className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0">
          <p className="font-medium">{nombre}</p>
          <p className="mt-1 text-sm text-muted-foreground">{descripcion}</p>
        </div>
      </div>
      <div className="shrink-0">{accion}</div>
    </div>
  );
}

/**
 * Un campo secreto que ya esta guardado no se vuelve a ensenar: se dice que
 * esta configurado y se deja en blanco para no cambiarlo.
 */
function CampoSecreto({
  id,
  campo,
  configurado,
}: {
  id: string;
  campo: CampoDePasarela;
  configurado: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {campo.label}
        </label>
        {configurado && <StatusBadge tone="active" label="Configurado" />}
      </div>
      <Input
        id={id}
        name={id}
        type="password"
        placeholder={configurado ? "Deja en blanco para no cambiar" : campo.placeholder}
        className="admin-control h-10"
        autoComplete="off"
      />
      {campo.ayuda && <p className="text-xs text-muted-foreground">{campo.ayuda}</p>}
    </div>
  );
}

function ConfigPasarelaDialog({
  businessId,
  provider,
  config,
  onClose,
}: {
  businessId: string;
  provider: PaymentProviderId;
  config: PaymentProviderConfig;
  onClose: () => void;
}) {
  const catalogo = pasarelaDe(provider);
  const campos = camposDePasarela(provider);
  const [state, guardar, guardando] = useActionState(
    guardarPasarelaAction.bind(null, businessId, provider),
    {} as PasarelaState,
  );
  useActionToast(state, "Pasarela guardada");

  return (
    <Dialog
      title={catalogo.nombre}
      description={catalogo.ayuda ?? catalogo.descripcion}
      onClose={onClose}
      size="lg"
    >
      <form action={guardar} className="space-y-5">
        <input type="hidden" name="privateKeySet" value={config.privateKeySet ? "1" : ""} />
        <CopyField label="URL del webhook" value={config.webhookUrl} />

        <div className="space-y-1.5">
          <label htmlFor="environment" className="text-sm font-medium">
            Ambiente
          </label>
          <SelectNative
            id="environment"
            name="environment"
            defaultValue={config.environment}
            className="admin-control h-10"
          >
            <option value="TEST">Pruebas</option>
            <option value="LIVE">Produccion</option>
          </SelectNative>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="publicKey" className="text-sm font-medium">
            {campos.publicKey.label}
          </label>
          <Input
            id="publicKey"
            name="publicKey"
            defaultValue={config.publicKey ?? ""}
            placeholder={campos.publicKey.placeholder}
            className="admin-control h-10"
            autoComplete="off"
          />
          {campos.publicKey.ayuda && (
            <p className="text-xs text-muted-foreground">{campos.publicKey.ayuda}</p>
          )}
        </div>

        <CampoSecreto id="privateKey" campo={campos.privateKey} configurado={config.privateKeySet} />

        {campos.webhookSecret && (
          <CampoSecreto
            id="webhookSecret"
            campo={campos.webhookSecret}
            configurado={config.webhookSecretSet}
          />
        )}

        {campos.integritySecret && (
          <CampoSecreto
            id="integritySecret"
            campo={campos.integritySecret}
            configurado={config.integritySecretSet === true}
          />
        )}

        {state.error && <p className="text-sm text-destructive">{state.error}</p>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {config.connected ? (
            <AdminButton
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={async () => {
                await desconectarPasarelaAction(businessId, provider);
                onClose();
              }}
            >
              Desconectar
            </AdminButton>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <AdminButton type="button" variant="secondary" onClick={onClose}>
              Cancelar
            </AdminButton>
            <AdminButton type="submit" loading={guardando}>
              {config.connected ? "Guardar" : "Conectar"}
            </AdminButton>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

export function IntegracionesAdmin({
  businessId,
  pasarelas,
}: {
  businessId: string;
  pasarelas: PaymentProviderConfig[];
}) {
  const [busqueda, setBusqueda] = useState("");
  const [configurando, setConfigurando] = useState<PaymentProviderId | null>(null);

  const items = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pasarelasVisibles(pasarelas).filter(({ catalogo }) => {
      if (!q) return true;
      return (
        catalogo.nombre.toLowerCase().includes(q) ||
        catalogo.descripcion.toLowerCase().includes(q)
      );
    });
  }, [pasarelas, busqueda]);

  const instaladas = items.filter(({ catalogo, config }) => catalogo.disponible && config?.connected);
  const disponibles = items.filter(
    ({ catalogo, config }) => catalogo.disponible && !config?.connected,
  );
  const proximamente = items.filter(({ catalogo }) => !catalogo.disponible);

  const configActual = configurando
    ? (items.find((i) => i.catalogo.id === configurando)?.config ?? null)
    : null;

  return (
    <AdminScroll>
      <AdminPageHeader
        title="Pasarelas de pago"
        description="Conecta Wompi, Bold u otras pasarelas para cobrar en tu tienda."
        toolbar={
          <SearchInput
            placeholder="Buscar integraciones"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            aria-label="Buscar integraciones"
          />
        }
      />

      <section className="mt-8 space-y-3">
        <h2 className="text-[15px] font-semibold">Instaladas</h2>
        {instaladas.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Aun no tienes pasarelas conectadas. Elige una abajo y pega tus llaves.
          </p>
        ) : (
          <div className="space-y-3">
            {instaladas.map(({ catalogo, config }) => (
              <PasarelaCard
                key={catalogo.id}
                nombre={catalogo.nombre}
                descripcion={catalogo.descripcion}
                accion={
                  <div className="flex items-center gap-2">
                    <StatusBadge tone="active" label="Conectada" />
                    <AdminButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setConfigurando(catalogo.id)}
                    >
                      Configurar
                    </AdminButton>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 space-y-3">
        <h2 className="text-[15px] font-semibold">Disponibles</h2>
        {disponibles.length === 0 && proximamente.length === 0 ? (
          <p className="text-sm text-muted-foreground">No hay mas integraciones que mostrar.</p>
        ) : (
          <div className="space-y-3">
            {disponibles.map(({ catalogo }) => (
              <PasarelaCard
                key={catalogo.id}
                nombre={catalogo.nombre}
                descripcion={catalogo.descripcion}
                accion={
                  <AdminButton size="sm" onClick={() => setConfigurando(catalogo.id)}>
                    Conectar
                  </AdminButton>
                }
              />
            ))}
            {proximamente.map(({ catalogo }) => (
              <PasarelaCard
                key={catalogo.id}
                nombre={catalogo.nombre}
                descripcion={catalogo.descripcion}
                accion={<StatusBadge tone="neutral" label="Proximamente" />}
              />
            ))}
          </div>
        )}
      </section>

      {configurando && configActual && (
        <ConfigPasarelaDialog
          businessId={businessId}
          provider={configurando}
          config={configActual}
          onClose={() => setConfigurando(null)}
        />
      )}
    </AdminScroll>
  );
}
