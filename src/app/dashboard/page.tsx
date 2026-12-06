import { redirect } from "next/navigation";
import { BarberDashboardView } from "@/features/dashboard/components/BarberDashboardView";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { getDashboardState } from "@/features/dashboard/services/DashboardService";
import { isClerkConfigured } from "@/shared/auth/clerk-config";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const barber = await requireAuthenticatedBarber();
  if (!barber) {
    redirect("/");
  }

  const initialState = await getDashboardState(barber.id);

  return (
    <BarberDashboardView
      initialState={initialState}
      clerkEnabled={isClerkConfigured()}
    />
  );
}
