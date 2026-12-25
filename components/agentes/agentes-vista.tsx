"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronLeft, MessagesSquare, Plus, Search } from "lucide-react";

import { PLANTILLAS_DE_AGENTE } from "@/lib/plantillas-de-agente";

export type TarjetaDeAgente = {
  id: string;
  nombre: string;
  detalle: string;
  temas: string;
  estado: string;
  activo: boolean;
  /** La ficha completa, con todo lo que se le puede cambiar. */
  ficha: React.ReactNode;
};

/** La cara sale del nombre y, si no dice nada, de lo que hace. Como en la app. */
export function caraDe(nombre: string, funcion: string) {
  // El orden importa: "estado de pedidos" es soporte, no ventas.
  const reglas: [string, string[]][] = [
    ["verde", ["cobr", "cartera", "pago", "factur"]],
    ["soporte", ["soporte", "garant", "queja", "reclamo", "ayuda", "servicio al cliente"]],
    ["violeta", ["cita", "agenda", "reserva"]],
    ["ventas", ["venta", "vend", "comercial", "pedido", "producto", "asesor", "cotiza"]],
  ];
  for (const texto of [nombre, funcion]) {
    const limpio = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const regla = reglas.find(([, palabras]) => palabras.some((p) => limpio.includes(p)));
    if (regla) return `/fuldu/mascotas/${regla[0]}.png`;
  }
  return "/fuldu/mascotas/azul.png";
}

const BOTON = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[13px] font-semibold";

export function AgentesVista({
  agentes,
  puedeCrear,
  puedeProbar,
  aviso,
}: {
  agentes: TarjetaDeAgente[];
  puedeCrear: boolean;
  puedeProbar: boolean;
  aviso?: React.ReactNode;
}) {
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [pestana, setPestana] = useState<"mios" | "plantillas">("mios");
  const elegido = agentes.find((a) => a.id === abierto);

  if (elegido) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <button
          type="button"
          onClick={() => setAbierto(null)}
          className="mb-4 inline-flex items-center gap-0.5 text-[13px] font-medium hover:text-muted-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden />
          Agentes
        </button>
        {elegido.ficha}
      </div>
    );
  }

  const termino = q.trim().toLowerCase();
  const visibles = agentes.filter((a) => `${a.nombre} ${a.detalle} ${a.temas}`.toLowerCase().includes(termino));

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-[18px] pt-3">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">Agentes</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          Mantén el trabajo en marcha, sin interrupciones, con agentes.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-9 min-w-48 flex-1 items-center gap-2 rounded-full border border-foreground/10 px-3.5">
          <Search className="size-4 text-muted-foreground" strokeWidth={1.5} aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar agentes"
            aria-label="Buscar agentes"
            className="w-full bg-transparent text-[13px] outline-none"
          />
        </label>
        {puedeProbar && (
          <Link href="/agentes/chat-de-prueba" className={`${BOTON} border border-foreground/10 hover:bg-foreground/5`}>
            <MessagesSquare className="size-4" strokeWidth={1.5} aria-hidden />
            Chat de prueba
          </Link>
        )}
        {puedeCrear && (
          <Link href="/agentes/nuevo" className={`${BOTON} bg-primary-solid text-primary-foreground hover:bg-primary-solid/90`}>
            <Plus className="size-4" aria-hidden />
            Crear agente
          </Link>
        )}
      </div>

      {puedeCrear && (
        <div className="flex gap-2" role="tablist" aria-label="Agentes">
          {([["mios", "Mis agentes"], ["plantillas", "Plantillas"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={pestana === id}
              onClick={() => setPestana(id)}
              className={`rounded-full px-3.5 py-1.5 text-[13px] ${
                pestana === id ? "bg-foreground/[0.07] font-medium" : "text-muted-foreground hover:bg-foreground/5"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {pestana === "mios" && aviso}

      {pestana === "plantillas" ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
          {PLANTILLAS_DE_AGENTE.filter((p) => `${p.name} ${p.role}`.toLowerCase().includes(termino)).map((p) => (
            <li key={p.id}>
              <Link
                href={`/agentes/nuevo?plantilla=${p.id}`}
                className="flex h-full flex-col gap-2 rounded-[14px] border border-foreground/10 p-3.5 transition-colors hover:bg-foreground/[0.04]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen estática local */}
                <img src={caraDe(p.name, p.role)} alt="" className="h-[76px] w-fit object-contain" />
                <span className="text-sm font-medium">{p.name}</span>
                <span className="min-h-8 text-xs text-muted-foreground">{p.role}</span>
                <span className="text-[11px] font-medium text-[#3988e5]">Usar plantilla</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : visibles.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-foreground/15 px-6 py-14 text-center">
          <p className="text-[15px] font-medium">
            {agentes.length === 0 ? "Todavía no tienes agentes" : "Ningún agente coincide"}
          </p>
          {agentes.length === 0 && (
            <p className="mt-2 text-[13px] text-muted-foreground">
              {puedeCrear ? "Pulsa Crear agente, o empieza con una plantilla." : "El dueño del negocio aún no ha creado ninguno."}
            </p>
          )}
        </div>
      ) : (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3">
          {visibles.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                onClick={() => setAbierto(a.id)}
                className="flex w-full flex-col gap-2 rounded-[14px] border border-foreground/10 p-3.5 text-left transition-colors hover:bg-foreground/[0.04]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- imagen estática local */}
                <img src={caraDe(a.nombre, a.detalle)} alt="" className="h-[76px] w-fit object-contain" />
                <span className="truncate text-sm font-medium">{a.nombre}</span>
                <span className="line-clamp-2 min-h-8 text-xs text-muted-foreground">{a.detalle}</span>
                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  {a.activo && <span className="size-1.5 rounded-full bg-green-500" />}
                  {a.estado}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
