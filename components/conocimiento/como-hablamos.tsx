"use client";

import { useState, useTransition } from "react";
import { Info, MessageSquareQuote, Moon, MoonStar, Pencil, RefreshCw, Save, Trash2, X } from "lucide-react";

import {
  cambiarAprendizaje,
  escribir,
  escribirPerfil,
  olvidarPerfil,
  reconstruir,
} from "@/lib/actions/estilo";
import type { EstiloDelNegocio, PerfilDeVoz } from "@/lib/api";
import { toast } from "@/lib/toast";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

const MAXIMO = 2000;

/**
 * Como habla el negocio: la voz general y la de cada persona.
 *
 * Todo lo que aqui se ve es lo que el agente usa. No hay "ejemplos guardados"
 * ni un boton de construir aparte: al aprender de un chat el perfil se escribe
 * ahi mismo, y cada noche se reescribe si hubo respuestas nuevas. Esta
 * pantalla existe para leerlo, corregirlo y decidir de quien se sigue
 * aprendiendo.
 */
export function ComoHablamos({
  businessId,
  estilo: inicial,
  perfiles: perfilesIniciales,
  puedeEditar,
}: {
  businessId: string;
  estilo: EstiloDelNegocio;
  perfiles: PerfilDeVoz[];
  puedeEditar: boolean;
}) {
  const [estilo, setEstilo] = useState(inicial);
  const [perfiles, setPerfiles] = useState(perfilesIniciales);

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-2 rounded-xl border border-border bg-muted/40 px-4 py-3 text-[13px] text-muted-foreground">
        <Info className="mt-px size-4 shrink-0" strokeWidth={1.8} aria-hidden />
        <p>
          Esto describe tu <strong className="font-semibold">forma de escribir</strong>, no lo que
          sabes. Los precios y condiciones siguen saliendo del conocimiento. Para aprender de alguien,
          abre su chat y pulsa <strong className="font-semibold">Aprender de este chat</strong>: se lee
          entero, se escribe como le hablas, y cada noche se revisa si hay respuestas nuevas. Con el{" "}
          <strong className="font-semibold">aprendizaje automatico</strong> (Ajustes) ese repaso
          tambien encuentra solo los chats donde hablaste con un cliente.
        </p>
      </div>

      <VozGeneral
        businessId={businessId}
        estilo={estilo}
        onCambio={setEstilo}
        puedeEditar={puedeEditar}
        hayPersonas={perfiles.length > 0}
      />

      <section className="space-y-3">
        <div>
          <h2 className="font-medium">Con cada persona</h2>
          <p className="text-sm text-muted-foreground">
            Como le hablas a cada quien. Con ellos el agente usa su perfil encima de la voz general.
          </p>
        </div>

        {perfiles.length === 0 ? (
          <EmptyState
            icon={MessageSquareQuote}
            title="Todavia no has aprendido de nadie"
            description="Abre un chat donde hayas escrito tu y pulsa Aprender de este chat. Aqui aparecera como le hablas."
          />
        ) : (
          <div className="space-y-3">
            {perfiles.map((p) => (
              <PerfilCard
                key={p.id}
                businessId={businessId}
                perfil={p}
                puedeEditar={puedeEditar}
                onCambio={(nuevo) => setPerfiles((xs) => xs.map((x) => (x.id === nuevo.id ? nuevo : x)))}
                onOlvidado={() => setPerfiles((xs) => xs.filter((x) => x.id !== p.id))}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function VozGeneral({
  businessId,
  estilo,
  onCambio,
  puedeEditar,
  hayPersonas,
}: {
  businessId: string;
  estilo: EstiloDelNegocio;
  onCambio: (e: EstiloDelNegocio) => void;
  puedeEditar: boolean;
  hayPersonas: boolean;
}) {
  const [texto, setTexto] = useState(estilo.text ?? "");
  const [pendiente, arrancar] = useTransition();
  const sucio = texto.trim() !== (estilo.text ?? "").trim();

  const aplicar = (accion: () => Promise<{ error?: string; estilo?: EstiloDelNegocio }>, exito: string) =>
    arrancar(async () => {
      const r = await accion();
      if (r.error) {
        toast(r.error, "error");
        return;
      }
      if (r.estilo) {
        onCambio(r.estilo);
        setTexto(r.estilo.text ?? "");
      }
      toast(exito);
    });

  return (
    <section className="space-y-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-medium">Tu voz en general</h2>
          <p className="text-sm text-muted-foreground">
            Lo que se repite con todos. Es como el agente le habla a quien llega nuevo.
            {estilo.people > 0 && ` Sale de ${estilo.people} ${estilo.people === 1 ? "persona" : "personas"}.`}
          </p>
        </div>
        {puedeEditar && (
          <Button
            variant="outline"
            size="sm"
            loading={pendiente}
            disabled={!hayPersonas}
            title={hayPersonas ? undefined : "Primero aprende de algun chat"}
            onClick={() => aplicar(() => reconstruir(businessId), "Voz reescrita a partir de las personas.")}
          >
            <RefreshCw aria-hidden />
            Reescribir desde las personas
          </Button>
        )}
      </div>

      {estilo.text || puedeEditar ? (
        <>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            readOnly={!puedeEditar}
            rows={6}
            maxLength={MAXIMO}
            placeholder="Aqui aparecera como escribes cuando aprendas de algun chat. Tambien puedes escribirlo tu."
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed"
          />
          {puedeEditar && (
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {texto.length}/{MAXIMO}
              </span>
              <Button
                size="sm"
                loading={pendiente}
                disabled={!sucio}
                onClick={() => aplicar(() => escribir(businessId, texto), "Voz guardada.")}
              >
                <Save aria-hidden />
                Guardar
              </Button>
            </div>
          )}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">Todavia no hay voz. Aprende de algun chat.</p>
      )}
    </section>
  );
}

function cuando(iso: string) {
  return new Date(iso).toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function PerfilCard({
  businessId,
  perfil,
  puedeEditar,
  onCambio,
  onOlvidado,
}: {
  businessId: string;
  perfil: PerfilDeVoz;
  puedeEditar: boolean;
  onCambio: (p: PerfilDeVoz) => void;
  onOlvidado: () => void;
}) {
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(perfil.profile);
  const [confirmando, setConfirmando] = useState(false);
  const [pendiente, arrancar] = useTransition();

  const correr = (fn: () => Promise<{ error?: string; perfil?: PerfilDeVoz }>, exito?: string) =>
    arrancar(async () => {
      const r = await fn();
      if (r.error) {
        toast(r.error, "error");
        return;
      }
      if (r.perfil) onCambio(r.perfil);
      if (exito) toast(exito);
    });

  return (
    <article className="rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate font-medium">{perfil.contactName}</h3>
            {perfil.learning ? (
              <Badge variant="success">Sigue aprendiendo</Badge>
            ) : (
              <Badge variant="neutral">En pausa</Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Aprendido el {cuando(perfil.lastLearnedAt)} de {perfil.learnedReplies} respuestas tuyas.
            {perfil.learning && " Cada noche se revisa si hay nuevas."}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            loading={pendiente}
            title={perfil.learning ? "Dejar de revisar este chat por las noches" : "Volver a revisarlo por las noches"}
            onClick={() =>
              correr(
                () => cambiarAprendizaje(businessId, perfil.id, !perfil.learning),
                perfil.learning ? "En pausa. El perfil se queda." : "Vuelve a aprender cada noche.",
              )
            }
          >
            {perfil.learning ? <Moon aria-hidden /> : <MoonStar aria-hidden />}
            {perfil.learning ? "Pausar" : "Seguir aprendiendo"}
          </Button>
          {puedeEditar && !editando && (
            <Button variant="ghost" size="sm" onClick={() => setEditando(true)}>
              <Pencil aria-hidden />
              Corregir
            </Button>
          )}
        </div>
      </div>

      {editando ? (
        <div className="mt-3 space-y-2">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={5}
            maxLength={MAXIMO}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm leading-relaxed"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => { setTexto(perfil.profile); setEditando(false); }}>
              <X aria-hidden />
              Cancelar
            </Button>
            <Button
              size="sm"
              loading={pendiente}
              onClick={() =>
                correr(async () => {
                  const r = await escribirPerfil(businessId, perfil.id, texto);
                  if (!r.error) setEditando(false);
                  return r;
                }, "Perfil guardado.")
              }
            >
              <Save aria-hidden />
              Guardar
            </Button>
          </div>
        </div>
      ) : (
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{perfil.profile}</p>
      )}

      {puedeEditar && (
        <div className="mt-3 flex justify-end border-t border-border pt-3">
          {confirmando ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">
                Se borra este perfil y la voz general se reescribe sin el.
              </span>
              <Button variant="ghost" size="sm" onClick={() => setConfirmando(false)}>
                Cancelar
              </Button>
              <Button
                variant="destructive"
                size="sm"
                loading={pendiente}
                onClick={() =>
                  arrancar(async () => {
                    const r = await olvidarPerfil(businessId, perfil.id);
                    if (r.error) toast(r.error, "error");
                    else {
                      onOlvidado();
                      toast(`Olvidado como le hablas a ${perfil.contactName}.`);
                    }
                  })
                }
              >
                Olvidar
              </Button>
            </div>
          ) : (
            <Button variant="ghost" size="sm" onClick={() => setConfirmando(true)}>
              <Trash2 aria-hidden />
              Olvidar a esta persona
            </Button>
          )}
        </div>
      )}
    </article>
  );
}
