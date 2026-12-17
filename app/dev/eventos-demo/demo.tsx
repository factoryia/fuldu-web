"use client";

import { EventoForm } from "@/components/eventos/eventos-panel";
import type { Evento } from "@/types";

const HALLOWEEN = {
  id: "demo-halloween",
  name: "Halloween",
  details: "Concurso de disfraces",
  place: "",
  startsAt: "2026-10-31T01:00:00Z",
  endsAt: null,
  imageKey: null,
  imageUrl: null,
  priceNote: "La entrada cuesta $25.000",
  attendanceCondition: null,
  agentInstruction: "",
  coverRequired: true,
  coverNote: "$50.000",
  allowsReservations: false,
  published: true,
  createdAt: "2026-10-01T00:00:00Z",
} as unknown as Evento;

export function DemoEventos() {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <EventoForm businessId="demo" evento={HALLOWEEN} onDone={() => {}} />
    </main>
  );
}
