import { NextResponse } from "next/server";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { getDashboardState } from "@/features/dashboard/services/DashboardService";

export const dynamic = "force-dynamic";

export async function GET() {
  const barber = await requireAuthenticatedBarber();
  if (!barber) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const state = await getDashboardState(barber.id);
  return NextResponse.json(state, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
