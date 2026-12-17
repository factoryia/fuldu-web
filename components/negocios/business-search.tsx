import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

/**
 * Busqueda como formulario GET: el termino viaja en la URL, asi que el
 * resultado es enlazable, sobrevive a un refresco y funciona sin JavaScript.
 */
export function BusinessSearch({ defaultValue }: { defaultValue?: string }) {
  return (
    <form className="relative max-w-xs flex-1">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <label htmlFor="q" className="sr-only">
        Buscar negocios
      </label>
      <Input
        id="q"
        name="q"
        type="search"
        placeholder="Buscar por nombre o slug..."
        defaultValue={defaultValue}
        className="pl-9"
      />
    </form>
  );
}
