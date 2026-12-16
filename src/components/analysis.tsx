import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NetworkProfile } from "@/components/network-profile";
import { PendingNote, PendingTag } from "@/components/pending";
import { SourceDrawer } from "@/components/source-drawer";
import { FRESHNESS_RULE, THEME_LABEL, type Grade } from "@/lib/classify";
import { NETWORKS } from "@/lib/data";
import { kabName } from "@/lib/hazards";
import type { Link, NetworkInsight } from "@/lib/insights";

const sources = (items: Link[]) => items.map((l) => ({ label: l.title, url: l.url }));
const dateId = (iso: string) => new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(iso));

// Half-circle gauge in one neutral colour: the needle and the word carry the level, never red or green.
const ANGLE: Record<Grade, number> = { rendah: 30, sedang: 90, tinggi: 150 };
export function Gauge({ grade }: { grade: Grade | null }) {
  const a = grade ? (Math.PI * ANGLE[grade]) / 180 : 0;
  const arc = (from: number, to: number) => {
    const at = (d: number) => `${50 - 40 * Math.cos((d * Math.PI) / 180)} ${48 - 40 * Math.sin((d * Math.PI) / 180)}`;
    return `M${at(from)} A40 40 0 0 1 ${at(to)}`;
  };
  return (
    <svg viewBox="0 0 100 54" className="h-12 w-auto" aria-hidden>
      {[[2, 58], [62, 118], [122, 178]].map(([f, t], i) => (
        <path key={f} d={arc(f, t)} fill="none" strokeWidth={9}
          stroke={grade && i === ["rendah", "sedang", "tinggi"].indexOf(grade) ? "var(--teal)" : "var(--color-border-control)"} />
      ))}
      {grade && <line x1={50} y1={48} x2={50 - 30 * Math.cos(a)} y2={48 - 30 * Math.sin(a)} stroke="var(--teal)" strokeWidth={3} strokeLinecap="round" />}
      <circle cx={50} cy={48} r={4} fill={grade ? "var(--teal)" : "var(--color-neutral-l82)"} />
    </svg>
  );
}

function NetworkName({ id }: { id: string }) {
  return (
    <NetworkProfile id={id} className="flex w-fit flex-col rounded-md text-left hover:underline">
      <span className="text-sm font-semibold text-text-ink">{id}</span>
      <span className="text-xs text-text-muted">{NETWORKS[id].name}</span>
    </NetworkProfile>
  );
}

function Response({ s }: { s: NetworkInsight }) {
  const st = s.stats;
  if (!st || st.work_area.length === 0) return <PendingTag>Bergantung pada ketersediaan data dan informasi dari situs jaringan</PendingTag>;
  if (!st.affected.length) return <p className="text-xs text-text-muted">Tidak ada bencana tercatat di {st.work_area.length} kab/kota wilayah kerja (30 hari).</p>;
  return (
    <p className="text-xs text-text-muted">
      {st.affected.length} kab/kota wilayah kerja terdampak. Ada kabar jaringan sesudah kejadian di {st.responded.length}
      {st.responded.length ? `: ${st.responded.map(kabName).join(", ")}` : ""}.
    </p>
  );
}

// Equal cards in a daily rotating order (rule 1).
export function WorkAnalysis({ insights, today }: { insights: NetworkInsight[]; today: string }) {
  const shift = Math.floor(Date.parse(today) / 864e5) % insights.length;
  const ordered = [...insights.slice(shift), ...insights.slice(0, shift)];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gambaran umum kerja jaringan</CardTitle>
        <CardDescription>
          Berikut adalah deskripsi terkait dinamika jaringan, merujuk pada situs jaringan masing-masing. Kriterianya sama untuk semua dan urutannya bergiliran setiap hari; ini bukan peringkat.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {ordered.map((s) => (
            <section key={s.network} aria-label={s.network} className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-surface p-4">
              <NetworkName id={s.network} />
              <div>
                <h3 className="text-xs font-medium text-text-label">Kebaruan isi website</h3>
                {s.latest && s.grade ? (
                  <SourceDrawer title={`Kebaruan ${s.network}`} sources={sources([s.latest])} meta={FRESHNESS_RULE} className="mt-1 flex w-full items-end gap-2 p-1">
                    <Gauge grade={s.grade} />
                    <span>
                      <span className="block text-sm font-semibold text-text-ink capitalize">{s.grade}</span>
                      <span className="block text-xs text-text-muted">terakhir {dateId(s.latest.date!)}</span>
                    </span>
                  </SourceDrawer>
                ) : (
                  <div className="mt-1 flex flex-col gap-1 p-1">
                    <Gauge grade={null} />
                    <p className="text-xs text-text-muted">Belum ada sumber yang bisa dibaca. Ini bukan berarti tidak aktif.</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-xs font-medium text-text-label">Kunjungan website</h3>
                <div className="mt-1 flex items-end gap-2 p-1"><Gauge grade={null} /><PendingTag>Menunggu akses</PendingTag></div>
              </div>
              <div>
                <h3 className="text-xs font-medium text-text-label">Tema utama</h3>
                {s.themes.length ? (
                  <ul className="mt-1 flex flex-col">
                    {s.themes.map((t) => (
                      <li key={t.id}>
                        <SourceDrawer title={`${s.network}: ${THEME_LABEL[t.id]}`} sources={sources(t.items)} meta="Dikelompokkan otomatis dari kata di judul dan ringkasan." className="w-full px-1 py-0.5 text-xs text-text-strong">
                          {THEME_LABEL[t.id]} <span className="text-text-muted">({t.items.length} terbitan)</span>
                        </SourceDrawer>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 p-1 text-xs text-text-muted">{s.has_source ? "Belum ada judul yang cocok dengan lima tema." : "Belum ada sumber yang bisa dibaca."}</p>
                )}
              </div>
              <div>
                <h3 className="mb-1 text-xs font-medium text-text-label">Respons bencana</h3>
                <Response s={s} />
              </div>
            </section>
          ))}
        </div>
        <p className="text-xs text-text-muted">{FRESHNESS_RULE}</p>
        <PendingNote id="traffic" />
      </CardContent>
    </Card>
  );
}

/* ---------- Kontribusi anggota ---------- */

// Layout preview, tied to no real network.
const SAMPLE_ROWS = [
  { name: "Organisasi anggota A", act: "2 kegiatan", theme: "Penguatan GEDSI" },
  { name: "Organisasi anggota B", act: "1 kegiatan", theme: "WASH" },
  { name: "Organisasi anggota C", act: "Belum tersebut", theme: "–" },
];
const MIN_POSTS = 10; // fewer posts than this say too little for a level

function Members({ s }: { s: NetworkInsight }) {
  const total = s.member_rows.length;
  const named = s.member_rows.filter((r) => r.items.length);
  const share = named.length / total;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SourceDrawer title={`${s.network}: anggota yang tersebut`} className="p-1"
          sources={[...new Map(named.flatMap((r) => r.items).map((l) => [l.url, l])).values()].map((l) => ({ label: l.title, url: l.url }))}
          meta={`Nama anggota dicocokkan dengan isi berita. Daftar anggota: ${s.members.source}.`}>
          <span className="text-lg font-semibold text-text-ink">{named.length}</span>{" "}
          <span className="text-sm text-text-label">dari {total} anggota tersebut di {s.posts_read} berita terbaru</span>
        </SourceDrawer>
        {s.posts_read < MIN_POSTS ? (
          <PendingTag>Level tampil setelah {MIN_POSTS} berita terbaca</PendingTag>
        ) : (
          <span className="flex items-end gap-2"><Gauge grade={share >= 0.5 ? "tinggi" : share >= 0.2 ? "sedang" : "rendah"} /></span>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-teal">Lihat {total} anggota</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead className="bg-surface-table-head text-text-label">
              <tr><th className="p-2 font-medium">Anggota (urut abjad)</th><th className="p-2 font-medium">Kegiatan</th><th className="p-2 font-medium">Produk pengetahuan</th><th className="p-2 font-medium">Tema</th></tr>
            </thead>
            <tbody>
              {s.member_rows.map((r) => (
                <tr key={r.name} className="border-t border-border-subtle">
                  <td className="p-2 text-text-strong">{r.name}</td>
                  <td className="p-2">
                    {r.items.length ? (
                      <SourceDrawer title={r.name} sources={sources(r.items)} className="px-1 text-teal underline underline-offset-2">{r.items.length} kegiatan</SourceDrawer>
                    ) : <span className="text-text-muted">Belum tersebut</span>}
                  </td>
                  <td className="p-2 text-text-muted">Menunggu pembacaan PDF</td>
                  <td className="p-2">{r.themes.map((t) => THEME_LABEL[t]).join(", ") || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function MemberAnalysis({ insights }: { insights: NetworkInsight[] }) {
  const ready = insights.filter((s) => s.members.names.length);
  const waiting = insights.filter((s) => !s.members.names.length);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Gambaran umum kontribusi kerja jaringan</CardTitle>
        <CardDescription>
          Anggota yang tersebut di website jaringannya, lewat kegiatan dan produk pengetahuan. Anggota yang belum tersebut bukan berarti tidak bekerja.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <div className="flex flex-col gap-5">
          {ready.map((s) => (
            <section key={s.network} aria-label={s.network} className="flex flex-col gap-2">
              <NetworkName id={s.network} />
              <Members s={s} />
            </section>
          ))}
          <ul className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
            {waiting.map((s) => (
              <li key={s.network} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <NetworkName id={s.network} />
                <PendingTag>Menunggu daftar anggota</PendingTag>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <PendingNote id="members" />
          <div className="rounded-lg border border-border-subtle p-3">
            <p className="flex items-center gap-2 text-xs font-medium text-text-label">
              Tampilan setelah data lengkap <Badge className="bg-status-amber-bg text-status-amber-fg">Ilustrasi</Badge>
            </p>
            <table className="mt-2 w-full text-left text-xs">
              <tbody>
                {SAMPLE_ROWS.map((r) => (
                  <tr key={r.name} className="border-t border-border-subtle">
                    <td className="py-1.5 pr-2 text-text-strong">{r.name}</td><td className="py-1.5 pr-2">{r.act}</td><td className="py-1.5">{r.theme}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
