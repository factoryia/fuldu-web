import { redirect } from "next/navigation";

import { getUser } from "@/lib/session";
import { Alert } from "@/components/ui/alert";
import { AuthFooterLink, AuthScreen } from "@/components/auth/auth-screen";
import { ResetForm } from "./reset-form";

export const metadata = { title: "Nueva contrasena" };

export default async function ResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  if (await getUser()) redirect("/inbox");

  // El token llega en el enlace del correo. Sin el no hay nada que hacer aqui,
  // asi que se dice y se ofrece la salida en vez de mostrar un formulario que
  // solo puede fallar.
  const { token } = await searchParams;

  return (
    <AuthScreen
      title="Crea una contrasena nueva"
      lead={
        token
          ? "Elige una que no uses en ningun otro sitio."
          : "Este enlace no sirve para cambiar la contrasena."
      }
      footer={
        token ? (
          <>
            Cambiaste de idea? <AuthFooterLink href="/login">Vuelve a entrar</AuthFooterLink>
          </>
        ) : (
          <AuthFooterLink href="/recuperar">Pedir un enlace nuevo</AuthFooterLink>
        )
      }
    >
      {token ? (
        <ResetForm token={token} />
      ) : (
        <Alert variant="info" className="rounded-[var(--auth-r-block)]">
          El enlace no trae el codigo de seguridad, o ya se uso. Pide uno nuevo y vuelve a
          intentarlo.
        </Alert>
      )}
    </AuthScreen>
  );
}
