import { cn } from "@/lib/utils";
import { Toaster } from "@/components/sitios/nextly/ui/sonner";

/**
 * El envoltorio de las pantallas de Sitios: aplica el tema de Nextly
 * (`.nextly-theme`, ver nextly-theme.css) y monta su Toaster (sonner), como el
 * layout raiz de Nextly. Ocupa el area de contenido del panel.
 */
export function NextlyRoot({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "nextly-theme relative isolate flex min-h-0 flex-1 flex-col bg-background text-foreground",
        className,
      )}
    >
      <Toaster />
      {children}
    </div>
  );
}
