import { Ayuda } from "@/components/ui/ayuda";

/** Hasta aqui se lee de un vistazo (un conteo); lo mas largo va tras el icono. */
const CORTO = 60;

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5">
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && description.length > CORTO && <Ayuda titulo={title} texto={description} />}
        </div>
        {description && description.length <= CORTO && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
