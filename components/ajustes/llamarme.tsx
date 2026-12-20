"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Hand } from "lucide-react";

import { COOKIE_DEL_SALUDO } from "@/lib/saludo";

/** Como te saluda Duu en Inicio. Solo cambia en este navegador, como en la app. */
export function Llamarme({ apodo, sugerido }: { apodo: string; sugerido: string }) {
  const router = useRouter();
  const [valor, setValor] = useState(apodo);

  return (
    <section className="mt-6">
      <h2 className="mb-2 text-sm font-medium">Cómo te saluda Duu</h2>
      <label className="flex flex-wrap items-center gap-3 rounded-2xl border border-foreground/10 px-4 py-2.5">
        <Hand className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px]">Llamarme</span>
          <span className="block text-[11px] text-muted-foreground">Así te saluda en Inicio.</span>
        </span>
        <input
          value={valor}
          maxLength={40}
          placeholder={sugerido}
          onChange={(e) => setValor(e.target.value)}
          onBlur={() => {
            document.cookie = `${COOKIE_DEL_SALUDO}=${encodeURIComponent(valor.trim())}; path=/; max-age=31536000; samesite=lax`;
            router.refresh();
          }}
          className="h-[38px] w-56 rounded-xl border border-foreground/10 bg-transparent px-3.5 text-[13px] outline-none focus:border-[#3988e5]"
        />
      </label>
    </section>
  );
}
