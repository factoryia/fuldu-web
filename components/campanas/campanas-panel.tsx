"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Megaphone, Pencil, Plus, Trash2, X } from "lucide-react";

import {
  activarCampanaAction,
  borrarCampanaAction,
  guardarCampanaAction,
  type CampanaState,
} from "@/lib/actions/campanas";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SelectNative } from "@/components/ui/select-native";
import type { AiAgent, AnuncioVisto, ReglaCampana } from "@/types";

const inicial: CampanaState = {};

/** Lo que abre el formulario: una campaña existente, una nueva, o una nueva a partir de un anuncio. */
type Borrador = { regla: ReglaCampana | null; name?: string; keyword?: string };

/**
 * Las campañas y los anuncios que ya trajeron clientes, en la misma pantalla.
 *
 * Los anuncios van abajo porque son de donde sale una campaña nueva: nadie
 * recuerda como escribio el anuncio de hace dos semanas, y la palabra de la
 * campaña tiene que estar en ese texto.
 */
export function CampanasPanel({
  businessId,
  reglas,
  anuncios,
  agentes,
}: {
  businessId: string;
  reglas: ReglaCampana[];
  anuncios: AnuncioVisto[];
  agentes: AiAgent[];
}) {
  const [borrador, setBorrador] = useState<Borrador | null>(null);

  return (
    <div className="space-y-8">
      {borrador ? (
        <CampanaForm
          key={borrador.regla?.id ?? `${borrador.name}-${borrador.keyword}`}
          businessId={businessId}
          borrador={borrador}
          agentes={agentes}
          onDone={() => setBorrador(null)}
        />
      ) : (
        <div className="flex justify-end">
          <Button onClick={() => setBorrador({ regla: null })}>
            <Plus aria-hidden />
            Nueva campaña
          </Button>
        </div>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="font-medium">Campañas</h2>
          <p className="text-sm text-muted-foreground">
            Si el anuncio contiene la palabra, el chat empieza con ese agente y ese enfoque.
          </p>
        </div>

        {reglas.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Todavía no hay campañas"
            description="Crea la de la pauta de esta semana, o parte de uno de los anuncios de abajo."
          />
        ) : (
          <div className="space-y-3">
            {reglas.map((r) => (
              <CampanaCard
                key={r.id}
                businessId={businessId}
                regla={r}
                onEdit={() => setBorrador({ regla: r })}
              />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="font-medium">Anuncios que han traído clientes</h2>
          <p className="text-sm text-muted-foreground">
            Tal como los mandó Meta. Crea la campaña desde aquí para usar la palabra exacta del anuncio.
          </p>
        </div>

        {anuncios.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            Aún no ha llegado nadie desde un anuncio de clic a WhatsApp. Cuando llegue, aparecerá aquí.
          </p>
        ) : (
          <div className="space-y-3">
            {anuncios.map((a, i) => (
              <AnuncioCard
                key={`${a.sourceId ?? ""}-${i}`}
                anuncio={a}
                onCrear={() =>
                  setBorrador({
                    regla: null,
                    name: a.headline ?? "Campaña",
                    keyword: sugerirPalabra(`${a.body ?? ""} ${a.headline ?? ""}`),
                  })
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CampanaCard({
  businessId,
  regla,
  onEdit,
}: {
  businessId: string;
  regla: ReglaCampana;
  onEdit: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [confirmando, setConfirmando] = useState(false);

  const correr = (fn: () => Promise<CampanaState>) =>
    startTransition(async () => {
      const r = await fn();
      if (r.error) toast(r.error, "error");
    });

  return (
    <article
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row",
        !regla.active && "opacity-70",
      )}
    >
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="truncate font-medium">{regla.name}</h3>
          {regla.active ? <Badge variant="success">Activa</Badge> : <Badge variant="neutral">Pausada</Badge>}
        </div>
        <p className="text-sm text-muted-foreground">
          Si el anuncio dice <span className="font-medium text-foreground">«{regla.keyword}»</span>, lo atiende{" "}
          <span className="font-medium text-foreground">
            {regla.agentName ?? (regla.agentId ? "un agente que ya no existe" : "el agente que corresponda")}
          </span>
          .
        </p>
        {regla.focus ? (
          <p className="line-clamp-3 whitespace-pre-line text-sm">{regla.focus}</p>
        ) : (
          <p className="text-sm text-muted-foreground">Sin enfoque escrito: solo cambia de agente.</p>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-start gap-1 sm:flex-col sm:items-end">
        <Button
          variant="ghost"
          size="sm"
          loading={pending}
          onClick={() => correr(() => activarCampanaAction(businessId, regla.id, !regla.active))}
        >
          {regla.active ? "Pausar" : "Activar"}
        </Button>
        <Button variant="ghost" size="sm" onClick={onEdit}>
          <Pencil aria-hidden />
          Editar
        </Button>
        {confirmando ? (
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              loading={pending}
              onClick={() => correr(() => borrarCampanaAction(businessId, regla.id))}
            >
              Borrar
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmando(true)}>
            <Trash2 aria-hidden />
            Borrar
          </Button>
        )}
      </div>
    </article>
  );
}

function AnuncioCard({ anuncio, onCrear }: { anuncio: AnuncioVisto; onCrear: () => void }) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-start">
      <div className="min-w-0 flex-1 space-y-1">
        {anuncio.headline && <h3 className="truncate font-medium">{anuncio.headline}</h3>}
        {anuncio.body && (
          <p className="line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{anuncio.body}</p>
        )}
        {!anuncio.headline && !anuncio.body && (
          <p className="text-sm text-muted-foreground">Anuncio {anuncio.sourceId} (Meta no mandó el texto)</p>
        )}
        <p className="text-xs text-muted-foreground">
          {anuncio.chats === 1 ? "1 chat" : `${anuncio.chats} chats`} · último {fecha(anuncio.lastAt)}
        </p>
      </div>
      <div className="shrink-0">
        {anuncio.rule ? (
          <Badge variant="success">Campaña: {anuncio.rule}</Badge>
        ) : (
          <Button variant="outline" size="sm" onClick={onCrear}>
            <Plus aria-hidden />
            Crear campaña
          </Button>
        )}
      </div>
    </article>
  );
}

function CampanaForm({
  businessId,
  borrador,
  agentes,
  onDone,
}: {
  businessId: string;
  borrador: Borrador;
  agentes: AiAgent[];
  onDone: () => void;
}) {
  const regla = borrador.regla;
  const action = guardarCampanaAction.bind(null, businessId, regla?.id ?? null);
  const [state, formAction, pending] = useActionState(action, inicial);

  useEffect(() => {
    if (state.guardadoAt) {
      toast(regla ? "Campaña guardada." : "Campaña creada. Aplica a quien llegue por ese anuncio.");
      onDone();
    }
    // onDone cambia de identidad en cada render del padre; lo que interesa es el guardado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.guardadoAt]);

  const errores = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">{regla ? "Editar campaña" : "Nueva campaña"}</h2>
        <Button type="button" variant="ghost" size="icon" onClick={onDone} aria-label="Cerrar">
          <X aria-hidden />
        </Button>
      </div>

      {state.error && <Alert variant="error">{state.error}</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" htmlFor="name" error={errores.name} hint="Para reconocerla aquí. El cliente no lo ve.">
          <Input
            name="name"
            defaultValue={regla?.name ?? borrador.name ?? ""}
            placeholder="Portafolios FPV — septiembre"
            maxLength={120}
          />
        </Field>
        <Field
          label="Palabra del anuncio"
          htmlFor="keyword"
          error={errores.keyword}
          hint='Tiene que aparecer en el texto del anuncio. Si dice "Escribe PORTAFOLIO", pon PORTAFOLIO.'
        >
          <Input
            name="keyword"
            defaultValue={regla?.keyword ?? borrador.keyword ?? ""}
            placeholder="PORTAFOLIO"
            maxLength={120}
          />
        </Field>
      </div>

      <Field
        label="Quién lo atiende"
        htmlFor="agentId"
        hint="El chat empieza con este agente. Si el cliente pide claramente otra cosa, puede pasar a otro."
      >
        <SelectNative name="agentId" defaultValue={regla?.agentId ?? ""}>
          <option value="">El que elija mezzi, como siempre</option>
          {agentes.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
              {a.enabled ? "" : " (apagado)"}
            </option>
          ))}
        </SelectNative>
      </Field>

      <Field
        label="Enfoque"
        htmlFor="focus"
        error={errores.focus}
        hint="Cómo debe abrir y qué debe pedir a quien llega por este anuncio. Escríbelo como se lo dirías a una persona."
      >
        <textarea
          name="focus"
          defaultValue={regla?.focus ?? ""}
          rows={5}
          maxLength={2000}
          placeholder="Este cliente viene por el video de portafolios de inversión del Fondo Voluntario de Pensiones. Desde tu primera respuesta cuéntale que esto es el FPV y pregúntale con qué monto de recursos cuenta, para que Mauricio le haga una propuesta de portafolio."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm shadow-none"
        />
      </Field>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" loading={pending}>
          {regla ? "Guardar" : "Crear campaña"}
        </Button>
      </div>
    </form>
  );
}

/** La primera palabra en mayúsculas del anuncio, que suele ser la llamada: "Escribe PROTEGER". */
function sugerirPalabra(texto: string): string {
  const encontrada = texto.match(/(?:^|[^\p{L}])(\p{Lu}{3,})(?=[^\p{L}]|$)/u);
  return encontrada?.[1] ?? "";
}

function fecha(iso: string): string {
  return new Date(iso).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    timeZone: "America/Bogota",
  });
}
