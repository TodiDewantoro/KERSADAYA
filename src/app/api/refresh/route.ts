import { revalidateTag } from "next/cache";

import { cronAllowed } from "@/lib/cron-auth";
import { getLiveDashboard } from "@/lib/dashboard";
import { runGuard } from "@/lib/guard-run";
import { SOURCES_TAG, STORE_TAG } from "@/lib/hazards";
import { runPipeline } from "@/lib/pipeline";

// Daily refresh, called by Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  if (!cronAllowed(req)) return Response.json({ error: "unauthorized" }, { status: 401 });

  // Expire every outside source now, then load once so visitors get fresh data straight away.
  revalidateTag(SOURCES_TAG, { expire: 0 });
  const data = await getLiveDashboard();
  // Store today's history and run AI extraction, then let the dashboard read the new files.
  // Beside it, the check of the source sites; a failure there never stops the refresh.
  const [run, guard] = await Promise.all([runPipeline(data), runGuard().catch((e) => (console.error("guard:", e), { error: "guard failed" }))]);
  revalidateTag(STORE_TAG, { expire: 0 });
  return Response.json({
    ok: true,
    hazards_fetched_at: data.hazard_feed?.fetched_at ?? null,
    activities_fetched_at: data.activities_fetched_at ?? null,
    activities: data.activity_items.filter((a) => !a.is_sample).length,
    ...run,
    guard,
  });
}
