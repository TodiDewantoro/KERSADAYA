"use client";

import { useState } from "react";
import { ExternalLinkIcon, LockIcon, SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type Mod = { id: string; title: string; owner: string; region: string; url: string };
type Fallback = { moduleIds: string[]; wilayah: string; kelompok: string; text: string };

const ERRORS: Record<string, string> = {
  refusal: "AI menolak menyusun jawaban untuk permintaan ini.",
  terpotong: "Jawaban terpotong sebelum selesai.",
  kunci: "AI belum tersambung: kunci API belum diatur atau tidak valid.",
  sibuk: "AI sedang sibuk. Coba lagi sebentar lagi.",
  koneksi: "Tidak bisa menghubungi AI.",
};
const errorText = (code: string) => ERRORS[code] ?? `AI tidak tersedia (${code}).`;

// Minimal renderer for the four sections: "## " headings, "- " bullets, [n] footnotes.
function Rendered({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\[\d+\])/g).map((part, i) => {
      const m = part.match(/^\[(\d+)\]$/);
      return m ? (
        <sup key={i}>
          <a href={`#sumber-${m[1]}`} className="text-teal hover:underline">[{m[1]}]</a>
        </sup>
      ) : (
        part
      );
    });
  return (
    <div className="flex flex-col gap-2 text-sm leading-relaxed">
      {text.split("\n").map((line, i) => {
        if (line.startsWith("## ")) return <h3 key={i} className="mt-3 text-base font-semibold text-text-ink">{line.slice(3)}</h3>;
        if (line.startsWith("- ")) return <li key={i} className="ml-5 list-disc">{inline(line.slice(2))}</li>;
        return line.trim() ? <p key={i}>{inline(line)}</p> : null;
      })}
    </div>
  );
}

export function MergeForm({ modules, fallback }: { modules: Mod[]; fallback: Fallback }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [wilayah, setWilayah] = useState("");
  const [kelompok, setKelompok] = useState("");
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "streaming" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [used, setUsed] = useState<{ ids: string[]; wilayah: string; kelompok: string; isFallback: boolean } | null>(null);

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 5 ? [...p, id] : p));
  const canRun = picked.length >= 2 && wilayah.trim() && kelompok.trim() && status !== "streaming";

  async function run() {
    setText("");
    setError("");
    setStatus("streaming");
    setUsed({ ids: picked, wilayah, kelompok, isFallback: false });
    try {
      const res = await fetch("/api/gabungkan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moduleIds: picked, wilayah, kelompok }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? `HTTP ${res.status}`);
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += dec.decode(value, { stream: true });
        const m = acc.match(/\n*\[\[ERROR:([\w-]+)\]\]$/);
        setText(m ? acc.slice(0, m.index) : acc);
        if (m) throw new Error(errorText(m[1]));
      }
      setStatus("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus("error");
    }
  }

  function showFallback() {
    setPicked(fallback.moduleIds);
    setWilayah(fallback.wilayah);
    setKelompok(fallback.kelompok);
    setText(fallback.text);
    setError("");
    setStatus("done");
    setUsed({ ids: fallback.moduleIds, wilayah: fallback.wilayah, kelompok: fallback.kelompok, isFallback: true });
  }

  const usedMods = (used?.ids ?? []).map((id) => modules.find((m) => m.id === id)!).filter(Boolean);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>*]:min-w-0">
      <Card>
        <CardHeader>
          <CardTitle>1. Pilih modul</CardTitle>
          <CardDescription>Pilih 2 sampai 5 modul dari Pojok Belajar. Konten tentang penyintas kekerasan tidak bisa digabungkan.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-1">
            <legend className="sr-only">Modul</legend>
            {modules.map((m) => (
              <label key={m.id} className="flex cursor-pointer gap-2 rounded-md p-2 hover:bg-surface-hover">
                <input type="checkbox" className="mt-1 accent-teal" checked={picked.includes(m.id)} onChange={() => toggle(m.id)} />
                <span className="text-sm">
                  {m.title}
                  <span className="block text-xs text-text-muted">{m.owner} · {m.region}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="text-sm font-medium">2. Untuk siapa dan di mana</p>
          <label className="flex flex-col gap-1 text-sm">
            Wilayah sasaran
            <input value={wilayah} onChange={(e) => setWilayah(e.target.value)} maxLength={120} placeholder="mis. Kabupaten Sigi, Sulawesi Tengah"
              className="h-9 rounded-lg border border-border-control bg-surface px-3 outline-none focus:border-focus-border focus:shadow-ring" />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Kelompok sasaran
            <input value={kelompok} onChange={(e) => setKelompok(e.target.value)} maxLength={120} placeholder="mis. Penyandang disabilitas"
              className="h-9 rounded-lg border border-border-control bg-surface px-3 outline-none focus:border-focus-border focus:shadow-ring" />
          </label>
          <div className="flex flex-wrap gap-2">
            <Button onClick={run} disabled={!canRun}>
              <SparklesIcon aria-hidden /> {status === "streaming" ? "Menyusun…" : "Gabungkan knowledge"}
            </Button>
            <Button variant="outline" onClick={showFallback} disabled={status === "streaming"}>Tampilkan hasil contoh</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            Hasil gabungan
            <Badge variant="outline" className="gap-1"><SparklesIcon aria-hidden /> Disusun AI</Badge>
            {used?.isFallback && <Badge className="bg-status-amber-bg text-status-amber-fg">Hasil contoh, disusun sebelumnya</Badge>}
          </CardTitle>
          <CardDescription className="flex items-start gap-1.5">
            <LockIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            Disusun AI dari pengetahuan milik organisasi asal. Hanya terlihat oleh Anda.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4" aria-live="polite" aria-busy={status === "streaming"}>
          {status === "idle" && <p className="text-sm text-text-muted">Pilih modul dan isi konteks, lalu tekan “Gabungkan knowledge”.</p>}
          {used && (
            <p className="text-xs text-text-muted">Untuk {used.kelompok} di {used.wilayah}</p>
          )}
          {text && <Rendered text={text} />}
          {status === "error" && (
            <div className="rounded-lg border border-error-border bg-error-bg p-3 text-sm text-error-text">
              {error} <button className="underline underline-offset-2" onClick={showFallback}>Tampilkan hasil contoh</button>
            </div>
          )}
          {text && usedMods.length > 0 && (
            <section>
              <h3 className="mt-2 text-base font-semibold text-text-ink">Sumber</h3>
              <ol className="mt-1 flex flex-col gap-1 text-sm">
                {usedMods.map((m, i) => (
                  <li key={m.id} id={`sumber-${i + 1}`}>
                    [{i + 1}] {m.title}, milik {m.owner}.{" "}
                    <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-teal hover:underline">
                      Halaman asli <ExternalLinkIcon className="size-3" aria-hidden />
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
