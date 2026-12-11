import { describe, expect, it } from "vitest";

import { cleanUrl, downloadCategory, mergeWithSamples, parseEventDate, parseGalangdaya } from "@/lib/feed-parsers";
import { clip, text } from "@/lib/text";

const card = (slug: string, title: string, tail: string) => `
<article class="gd-card " data-campaign="${slug}">
  <a class="gd-card-media" href="https://galangdaya.id/galang_daya/detil/${slug}"><span class="gd-days ">${tail}</span></a>
  <div class="gd-card-body"><h3 class="gd-card-title"><a href="https://galangdaya.id/galang_daya/detil/${slug}" >${title}</a></h3></div>
</article>`;

describe("galangdaya", () => {
  it("turns 'N hari lagi' into a deadline date and skips cards without one", () => {
    const html = card("banjir-188", "Banjir &amp; Pemulihan", "73 hari lagi") + card("selesai-1", "Sudah selesai", "Selesai");
    expect(parseGalangdaya(html, new Date("2026-12-11T03:00:00Z"))).toEqual([
      { type: "campaign", title: "Banjir & Pemulihan", deadline: "2027-02-22", source: "galangdaya", url: "https://galangdaya.id/galang_daya/detil/banjir-188" },
    ]);
  });
});

describe("lokadaya", () => {
  it("reads the event start date from JSON-LD", () => {
    expect(parseEventDate('{"@type":"Event","startDate": "2026-11-10","endDate": "2026-11-11"}')).toBe("2026-11-10");
    expect(parseEventDate("<html></html>")).toBeNull();
  });
  it("maps download categories to ILRH A–H, defaulting to E", () => {
    expect(downloadCategory([233, 879])).toBe("D");
    expect(downloadCategory([233])).toBe("E");
  });
  it("drops cache-busting query strings", () => {
    expect(cleanUrl("https://lokadaya.id/download/10421/?tmstv=1797002841")).toBe("https://lokadaya.id/download/10421/");
  });
});

describe("rule 6: live items replace a source's samples; the rest stay labelled", () => {
  it("labels kept samples and drops those of a live source", () => {
    const out = mergeWithSamples([{ source: "lokadana", t: "live" }], [{ source: "lokadana", t: "old" }, { source: "ILL", t: "s" }]);
    expect(out).toEqual([{ source: "lokadana", t: "live" }, { source: "ILL", t: "s", is_sample: true }]);
  });
});

describe("rule 8: summaries, not copies", () => {
  it("clips long text at a word boundary", () => {
    const s = clip("kata ".repeat(100));
    expect(s.length).toBeLessThanOrEqual(181);
    expect(s.endsWith("…")).toBe(true);
  });
  it("strips tags and decodes entities", () => expect(text("<p>A&#8211;B &amp; C</p>")).toBe("A–B & C"));
});
