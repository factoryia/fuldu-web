import { cn } from "@/lib/utils";

export function SelectNative({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("admin-control h-10 w-full appearance-none pr-8", className)} {...props}>
      {children}
    </select>
  );
}
