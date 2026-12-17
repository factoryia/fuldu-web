import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

import { cn } from "@/lib/utils";

const styles = {
  error: { box: "border-destructive/30 bg-destructive/8 text-destructive", Icon: AlertCircle },
  success: { box: "border-[var(--success)]/30 bg-[var(--success)]/8 text-[var(--success)]", Icon: CheckCircle2 },
  // Ni error ni informacion: algo que hay que leer antes de seguir. Nacio con
  // la sesion de soporte, donde el aviso de "sigues siendo tu" en gris se lee
  // como decoracion y en rojo como si algo hubiera fallado.
  warning: { box: "border-[var(--warning,#b45309)]/30 bg-[var(--warning,#b45309)]/8 text-[var(--warning,#b45309)]", Icon: AlertTriangle },
  info: { box: "border-border bg-muted text-muted-foreground", Icon: Info },
} as const;

interface AlertProps {
  variant?: keyof typeof styles;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export function Alert({ variant = "info", title, children, className }: AlertProps) {
  const { box, Icon } = styles[variant];

  return (
    // role="alert" hace que un lector de pantalla lo anuncie al aparecer.
    <div role="alert" className={cn("flex gap-3 rounded-xl border p-3 text-sm", box, className)}>
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <div className="space-y-0.5">
        {title && <p className="font-medium">{title}</p>}
        <div className="text-sm opacity-90">{children}</div>
      </div>
    </div>
  );
}
