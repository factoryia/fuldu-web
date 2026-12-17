import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, Clock3, MessageCircle, ShoppingBag, X } from "lucide-react";

import { BackendError, confirmPublicOrder, getPublicOrder, getStorefront } from "@/lib/api";
import { formatCop } from "@/lib/format";
import { textoDeEstadoPublico } from "@/lib/pedidos";
import { tokens } from "@/components/tienda/motor";
import { LimpiarCarrito } from "@/components/tienda/limpiar-carrito";
import type { PublicOrder, Storefront } from "@/types";

/**
 * A donde vuelve el cliente despues de pagar en Wompi o Bold.
 *
 * El pedido se consulta por su token publico, no por el id: el token es lo
 * unico que viaja en la URL y no sirve para adivinar otros pedidos. El estado
 * lo dice el servidor; si el aviso de la pasarela aun no llego, se ve
 * "Pendiente de pago" y la pagina invita a recargar.
 */

export const metadata: Metadata = { title: "Tu pedido" };

const COLOR_TONO = {
  ok: { fondo: "#ecfdf5", tinta: "#065f46", aro: "#34d399" },
  espera: { fondo: "#fffbeb", tinta: "#92400e", aro: "#fbbf24" },
  cancelado: { fondo: "#fef2f2", tinta: "#991b1b", aro: "#f87171" },
} as const;

async function cargarTienda(slug: string): Promise<Storefront | null> {
  try {
    return await getStorefront(slug);
  } catch (e) {
    if (e instanceof BackendError && e.status === 404) return null;
    throw e;
  }
}

async function cargarPedido(slug: string, token: string, transaccion?: string): Promise<PublicOrder | null> {
  try {
    // Con el id de la pasarela se confirma ahi mismo; si eso falla, se muestra
    // el estado que haya (el webhook puede llegar despues).
    if (transaccion) {
      try {
        return await confirmPublicOrder(slug, token, transaccion);
      } catch {}
    }
    return await getPublicOrder(slug, token);
  } catch (e) {
    if (e instanceof BackendError && (e.status === 404 || e.status === 400)) return null;
    throw e;
  }
}

export default async function GraciasPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ pedido?: string | string[]; id?: string | string[] }>;
}) {
  const [{ slug }, consulta] = await Promise.all([params, searchParams]);
  const tienda = await cargarTienda(slug);
  if (!tienda) notFound();

  const token = Array.isArray(consulta.pedido) ? consulta.pedido[0] : consulta.pedido;
  const transaccion = Array.isArray(consulta.id) ? consulta.id[0] : consulta.id;
  const pedido = token ? await cargarPedido(slug, token, transaccion) : null;

  return (
    <main
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-14 sm:py-20"
      style={{ ...tokens(tienda), backgroundColor: "var(--fondo)", color: "var(--tinta)" }}
    >
      {/*
        Fondo con el acento de la tienda: sin esto la pagina es un rectangulo
        blanco sobre blanco y se siente incompleta despues de pagar.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 80% 50% at 50% -10%, color-mix(in srgb, var(--acento) 28%, transparent), transparent 70%),
            radial-gradient(ellipse 60% 40% at 100% 100%, color-mix(in srgb, var(--acento) 12%, transparent), transparent 55%),
            radial-gradient(ellipse 50% 35% at 0% 80%, color-mix(in srgb, var(--acento) 10%, transparent), transparent 50%),
            var(--fondo-suave)
          `,
        }}
      />

      <div className="relative w-full max-w-lg">
        <p
          className="mb-5 text-center text-xs font-semibold uppercase tracking-[0.14em]"
          style={{ color: "var(--suave)" }}
        >
          {tienda.name}
        </p>

        <div
          className="overflow-hidden rounded-3xl border shadow-[0_24px_60px_-28px_rgba(15,23,42,0.35)]"
          style={{ borderColor: "var(--linea)", backgroundColor: "var(--tarjeta)" }}
        >
          {!pedido ? (
            <SinPedido token={Boolean(token)} />
          ) : (
            <Resumen pedido={pedido} slug={slug} />
          )}

          <div
            className="flex flex-col gap-2.5 border-t px-6 py-5 sm:flex-row sm:px-8"
            style={{ borderColor: "var(--linea)", backgroundColor: "var(--fondo-suave)" }}
          >
            <a
              href={tienda.siteUrl?.trim() || `/t/${slug}`}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--acento)" }}
            >
              <ShoppingBag className="size-4" aria-hidden />
              Volver a la tienda
            </a>
            {tienda.whatsapp && (
              <a
                href={`https://wa.me/${tienda.whatsapp}?text=${encodeURIComponent(
                  pedido
                    ? `Hola ${tienda.name}, tengo una pregunta sobre mi pedido ${pedido.numeroLegible}.`
                    : `Hola ${tienda.name}, tengo una pregunta sobre mi pedido.`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors hover:bg-[var(--tarjeta)]"
                style={{ borderColor: "var(--linea)", color: "var(--tinta)", backgroundColor: "var(--tarjeta)" }}
              >
                <MessageCircle className="size-4" aria-hidden />
                Escribir por WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}

function SinPedido({ token }: { token: boolean }) {
  return (
    <div className="px-6 py-10 text-center sm:px-8">
      <MarcaEstado tono="cancelado" Icono={X} />
      <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
        No encontramos ese pedido
      </h1>
      <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed" style={{ color: "var(--suave)" }}>
        {token
          ? "El enlace puede estar incompleto. Si ya pagaste, escribe al negocio con el comprobante."
          : "Falta el numero de pedido en el enlace."}
      </p>
    </div>
  );
}

function Resumen({ pedido, slug }: { pedido: PublicOrder; slug: string }) {
  const estado = textoDeEstadoPublico(pedido.status);
  const color = COLOR_TONO[estado.tono];
  const pagado = estado.tono === "ok";
  const Icono = estado.tono === "ok" ? Check : estado.tono === "espera" ? Clock3 : X;

  return (
    <>
      <LimpiarCarrito slug={slug} pagado={pagado} />

      <div className="px-6 pb-2 pt-8 text-center sm:px-8 sm:pt-10">
        <MarcaEstado tono={estado.tono} Icono={Icono} />
        <h1 className="mt-5 text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
          {pagado ? "Gracias por tu compra" : "Tu pedido"}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed" style={{ color: "var(--suave)" }}>
          {estado.detalle}
        </p>
      </div>

      <div className="px-6 pb-6 pt-6 sm:px-8">
        <div
          className="relative overflow-hidden rounded-2xl px-5 py-5"
          style={{
            background: `linear-gradient(145deg, color-mix(in srgb, var(--acento) 14%, var(--fondo-suave)), var(--fondo-suave))`,
            border: "1px solid color-mix(in srgb, var(--acento) 22%, var(--linea))",
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 text-left">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--suave)" }}>
                Numero de pedido
              </p>
              <p className="mt-1 truncate text-3xl font-bold tracking-tight tabular-nums">
                {pedido.numeroLegible}
              </p>
            </div>
            <span
              className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
              style={{ backgroundColor: color.fondo, color: color.tinta }}
            >
              {estado.titulo}
            </span>
          </div>
        </div>

        <ul className="mt-6 space-y-0 text-sm">
          {pedido.items.map((item) => (
            <li
              key={`${item.productId}-${item.title}`}
              className="flex justify-between gap-4 border-b py-3"
              style={{ borderColor: "var(--linea)" }}
            >
              <span className="min-w-0">
                <span className="block truncate font-medium">{item.title}</span>
                <span className="text-xs" style={{ color: "var(--suave)" }}>
                  Cantidad {item.quantity}
                </span>
              </span>
              <span className="shrink-0 tabular-nums" style={{ color: "var(--suave)" }}>
                {formatCop(item.lineCents)}
              </span>
            </li>
          ))}
          <li className="flex items-baseline justify-between gap-4 pt-4">
            <span className="text-sm font-semibold">Total</span>
            <span className="text-xl font-bold tracking-tight tabular-nums">
              {formatCop(pedido.totalCents)}
            </span>
          </li>
        </ul>

        <p
          className="mt-6 rounded-xl border px-3.5 py-3 text-xs leading-relaxed"
          style={{
            borderColor: "var(--linea)",
            backgroundColor: "var(--fondo-suave)",
            color: "var(--suave)",
          }}
        >
          Guarda el numero <strong style={{ color: "var(--tinta)" }}>{pedido.numeroLegible}</strong>
          : es con el que el negocio ubica tu pedido si escribes por WhatsApp.
        </p>
      </div>
    </>
  );
}

function MarcaEstado({
  tono,
  Icono,
}: {
  tono: keyof typeof COLOR_TONO;
  Icono: typeof Check;
}) {
  const color = COLOR_TONO[tono];
  return (
    <div className="mx-auto flex size-16 items-center justify-center rounded-full" style={{ backgroundColor: color.fondo }}>
      <div
        className="flex size-12 items-center justify-center rounded-full"
        style={{
          backgroundColor: color.tinta,
          boxShadow: `0 10px 28px -8px ${color.aro}`,
        }}
      >
        <Icono className="size-6 text-white" strokeWidth={2.5} aria-hidden />
      </div>
    </div>
  );
}
