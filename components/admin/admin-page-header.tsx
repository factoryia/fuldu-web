import Link from "next/link";

import { cn } from "@/lib/utils";
import { AdminButton } from "@/components/admin/admin-button";

export function AdminPageHeader({
  title,
  description,
  backHref,
  backLabel,
  actions,
  toolbar,
  className,
}: {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  toolbar?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("space-y-4", className)}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          {backHref && (
            <Link
              href={backHref}
              className="inline-flex items-center text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              {backLabel ?? "Volver"}
            </Link>
          )}
          <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {toolbar}
    </header>
  );
}

export function AdminToolbar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AdminFilterButton({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <AdminButton variant="secondary" size="sm" className={cn("rounded-lg", className)} {...props}>
      {children}
    </AdminButton>
  );
}
