// "Tenggat terdekat" and its RSS / iCal feeds (pilar Agilitas). Pure module, tested.

import type { TickerItem } from "@/lib/feed-parsers";

export const DEADLINE_TYPES = ["opportunity", "campaign", "event"] as const;
export const DEADLINE_LABEL: Record<string, string> = { opportunity: "Peluang", campaign: "Galang dana", event: "Agenda" };
export const DEADLINE_LABEL_EN: Record<string, string> = { opportunity: "Opportunity", campaign: "Fundraising", event: "Event" };

// Open items with a stated deadline, soonest first. A province filter keeps national items (no provinces).
export function upcoming(items: TickerItem[], today: string, prov?: string) {
  return items
    .filter((i) => (DEADLINE_TYPES as readonly string[]).includes(i.type) && i.deadline && i.deadline >= today)
    .filter((i) => !prov || !i.provinces?.length || i.provinces.includes(prov))
    .sort((a, b) => a.deadline.localeCompare(b.deadline));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icsText = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\r?\n|\r/g, "\\n");
// RFC 5545: lines longer than 75 octets are folded with CRLF + space.
const fold = (line: string) => {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > 75) {
      out.push(cur);
      cur = " " + ch;
    } else cur += ch;
  }
  return [...out, cur].join("\r\n");
};
const uid = (i: TickerItem) => `${Buffer.from(i.url).toString("base64url").slice(-40)}-${i.deadline}@kersadaya`;

export function toICS(items: TickerItem[], name: string, now: Date) {
  const stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const events = items.flatMap((i) => {
    const day = i.deadline.replace(/-/g, "");
    const next = new Date(Date.parse(i.deadline) + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
    return [
      "BEGIN:VEVENT",
      `UID:${uid(i)}`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${day}`,
      `DTEND;VALUE=DATE:${next}`,
      `SUMMARY:${icsText(`${i.type === "event" ? "Mulai" : "Tenggat"}: ${i.title}`)}`,
      `DESCRIPTION:${icsText(`${DEADLINE_LABEL[i.type]} · sumber ${i.source}. Periksa halaman aslinya.`)}`,
      `URL:${i.url}`,
      "END:VEVENT",
    ];
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//KERSADAYA//Tenggat//ID", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${icsText(name)}`, ...events, "END:VCALENDAR"]
    .map(fold)
    .join("\r\n");
}

export function toRSS(items: TickerItem[], name: string, link: string, now: Date) {
  const entries = items
    .map(
      (i) => `<item><title>${esc(`${DEADLINE_LABEL[i.type]}: ${i.title}`)}</title><link>${esc(i.url)}</link><guid isPermaLink="false">${esc(uid(i))}</guid>` +
        `<description>${esc(`${i.type === "event" ? "Mulai" : "Tenggat"} ${i.deadline} · sumber ${i.source}`)}</description></item>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${esc(name)}</title><link>${esc(link)}</link>` +
    `<description>Tenggat peluang, galang dana, dan agenda dari situs mitra KERSADAYA.</description><lastBuildDate>${now.toUTCString()}</lastBuildDate>${entries}</channel></rss>`;
}
