import { redirect } from "next/navigation";

import { cookies } from "next/headers";

import { getUser } from "@/lib/session";
import { RETO_COOKIE } from "@/lib/oauth";
import { Alert } from "@/components/ui/alert";
import { AuthFooterLink, AuthScreen } from "@/components/auth/auth-screen";
import { SocialAuth } from "@/components/auth/social-auth";
import { LoginForm } from "./login-form";

export const metadata = { title: "Entrar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string; clave?: string; error?: string }>;
}) {
  const { sesion, clave, error } = await searchParams;
  // Quien ya tiene sesion no deberia ver el formulario.
  if (await getUser()) redirect("/inbox");

  // La vuelta de Google o Apple con la cuenta pidiendo el codigo: el reto
  // llega en una cookie corta y la pantalla arranca en el segundo paso.
  const reto = leerReto((await cookies()).get(RETO_COOKIE)?.value);

  return (
    <AuthScreen
      title="Hola de nuevo"
      lead="Tus agentes responden, venden y te avisan, día y noche."
      notice={
        error ? (
          <Alert variant="error" className="rounded-[var(--auth-r-block)] bg-auth-card">
            {motivo(error)}
          </Alert>
        ) : sesion === "expirada" ? (
          <Alert variant="info" className="rounded-[var(--auth-r-block)] bg-auth-card">
            Tu sesion ya no es valida. Vuelve a entrar.
          </Alert>
        ) : sesion === "cerrada" ? (
          // Salio pulsando "Cerrar sesion". Sin este aviso, la pantalla de
          // entrar es identica a la de una sesion caida y no queda claro si
          // el boton hizo algo.
          <Alert variant="info" className="rounded-[var(--auth-r-block)] bg-auth-card">
            Cerraste tu sesion. Hasta pronto.
          </Alert>
        ) : clave === "nueva" ? (
          // Viene de /recuperar/nueva: reset o invitacion recien aceptada.
          <Alert variant="info" className="rounded-[var(--auth-r-block)] bg-auth-card">
            Contrasena guardada. Entra con ella.
          </Alert>
        ) : undefined
      }
      footer={
        <>
          Aun no tienes cuenta? <AuthFooterLink href="/registro">Registrate</AuthFooterLink>
        </>
      }
    >
      <LoginForm reto={reto} hayProveedores>
        <SocialAuth />
      </LoginForm>
    </AuthScreen>
  );
}

/**
 * Que salio mal al entrar con Google o con Apple.
 *
 * El motivo viaja en la URL y no en un toast porque el usuario acaba de VOLVER
 * de otro sitio: la pagina se carga de cero y cualquier estado en memoria ya
 * se perdio. Y son codigos cortos y no el texto: lo que viene en la URL lo
 * puede escribir cualquiera, y pintarlo tal cual seria dejar que un enlace
 * preparado ponga el mensaje que quiera en nuestra pantalla.
 */
function motivo(codigo: string): string {
  switch (codigo) {
    case "sin_cuenta":
      return "Ese correo no tiene cuenta en fuldu. Pidele a alguien de tu negocio que te invite.";
    case "cancelado":
      return "No se completo el acceso. Puedes intentarlo otra vez.";
    case "sin_configurar":
      return "Ese acceso todavia no esta disponible. Entra con tu correo y contrasena.";
    case "state":
      // Puede ser un ataque, pero casi siempre es prosaico: el enlace
      // caduco a los diez minutos o se abrio en otro navegador.
      return "El acceso tardo demasiado o se abrio en otra ventana. Empieza de nuevo.";
    case "servidor":
      return "No hay conexion con el servidor. Intenta en un momento.";
    default:
      return "No se pudo entrar con ese proveedor. Intenta con tu correo y contrasena.";
  }
}

/** "reto|nombre", como lo dejo la vuelta del proveedor. */
function leerReto(crudo?: string): { challengeId: string; nombre?: string } | undefined {
  if (!crudo) return undefined;
  const [challengeId, nombre] = crudo.split("|");
  if (!challengeId) return undefined;
  return { challengeId, nombre: nombre ? decodeURIComponent(nombre) : undefined };
}
