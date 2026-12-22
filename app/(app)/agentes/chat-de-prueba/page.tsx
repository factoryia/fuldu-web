import Link from "next/link";

import { requirePage } from "@/lib/access";
import { getUser } from "@/lib/session";
import { PageHeader } from "@/components/layout/page-header";
import { PageContainer } from "@/components/layout/page-container";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { ChatDePrueba } from "@/components/agentes/chat-de-prueba";

export const metadata = { title: "Chat de prueba" };

/**
 * Agentes > Chat de prueba: escribir como un cliente y ver lo que contesta el
 * agente de verdad, sin numero de WhatsApp y sin mandarle nada a nadie (Punto
 * Hogar, 27 nov 2026). El boton "Probar" de cada agente no usa herramientas;
 * este si (busca productos, arma pedidos).
 */
export default async function ChatDePruebaPage() {
  await requirePage("PUT_AGENTES");
  const user = await getUser();
  const businessId = user!.businessId!;

  return (
    <PageContainer>
      <Breadcrumb items={[{ label: "Agentes", href: "/agentes" }, { label: "Chat de prueba" }]} />
      <PageHeader
        title="Chat de prueba"
        description="Escribe como un cliente y mira lo que contesta tu agente. Si registra un pedido, queda en Pedidos con el nombre Cliente de prueba."
        action={
          <Link href="/agentes" className="text-sm text-muted-foreground hover:underline">
            Volver a Agentes
          </Link>
        }
      />
      <ChatDePrueba businessId={businessId} />
    </PageContainer>
  );
}
