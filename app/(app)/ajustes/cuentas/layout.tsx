import { VolverACanales } from "@/components/canales/volver";

export default function CuentasLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <VolverACanales />
      {children}
    </>
  );
}
