import "server-only";

import { cached } from "@/lib/hazards";
import { text } from "@/lib/text";
import { directoryFrom, type OmsDirectory } from "@/lib/oms-directory-parse";

// LOKADAYA's directory of civil society organisations (OMS), data.lokadaya.id. Only the totals the site publishes per province
// and per issue are read: no organisation page, so no contact person, email or address ever reaches KERSADAYA.
const SITE = "https://data.lokadaya.id";
const UA = { "User-Agent": "KERSADAYA-prototype/0.1" };

async function api(path: string) {
  const res = await fetch(`${SITE}/wp-json/wp/v2/${path}`, { headers: UA, signal: AbortSignal.timeout(20000), cache: "no-store" });
  if (!res.ok) throw new Error(`data.lokadaya.id: HTTP ${res.status}`);
  return res;
}
type Term = { name: string; count: number; link: string };

export const getOmsDirectory = cached("oms-v1", async (): Promise<OmsDirectory> => {
  const [total, provinces, issues] = await Promise.all([
    api("data_cso?per_page=1&_fields=id").then((r) => Number(r.headers.get("x-wp-total"))),
    api("provinsi?per_page=100&_fields=name,count,link").then((r) => r.json() as Promise<Term[]>),
    api("isu_strategis?per_page=100&_fields=name,count,link").then((r) => r.json() as Promise<Term[]>),
  ]);
  const clean = (t: Term[]) => t.map((x) => ({ ...x, name: text(x.name) }));
  return directoryFrom(total, clean(provinces), clean(issues), new Date().toISOString(), SITE + "/");
});
