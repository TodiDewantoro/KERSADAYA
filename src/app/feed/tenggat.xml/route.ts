import { deadlineFeed } from "@/lib/deadline-feed";
import { toRSS } from "@/lib/deadlines";

// RSS feed: /feed/tenggat.xml, or /feed/tenggat.xml?provinsi=72 (Kemendagri province code).
export async function GET(req: Request) {
  const feed = await deadlineFeed(req);
  if (!feed) return new Response("Kode provinsi tidak dikenal", { status: 404 });
  return new Response(toRSS(feed.items, feed.name, feed.origin, new Date()), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
