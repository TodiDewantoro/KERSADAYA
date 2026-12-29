import "server-only";

import { alertMessages, mergeAlerts, scanHtml, scanText, type Alert, type Flag, type StoredAlert } from "@/lib/guard";
import { wibDate } from "@/lib/feed-parsers";
import { getPartnerActivities } from "@/lib/partner-activities";
import { getPartnerLearning, getPartnerTicker } from "@/lib/partner-feeds";
import { UnsafeSource, safeFetch } from "@/lib/safe-fetch";
import { readJSON, writeJSON } from "@/lib/store";

// The daily check of the source sites (cron, /api/refresh): what was held back, plus each site's front page.
// Alerts are for the KERSADAYA team only, never part of the page: naming a hacked partner in public would harm it.
const GUARD_KEY = "guard.json";
type GuardStore = { checked_at: string | null; alerts: StoredAlert[]; counts: Record<string, number> };
const EMPTY: GuardStore = { checked_at: null, alerts: [], counts: {} };

const HOMES = [
  "lokadaya.id", "lokadana.lokadaya.id", "data.lokadaya.id", "galangdaya.id", "sadaya.network", "jmk-indonesia.org", "wlhl.lbhapik.or.id", "simpulpfb.id",
  ...["ksosumbagsel", "ksosumbagut", "ksotanahpapua", "ksojawa", "ksoborneo", "ksobalinusra"].map((h) => `${h}.simpulpfb.id`),
];

async function checkHome(site: string): Promise<Alert[]> {
  try {
    const res = await safeFetch(`https://${site}/`, 60000);
    if (!res.ok) return []; // a site that is down is already shown as "Sumber tidak terjangkau"
    const html = await res.text();
    const visible = html.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ");
    // Partner names may appear on the front page of a site with survivor stories: only the sign found is reported, never page text.
    const by = new Map<string, Flag>();
    for (const f of [...scanText(visible, "long"), ...scanHtml(html)]) if (by.get(f.kind)?.level !== "block") by.set(f.kind, f);
    return [...by.values()].map((f) => ({ ...f, level: "watch" as const, site, title: "(halaman depan situs)" }));
  } catch (e) {
    return e instanceof UnsafeSource ? [{ kind: "malware", level: "watch", site, title: "(halaman depan situs)", detail: e.message }] : [];
  }
}

// One JSON body that Slack ("text"), Discord ("content") and a Telegram bot address ("text", chat_id in the address) understand.
async function notify(messages: string[]) {
  const hook = process.env.ALERT_WEBHOOK_URL;
  if (!hook) return false;
  for (const text of messages) {
    const res = await fetch(hook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, content: text }), signal: AbortSignal.timeout(10000), cache: "no-store" });
    if (!res.ok) throw new Error(`alert webhook: HTTP ${res.status}`);
  }
  return true;
}

export async function runGuard() {
  const today = wibDate(new Date());
  const [before, activities, ticker, learning, homes] = await Promise.all([
    readJSON<GuardStore>(GUARD_KEY, EMPTY), getPartnerActivities(), getPartnerTicker(), getPartnerLearning(), Promise.all(HOMES.map(checkHome)),
  ]);
  const found = [...activities.alerts, ...ticker.alerts, ...learning.alerts, ...homes.flat()];
  // A source that answers but suddenly holds far less than before.
  const counts = { ...before.counts };
  for (const [site, n] of Object.entries(activities.counts)) {
    const was = before.counts[site] ?? 0;
    if (was >= 4 && n < was / 2) found.push({ kind: "sumber", level: "watch", site, detail: `tulisan terbaca turun dari ${was} menjadi ${n}` });
    else counts[site] = n; // kept at the old number while low, so the alert stays open
  }
  const alerts = mergeAlerts(before.alerts, found, today);
  const fresh = alerts.filter((a) => !a.notified);
  for (const a of fresh) console.warn("guard:", a.level, a.kind, a.site);
  let sent = false;
  if (fresh.length) {
    // Not sent (no address, or it failed): they stay unsent and go out on the next run.
    sent = await notify(alertMessages(fresh)).catch((e) => (console.error("guard:", e instanceof Error ? e.message : "webhook failed"), false));
    if (sent) for (const a of fresh) a.notified = true;
  }
  await writeJSON(GUARD_KEY, { checked_at: new Date().toISOString(), alerts, counts } satisfies GuardStore);
  return { open: alerts.length, held: alerts.filter((a) => a.level === "block").length, new: fresh.length, sent };
}

export const getAlerts = () => readJSON<GuardStore>(GUARD_KEY, EMPTY);
