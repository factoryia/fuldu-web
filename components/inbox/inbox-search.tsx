"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

/**
 * Busqueda de la bandeja.
 *
 * Escribe y busca, como WhatsApp: el termino viaja en `?q=` y el panel de la
 * lista reacciona. No hace falta dar Enter; Enter solo adelanta el debounce.
 *
 * El contexto activo -etiqueta y archivados- se conserva al buscar: quien esta
 * en "Lead caliente" o en Archivados y escribe algo espera seguir donde estaba.
 *
 * El texto de los mensajes lo mira el backend (nombre, numero y cuerpo). Aqui
 * solo se actualiza la URL, con un pequeño delay para no disparar una consulta
 * por cada letra.
 */
export function InboxSearch() {
  const router = useRouter();
  const params = useSearchParams();
  const qUrl = params.get("q") ?? "";

  const [texto, setTexto] = useState(qUrl);
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Atras / adelante del navegador, o un enlace con `?q=`, deben verse en el
  // input. Si el cambio vino de teclear, el valor ya esta al dia.
  useEffect(() => {
    setTexto(qUrl);
  }, [qUrl]);

  function aplicar(valor: string) {
    const siguientes = new URLSearchParams(paramsRef.current.toString());
    const limpio = valor.trim();
    if (limpio) siguientes.set("q", valor);
    else siguientes.delete("q");
    const cola = siguientes.toString();
    const actual = paramsRef.current.toString();
    if (cola === actual) return;
    router.replace(cola ? `?${cola}` : "?", { scroll: false });
  }

  // Medio segundo sin teclear: suficiente para no martillar el backend y corto
  // para sentirse al escribir. Enter aplica al momento.
  useEffect(() => {
    if (texto === qUrl) return;
    const t = setTimeout(() => aplicar(texto), 350);
    return () => clearTimeout(t);
  }, [texto, qUrl]);

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    aplicar(texto);
  }

  return (
    <form className="relative" onSubmit={alEnviar}>
      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-subtle"
        aria-hidden
      />
      <label htmlFor="q" className="sr-only">
        Buscar conversaciones
      </label>
      <Input
        id="q"
        name="q"
        type="search"
        placeholder="Buscar por nombre, numero o texto"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        autoComplete="off"
        className="h-11 rounded-xl bg-muted pl-10 text-[14px] shadow-none"
      />
    </form>
  );
}
