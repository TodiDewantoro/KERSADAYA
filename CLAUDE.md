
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

1. **Collective, never ranked.** No leaderboards, no network-vs-network comparison, no red/green winner/loser styling. A network may only be compared to its own past.
2. **Beneficiaries are "reported", never summed blindly.** Show figures per source with "dilaporkan oleh N sumber". Never show one grand total across networks. Only aggregate values with identical `unit` and `period`, and only after de-duplication.
3. **Every number and item traces to a source.** Store and show `source_url` + `source_quote`. A UI number without a source drawer is a bug.
4. **Location stops at kabupaten.** Use Kemendagri kode wilayah (kabupaten level) as the only geo key. Never store or show village/address/coordinates of beneficiaries.
5. **Sensitive groups are not mapped.** Content about survivors of violence (e.g. WLHL stories), GBV cases, or identifiable individuals: show title + link only, no extraction, no map points. Never store personal names.
6. **Sample data is always labelled.** Any dummy data sets `is_sample: true` and the UI shows the "Data contoh" badge.
7. **Freshness is honest.** Data refreshes on a schedule (daily). Show "Diperbarui <tanggal, jam WIB>". Animate transitions only; never fake live movement. Respect `prefers-reduced-motion`.
8. **Attribution.** BMKG data must display BMKG as source (required by BMKG). GDACS must be acknowledged. Partner content always links to the original page; show summaries, not full copies.
9. **Gabungan knowledge output is private.** Merged modules belong to the logged-in user only, cite every source module and its owner organisation, and show: "Disusun AI dari pengetahuan milik organisasi asal. Hanya terlihat oleh Anda."
10. **Donor (Global) lens is screening only.** No donate or contact buttons. Show gaps and collective capacity, in English.

## Audience lenses

| Lens | Who | Priority content | Language |
| --- | --- | --- | --- |
| Mikro | Member organisations | Opportunities per region, Pojok Belajar, Gabungan knowledge | Indonesian |
| Meso | Networks & regional nodes (KSO, JMK, WLHL) | Map by region, activities, unreached affected areas | Indonesian |
| Makro | National level | Six-pillar index, national trends, gaps per province | Indonesian |
| Global | Donors / international partners | Needs vs capacity, coverage gaps | English |

Prototype scope: Mikro and Global fully built; Meso and Makro show "segera hadir".

## Modules (landing page)

Pengantar (text-only intro: mantra, one-line description, the 5 networks as plain links; no diagram, the boss found the hub too presentation-like) · Ticker (learning agenda and new materials with how to access them first, then opportunities, disasters) · Jaringan panel (per network: website activity, members named on the site vs official list, disaster response = work area × recent disasters; each only vs its own past, daily rotating order; replaces the six-pillar index) · Aktivitas & program kolektif · Penerima manfaat (dilaporkan) · Peta 2 layer with a per-network filter (wilayah kerja + bencana 30 hari; distinguish "belum ada data" from "tidak ada kegiatan"; highlight affected areas without network presence) · Pojok Belajar 1.2.3c · Sinyal inovasi (labelled "Analisis AI") · Equal logo strip for the 5 actors.

Access: everything public. Login (Google via Auth.js, simplest option) is required only to merge 2+ knowledge modules ("Gabungkan knowledge"). Inside an iframe, open login in a new tab on the KERSADAYA domain (third-party cookies are blocked).

## Gabungan knowledge (AI)

Input: 2+ selected modules + target context (wilayah, kelompok sasaran). Output sections, in this order: Persamaan · Perbedaan & alasannya (konteks) · Yang bisa diadaptasi untuk wilayah target · Risiko jika diterapkan · Sumber. Compare and adapt; never flatten contexts into one generic method. Every claim footnoted to its source module. Stream the response. Keep one pre-generated result as a fallback for live presentations.

## Data sources

Partner websites (scrape only new/changed content; prefer API, RSS, sitemap, or WordPress `wp-json` before HTML scraping):

| Site | Owner | Content | Notes |
| --- | --- | --- | --- |
| lokadaya.id | LOKADAYA | Agenda, liputan, pustaka (kajian, referensi, materi), OMS count per province | WordPress; best real source |
| lokadana.lokadaya.id | LOKADAYA | Participatory grants | |
| galangdaya.id | LOKADAYA | Crowdfunding | Server-rendered listing at /galang_daya |
| sadaya.network | to confirm | Facilitator marketplace | |
| simpulpfb.id | KSO | Info, knowledge, fundraising | |
| jmk-indonesia.org | JMK | Info & knowledge | JS-rendered |
| lbhapik.or.id/wlh/ | WLHL (site owned by LBH APIK) | Women's leadership change stories | Sensitive: title + link only |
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

Loading skeletons · empty province ("belum ada data") · source failed ("Sumber tidak terjangkau sejak N hari") · reduced motion (static ticker) · mobile 390px for every screen.

## Copy

UI copy in Bahasa Indonesia (Global lens in English). Plain words, no jargon like "emiten" or "saham". Label AI output as AI.

For any KERSADAYA work, use the kersadaya-rules skill.

## Agent skills

- Issue tracker: GitHub Issues via `gh` (origin: TodiDewantoro/KERSADAYA).
- Domain docs: single-context.
