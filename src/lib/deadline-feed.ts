import "server-only";

import { PROVINCES } from "@/lib/data";
import { getLiveDashboard } from "@/lib/dashboard";
import { upcoming } from "@/lib/deadlines";
import { wibDate } from "@/lib/feed-parsers";

// Feed items: real items only (no sample data in a feed people subscribe to), optionally one province.
export async function deadlineFeed(req: Request) {
  const prov = new URL(req.url).searchParams.get("provinsi") ?? undefined;
  if (prov && !PROVINCES[prov]) return null;
  const data = await getLiveDashboard();
  const items = upcoming(data.ticker.filter((t) => !t.is_sample), wibDate(new Date()), prov);
  const name = `KERSADAYA: tenggat${prov ? ` untuk ${PROVINCES[prov]}` : ""}`;
  return { items, name, origin: new URL(req.url).origin };
}
