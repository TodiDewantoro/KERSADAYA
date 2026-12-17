"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileTextIcon,
} from "lucide-react";

import { caseLabel } from "@/lib/classify";
import { shortDate } from "@/lib/data";
import { activityType, tr, type Lang } from "@/lib/lang";

export type ActivityCard = {
  id: string;
  network: string;
  type: string;
  title: string;
  date: string;
  place: string | null;
  isSample?: boolean;
  summary: string;
  url: string;
  // The original page's own photo, or an illustration per activity type.
  image?: string;
  // Host of the page the photo came from; unset for illustrations.
  photoSource?: string;
  sensitive?: boolean;
  caseKind?: string; // sensitive pages AI read: the class of the case
  level?: string;
};

const reduceMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Finite carousel on native scroll snap: buttons and markers only start scrolling;
// state is read back from the settled scroll position.
export function ActivityCarousel({ items, updated, title, lang = "id", children }: { items: ActivityCard[]; updated?: string; title: string; lang?: Lang; children?: React.ReactNode }) {
  const say = tr(lang);
  const track = useRef<HTMLDivElement>(null);
  const prevBtn = useRef<HTMLButtonElement>(null);
  const nextBtn = useRef<HTMLButtonElement>(null);
  const pending = useRef<number | null>(null);
  const settled = useRef(0);
  const [current, setCurrent] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [status, setStatus] = useState("");
  // Scroll stops that can actually be reached: once the track hits its end, the last
  // cards show together and can't move to the left edge, so they share one marker.
  const [stops, setStops] = useState(items.length);
  const stopsRef = useRef(items.length);

  const slides = () =>
    Array.from(track.current?.children ?? []) as HTMLElement[];
  const nearest = () => {
    const t = track.current!;
    const left = t.getBoundingClientRect().left;
    let best = 0,
      dist = Infinity;
    slides().forEach((s, i) => {
      const d = Math.abs(s.getBoundingClientRect().left - left);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  };
  const scrollToSlide = (i: number) => {
    const t = track.current!,
      s = slides()[i];
    if (!s) return;
    pending.current = i;
    setCurrent(i);
    t.scrollBy({
      left: s.getBoundingClientRect().left - t.getBoundingClientRect().left,
      behavior: reduceMotion() ? "auto" : "smooth",
    });
  };
  const step = (dir: 1 | -1) =>
    scrollToSlide(
      Math.max(
        0,
        Math.min(stopsRef.current - 1, (pending.current ?? nearest()) + dir),
      ),
    );

  useEffect(() => {
    const t = track.current;
    if (!t) return;
    let frame = 0,
      timer = 0;
    const measure = () => {
      const all = slides();
      if (!all.length) return;
      const max = t.scrollWidth - t.clientWidth;
      const base = all[0].getBoundingClientRect().left;
      const n = all.findIndex((s) => s.getBoundingClientRect().left - base >= max - 1);
      stopsRef.current = n === -1 ? all.length : n + 1;
      setStops(stopsRef.current);
    };
    const settle = (announce: boolean) => {
      const end0 = t.scrollLeft >= t.scrollWidth - t.clientWidth - 1;
      // At the end the last cards share the final marker.
      const i = end0 ? stopsRef.current - 1 : Math.min(nearest(), stopsRef.current - 1);
      pending.current = null;
      setCurrent(i);
      const start = t.scrollLeft <= 1,
        end = t.scrollLeft >= t.scrollWidth - t.clientWidth - 1;
      setAtStart(start);
      setAtEnd(end);
      // Keep focus on a usable control when the focused one becomes disabled.
      if (start && document.activeElement === prevBtn.current)
        nextBtn.current?.focus();
      if (end && document.activeElement === nextBtn.current)
        prevBtn.current?.focus();
      if (announce && i !== settled.current)
        setStatus(`${say("Kegiatan", "Item")} ${i + 1} ${say("dari", "of")} ${items.length}`);
      settled.current = i;
    };
    const onScroll = () => {
      if (pending.current === null && !frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          setCurrent(Math.min(nearest(), stopsRef.current - 1));
        });
      if (!("onscrollend" in window)) {
        clearTimeout(timer);
        timer = setTimeout(() => settle(true), 120) as unknown as number;
      }
    };
    const onEnd = () => settle(true);
    t.addEventListener("scroll", onScroll, { passive: true });
    t.addEventListener("scrollend", onEnd);
    const ro = new ResizeObserver(() => {
      measure();
      settle(false);
    });
    ro.observe(t);
    measure();
    settle(false);
    return () => {
      ro.disconnect();
      t.removeEventListener("scroll", onScroll);
      t.removeEventListener("scrollend", onEnd);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length]);

  const btn =
    "inline-flex size-8 items-center justify-center rounded-full border border-border-control bg-surface text-text-strong shadow-button touch-manipulation outline-none hover:bg-surface-hover focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40";

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-text-ink">
            {title}
          </h2>
          {updated && (
            <p className="text-xs text-text-meta">{say("Dari situs mitra, diperbarui", "From partner websites, updated")} {updated}</p>
          )}
        </div>
        <div className={stops > 1 ? "flex gap-2" : "hidden"}>
          <button
            ref={prevBtn}
            type="button"
            className={btn}
            onClick={() => step(-1)}
            disabled={atStart}
            aria-label={say("Kegiatan sebelumnya", "Previous item")}
          >
            <ChevronLeftIcon className="size-4" aria-hidden />
          </button>
          <button
            ref={nextBtn}
            type="button"
            className={btn}
            onClick={() => step(1)}
            disabled={atEnd}
            aria-label={say("Kegiatan berikutnya", "Next item")}
          >
            <ChevronRightIcon className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {children}

      <div
        ref={track}
        tabIndex={0}
        role="group"
        aria-label={say("Daftar kegiatan", "List of activities")}
        className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-2 touch-manipulation outline-none focus-visible:ring-3 focus-visible:ring-ring/50 motion-safe:scroll-smooth"
      >
        {items.map((a, i) => (
          <article
            key={a.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} ${say("dari", "of")} ${items.length}`}
            className="flex w-[min(85%,300px)] shrink-0 snap-start flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
          >
            {/* Sensitive content never gets an image (rule 5): neutral block keeps cards aligned. */}
            {a.image && !a.sensitive ? (
              <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element -- photo hosts are not known ahead of time */}
              <img
                src={a.image}
                alt=""
                width={600}
                height={300}
                // First cards are visible on load; the rest sit off to the right.
                {...(i >= 3
                  ? { loading: "lazy" as const, fetchPriority: "low" as const }
                  : {})}
                className="aspect-[2/1] w-full bg-surface-subtle object-cover"
              />
              {a.photoSource && (
                <span className="absolute right-2 bottom-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                  {say("Foto", "Photo")}: {a.photoSource}
                </span>
              )}
              </div>
            ) : (
              <div className="flex aspect-[2/1] w-full items-center justify-center bg-surface-subtle text-text-meta">
                <FileTextIcon className="size-6" aria-hidden />
              </div>
            )}
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                {/* Same style for every network: no ranking, no colour per organisation. */}
                <span className="rounded-md bg-surface-subtle px-1.5 py-0.5 font-semibold tracking-wide text-text-label">
                  {a.network}
                </span>
                <span className="text-text-meta">
                  {activityType(a.type, lang)}{a.level ? ` · ${a.level}` : ""} · {shortDate(a.date, lang)}
                </span>
              </div>
              {a.isSample && (
                <span className="w-fit rounded-md bg-status-amber-bg px-1.5 py-0.5 text-[11px] font-medium text-status-amber-fg">
                  {say("Ilustrasi", "Illustrative")}
                </span>
              )}
              <h3 className="line-clamp-3 text-sm leading-snug font-medium text-text-ink">
                {a.title}
              </h3>
              {a.sensitive ? (
                <>
                  {a.caseKind && (
                    <span className="w-fit rounded-md bg-surface-subtle px-1.5 py-0.5 text-[11px] font-medium text-text-label">{caseLabel(a.caseKind, lang)}</span>
                  )}
                  {a.summary && <p className="line-clamp-3 text-xs text-text-muted">{a.summary}</p>}
                  {a.place && <p className="text-xs text-text-label">{a.place}</p>}
                  <p className="text-xs text-text-meta">
                    {a.caseKind
                      ? say("Ringkasan dan klasifikasi disusun AI, tanpa nama dan detail kasus.", "Summary and class made by AI, without names or case details.")
                      : say("Hanya judul dan tautan.", "Title and link only.")}
                  </p>
                </>
              ) : (
                <>
                  <p className="line-clamp-3 text-xs text-text-muted">
                    {a.summary}
                  </p>
                  {a.place && (
                    <p className="text-xs text-text-label">
                      {a.place}
                      {!a.isSample && <span className="text-text-meta"> · {say("lokasi dibaca AI", "location read by AI")}</span>}
                    </p>
                  )}
                </>
              )}
              <a
                href={a.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto inline-flex items-center gap-1 text-xs font-medium text-teal hover:underline"
              >
                {say("Baca di situs asli", "Read on the original site")}{" "}
                <ExternalLinkIcon className="size-3" aria-hidden />
              </a>
            </div>
          </article>
        ))}
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      <nav aria-label={say("Pilih kegiatan", "Choose an item")} className={stops > 1 ? "flex justify-center gap-1" : "hidden"}>
        {items.slice(0, stops).map((a, i) => (
          <button
            key={a.id}
            type="button"
            onClick={() => scrollToSlide(i)}
            aria-label={`${say("Ke kegiatan", "Go to item")} ${i + 1}: ${a.title}`}
            aria-current={current === i ? "true" : undefined}
            className="flex h-6 min-w-6 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {/* Active marker is wider, not only darker. */}
            <span
              className={`block h-2 rounded-full transition-all ${current === i ? "w-5 bg-teal" : "w-2 bg-text-secondary/50"}`}
            />
          </button>
        ))}
      </nav>
    </section>
  );
}
