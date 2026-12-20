// The shape of LOKADAYA's OMS directory totals and how they are cleaned. No server-only import, so tests can load it.

export type OmsDirectory = {
  total: number; // organisations in the directory
  fetched_at: string;
  url: string;
  provinces: { name: string; count: number; url: string }[]; // an organisation may list several provinces: never add these up
  issues: { name: string; count: number; url: string }[];
};
type Term = { name: string; count: number; link: string };

// Terms with no organisation are dropped; the rest are listed alphabetically (a list of provinces, not a ranking).
export function directoryFrom(total: number, provinces: Term[], issues: Term[], at: string, url: string): OmsDirectory {
  const rows = (t: Term[]) => t.filter((x) => x.count > 0).map((x) => ({ name: x.name, count: x.count, url: x.link })).sort((a, b) => a.name.localeCompare(b.name, "id"));
  if (!Number.isFinite(total) || total <= 0) throw new Error("data.lokadaya.id: no total"); // page changed: alert, keep the page without it
  return { total, fetched_at: at, url, provinces: rows(provinces), issues: rows(issues) };
}

// The directory spells some provinces its own way (including a typo). Known spellings are mapped; if any province of the
// directory is still unmatched, no "none listed" claim is made (null) rather than a wrong one.
const ALIAS: Record<string, string> = { "Kepualuan Riau": "Kepulauan Riau", "Bangka Belitung": "Kep. Bangka Belitung", "Daerah Istimewa Yogyakarta": "DI Yogyakarta" };
export function provincesWithout(oms: Pick<OmsDirectory, "provinces">, all: string[]): string[] | null {
  const listed = oms.provinces.map((p) => ALIAS[p.name] ?? p.name);
  if (listed.some((n) => !all.includes(n))) return null;
  return all.filter((n) => !listed.includes(n));
}
