"use client";

import { ReservasVistas } from "@/components/reservas/reservas-vistas";
import type { Evento, Reservation } from "@/types";

function hoyA(hora: number, min = 0, dias = 0) {
  const dia = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
  }).format(new Date(Date.now() + dias * 86_400_000));
  return new Date(
    `${dia}T${String(hora).padStart(2, "0")}:${String(min).padStart(2, "0")}:00-05:00`,
  ).toISOString();
}

let n = 0;
function r(
  nombre: string,
  hora: number,
  min: number,
  personas: number,
  extra: Partial<Reservation> = {},
): Reservation {
  n += 1;
  return {
    id: `r${n}`,
    conversationId: `c${n}`,
    contactRef: `+57300${n}`,
    guestName: nombre,
    displayName: nombre,
    startsAt: hoyA(hora, min),
    partySize: personas,
    decoration: false,
    notes: null,
    status: "CONFIRMED",
    active: true,
    source: "AGENT",
    channelId: null,
    eventId: null,
    createdByUserId: null,
    exceptionAuthorized: false,
    exceptionReason: null,
    exceptionAuthorizedBy: null,
    createdAt: hoyA(8),
    updatedAt: hoyA(8),
    ...extra,
  };
}

const EVENTOS = [
  { id: "ev1", name: "Noche de salsa", startsAt: hoyA(20) },
] as unknown as Evento[];

const RESERVAS: Reservation[] = [
  r("Laura Gómez", 12, 30, 2),
  r("Familia Rodríguez", 13, 0, 6, {
    decoration: true,
    notes: "Cumpleaños de la abuela, torta a las 2 pm",
  }),
  r("Andrés Pérez", 17, 0, 4, { source: "MANUAL", conversationId: null }),
  r("Camila Torres", 19, 30, 3, { eventId: "ev1" }),
  r("Juan Martínez", 20, 0, 8, {
    exceptionAuthorized: true,
    exceptionReason: "Grupo grande autorizado por Ana",
  }),
  r("Sofía Ruiz", 11, 0, 2, { status: "ARRIVED" }),
  r("Mateo López", 11, 30, 5, { status: "ARRIVED", source: "WALK_IN" }),
  r("Valentina Díaz", 10, 0, 2, { status: "NO_SHOW" }),
  r("Daniel Castro", 18, 0, 4, { status: "CANCELLED", active: false }),
];

export function DemoReservas() {
  return (
    <main className="mx-auto max-w-7xl p-6">
      <h1 className="mb-1 text-xl font-semibold">Reservas</h1>
      <p className="mb-6 text-sm text-muted-foreground">
        Demo con datos de prueba
      </p>
      <ReservasVistas businessId="demo" reservas={RESERVAS} eventos={EVENTOS} />
    </main>
  );
}
