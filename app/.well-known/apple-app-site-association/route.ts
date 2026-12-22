import { NextResponse } from "next/server";

import { APPS_DE_APPLE } from "@/lib/entrada-de-la-app";

/** Apple lo lee para saber que la app de fuldu es de este dominio. */
export function GET() {
  return NextResponse.json({ webcredentials: { apps: APPS_DE_APPLE } });
}
