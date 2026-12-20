import { cookies } from "next/headers";
import { LogOut } from "lucide-react";

import { getUser } from "@/lib/session";
import { COOKIE_DEL_SALUDO } from "@/lib/saludo";
import { Llamarme } from "@/components/ajustes/llamarme";
import { PageContainer } from "@/components/layout/page-container";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = { title: "Ajustes · Mi cuenta" };

export default async function MiCuentaPage() {
  const user = await getUser();
  const apodo = (await cookies()).get(COOKIE_DEL_SALUDO)?.value ?? "";
  const nombre = user?.name?.trim() || "";
  const correo = user?.email ?? "";
  const iniciales = (nombre || correo)
    .split(/[\s@.]+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  return (
    <PageContainer content>
      <PageHeader title="Mi cuenta" description="Quién eres dentro de fuldu." />

      <div className="flex items-center gap-4">
        <span className="flex size-[58px] shrink-0 items-center justify-center rounded-full bg-[#5fbfb0] text-lg font-semibold text-white">
          {iniciales}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[17px] font-medium">{nombre || "Tu cuenta"}</p>
          <p className="truncate text-[13px] text-muted-foreground">{correo}</p>
        </div>
      </div>

      <Llamarme apodo={apodo} sugerido={nombre.split(" ")[0] || "Tu nombre"} />

      <form action="/logout" method="post" className="mt-6">
        <button
          type="submit"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-foreground/10 px-4 text-[13px] font-medium hover:bg-foreground/5"
        >
          <LogOut className="size-4" strokeWidth={1.5} aria-hidden />
          Cerrar sesión
        </button>
      </form>
    </PageContainer>
  );
}
