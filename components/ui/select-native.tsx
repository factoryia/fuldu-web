import { cn } from "@/lib/utils";

/** La flecha de siempre: `appearance-none` quita la del navegador y sin ella no parece una lista. El gris sirve en claro y en oscuro. */
const FLECHA =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23808080' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

export function SelectNative({
  className,
  children,
  style,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select 
      className={cn("admin-control h-10 w-full appearance-none bg-[position:right_0.625rem_center] bg-no-repeat pr-8", className)}
      style={{ backgroundImage: FLECHA, ...style }}
      {...props}
    >
      {children}
    </select>
  );
}
