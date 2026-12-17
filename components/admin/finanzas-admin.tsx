"use client";

import { formatUsd } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AdminScroll } from "@/components/admin/admin-scroll";
import { VentasResumen } from "@/components/admin/ventas-resumen";
import type { SalesOverview, Wallet } from "@/types";

function Tarjeta({
  titulo,
  valor,
  nota,
  apagada = false,
}: {
  titulo: string;
  valor: string;
  nota: React.ReactNode;
  apagada?: boolean;
}) {
  return (
    <div
      className={
        apagada
          ? "rounded-xl border border-dashed border-border bg-background px-4 py-4"
          : "rounded-xl border border-border bg-background px-4 py-4"
      }
    >
      <p className="text-xs text-muted-foreground">{titulo}</p>
      <p className={`mt-2 text-lg font-semibold ${apagada ? "text-muted-foreground" : ""}`}>{valor}</p>
      <p className="mt-1 text-xs text-subtle">{nota}</p>
    </div>
  );
}

export function FinanzasAdmin({
  wallet,
  ventas = null,
}: {
  wallet: Wallet | null;
  /** Null cuando el backend no respondio: la seccion lo dice sin inventar ceros. */
  ventas?: SalesOverview | null;
}) {
  return (
    <AdminScroll>
      <AdminPageHeader
        title="Finanzas"
        description="Ventas de la tienda y saldo de tu cuenta WhatsApp."
      />

      <section aria-labelledby="ventas-de-la-tienda" className="mt-8 space-y-3">
        <h2 id="ventas-de-la-tienda" className="text-[15px] font-semibold">
          Ventas
        </h2>
        <VentasResumen ventas={ventas} />
      </section>

      <section aria-labelledby="saldo-whatsapp" className="mt-10">
        <h2 id="saldo-whatsapp" className="text-[15px] font-semibold">
          WhatsApp
        </h2>
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Tarjeta
            titulo="Saldo WhatsApp"
            valor={wallet ? formatUsd(wallet.cents) : "Sin datos"}
            nota="Para conversaciones y plantillas"
          />
          <Tarjeta titulo="Reembolsos" valor="—" nota="Proximamente" apagada />
        </div>
      </section>
    </AdminScroll>
  );
}
