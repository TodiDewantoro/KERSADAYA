import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LevelFilter } from "@/components/level-filter";
import { PendingNote, PendingTag } from "@/components/pending";
import { SourceDrawer } from "@/components/source-drawer";
import { CONTEXTS, LEVELS, THEMES, contextsOf, levelOf, named, themeLabel, needsResponse, type Context, type Level } from "@/lib/classify";
import { CONFIDENCE_THRESHOLD, recentHazards, shortDate, type Dashboard } from "@/lib/data";
import { hazardName, tr, type Lang } from "@/lib/lang";
import { crosstab, sharedThemes, type Link, type Published } from "@/lib/insights";

const sources = (items: Link[]) => items.map((l) => ({ label: l.title, url: l.url }));

// Districts hit by a disaster that needs a response, where no network is recorded.
export function responseGaps(data: Dashboard, now: Date) {
  return data.regions
    .map((r) => ({ r, hz: recentHazards(r, now).filter((h) => needsResponse(h.type)) }))
    .filter(({ r, hz }) => hz.length && !r.networks.length && !r.responses?.length)
    .sort((a, b) => b.hz[0].date.localeCompare(a.hz[0].date));
}

// One entry per kind of disaster: the same material fits every district in it, so it is named once.
const GAP_ROWS = 8;
function gapsByHazard(gaps: ReturnType<typeof responseGaps>, lang: Lang) {
  const groups = new Map<string, { label: string; ctx: Context[]; rows: typeof gaps }>();
  for (const g of gaps) {
    const ctx = contextsOf(g.hz[0].type);
    const known = CONTEXTS.find((c) => c.id === ctx[0]);
    const label = known ? named(known, lang) : hazardName(g.hz[0].type, lang).replace(/\s*\(.*/, "");
    groups.set(label, { label, ctx, rows: [...(groups.get(label)?.rows ?? []), g] });
  }
  return [...groups.values()];
}

function SharedThemes({ items, lang }: { items: Published[]; lang: Lang }) {
  const say = tr(lang);
  const shared = sharedThemes(items);
  if (!shared.length) return <p className="text-sm text-text-muted">{say("Belum ada tema yang ditulis dua jaringan atau lebih.", "No theme covered by two or more networks yet.")}</p>;
  return (
    <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
      {shared.map((t) => (
        <li key={t.id}>
          <SourceDrawer lang={lang} title={themeLabel(t.id, lang)} sources={t.networks.flatMap((n) => n.items.slice(0, 4).map((l) => ({ label: `${n.network}: ${l.title}`, url: l.url })))}
            meta={say("Jaringan yang menulis tentang tema ini. Dikelompokkan otomatis dari judul dan ringkasan.", "Networks that write about this theme. Grouped automatically from titles and summaries.")} className="flex h-full w-full flex-col gap-1 border border-border-subtle p-3">
            <span className="text-sm font-medium text-text-ink">{themeLabel(t.id, lang)}</span>
            <span className="text-xs text-text-label">{t.networks.map((n) => n.network).join(", ")} {say("sama-sama menulis tentang tema ini.", "all write about this theme.")}</span>
          </SourceDrawer>
        </li>
      ))}
    </ul>
  );
}

const head = "text-sm font-semibold text-text-ink";
const published = (data: Dashboard, level?: Level) => (data.published ?? []).filter((p) => !level || (p.level ?? levelOf(p)) === level);

// What one level published, newest first.
function LevelItems({ level, items, lang }: { level: Level; items: Published[]; lang: Lang }) {
  const say = tr(lang);
  const l = LEVELS.find((x) => x.id === level)!;
  const list = items.filter((p) => p.kind === "kegiatan").sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")).slice(0, 6);
  return (
    <section aria-label={`${say("Kegiatan", "Activities:")} ${named(l, lang)}`} className="flex flex-col gap-3">
      <div>
        <h3 className={head}>{say("Kegiatan tingkat", "Activities, level:")} {named(l, lang)}</h3>
        <p className="text-sm text-text-muted">{say(l.about, l.aboutEn)} {say("Dikelompokkan otomatis dari kata di judul dan ringkasan.", "Grouped automatically by words in the title and summary.")}</p>
      </div>
      {list.length ? (
        <ul className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => (
            <li key={p.url + p.title} className="rounded-lg border border-border-subtle p-3">
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-text-ink hover:underline">{p.title}</a>
              <p className="mt-1 text-xs text-text-muted">{p.network}{p.date ? ` · ${shortDate(p.date, lang)}` : ""}</p>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-text-muted">{say("Belum ada kegiatan tingkat ini di situs jaringan yang terbaca.", "No activity at this level on the network websites we can read yet.")}</p>}
    </section>
  );
}

export function InnovationSynergy({ data, lang = "id", extra = {} }: { data: Dashboard; lang?: Lang; extra?: Partial<Record<Level, React.ReactNode>> }) {
  const say = tr(lang);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{say("Potensi Inovasi dan Sinergi", "Potential for Innovation and Synergy")}</CardTitle>
        <CardDescription>{say("Di mana jaringan bisa mengisi ruang kosong, tema apa yang bisa diperkaya, dan siapa yang bisa bekerja sama.", "Where networks can fill gaps, which themes can be enriched, and who could work together.")}</CardDescription>
      </CardHeader>
      <CardContent>
        <LevelFilter lang={lang} panels={{
          semua: <Panel data={data} lang={lang} />,
          ...Object.fromEntries(LEVELS.map((l) => [l.id, <Panel key={l.id} data={data} lang={lang} level={l.id} extra={extra[l.id]} />])),
        }} />
      </CardContent>
    </Card>
  );
}

function Panel({ data, lang, level, extra }: { data: Dashboard; lang: Lang; level?: Level; extra?: React.ReactNode }) {
  const say = tr(lang);
  const gaps = responseGaps(data, new Date());
  const all = published(data, level);
  const at = crosstab(all);
  const signals = data.signals.filter((s) => s.ai_confidence >= CONFIDENCE_THRESHOLD);
  return (
      <div className="flex flex-col gap-8">
        {level && <LevelItems level={level} items={all} lang={lang} />}
        {extra}
        {!level && <section aria-label={say("Mengisi celah respons", "Filling response gaps")} className="flex flex-col gap-3">
          <div>
            <h3 className={head}>{say("Mengisi celah respons", "Filling response gaps")}</h3>
            <p className="text-sm text-text-muted">{say("Wilayah terdampak bencana dalam 30 hari yang belum tercatat punya jaringan, dan materi yang mungkin bisa diadaptasi.", "Districts affected by a disaster in the last 30 days with no network recorded, and materials that could be adapted.")}</p>
          </div>
          {!data.work_area_live && <PendingTag>{say("Wilayah kerja jaringan masih ilustrasi", "Network areas are still illustrative")}</PendingTag>}
          {!gaps.length ? (
            <p className="text-sm text-text-muted">{say("Tidak ada celah yang tercatat dalam 30 hari terakhir.", "No gap recorded in the last 30 days.")}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {gapsByHazard(gaps, lang).map(({ label, ctx, rows }) => {
                const fit = all.filter((p) => contextsOf(`${p.title} ${p.summary ?? ""}`).some((c) => ctx.includes(c))).slice(0, 3);
                return (
                  <li key={label} className="grid gap-4 rounded-lg border border-border-subtle p-4 lg:grid-cols-[3fr_2fr]">
                    <div>
                      <p className="text-sm font-medium text-text-ink">{label}: {rows.length} {say("kabupaten/kota terdampak", rows.length === 1 ? "district affected" : "districts affected")}</p>
                      <ul className="mt-2 grid gap-x-4 gap-y-2 sm:grid-cols-2">
                        {rows.slice(0, GAP_ROWS).map(({ r, hz }) => (
                          <li key={r.kode_wilayah} className="text-sm text-text-strong">
                            {r.name}
                            <span className="block text-xs text-text-muted">
                              <a href={hz[0].url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{hazardName(hz[0].type, lang)}</a>, {shortDate(hz[0].date, lang)} ({hz[0].source})
                            </span>
                          </li>
                        ))}
                      </ul>
                      {rows.length > GAP_ROWS && <a href="#peta" className="mt-2 inline-block text-sm text-teal underline underline-offset-2">{rows.length - GAP_ROWS} {say("wilayah lain ada di peta", "more districts on the map")}</a>}
                    </div>
                    <div className="border-t border-border-subtle pt-3 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                      <p className="text-sm font-medium text-text-ink">{fit.length ? `${fit.length} ${say("materi yang bisa dipelajari", fit.length === 1 ? "item worth learning from" : "items worth learning from")}` : say("Belum ada materi", "No material yet")}</p>
                      {fit.length ? (
                        <ul className="mt-2 flex flex-col gap-2 text-sm">
                          {fit.map((f) => <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer" className="text-teal underline-offset-2 hover:underline">{f.title}</a> <span className="text-xs text-text-muted">({f.network})</span></li>)}
                        </ul>
                      ) : (
                        <p className="mt-2 text-sm text-text-muted">{say("Belum ditemukan materi tentang bencana ini di situs mitra yang terbaca.", "No material about this type of disaster found yet on the partner websites we can read.")}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>}

        <section aria-label={say("Potensi pengayaan", "Potential for enrichment")} className="flex flex-col gap-3">
          <div>
            <h3 className={head}>{say("Potensi pengayaan", "Potential for enrichment")}</h3>
            <p className="text-sm text-text-muted">{say(`Telah teridentifikasi beberapa tema yang berpotensi untuk dikembangkan menjadi produk pengetahuan lebih lanjut. Kotak “Belum ada judul” adalah celah: tema itu belum ditemukan di ${all.length} judul yang terbaca.`, `Several themes could be developed into further knowledge products. A “No title yet” box is a gap: the theme was not found among the ${all.length} titles read.`)}</p>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="group" aria-label={say("Tabel tema dan konteks", "Table of themes and contexts")}>
            <table className="w-full min-w-[46rem] text-left text-xs">
              <thead className="bg-surface-table-head text-text-label">
                <tr><th className="p-2 font-medium">{say("Tema", "Theme")}</th>{CONTEXTS.map((c) => <th key={c.id} className="p-2 font-medium">{named(c, lang)}</th>)}</tr>
              </thead>
              <tbody>
                {THEMES.map((t) => (
                  <tr key={t.id} className="border-t border-border-subtle">
                    <th scope="row" className="p-2 font-medium text-text-strong">{named(t, lang)}</th>
                    {CONTEXTS.map((c) => {
                      const hits = at(t.id, c.id);
                      return (
                        <td key={c.id} className="p-1.5">
                          {hits.length ? (
                            <SourceDrawer lang={lang} title={`${named(t, lang)} × ${named(c, lang)}`} sources={sources(hits)} className="w-full bg-teal-soft px-2 py-1 font-medium text-teal">{hits.length} {say("judul", hits.length === 1 ? "title" : "titles")}</SourceDrawer>
                          ) : <span className="block rounded-md border border-dashed border-border-control px-2 py-1 text-text-muted">{say("Belum ada judul", "No title yet")}</span>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!level && <PendingNote id="pdf" lang={lang} />}
        </section>

        <section aria-label={say("Potensi sinergi", "Potential synergy")} className="flex flex-col gap-3">
          <div>
            <h3 className={head}>{say("Potensi sinergi", "Potential synergy")}</h3>
            <p className="text-sm text-text-muted">{say("Jaringan yang menulis tentang tema yang sama. Pihak lain, misalnya dinas atau organisasi mitra, muncul bila disebut di website jaringan.", "Networks that write about the same theme. Others, such as local agencies or partner organisations, appear when a network's website names them.")}</p>
          </div>
          <SharedThemes items={all} lang={lang} />
          <p className="text-xs text-text-muted">{say("Pihak lain bergantung pada ketersediaan data dan informasi dari situs masing-masing jaringan.", "Others depend on the data and information on each network's website.")}</p>
        </section>

        {!level && signals.length > 0 && (
          <section aria-label={say("Praktik baru", "New practices")} className="flex flex-col gap-2">
            <h3 className={`${head} flex flex-wrap items-center gap-2`}>
              {say("Praktik baru dari jaringan", "New practices from the networks")}
              {signals.some((s) => s.is_sample) && <Badge className="bg-status-amber-bg text-status-amber-fg">{say("Ilustrasi", "Illustrative")}</Badge>}
            </h3>
            <ul className="grid gap-2 md:grid-cols-2">
              {signals.map((s, i) => (
                <li key={i}>
                  <SourceDrawer lang={lang} title={say("Praktik baru", "New practice")} sources={s.sources} className="h-full w-full border border-border-subtle p-3 text-sm text-text-strong">
                    {s.text}
                    <span className="mt-1 block text-xs text-text-muted">{s.sources.length} {say("sumber · keyakinan pembacaan", "source(s) · reading confidence")} {say(s.ai_confidence.toFixed(2).replace(".", ","), s.ai_confidence.toFixed(2))}</span>
                  </SourceDrawer>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
  );
}
