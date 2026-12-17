import { redirect } from "next/navigation";

import Link from "next/link";

import { getSetup } from "@/lib/api";
import { getUser } from "@/lib/session";
import { AuthFooterLink, AuthScreen } from "@/components/auth/auth-screen";
import { SalirDelRegistro } from "@/components/onboarding/salir-del-registro";
import { SocialAuth } from "@/components/auth/social-auth";
import { SignupForm } from "./signup-form";

export const metadata = {
  title: "Crear cuenta",
  description: "Registra tu empresa y empieza a atender por WhatsApp.",
};

export default async function SignupPage() {
  const user = await getUser();
  if (user) {
    // Con la cuenta ya creada, aqui solo se llega con el boton atras desde el
    // asistente. Si lo dejo a medias se le ofrece seguir o salir; si no, la
    // raiz decide a donde va cada quien.
    let aMedias = false;
    try {
      aMedias = user.role === "BUSINESS_OWNER" && !(await getSetup()).completed;
    } catch {
      /* sin respuesta del servidor, la raiz decide */
    }
    if (!aMedias) redirect("/");

    return (
      <AuthScreen
        title="Ya empezaste tu registro"
        lead="Tu cuenta esta creada y lo que llenaste quedo guardado."
      >
        <div className="flex flex-col gap-3">
          <Link
            href="/onboarding"
            className="flex h-11 items-center justify-center rounded-[var(--auth-r-action)] bg-auth-title text-sm font-medium text-auth-card transition-opacity hover:opacity-90"
          >
            Continuar donde quede
          </Link>
          <p className="text-center text-sm text-auth-subtle">
            <SalirDelRegistro texto="Salir y volver al inicio" /> · puedes terminar despues entrando con tu correo.
          </p>
        </div>
      </AuthScreen>
    );
  }

  return (
    // 640 en lugar de los 560 del resto: cinco campos piden dos columnas, y a
    // 560 cada una se quedaria en 226 px, demasiado estrecha para un correo.
    <AuthScreen
      width="640px"
      title="Crea tu cuenta"
      lead="Atiende WhatsApp con tu equipo, en un solo lugar."
      footer={
        <>
          Ya tienes cuenta? <AuthFooterLink href="/login">Entra aqui</AuthFooterLink>
        </>
      }
    >
      <SocialAuth />

      <div className="mt-4">
        <SignupForm />
      </div>
    </AuthScreen>
  );
}
