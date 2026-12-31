import { redirect } from "next/navigation";

import { BackendError, getCuentasDeIa, type CuentaDeIa } from "@/lib/api";
import { getUser } from "@/lib/session";
import { withValidSession } from "@/lib/session-guard";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { SaldoDeCuenta } from "@/components/superadmin/ia/saldo-de-cuenta";

export const metadata = { title: "Cuentas de IA" };

/**
 * Cuanto le queda a cada cuenta de OpenAI: la de la plataforma y la de cada
 * negocio que usa la suya.
 *
 * OpenAI no deja leer el saldo, asi que aqui se anota a mano al recargar y la
 * plataforma le va restando lo que mide. De este numero sale el correo que
 * avisa antes de que una cuenta se quede sin saldo.
 */
export default async function CuentasDeIaPage() {
  const user = await getUser();
  if (user?.role !== "SUPER_ADMIN") redirect("/");

  let cuentas: CuentaDeIa[] = [];
  let motivo: string | null = null;
  try {
    cuentas = await withValidSession(() => getCuentasDeIa());
  } catch (e) {
    motivo = e instanceof BackendError ? e.message : String(e);
  }

  return (
    <PageContainer content>
      <PageHeader
        title="Cuentas de IA"
        description="El saldo estimado de cada cuenta de OpenAI. Anota el saldo cada vez que recargues: desde ahi se resta lo que se va gastando y te llega un correo cuando baje del minimo."
      />

      {motivo && <Alert variant="error">{motivo}</Alert>}

      <Alert variant="info">
        Es un estimado, no el numero de OpenAI: sale de lo que anotas menos lo que fuldu mide. El
        saldo exacto esta en la pagina de facturacion de OpenAI. Si una cuenta rechaza respuestas
        por saldo, llave o limite, el correo llega igual aunque no hayas anotado nada.
      </Alert>

      <div className="mt-6 space-y-4">
        {cuentas.map((c) => (
          <SaldoDeCuenta key={c.cuenta} cuenta={c} />
        ))}
      </div>
    </PageContainer>
  );
}
