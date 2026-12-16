import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LevelFilter } from "@/components/level-filter";
import { PendingNote, PendingTag } from "@/components/pending";
import { SourceDrawer } from "@/components/source-drawer";
import { CONTEXTS, LEVELS, THEMES, THEME_LABEL, contextsOf, levelOf, needsResponse, type Level } from "@/lib/classify";
import { CONFIDENCE_THRESHOLD, recentHazards, type Dashboard } from "@/lib/data";
import { crosstab, sharedThemes, type Link, type Published } from "@/lib/insights";

const sources = (items: Link[]) => items.map((l) => ({ label: l.title, url: l.url }));

// Districts hit by a disaster that needs a response, where no network is recorded.
export function responseGaps(data: Dashboard, now: Date) {
  return data.regions
    .map((r) => ({ r, hz: recentHazards(r, now).filter((h) => needsResponse(h.type)) }))
    .filter(({ r, hz }) => hz.length && !r.networks.length && !r.responses?.length)
    .sort((a, b) => b.hz[0].date.localeCompare(a.hz[0].date));
}

function SharedThemes({ items }: { items: Published[] }) {
  const shared = sharedThemes(items);
  if (!shared.length) return <p className="text-sm text-text-muted">Belum ada tema yang ditulis dua jaringan atau lebih.</p>;
  return (
    <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {shared.map((t) => (
        <li key={t.id}>
          <SourceDrawer title={THEME_LABEL[t.id]} sources={t.networks.flatMap((n) => n.items.slice(0, 4).map((l) => ({ label: `${n.network}: ${l.title}`, url: l.url })))}
            meta="Jaringan yang menulis tentang tema ini. Dikelompokkan otomatis dari judul dan ringkasan." className="flex h-full w-full flex-col gap-1 border border-border-subtle p-3">
            <span className="text-sm font-medium text-text-ink">{THEME_LABEL[t.id]}</span>
            <span className="text-xs text-text-label">{t.networks.map((n) => n.network).join(", ")} sama-sama menulis tentang tema ini.</span>
          </SourceDrawer>
        </li>
      ))}
    </ul>
  );
}

const head = "text-sm font-semibold text-text-ink";
const published = (data: Dashboard, level?: Level) => (data.published ?? []).filter((p) => !level || (p.level ?? levelOf(p)) === level);

// What one level published, newest first.
function LevelItems({ level, items }: { level: Level; items: Published[] }) {
  const l = LEVELS.find((x) => x.id === level)!;
  const list = items.filter((p) => p.kind === "kegiatan").sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 6);
  return (
    <section aria-label={`Kegiatan ${l.label}`} className="flex flex-col gap-3">
      <div>
        <h3 className={head}>Kegiatan tingkat {l.label}</h3>
        <p className="text-sm text-text-muted">{l.about} Dikelompokkan otomatis dari kata di judul dan ringkasan.</p>
      </div>
      {list.length ? (
        <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <li key={p.url + p.title} className="rounded-lg border border-border-subtle p-3">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-ink hover:underline">{p.title}</a>
              <p className="mt-1 text-xs text-text-muted">{p.network}{p.date ? ` · ${p.date}` : ""}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-text-muted">Belum ada kegiatan tingkat ini di situs jaringan yang terbaca.</p>}
    </section>
  );
}

export function InnovationSynergy({ data, extra = {} }: { data: Dashboard; extra?: Partial<Record<Level, React.ReactNode>> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Potensi Inovasi dan Sinergi</CardTitle>
        <CardDescription>Di mana jaringan bisa mengisi ruang kosong, tema apa yang bisa diperkaya, dan siapa yang bisa bekerja sama.</CardDescription>
      </CardHeader>
      <CardContent>
        <LevelFilter panels={{
          semua: <Panel data={data} />,
          ...Object.fromEntries(LEVELS.map((l) => [l.id, <Panel key={l.id} data={data} level={l.id} extra={extra[l.id]} />])),
        }} />
      </CardContent>
    </Card>
  );
}

function Panel({ data, level, extra }: { data: Dashboard; level?: Level; extra?: React.ReactNode }) {
  const gaps = responseGaps(data, new Date());
  const all = published(data, level);
  const at = crosstab(all);
  const signals = data.signals.filter((s) => s.ai_confidence >= CONFIDENCE_THRESHOLD);
  return (
      <div className="flex flex-col gap-8">
        {level && <LevelItems level={level} items={all} />}
        {extra}
        {!level && <section aria-label="Mengisi celah respons" className="flex flex-col gap-3">
          <div>
            <h3 className={head}>Mengisi celah respons</h3>
            <p className="text-sm text-text-muted">Wilayah terdampak bencana dalam 30 hari yang belum tercatat punya jaringan, dan materi yang mungkin bisa diadaptasi.</p>
          </div>
          {!data.work_area_live && <PendingTag>Wilayah kerja jaringan masih ilustrasi</PendingTag>}
          {!gaps.length ? (
            <p className="text-sm text-text-muted">Tidak ada celah yang tercatat dalam 30 hari terakhir.</p>
          ) : (
            <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
              {gaps.slice(0, 6).map(({ r, hz }) => {
                const ctx = contextsOf(hz[0].type);
                const fit = all.filter((p) => contextsOf(`${p.title} ${p.summary ?? ""}`).some((c) => ctx.includes(c))).slice(0, 2);
                return (
                  <li key={r.kode_wilayah} className="flex flex-col gap-1.5 rounded-lg border border-border-subtle p-3 text-xs">
                    <p className="text-sm font-medium text-text-ink">{r.name}</p>
                    <p className="text-text-label">
                      <a href={hz[0].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{hz[0].type}</a>, {hz[0].date.slice(0, 10)} ({hz[0].source})
                    </p>
                    {fit.length ? (
                      <p className="text-text-muted">Bisa dipelajari: {fit.map((f, i) => (
                        <span key={f.url}>{i > 0 && "; "}<a href={f.url} target="_blank" rel="noopener noreferrer" className="text-teal underline underline-offset-2">{f.title}</a> ({f.network})</span>
                      ))}</p>
                    ) : (
                      <p className="text-text-muted">Belum ditemukan materi tentang bencana ini di situs mitra yang terbaca.</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {gaps.length > 6 && <a href="#peta" className="w-fit text-sm text-teal underline underline-offset-2">{gaps.length - 6} wilayah lain ada di peta</a>}
        </section>}

        <section aria-label="Potensi pengayaan" className="flex flex-col gap-3">
          <div>
            <h3 className={head}>Potensi pengayaan</h3>
            <p className="text-sm text-text-muted">Telah teridentifikasi beberapa tema yang berpotensi untuk dikembangkan menjadi produk pengetahuan lebih lanjut. Kotak bertanda &ldquo;Potensi&rdquo; belum ditemukan di {all.length} judul yang terbaca.</p>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Tabel tema dan konteks">
            <table className="w-full min-w-[46rem] text-left text-xs">
              <thead className="bg-surface-table-head text-text-label">
                <tr><th className="p-2 font-medium">Tema</th>{CONTEXTS.map((c) => <th key={c.id} className="p-2 font-medium">{c.label}</th>)}</tr>
              </thead>
              <tbody>
                {THEMES.map((t) => (
                  <tr key={t.id} className="border-t border-border-subtle">
                    <th scope="row" className="p-2 font-medium text-text-strong">{t.label}</th>
                    {CONTEXTS.map((c) => {
                      const hits = at(t.id, c.id);
                      return (
                        <td key={c.id} className="p-1.5">
                          {hits.length ? (
                            <SourceDrawer title={`${t.label} × ${c.label}`} sources={sources(hits)} className="w-full bg-teal-soft px-2 py-1 font-medium text-teal">{hits.length} judul</SourceDrawer>
                          ) : <span className="block rounded-md border border-dashed border-border-control px-2 py-1 text-text-muted">Potensi</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!level && <PendingNote id="pdf" />}
        </section>

        <section aria-label="Potensi sinergi" className="flex flex-col gap-3">
          <div>
            <h3 className={head}>Potensi sinergi</h3>
            <p className="text-sm text-text-muted">Jaringan yang menulis tentang tema yang sama. Pihak lain, misalnya dinas atau organisasi mitra, muncul bila disebut di website jaringan.</p>
          </div>
          <SharedThemes items={all} />
          <p className="text-xs text-text-muted">Pihak lain bergantung pada ketersediaan data dan informasi dari situs masing-masing jaringan.</p>
        </section>

        {!level && signals.length > 0 && (
          <section aria-label="Praktik baru" className="flex flex-col gap-2">
            <h3 className={`${head} flex flex-wrap items-center gap-2`}>
              Praktik baru dari jaringan
              {signals.some((s) => s.is_sample) && <Badge className="bg-status-amber-bg text-status-amber-fg">Ilustrasi</Badge>}
            </h3>
            <ul className="grid gap-2 md:grid-cols-2">
              {signals.map((s, i) => (
                <li key={i}>
                  <SourceDrawer title="Praktik baru" sources={s.sources} className="h-full w-full border border-border-subtle p-3 text-sm text-text-strong">
                    {s.text}
                    <span className="mt-1 block text-xs text-text-muted">{s.sources.length} sumber · keyakinan pembacaan {s.ai_confidence.toFixed(2).replace(".", ",")}</span>
                  </SourceDrawer>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
  );
}
