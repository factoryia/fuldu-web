"use client";

import { useActionState, useCallback, useEffect, useState } from "react";
import { Check, Copy, KeyRound, ShieldCheck, ShieldOff, Smartphone } from "lucide-react";

import {
  apagarSegundoPasoAction,
  confirmarSegundoPasoAction,
  empezarSegundoPasoAction,
  nuevosCodigosAction,
  type SegundoPasoState,
} from "@/lib/actions/segundo-paso";
import { CodigoQr } from "@/components/ajustes/codigo-qr";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { SecondFactorEstado, SecondFactorInicio } from "@/types";

const inicial: SegundoPasoState = {};

/**
 * La verificacion en dos pasos de la propia cuenta.
 *
 * <h3>El orden de la pantalla es el orden de lo que hay que hacer</h3>
 *
 * Apagada: un boton. Pulsarlo ensena el QR y pide el primer codigo, que es lo
 * unico que hay que hacer en ese momento. Confirmado: los codigos de respaldo,
 * a pantalla completa y con un boton de copiar, porque es la unica vez que se
 * pueden ver. Encendida: el estado, cuantos codigos quedan, y apagarla.
 *
 * <h3>Nunca queda a medias</h3>
 *
 * Mientras no se confirma con un codigo, entrar sigue siendo como siempre. El
 * peor final posible de esta pantalla seria activarla, cerrar sin escanear, y
 * quedarse fuera de la cuenta; por eso el servidor no la exige hasta que la
 * persona demuestra que ya tiene el codigo en el telefono.
 */
export function SegundoPaso({ estado }: { estado: SecondFactorEstado }) {
  const [inicio, setInicio] = useState<SecondFactorInicio | null>(null);
  const [codigos, setCodigos] = useState<string[] | null>(null);
  const [empezando, setEmpezando] = useState(false);
  const [errorAlEmpezar, setErrorAlEmpezar] = useState<string | null>(null);

  // Estables: los usa un efecto de los hijos, y una funcion nueva en cada
  // render lo volveria a disparar.
  const alConfirmar = useCallback((nuevos: string[]) => {
    setInicio(null);
    setCodigos(nuevos);
  }, []);
  const alGenerar = useCallback((nuevos: string[]) => setCodigos(nuevos), []);

  async function empezar() {
    setEmpezando(true);
    setErrorAlEmpezar(null);
    const r = await empezarSegundoPasoAction();
    setEmpezando(false);
    if (r.error) return setErrorAlEmpezar(r.error);
    if (r.inicio) setInicio(r.inicio);
  }

  // Los codigos de respaldo tapan todo lo demas: es lo unico que hay que hacer
  // en ese momento, y salen una sola vez.
  if (codigos) {
    return <CodigosDeRespaldo codigos={codigos} onListo={() => setCodigos(null)} />;
  }

  if (inicio) {
    return (
      <Escanear inicio={inicio} onListo={alConfirmar} onCancelar={() => setInicio(null)} />
    );
  }

  if (!estado.activo) {
    return (
      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <ShieldOff className="size-4 text-muted-foreground" aria-hidden />
          Esta apagada
        </h2>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
          Ahora mismo, quien sepa tu contrasena entra a tu cuenta y lee tus chats. Con la
          verificacion en dos pasos hace falta ademas el codigo que solo sale en tu telefono,
          y que cambia cada 30 segundos.
        </p>
        <p className="mt-2 max-w-prose text-xs text-muted-foreground">
          Necesitas Google Authenticator o Microsoft Authenticator en el telefono. Las dos son
          gratis y funcionan sin internet.
        </p>

        {errorAlEmpezar && (
          <Alert variant="error" className="mt-4">
            {errorAlEmpezar}
          </Alert>
        )}

        <Button type="button" onClick={empezar} disabled={empezando} className="mt-4">
          {empezando ? "Preparando..." : "Activar"}
        </Button>
      </section>
    );
  }

  return <Activa estado={estado} onCodigosNuevos={alGenerar} />;
}

/** Paso 1: escanear el QR y escribir el primer codigo. */
function Escanear({
  inicio,
  onListo,
  onCancelar,
}: {
  inicio: SecondFactorInicio;
  onListo: (codigos: string[]) => void;
  onCancelar: () => void;
}) {
  const [state, guardar, guardando] = useActionState(
    confirmarSegundoPasoAction.bind(null, inicio),
    inicial,
  );

  // Se confirmo: los codigos suben al componente de arriba, que es quien
  // manda en lo que se ve. En un efecto y no durante el render, que se
  // ejecuta mas de una vez.
  const conseguidos = state.recoveryCodes;
  useEffect(() => {
    if (conseguidos) onListo(conseguidos);
  }, [conseguidos, onListo]);

  return (
    <form action={guardar} className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <Smartphone className="size-4" aria-hidden />
        Escanea esto con tu aplicacion
      </h2>
      <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
        Abre Google Authenticator o Microsoft Authenticator, pulsa el + y apunta la camara.
        Despues escribe abajo el codigo de seis digitos que aparezca.
      </p>

      <div className="mt-4 flex flex-wrap items-start gap-6">
        <CodigoQr enlace={inicio.enlace} />

        <div className="min-w-0 flex-1 space-y-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Si la camara no lee, escribe esta clave a mano
            </p>
            <Copiable texto={inicio.secreto} />
          </div>

          <Field
            label="Codigo de seis digitos"
            htmlFor="code"
            hint="El que sale en el telefono ahora mismo. Cambia cada 30 segundos."
          >
            <Input
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123 456"
              required
              autoFocus
            />
          </Field>

          {state.error && <Alert variant="error">{state.error}</Alert>}

          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" disabled={guardando}>
              {guardando ? "Comprobando..." : "Confirmar y activar"}
            </Button>
            <Button type="button" variant="ghost" onClick={onCancelar}>
              Cancelar
            </Button>
          </div>

          <p className="text-xs text-subtle">
            Hasta que confirmes, entrar sigue siendo como siempre.
          </p>
        </div>
      </div>
    </form>
  );
}

/** Paso 2: los codigos de respaldo. La unica vez que se ven. */
function CodigosDeRespaldo({ codigos, onListo }: { codigos: string[]; onListo: () => void }) {
  const [guardados, setGuardados] = useState(false);
  const todos = codigos.join("\n");

  return (
    <section className="rounded-xl border border-primary/40 bg-card p-4 sm:p-6">
      <h2 className="flex items-center gap-2 text-sm font-medium">
        <KeyRound className="size-4 text-primary" aria-hidden />
        Guarda estos codigos de respaldo
      </h2>
      <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
        Son para el dia que pierdas el telefono o lo cambies. Cada uno sirve una sola vez, y
        esta es la unica vez que se pueden ver: si los pierdes, se generan otros nuevos.
      </p>

      <ul className="mt-4 grid max-w-md grid-cols-2 gap-2 rounded-lg border border-border bg-background p-3 font-mono text-sm">
        {codigos.map((c) => (
          <li key={c} className="tabular-nums">
            {c}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            navigator.clipboard?.writeText(todos);
            setGuardados(true);
          }}
        >
          {guardados ? (
            <>
              <Check className="size-4" aria-hidden /> Copiados
            </>
          ) : (
            <>
              <Copy className="size-4" aria-hidden /> Copiar los diez
            </>
          )}
        </Button>
        <Button type="button" onClick={onListo}>
          Ya los guarde
        </Button>
      </div>
    </section>
  );
}

/** Encendida: el estado, los codigos que quedan, y apagarla. */
function Activa({
  estado,
  onCodigosNuevos,
}: {
  estado: SecondFactorEstado;
  onCodigosNuevos: (codigos: string[]) => void;
}) {
  const [apagando, setApagando] = useState(false);
  const [apagar, accionApagar, apagandoAhora] = useActionState(apagarSegundoPasoAction, inicial);
  const [nuevos, accionNuevos, generando] = useActionState(nuevosCodigosAction, inicial);

  const conseguidos = nuevos.recoveryCodes;
  useEffect(() => {
    if (conseguidos) onCodigosNuevos(conseguidos);
  }, [conseguidos, onCodigosNuevos]);

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4 text-primary" aria-hidden />
          Encendida
        </h2>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
          Para entrar a tu cuenta hacen falta tu contrasena y el codigo de tu telefono. Saber
          solo la contrasena ya no basta.
        </p>
        {estado.desde && (
          <p className="mt-2 text-xs text-subtle">
            Activa desde el {new Date(estado.desde).toLocaleDateString("es-CO", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
            .
          </p>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="flex items-center gap-2 text-sm font-medium">
          <KeyRound className="size-4" aria-hidden />
          Codigos de respaldo
        </h2>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
          Te quedan <strong>{estado.codigosDeRespaldo}</strong> sin usar. Si los perdiste o se
          te estan acabando, genera otros: los anteriores dejan de valer.
        </p>

        <form action={accionNuevos} className="mt-4 flex flex-wrap items-end gap-2">
          <Field label="Codigo del telefono" htmlFor="code-nuevos" className="min-w-[12rem] flex-1">
            <Input
              id="code-nuevos"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123 456"
              required
            />
          </Field>
          <Button type="submit" variant="secondary" disabled={generando}>
            {generando ? "Generando..." : "Generar nuevos"}
          </Button>
        </form>
        {nuevos.error && (
          <div className="mt-2">
            <Alert variant="error">{nuevos.error}</Alert>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-4 sm:p-6">
        <h2 className="text-sm font-medium">Desactivar</h2>
        <p className="mt-1.5 max-w-prose text-sm text-muted-foreground">
          Tu cuenta vuelve a entrar solo con la contrasena. Hazlo unicamente si cambias de
          telefono y no puedes esperar a configurarlo.
        </p>

        {!apagando ? (
          <Button
            type="button"
            variant="outline"
            className="mt-4"
            onClick={() => setApagando(true)}
          >
            Desactivar
          </Button>
        ) : (
          <form action={accionApagar} className="mt-4 space-y-3">
            <Field
              label="Codigo del telefono, o uno de respaldo"
              htmlFor="code-apagar"
              hint="Se pide para que nadie pueda apagarla desde una sesion que dejaste abierta."
            >
              <Input
                id="code-apagar"
                name="code"
                autoComplete="one-time-code"
                placeholder="123 456"
                required
                autoFocus
              />
            </Field>
            {apagar.error && <Alert variant="error">{apagar.error}</Alert>}
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant="destructive" disabled={apagandoAhora}>
                {apagandoAhora ? "Desactivando..." : "Si, desactivar"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setApagando(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

/** Un valor que se copia de un toque: el secreto es largo y se teclea mal. */
function Copiable({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(texto);
        setCopiado(true);
      }}
      className="mt-1 flex w-full items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-left font-mono text-xs transition-colors hover:border-primary/40"
    >
      <span className="min-w-0 flex-1 break-all">{texto}</span>
      {copiado ? (
        <Check className="size-3.5 shrink-0 text-primary" aria-label="Copiada" />
      ) : (
        <Copy className="size-3.5 shrink-0 text-muted-foreground" aria-label="Copiar" />
      )}
    </button>
  );
}
