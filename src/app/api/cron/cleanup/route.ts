import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { purgeExpiredTickets } from "@/features/retention/services/CleanupService";

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return false;
  }

  const authHeader = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;

  const authBuffer = Buffer.from(authHeader, "utf8");
  const expectedBuffer = Buffer.from(expected, "utf8");
  if (authBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(authBuffer, expectedBuffer);
}

/** Vercel Cron endpoint to purge DONE/REMOVED tickets older than 30 days. */
export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await purgeExpiredTickets();
    return NextResponse.json({
      ok: true,
      deletedCount: result.deletedCount,
      cutoff: result.cutoff,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to purge expired tickets." },
      { status: 500 },
    );
  }
}
