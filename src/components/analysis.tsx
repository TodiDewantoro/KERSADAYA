import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { NetworkProfile } from "@/components/network-profile";
import { PendingNote, PendingTag } from "@/components/pending";
import { SourceDrawer } from "@/components/source-drawer";
import { FRESHNESS_RULE, themeLabel, type Grade } from "@/lib/classify";
import { gradeName, tr, type Lang } from "@/lib/lang";
import { NETWORKS, shortDate } from "@/lib/data";
import { kabName } from "@/lib/hazards";
import type { Link, NetworkInsight } from "@/lib/insights";
import type { OmsDirectory } from "@/lib/oms-directory-parse";

const sources = (items: Link[]) => items.map((l) => ({ label: l.title, url: l.url }));

// Half-circle gauge in one neutral colour: the needle and the word carry the level, never red or green.
const ANGLE: Record<Grade, number> = { rendah: 30, sedang: 90, tinggi: 150 };
export function Gauge({ grade }: { grade: Grade | null }) {
  const a = grade ? (Math.PI * ANGLE[grade]) / 180 : 0;
  const arc = (from: number, to: number) => {
    const at = (d: number) => `${50 - 40 * Math.cos((d * Math.PI) / 180)} ${48 - 40 * Math.sin((d * Math.PI) / 180)}`;
    return `M${at(from)} A40 40 0 0 1 ${at(to)}`;
  };
  return (
    <svg viewBox="0 0 100 54" className="h-12 w-auto shrink-0" aria-hidden>
      {[[2, 58], [62, 118], [122, 178]].map(([f, t], i) => (
        <path key={f} d={arc(f, t)} fill="none" strokeWidth={9}
          stroke={grade && i === ["rendah", "sedang", "tinggi"].indexOf(grade) ? "var(--teal)" : "var(--color-border-control)"} />
      ))}
      {grade && <line x1={50} y1={48} x2={50 - 30 * Math.cos(a)} y2={48 - 30 * Math.sin(a)} stroke="var(--teal)" strokeWidth={3} strokeLinecap="round" />}
      <circle cx={50} cy={48} r={4} fill={grade ? "var(--teal)" : "var(--color-neutral-l82)"} />
    </svg>
  );
}

function NetworkName({ id, lang }: { id: string; lang: Lang }) {
  return (
    <NetworkProfile id={id} lang={lang} className="flex w-fit flex-col rounded-md text-left hover:underline">
      <span className="text-sm font-semibold text-text-ink">{id}</span>
      <span className="text-xs text-text-muted">{NETWORKS[id].name}</span>
    </NetworkProfile>
  );
}

function Response({ s, lang }: { s: NetworkInsight; lang: Lang }) {
  const say = tr(lang);
  const st = s.stats;
  if (!st || st.work_area.length === 0) return <PendingTag>{say("Bergantung pada ketersediaan data dan informasi dari situs jaringan", "Depends on the data and information on the network's website")}</PendingTag>;
  if (!st.affected.length) return <p className="text-xs text-text-muted">{say(`Tidak ada bencana tercatat di ${st.work_area.length} kab/kota wilayah kerja (30 hari).`, `No disaster recorded in the ${st.work_area.length} districts of its work area (30 days).`)}</p>;
  return (
    <p className="text-xs text-text-muted">
      {say(`${st.affected.length} kab/kota wilayah kerja terdampak. Ada kabar jaringan sesudah kejadian di ${st.responded.length}`, `${st.affected.length} districts of its work area affected. The network posted news after the event in ${st.responded.length}`)}
      {st.responded.length ? `: ${st.responded.map(kabName).join(", ")}` : ""}.
    </p>
  );
}

// Equal cards in a daily rotating order (rule 1).
export function WorkAnalysis({ insights, today, lang = "id" }: { insights: NetworkInsight[]; today: string; lang?: Lang }) {
  const say = tr(lang);
  const shift = Math.floor(Date.parse(today) / 864e5) % insights.length;
  const ordered = [...insights.slice(shift), ...insights.slice(0, shift)];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{say("Gambaran umum kerja jaringan", "Overview of the networks' work")}</CardTitle>
        <CardDescription>
          {say("Berikut adalah deskripsi terkait dinamika jaringan, merujuk pada situs jaringan masing-masing. Kriterianya sama untuk semua dan urutannya bergiliran setiap hari; ini bukan peringkat.", "A description of each network's dynamics, based on its own website. The criteria are the same for all and the order rotates every day; this is not a ranking.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm text-text-label"><span className="font-medium text-text-strong">{say("Cara membaca kebaruan.", "How to read the dials.")}</span> {FRESHNESS_RULE[lang]}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {ordered.map((s) => (
            <section key={s.network} aria-label={s.network} className="flex flex-col gap-4 rounded-xl border border-border-subtle bg-surface p-4">
              <NetworkName id={s.network} lang={lang} />
              <div>
                <h3 className="text-xs font-medium text-text-label">{say("Kebaruan isi website", "How recent the website is")}</h3>
                {s.latest && s.grade ? (
                  <SourceDrawer lang={lang} title={`${say("Kebaruan", "Latest post:")} ${s.network}`} sources={sources([s.latest])} meta={FRESHNESS_RULE[lang]} className="mt-1 flex min-h-15 w-full items-end gap-2 p-1">
                    <Gauge grade={s.grade} />
                    <span>
                      <span className="block text-sm font-semibold text-text-ink capitalize">{gradeName(s.grade, lang)}</span>
                      <span className="block text-xs text-text-muted">{say("terakhir", "latest")} {shortDate(s.latest.date!, lang)}</span>
                    </span>
                  </SourceDrawer>
                ) : (
                  <div className="mt-1 flex min-h-15 items-end gap-2 p-1">
                    <Gauge grade={null} />
                    <p className="text-sm font-semibold text-text-ink">{say("Belum ada sumber", "No source yet")}</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-xs font-medium text-text-label">{say("Tema utama", "Main themes")}</h3>
                {s.themes.length ? (
                  <ul className="mt-1 flex flex-col">
                    {s.themes.map((t) => (
                      <li key={t.id}>
                        <SourceDrawer lang={lang} title={`${s.network}: ${themeLabel(t.id, lang)}`} sources={sources(t.items)} meta={say("Dikelompokkan otomatis dari kata di judul dan ringkasan.", "Grouped automatically by words in the title and summary.")} className="w-full px-1 py-0.5 text-xs text-text-strong">
                          {themeLabel(t.id, lang)} <span className="text-text-muted">({t.items.length} {say("terbitan", t.items.length === 1 ? "post" : "posts")})</span>
                        </SourceDrawer>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 p-1 text-xs text-text-muted">{s.has_source ? say("Belum ada judul yang cocok dengan lima tema.", "No title matches the five themes yet.") : say("Belum ada sumber yang bisa dibaca. Ini bukan berarti tidak aktif.", "No readable source yet. This does not mean the network is inactive.")}</p>
                )}
              </div>
              <div>
                <h3 className="mb-1 text-xs font-medium text-text-label">{say("Respons bencana", "Disaster response")}</h3>
                <Response s={s} lang={lang} />
              </div>
            </section>
          ))}
        </div>
        {/* Waits for every network alike, so it is said once and not in each card. */}
        <PendingNote id="traffic" lang={lang} />
      </CardContent>
    </Card>
  );
}

/* ---------- Kontribusi anggota ---------- */

// Layout preview, tied to no real network.
const sampleRows = (say: ReturnType<typeof tr>) => [
  { name: say("Organisasi anggota A", "Member organisation A"), act: say("2 kegiatan", "2 activities"), theme: "GEDSI" },
  { name: say("Organisasi anggota B", "Member organisation B"), act: say("1 kegiatan", "1 activity"), theme: "WASH" },
  { name: say("Organisasi anggota C", "Member organisation C"), act: say("Belum tersebut", "Not mentioned yet"), theme: "–" },
];
const MIN_POSTS = 10; // fewer posts than this say too little for a level

function Members({ s, lang }: { s: NetworkInsight; lang: Lang }) {
  const say = tr(lang);
  const total = s.member_rows.length;
  const named = s.member_rows.filter((r) => r.items.length);
  const share = named.length / total;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <SourceDrawer lang={lang} title={`${s.network}: ${say("anggota yang tersebut", "members mentioned")}`} className="p-1"
          sources={[...new Map(named.flatMap((r) => r.items).map((l) => [l.url, l])).values()].map((l) => ({ label: l.title, url: l.url }))}
          meta={`${say("Nama anggota dicocokkan dengan isi berita. Daftar anggota", "Member names are matched with the text of the news. Member list")}: ${s.members.source}.`}>
          <span className="text-lg font-semibold text-text-ink">{named.length}</span>{" "}
          <span className="text-sm text-text-label">{say(`dari ${total} anggota tersebut di ${s.posts_read} berita terbaru`, `of ${total} members mentioned in the ${s.posts_read} latest posts`)}</span>
        </SourceDrawer>
        {s.posts_read < MIN_POSTS ? (
          <PendingTag>{say(`Level tampil setelah ${MIN_POSTS} berita terbaca`, `Level shown once ${MIN_POSTS} posts are read`)}</PendingTag>
        ) : (
          <span className="flex items-end gap-2"><Gauge grade={share >= 0.5 ? "tinggi" : share >= 0.2 ? "sedang" : "rendah"} /></span>
        )}
      </div>
      <details>
        <summary className="cursor-pointer text-sm text-teal">{say(`Lihat ${total} anggota`, `Show ${total} members`)}</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-xs">
            <thead className="bg-surface-table-head text-text-label">
              <tr><th className="p-2 font-medium">{say("Anggota (urut abjad)", "Member (alphabetical)")}</th><th className="p-2 font-medium">{say("Kegiatan", "Activities")}</th><th className="p-2 font-medium">{say("Produk pengetahuan", "Knowledge products")}</th><th className="p-2 font-medium">{say("Tema", "Theme")}</th></tr>
            </thead>
            <tbody>
              {s.member_rows.map((r) => (
                <tr key={r.name} className="border-t border-border-subtle">
                  <td className="p-2 text-text-strong">{r.name}</td>
                  <td className="p-2">
                    {r.items.length ? (
                      <SourceDrawer lang={lang} title={r.name} sources={sources(r.items)} className="px-1 text-teal underline underline-offset-2">{r.items.length} {say("kegiatan", r.items.length === 1 ? "activity" : "activities")}</SourceDrawer>
                    ) : <span className="text-text-muted">{say("Belum tersebut", "Not mentioned yet")}</span>}
                  </td>
                  <td className="p-2 text-text-muted">{say("Menunggu pembacaan PDF", "Waiting for PDF reading")}</td>
                  <td className="p-2">{r.themes.map((t) => themeLabel(t, lang)).join(", ") || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// LOKADAYA's own directory of civil society organisations: a coverage figure per province, not a member list and not a level.
export function OmsStat({ oms, lang }: { oms: OmsDirectory; lang: Lang }) {
  const say = tr(lang);
  return (
    <SourceDrawer lang={lang} title={say("OMS di direktori LOKADAYA, per provinsi", "CSOs in LOKADAYA's directory, by province")}
      sources={oms.provinces.map((p) => ({ label: `${p.name}: ${p.count} ${say("OMS", "CSOs")}`, url: p.url }))}
      meta={say("Organisasi mendaftar sendiri di direktori. Satu organisasi bisa mencantumkan beberapa provinsi, jadi jumlah per provinsi tidak dijumlahkan. Ini bukan daftar anggota resmi dan bukan ukuran kegiatan.", "Organisations register themselves in the directory. One organisation may list several provinces, so the figures per province are not added up. This is not an official member list and not a measure of activity.")}
      className="p-1">
      <span className="text-lg font-semibold text-text-ink">{oms.total}</span>{" "}
      <span className="text-sm text-text-label">{say(`OMS terdaftar di direktori LOKADAYA, di ${oms.provinces.length} provinsi`, `CSOs registered in LOKADAYA's directory, in ${oms.provinces.length} provinces`)}</span>
    </SourceDrawer>
  );
}

export function MemberAnalysis({ insights, oms, lang = "id" }: { insights: NetworkInsight[]; oms?: OmsDirectory | null; lang?: Lang }) {
  const say = tr(lang);
  const ready = insights.filter((s) => s.members.names.length);
  const waiting = insights.filter((s) => !s.members.names.length);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{say("Gambaran umum kontribusi kerja jaringan", "Overview of members' contributions")}</CardTitle>
        <CardDescription>
          {say("Anggota yang tersebut di website jaringannya, lewat kegiatan dan produk pengetahuan. Anggota yang belum tersebut bukan berarti tidak bekerja.", "Members mentioned on their network's website, through activities and knowledge products. A member not mentioned yet is not necessarily inactive.")}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6 lg:grid-cols-[3fr_2fr] [&>*]:min-w-0">
        <div className="flex flex-col gap-5">
          {ready.map((s) => (
            <section key={s.network} aria-label={s.network} className="flex flex-col gap-2">
              <NetworkName id={s.network} lang={lang} />
              <Members s={s} lang={lang} />
            </section>
          ))}
          <ul className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle">
            {waiting.map((s) => (
              <li key={s.network} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <NetworkName id={s.network} lang={lang} />
                <span className="flex flex-wrap items-center gap-2">
                  {s.network === "LOKADAYA" && oms && <OmsStat oms={oms} lang={lang} />}
                  <PendingTag>{say("Menunggu daftar anggota", "Waiting for the member list")}</PendingTag>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-3">
          <PendingNote id="members" lang={lang} />
          <div className="rounded-lg border border-border-subtle p-3">
            <p className="flex items-center gap-2 text-xs font-medium text-text-label">
              {say("Tampilan setelah data lengkap", "How it looks once the data is complete")} <Badge className="bg-status-amber-bg text-status-amber-fg">{say("Ilustrasi", "Illustrative")}</Badge>
            </p>
            <table className="mt-2 w-full text-left text-xs">
              <tbody>
                {sampleRows(say).map((r) => (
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
