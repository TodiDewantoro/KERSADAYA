// Finds the documentation photo an activity page already shows, so the card can use it.
// Order: og:image / twitter:image, then the WordPress featured image. Nothing found: null.
// A site's homepage is not an activity page: its image is a banner or logo, so it is skipped.

const UA = { "User-Agent": "KERSADAYA-prototype/0.1" };

async function get(url: string) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(8000), cache: "no-store" });
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  return res;
}

const meta = (html: string, name: string) => {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = /(?:property|name)\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1]?.toLowerCase();
    const content = /content\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1];
    if (key === name && content) return content;
  }
  return null;
};

export async function findPhoto(pageUrl: string): Promise<string | null> {
  const page = new URL(pageUrl);
  if (page.pathname.replace(/\/+$/, "") === "") return null;
  const html = await (await get(pageUrl)).text();

  const og = meta(html, "og:image") ?? meta(html, "twitter:image");
  if (og) return new URL(og.replace(/&amp;/g, "&"), page).href;

  // WordPress links each post to its REST entry; the featured image lives there.
  const rest = /<link[^>]+rel=["']alternate["'][^>]+type=["']application\/json["'][^>]+href=["']([^"']+\/wp-json\/wp\/v2\/[^"']+)["']/i.exec(html)?.[1];
  if (!rest) return null;
  const post = await (await get(`${rest.replace(/&amp;/g, "&")}${rest.includes("?") ? "&" : "?"}_embed=wp:featuredmedia`)).json();
  const src = post?._embedded?.["wp:featuredmedia"]?.[0]?.source_url;
  return typeof src === "string" ? src : null;
}
