import { redirect } from "next/navigation";

import { getUser } from "@/lib/session";
import { AuthFooterLink, AuthScreen } from "@/components/auth/auth-screen";
import { RecoverForm } from "./recover-form";

export const metadata = { title: "Recuperar acceso" };

export default async function RecoverPage() {
  if (await getUser()) redirect("/inbox");

  return (
    <AuthScreen
      title="Recupera tu acceso"
      lead="Escribe tu correo y te mandamos un enlace y un codigo para crear una contrasena nueva."
      footer={
        <>
          Ya la recordaste? <AuthFooterLink href="/login">Entra aqui</AuthFooterLink>
        </>
      }
    >
      <RecoverForm />
    </AuthScreen>
  );
}
