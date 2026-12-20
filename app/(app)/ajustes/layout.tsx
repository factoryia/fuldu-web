/** El ancho, los titulos y los bloques de Ajustes como en la app. */
export default function AjustesLayout({ children }: { children: React.ReactNode }) {
  return <div className="ajustes-app flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>;
}
