"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Mail } from "lucide-react";
import { useActionState, useRef, useState, type ReactNode } from "react";

import { loginAction, type LoginState } from "@/lib/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Input } from "@/components/ui/input";
import { AuthField } from "@/components/auth/auth-field";
import { PasswordInput } from "@/components/auth/password-input";
import { authControl, authSurface } from "@/components/auth/control";
import { AuthButton } from "@/components/auth/auth-button";
import { AuthCheckbox } from "@/components/auth/auth-checkbox";
import { OtpInput } from "@/components/auth/otp-input";
import { esVersionVieja, recargarPorVersionVieja } from "@/lib/errores";
import { cn } from "@/lib/utils";

const initialState: LoginState = {};

/**
 * Entrar, aguantando que la peticion se corte.
 *
 * `loginAction` ya traduce lo que contesta el backend. Lo que no puede traducir
 * es no llegar a correr: se cae la red, o el servidor corta por tiempo. Ahi la
 * accion revienta en el navegador y, sin nadie que lo atrape, toda la pantalla
 * de entrar se cambiaba por "Algo salio mal" (Camilo, 25 de diciembre de 2026).
 */
async function entrar(prev: LoginState, datos: FormData): Promise<LoginState> {
  try {
    return await loginAction(prev, datos);
  } catch (e) {
    // Entrar bien termina en redirect(), que Next implementa lanzando.
    unstable_rethrow(e);
    // Pestana de antes de un despliegue: recargar es lo unico que lo arregla.
    if (esVersionVieja(e as Error)) recargarPorVersionVieja();
    return {
      ...prev,
      email: String(datos.get("email") ?? "") || prev.email,
      error: "No se pudo conectar con el servidor. Espera un momento y vuelve a intentarlo.",
    };
  }
}

/**
 * Unico componente cliente de la pantalla: necesita el estado pendiente del
 * envio. La pagina que lo contiene sigue siendo un Server Component.
 *
 * `children` es el acceso social: vive en la pagina porque lee credenciales
 * de servidor, y aqui se esconde en cuanto hace falta el codigo del telefono.
 * Seguir mostrando Apple y Google encima del reto solo estorba: la cuenta ya
 * se sabe.
 *
 * El ritmo vertical es `gap-6` (24 px, tres unidades de 8). El boton anade
 * `mt-2` para separarse un escalon mas: es el final de la secuencia y
 * agradece el aire.
 */
export function LoginForm({
  reto,
  hayProveedores = false,
  children,
}: {
  reto?: { challengeId: string; nombre?: string };
  /** Con Google o Apple a la vista, el correo queda detras de su boton, como en la app. */
  hayProveedores?: boolean;
  children?: ReactNode;
}) {
  // El reto puede venir de la vuelta de Google o Apple, que no pasa por esta
  // accion: entonces la pantalla arranca ya en el segundo paso.
  const [state, formAction, pending] = useActionState<LoginState, FormData>(
    entrar,
    reto ? { challengeId: reto.challengeId, nombre: reto.nombre } : initialState,
  );

  const [conCorreo, setConCorreo] = useState(false);
  // Tras un intento fallido el formulario no puede esconderse.
  const verCorreo = !hayProveedores || conCorreo || Boolean(state.error || state.email);

  if (state.challengeId) {
    return <SegundoPaso state={state} formAction={formAction} pending={pending} />;
  }

  return (
    <>
      {children}
      {!verCorreo && (
        <button
          type="button"
          onClick={() => setConCorreo(true)}
          className={cn(authSurface, "mt-3 flex w-full items-center justify-center gap-2.5 text-[15px] font-semibold text-auth-title hover:bg-auth-title/[0.03]")}
        >
          <Mail className="size-5" aria-hidden />
          Continuar con correo
        </button>
      )}
      {verCorreo && (
      <form action={formAction} className={cn("flex flex-col gap-4", hayProveedores && "mt-5")}>
        {state.error && (
          <Alert variant="error" className="rounded-[var(--auth-r-block)]">
            {state.error}
          </Alert>
        )}

        <AuthField label="Correo electronico" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="Escribe tu correo..."
            defaultValue={state.email}
            className={authControl}
            required
            autoFocus
          />
        </AuthField>

        <AuthField label="Contrasena" htmlFor="password">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            placeholder="Escribe tu contrasena..."
            required
          />
        </AuthField>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {/*
            PENDIENTE DE BACKEND: el valor viaja en el formulario pero hoy no
            cambia nada. La cookie dura 12 h porque ese es el vencimiento del JWT
            (app.jwt.expiration); alargarla solo guardaria un token ya muerto.
            Honrarlo exige emitir un refresh token en el servidor Java.
          */}
          <AuthCheckbox name="remember" label="Recordarme" />

          <Link
            href="/recuperar"
            className="text-[length:var(--auth-meta-size)] text-auth-title underline underline-offset-4 transition-colors hover:text-auth-brand"
          >
            Olvidaste tu contrasena?
          </Link>
        </div>

        <AuthButton className="mt-2" loading={pending} loadingLabel="Entrando...">
          Entrar
        </AuthButton>
      </form>
      )}
    </>
  );
}

/** Un codigo de respaldo: cuatro y cuatro, con guion, como sale en la lista. */
function formatoRespaldo(raw: string) {
  const limpio = raw.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8);
  if (limpio.length <= 4) return limpio;
  return `${limpio.slice(0, 4)}-${limpio.slice(4)}`;
}

/**
 * El codigo del telefono.
 *
 * La contrasena ya paso, asi que aqui no se vuelve a pedir: el reto viaja
 * oculto y lo unico que se teclea son los seis digitos. El codigo de respaldo
 * es otra caja, no la misma: lleva letras y un guion, y mezclarlo con las
 * casillas del telefono las estropeaba.
 */
function SegundoPaso({
  state,
  formAction,
  pending,
}: {
  state: LoginState;
  formAction: (payload: FormData) => void;
  pending: boolean;
}) {
  const [respaldo, setRespaldo] = useState(false);
  const [codigoRespaldo, setCodigoRespaldo] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="challengeId" value={state.challengeId} />
      <input type="hidden" name="nombre" value={state.nombre ?? ""} />
      <input type="hidden" name="email" value={state.email ?? ""} />

      <p className="text-[length:var(--auth-meta-size)] text-auth-title">
        {state.nombre ? `Hola, ${state.nombre}. ` : ""}
        {respaldo
          ? "Escribe uno de los codigos de respaldo que guardaste al activar el segundo paso."
          : "Abre Google Authenticator o Microsoft Authenticator y escribe el codigo de seis digitos que sale para fuldu."}
      </p>

      {state.error && (
        <Alert variant="error" className="rounded-[var(--auth-r-block)]">
          {state.error}
        </Alert>
      )}

      {respaldo ? (
        <AuthField
          label="Codigo de respaldo"
          htmlFor="code"
          hint="Cuatro y cuatro, con guion, como aparece en la lista."
        >
          <Input
            id="code"
            name="code"
            value={codigoRespaldo}
            onChange={(e) => setCodigoRespaldo(formatoRespaldo(e.target.value))}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="xxxx-xxxx"
            className={cn(authControl, "font-mono tracking-wider")}
            required
            autoFocus
          />
        </AuthField>
      ) : (
        <fieldset disabled={pending} className="min-w-0 space-y-2">
          <legend className="text-[length:var(--auth-label-size)] font-medium text-auth-title">
            Codigo de verificacion
          </legend>
          <OtpInput
            disabled={pending}
            invalid={Boolean(state.error)}
            onComplete={() => {
              if (!pending) formRef.current?.requestSubmit();
            }}
          />
        </fieldset>
      )}

      <button
        type="button"
        onClick={() => setRespaldo((v) => !v)}
        className="text-left text-[length:var(--auth-meta-size)] text-auth-title/80 underline underline-offset-4 transition-colors hover:text-auth-brand"
      >
        {respaldo
          ? "Tengo el telefono: usar el codigo de la app"
          : "Sin el telefono a mano, usa un codigo de respaldo"}
      </button>

      <AuthButton className="mt-2" loading={pending} loadingLabel="Comprobando...">
        Entrar
      </AuthButton>

      <Link
        href="/login"
        className="text-center text-[length:var(--auth-meta-size)] text-auth-title underline underline-offset-4 transition-colors hover:text-auth-brand"
      >
        Volver a empezar
      </Link>
    </form>
  );
}
