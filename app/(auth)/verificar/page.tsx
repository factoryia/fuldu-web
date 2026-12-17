import { Alert } from "@/components/ui/alert";
import { AuthFooterLink, AuthScreen } from "@/components/auth/auth-screen";
import { OtpForm } from "./otp-form";

export const metadata = { title: "Verificar codigo" };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ correo?: string }>;
}) {
  // Se llega aqui desde /recuperar, que trae el correo en la URL. Sin el no
  // hay contra que verificar el codigo, asi que se ofrece la salida en vez de
  // un formulario que solo puede fallar.
  const { correo } = await searchParams;

  return (
    <AuthScreen
      title="Verifica tu correo"
      lead={
        correo
          ? `Escribimos a ${correo}. Abre el enlace del correo, o introduce aqui el codigo de 6 digitos.`
          : "Esta pagina necesita saber a que correo llego el codigo."
      }
      footer={
        correo ? (
          <AuthFooterLink href="/login">Volver a entrar</AuthFooterLink>
        ) : (
          <AuthFooterLink href="/recuperar">Pedir el codigo</AuthFooterLink>
        )
      }
    >
      {correo ? (
        <OtpForm email={correo} />
      ) : (
        <Alert variant="info" className="rounded-[var(--auth-r-field)]">
          Empieza por pedir el codigo con tu correo y vuelve aqui con el.
        </Alert>
      )}
    </AuthScreen>
  );
}
