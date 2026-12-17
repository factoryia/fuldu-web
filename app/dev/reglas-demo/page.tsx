import { notFound } from "next/navigation";

import { ReglasForm } from "@/components/reservas/reglas-form";

export const metadata = { title: "Reglas de reserva (demo)" };

/** Demo de desarrollo: las reglas de Pachamama con la hora limite distinta el fin de semana. */
export default function ReglasDemoPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-xl p-6">
      <ReglasForm
        businessId="demo"
        reglas={{
          lastBookingTime: "19:00",
          maxDaysAhead: 45,
          maxPartySize: 30,
          sameDayLimits: {
            FRIDAY: "20:00",
            SATURDAY: "20:00",
            SUNDAY: "20:00",
          },
        }}
      />
    </main>
  );
}
