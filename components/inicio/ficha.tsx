"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Wallet } from "lucide-react";

import { BrandMark } from "@/components/layout/brand-mark";
import { formatUsd } from "@/lib/format";
import { PLAN_LABEL, type Setup, type Wallet as Saldo } from "@/types";

export function FichaInicio({
  setup,
  wallet,
}: {
  setup: Setup;
  wallet: Saldo;
}) {
  const nombre = setup.displayName?.trim() || setup.name;

  return (
    <section className="ds-widget">
      <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <BrandMark logoUrl={setup.logoUrl} name={nombre} size="md" showName={false} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="truncate text-[20px] font-semibold tracking-[-0.4px] text-[var(--sa-text-title)]">
                {nombre}
              </h2>
              <span className="rounded-lg bg-[var(--sa-tag-blue-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--sa-tag-blue-text)]">
                {PLAN_LABEL[setup.plan]}
              </span>
            </div>
            <p className="mt-2 flex items-center gap-1.5 text-[14px] text-[var(--sa-text-secondary)]">
              <span className="truncate">ID {setup.slug}</span>
              <Copiar valor={setup.slug} etiqueta="Copiar identificador" />
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-8 lg:justify-end">
          <div>
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--sa-text-secondary)]">
              <Wallet className="size-4" strokeWidth={1.6} aria-hidden />
              Saldo
            </p>
            <p className="mt-1.5 font-mono text-[32px] font-semibold tabular-nums tracking-[-1px] text-[var(--sa-text-title)]">
              {formatUsd(wallet.cents)}
            </p>
            <p className="mt-1 text-[13px] text-[var(--sa-text-tertiary)]">
              Conversaciones y plantillas
            </p>
          </div>
          <Link href="/ajustes/saldo" className="ds-pill-primary shrink-0">
            Recargar
          </Link>
        </div>
      </div>
    </section>
  );
}

function Copiar({ valor, etiqueta }: { valor: string; etiqueta: string }) {
  const [ok, setOk] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(valor).then(() => {
          setOk(true);
          window.setTimeout(() => setOk(false), 1500);
        });
      }}
      aria-label={ok ? "Copiado" : etiqueta}
      className="inline-flex size-5 shrink-0 items-center justify-center text-[var(--sa-text-tertiary)] transition-colors duration-150 hover:text-[var(--sa-text-primary)]"
    >
      {ok ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
    </button>
  );
}
