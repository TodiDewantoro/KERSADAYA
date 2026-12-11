import { revalidateTag } from "next/cache";

import { getLiveDashboard } from "@/lib/dashboard";
import { SOURCES_TAG, STORE_TAG } from "@/lib/hazards";
import { runPipeline } from "@/lib/pipeline";

// Daily refresh, called by Vercel Cron (vercel.json). Vercel sends "Authorization: Bearer $CRON_SECRET".
export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`)
    return Response.json({ error: "unauthorized" }, { status: 401 });

  // Expire every outside source now, then load once so visitors get fresh data straight away.
  revalidateTag(SOURCES_TAG, { expire: 0 });
  const data = await getLiveDashboard();
  // Store today's history and run AI extraction, then let the dashboard read the new files.
  const run = await runPipeline(data);
  revalidateTag(STORE_TAG, { expire: 0 });
  return Response.json({
    ok: true,
    hazards_fetched_at: data.hazard_feed?.fetched_at ?? null,
    activities_fetched_at: data.activities_fetched_at ?? null,
    activities: data.activity_items.filter((a) => !a.is_sample).length,
    ...run,
  });
}
