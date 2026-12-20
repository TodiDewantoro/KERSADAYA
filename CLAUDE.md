
# KERSADAYA project rules

Use this skill for ANY work in the KERSADAYA codebase: UI, scrapers, AI pipeline, data contract, copy. These rules come from decisions already made with the PM. Do not reopen them in code; if a task seems to require breaking one, stop and ask.

## What KERSADAYA is

- A "bursa pengetahuan & sumber daya" dashboard. It aggregates public content from 10 partner websites of 5 core actors: LOKADAYA, JMK, WLHL, ILL, KSO.
- Fulfils deliverable 1.2.3c (Capacity Building–Knowledge Sharing Platform, cross-province learning) for Penabulu-Oxfam. Built on the client's ILRH concept.
- Stack: Next.js app, standalone on its own domain, plus an `/embed` route for iframe use (send height to parent via `postMessage`). Host site is not decided; never assume one.
- UI follows the existing design system from trace-app.web.id. Do not invent a new visual language.
- AI: Anthropic Claude (use the `claude-api` skill for SDK code; use prompt caching and structured outputs).
- Product name on screen: "KERSADAYA" only.

## Hard rules (never break)

1. **Collective, never ranked.** No leaderboards, no network-vs-network comparison, no red/green winner/loser styling. A network may only be compared to its own past. Exception approved by the PM (15 Dec 2026): each network may show a level (tinggi/sedang/rendah) from fixed, published criteria that are the same for all. Neutral colour, rotating order, evidence one click away. A network without a readable source shows "belum ada sumber", never "rendah".
2. **Beneficiaries are "reported", never summed blindly.** Show figures per source with "dilaporkan oleh N sumber". Never show one grand total across networks. Only aggregate values with identical `unit` and `period`, and only after de-duplication.
3. **Every number and item traces to a source.** Store and show `source_url` + `source_quote`. A UI number without a source drawer is a bug. Sensitive pages are the exception: their source is the link to the original page, with no quote (rule 5).
4. **Location stops at kabupaten.** Use Kemendagri kode wilayah (kabupaten level) as the only geo key. Never store or show village/address/coordinates of beneficiaries. The one allowed exception: a count of villages, never their names (rule 5).
5. **Sensitive content is read, but only as a class.** Content about survivors of violence (e.g. WLHL stories), GBV cases, or identifiable individuals is read in every network (PM decision, 17 Dec 2026). Keep and show only: title, link, an anonymous AI overview, the class of the case (`CASE_KINDS` in `src/lib/classify.ts`), the kabupaten, and the number of villages when the page states one. Never store or show: names (victim, perpetrator, witness, officer), case details or chronology, photos, quotes, village names, ages, addresses. The word "penyintas" may be used. Cases may appear on the map as a count per kabupaten with the class and a link to the original page. The overview is checked by `safeOverview` and dropped if it may carry a name; then the card shows title and link only. Page texts are not kept after a batch is collected. Sensitive modules stay out of "Gabungkan knowledge".
6. **Sample data is always labelled.** Any dummy data sets `is_sample: true` and the UI shows the "Ilustrasi" badge.
7. **Freshness is honest.** Data refreshes on a schedule (daily). Show "Diperbarui <tanggal, jam WIB>". Animate transitions only; never fake live movement. Respect `prefers-reduced-motion`.
8. **Attribution.** BMKG data must display BMKG as source (required by BMKG). GDACS must be acknowledged. Partner content always links to the original page; show summaries, not full copies.
9. **Gabungan knowledge output is private.** Merged modules belong to the logged-in user only, cite every source module and its owner organisation, and show: "Disusun AI dari pengetahuan milik organisasi asal. Hanya terlihat oleh Anda."
10. **The donor page (`?lens=donor`) is screening only.** No donate or contact buttons there. "Ambil peran: Dana" exists only on the Indonesian pages and links to the organiser; KERSADAYA stores no personal data. Show gaps and collective capacity, in English.

## Levels and the donor page

Levels describe the content (client meeting 13 Dec 2026; they replace the Mikro/Meso/Makro/Global lenses):

| Level | Content |
| --- | --- |
| Lokal | Activities per network |
| Regional | Cross-network or one landscape (Sumatera Bagian Utara/Selatan, NTT, Papua). KSO is regional by default |
| Nasional | National policy, dialogue, agenda; nationally declared disasters. "Jakarta" alone is not national |
| Global | Outside Indonesia, or with international partners |

Levels are a filter inside Potensi Inovasi dan Sinergi (meeting 16 Dec 2026), not separate pages. The header switches language: the same main page in Indonesian or English (`?lang=en`), same layout. Every new UI text needs both, through `tr` in `src/lib/lang.ts`; titles and summaries from partner websites stay as written.

Donor page: separate, in English: needs vs capacity, coverage gaps.

A feature whose data is not available yet still gets its screen, with the reason shown from `src/lib/pending.ts`.

## Modules (landing page)

Banner (learning events and how to join, new knowledge, network news, one current disaster; auto-advance with pause; illustrations until photo permission) · Pengantar (text-only: mantra, one-line description, the 5 networks as equal chips that open a short profile; no diagram) · Etalase per jaringan · Peta, full width (wilayah kerja + bencana 30 hari + respons/rehab/rekon; green land and blue sea carry no meaning, only markers do; with "belum ada data" and "belum ada jaringan tercatat" told apart in the detail panel; highlight affected areas without network presence; quakes below M5 shown but not counted as needing a response) · Penerima manfaat (dilaporkan), linked to the map · Gambaran umum kerja jaringan · Gambaran umum kontribusi kerja jaringan · Pojok Belajar 1.2.3c · Potensi Inovasi dan Sinergi · Ruang Sinergi (Ambil peran; past events kept one year) · Catatan kritis · Equal logo strip for the 5 actors.

Five themes, all in a humanitarian context: penguatan GEDSI, livelihood, WASH, pengorganisasian, advokasi kebijakan.

Access: everything public. Login (Google via Auth.js, simplest option) is required only to merge 2+ knowledge modules ("Gabungkan knowledge"). Inside an iframe, open login in a new tab on the KERSADAYA domain (third-party cookies are blocked).

## Gabungan knowledge (AI)

Input: 2+ selected modules + target context (wilayah, kelompok sasaran). Output sections, in this order: Persamaan · Perbedaan & alasannya (konteks) · Yang bisa diadaptasi untuk wilayah target · Risiko jika diterapkan · Sumber. Compare and adapt; never flatten contexts into one generic method. Every claim footnoted to its source module. Stream the response. Keep one pre-generated result as a fallback for live presentations.

## Data sources

Partner websites (also read the sub-sites each network links to; scrape only new/changed content; prefer API, RSS, sitemap, or WordPress `wp-json` before HTML scraping):

| Site | Owner | Content | Notes |
| --- | --- | --- | --- |
| lokadaya.id | LOKADAYA | Agenda, liputan, pustaka (kajian, referensi, materi), OMS count per province | WordPress; best real source |
| lokadana.lokadaya.id | LOKADAYA | Participatory grants | |
| galangdaya.id | LOKADAYA | Crowdfunding | Server-rendered listing at /galang_daya |
| data.lokadaya.id | LOKADAYA | Directory of ~370 civil society organisations (OMS), per province and issue | WordPress `wp-json` (`data_cso`, taxonomies `provinsi`, `isu_strategis`). Read totals only, never an organisation page: pages carry a contact person's name and email. Shown as a coverage figure with a source drawer, never as a member list or a level (organisations register themselves and may list several provinces; do not add the provinces up) |
| sadaya.network | to confirm | Facilitator marketplace | |
| simpulpfb.id | KSO | Info, knowledge, fundraising | Elementor: article text sits outside `<article>`. Regional sites linked from it: ksosumbagut, ksosumbagsel, ksotanahpapua, ksojawa, ksoborneo, ksobalinusra `.simpulpfb.id` (WordPress, same template; posts overlap, de-duplicated by title and date) |
| jmk-indonesia.org | JMK | Info & knowledge | JS-rendered |
| wlhl.lbhapik.or.id | WLHL (site owned by LBH APIK) | Women's leadership stories ("Cerita Perempuan"), activities, guides | WordPress `wp-json`, slow (1.5–57 s). Stories are sensitive from the start: title rewritten by AI without the person's name and checked (neutral title if the check fails; PM decision 20 Dec), no excerpt, no photo; class, anonymous overview and link only (rule 5). Stories older than 120 days are still read by AI (PM decision 20 Dec). `lbhapik.or.id/wlh/` is an old 2023 profile page. LBH APIK's regional offices (Medan, Bali, Semarang, NTT) are not part of WLHL and are not read |
| near.ngo/.../indonesia-localisation-lab/ | ILL (site owned by NEAR) | Localisation knowledge | Subpage of NEAR site |
| sherpa.penabuluoxfam.or.id | Penabulu-Oxfam | Subnational DRM, RPB for 38 provinces | Many articles still placeholder text; verify before use |
| oxindash.penabulu.id | Penabulu-Oxfam | Publications (prototype) | Not reachable yet; skip |

Disaster sources:

| Source | Use | Access |
| --- | --- | --- |
| BMKG `https://data.bmkg.go.id/DataMKG/TEWS/` (`autogempa.json`, `gempaterkini.json`, `gempadirasakan.json`) | Earthquakes | Public JSON, max 60 req/min/IP, attribution required |
| GDACS (RSS / GeoJSON) | Floods, quakes, cyclones, volcanoes, drought alerts | Public, acknowledge source |
| MAGMA Indonesia (PVMBG) | Volcano status Level I–IV | No documented public API; later |
| BNPB Geoportal / DIBI | Official incidents per kabupaten | Access to be confirmed |
| InaRISK (ArcGIS REST) | Hazard/risk background layer | Optional |
| PetaBencana.id | Crowdsourced floods, limited cities | Optional |

"Terkini" = events in the last 30 days (configurable). Map every event to kabupaten kode wilayah.

## AI extraction rules

- Use structured outputs. Every extracted fact returns: value, unit, period, group, kode_wilayah, network, `source_url`, `source_quote` (verbatim sentence), `ai_confidence` (0–1).
- If the quote does not contain the value, discard the fact.
- Below the confidence threshold (default 0.7, configurable): hold, do not display.
- Ambiguous place names: set `kode_wilayah: null` and label "lokasi tidak pasti"; never guess a province.
- De-duplicate programs/activities across sites (same program, org, location, date window) and record `duplicate_of`.
- Process only new or changed pages; alert when extraction counts drop sharply (silent failure).

## Data contract (shape)

```json
{
  "updated_at": "2026-12-10T06:00:00+07:00",
  "is_sample": true,
  "ticker": [{ "type": "opportunity", "title": "", "deadline": "", "source": "lokadana", "url": "" }],
  "pillars": [{ "id": "agilitas", "value": 0, "change_30d": 0, "series": [] }],
  "activities": [{ "month": "2026-11", "theme": "", "count": 0, "programs": 0 }],
  "beneficiaries": [{ "value": 0, "unit": "orang", "period": "2026-Q3", "group": "", "kode_wilayah": "", "network": "", "source_url": "", "source_quote": "", "ai_confidence": 0, "duplicate_of": null }],
  "regions": [{ "kode_wilayah": "", "networks": [], "has_data": true, "hazards": [{ "type": "", "date": "", "source": "", "url": "" }] }],
  "learning": [{ "title": "", "category": "A-H", "region": "", "source": "", "url": "" }]
}
```

Resource categories A–H (ILRH): A Pendanaan & peluang · B Keahlian & dukungan teknis · C Perangkat & templat · D Data & bukti · E Pengetahuan & pembelajaran · F Jejaring & kemitraan · G Operasional & logistik · H Ruang keputusan.

## UI states to always build

Loading skeletons · empty province ("belum ada data") · source failed ("Sumber tidak terjangkau sejak N hari") · reduced motion (banner does not auto-advance) · mobile 390px for every screen.

## Copy

UI copy in Bahasa Indonesia and English (donor page in English only). Plain words, no jargon like "emiten" or "saham". Label AI output as AI.

For any KERSADAYA work, use the kersadaya-rules skill.

## Agent skills

- Issue tracker: GitHub Issues via `gh` (origin: TodiDewantoro/KERSADAYA).
- Domain docs: single-context.
