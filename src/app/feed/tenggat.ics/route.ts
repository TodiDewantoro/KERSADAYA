import { deadlineFeed } from "@/lib/deadline-feed";
import { toICS } from "@/lib/deadlines";

// Calendar feed: /feed/tenggat.ics, or /feed/tenggat.ics?provinsi=72 (Kemendagri province code).
export async function GET(req: Request) {
  const feed = await deadlineFeed(req);
  if (!feed) return new Response("Kode provinsi tidak dikenal", { status: 404 });
  return new Response(toICS(feed.items, feed.name, new Date()), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
