import { cn } from "@/lib/utils";

export function AdminScroll({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-h-0 flex-1 overflow-y-auto overscroll-y-contain bg-[var(--page)] px-6 py-6 lg:px-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function AdminShellBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "admin-shell flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--page)]",
        className,
      )}
    >
      {children}
    </div>
  );
}
