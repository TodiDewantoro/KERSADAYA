"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, PauseIcon, PlayIcon } from "lucide-react";

export type Slide = {
  id: string;
  kind: "event" | "resource" | "activity" | "disaster" | "opportunity" | "campaign";
  title: string;
  meta: string; // date, how to join, source
  url: string;
  image?: string; // illustration only, until partners agree to their photos being used here
  isSample?: boolean;
};

const KIND: Record<Slide["kind"], { label: string; bg: string; fg: string }> = {
  event: { label: "Agenda belajar", bg: "bg-tone-blue-bg", fg: "text-tone-blue-fg" },
  resource: { label: "Pengetahuan baru", bg: "bg-tone-violet-bg", fg: "text-tone-violet-fg" },
  activity: { label: "Kabar jaringan", bg: "bg-tone-teal-bg", fg: "text-tone-teal-fg" },
  opportunity: { label: "Peluang", bg: "bg-status-green-bg", fg: "text-status-green-fg" },
  campaign: { label: "Galang dana", bg: "bg-status-green-bg", fg: "text-status-green-fg" },
  disaster: { label: "Bencana terkini", bg: "bg-tone-amber-bg", fg: "text-tone-amber-fg" },
};
const SECONDS = 7;

const MOTION = "(prefers-reduced-motion: reduce)";
const useReducedMotion = () =>
  useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(MOTION);
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia(MOTION).matches,
    () => true,
  );

// The first thing on the page: what is new, one at a time. It moves on by itself, can be paused,
// and stands still while hovered or focused, or when the reader prefers reduced motion.
export function HeroBanner({ slides }: { slides: Slide[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const moving = !paused && !held && !reduced && slides.length > 1;

  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => setI((n) => (n + 1) % slides.length), SECONDS * 1000);
    return () => clearTimeout(t);
  }, [moving, i, slides.length]);

  if (!slides.length) return null;
  const go = (n: number) => setI((n + slides.length) % slides.length);
  const btn = "inline-flex size-9 items-center justify-center rounded-full bg-surface/80 text-text-strong outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50";
  return (
    <section
      aria-roledescription="carousel"
      aria-label="Kabar terkini"
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      className="relative grid overflow-hidden"
    >
      {slides.map((s, n) => {
        const k = KIND[s.kind];
        const on = n === i;
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${n + 1} dari ${slides.length}`}
            inert={!on}
            // All slides share one grid cell, so the banner keeps the height of the tallest.
            className={`col-start-1 row-start-1 grid transition-opacity duration-500 md:min-h-[36vh] md:grid-cols-[3fr_2fr] ${k.bg} ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            <div className="flex flex-col justify-center gap-3 px-5 pt-6 pb-16 md:px-12 md:pt-10 md:pb-20">
              <p className={`flex flex-wrap items-center gap-2 text-sm font-semibold ${k.fg}`}>
                {k.label}
                {s.isSample && <span className="rounded-md bg-status-amber-bg px-1.5 py-0.5 text-[11px] font-medium text-status-amber-fg ring-1 ring-status-amber-dot/40">Data contoh</span>}
              </p>
              <h2 className="line-clamp-4 max-w-[26ch] text-2xl leading-tight font-semibold text-balance text-text-ink md:text-4xl">{s.title}</h2>
              <p className="line-clamp-2 max-w-[60ch] text-sm text-text-label">{s.meta}</p>
              <a href={s.url} target="_blank" rel="noopener noreferrer"
                className="inline-flex h-10 w-fit items-center gap-1.5 rounded-lg bg-teal px-4 text-sm font-medium text-white shadow-button outline-none hover:bg-teal-dark focus-visible:ring-3 focus-visible:ring-ring/50">
                Buka di situs asli <ExternalLinkIcon className="size-3.5" aria-hidden />
              </a>
            </div>
            {s.image && (
              // eslint-disable-next-line @next/next/no-img-element -- local illustration
              <img src={s.image} alt="" className="hidden size-full object-cover md:block" />
            )}
          </div>
        );
      })}
      {slides.length > 1 && (
        <div className="absolute bottom-3 left-5 flex items-center gap-1.5 md:left-12">
          <button type="button" className={btn} onClick={() => go(i - 1)} aria-label="Kabar sebelumnya"><ChevronLeftIcon className="size-4" aria-hidden /></button>
          <button type="button" className={btn} onClick={() => go(i + 1)} aria-label="Kabar berikutnya"><ChevronRightIcon className="size-4" aria-hidden /></button>
          {!reduced && (
            <button type="button" className={btn} onClick={() => setPaused((p) => !p)} aria-label={paused ? "Putar otomatis" : "Jeda"}>
              {paused ? <PlayIcon className="size-4" aria-hidden /> : <PauseIcon className="size-4" aria-hidden />}
            </button>
          )}
          <span className="ml-1 text-xs tabular-nums text-text-label" aria-live={moving ? "off" : "polite"}>{i + 1} / {slides.length}</span>
        </div>
      )}
    </section>
  );
}
