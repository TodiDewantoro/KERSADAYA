import { cronAllowed } from "@/lib/cron-auth";
import { getAlerts } from "@/lib/guard-run";

// Open alerts about the source sites, for the KERSADAYA team only (same key as /api/refresh).
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!cronAllowed(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { checked_at, alerts } = await getAlerts();
  return Response.json({ checked_at, webhook: !!process.env.ALERT_WEBHOOK_URL, alerts }, { headers: { "Cache-Control": "no-store" } });
}
