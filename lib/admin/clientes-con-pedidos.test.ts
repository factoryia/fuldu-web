import { describe, expect, it } from "vitest";
import { clientesConPedidos, clientesDeConversaciones } from "@/lib/admin/catalogo";

const pedido = (status: string, phone: string, totalCents: number, createdAt = "2026-10-12T17:43:00Z") => ({
  status,
  totalCents,
  createdAt,
  customer: { name: "Santiago Andres Suescun", phone },
});

describe("CLI-01 los compradores de la tienda son clientes", () => {
  it("quien pago en linea y nunca escribio aparece como comprador, con su total y enlace a sus pedidos", () => {
    const r = clientesConPedidos([], [pedido("PAID", "3181833248", 620_000_000)]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      nombre: "Santiago Andres Suescun",
      estado: "comprador",
      pedidos: 1,
      totalPagadoCents: 620_000_000,
      href: "/admin/pedidos?q=3181833248",
    });
  });

  it("un pedido pendiente lo deja como interesado y no suma al total pagado", () => {
    const r = clientesConPedidos([], [pedido("PENDING", "3181833248", 500)]);
    expect(r[0]).toMatchObject({ estado: "interesado", pedidos: 1, totalPagadoCents: 0 });
  });

  it("se cruza con su chat por telefono aunque uno tenga +57: un solo cliente, que lleva a su chat", () => {
    const chats = clientesDeConversaciones([
      {
        id: "conv-1",
        contactRef: "+573181833248",
        contactName: "Santi",
        displayName: "Santi",
        lastMessageAt: "2026-10-10T10:00:00Z",
        lastMessagePreview: "cuanto cuesta el CRM?",
        tags: [],
      },
    ]);
    const r = clientesConPedidos(chats, [pedido("PAID", "318 183 3248", 100), pedido("PENDING", "3181833248", 50)]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ href: "/inbox/conv-1", estado: "comprador", pedidos: 2, totalPagadoCents: 100 });
    expect(r[0].ultimoContacto).toBe("2026-10-12T17:43:00Z");
  });
});
