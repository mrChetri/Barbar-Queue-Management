import { NextResponse } from "next/server";
import { z } from "zod";
import { getTicketStatus } from "@/features/queue/services/QueueService";

export const dynamic = "force-dynamic";

const ticketCodeSchema = z.string().trim().min(1);

export async function GET(
  _request: Request,
  context: { params: Promise<{ ticketCode: string }> },
) {
  const { ticketCode } = await context.params;
  const parsed = ticketCodeSchema.safeParse(ticketCode);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "We couldn't find this ticket." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const status = await getTicketStatus(parsed.data);

  if (!status) {
    return NextResponse.json(
      { error: "We couldn't find this ticket." },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(status, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
