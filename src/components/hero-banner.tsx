"use client";

import { useState, useSyncExternalStore } from "react";
import { ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, PauseIcon, PlayIcon } from "lucide-react";

import { tr, type Lang } from "@/lib/lang";

// Scenes in public/banner, each with the colour of its calm left side, which sits behind the text.
const SCENES = {
  forum: "#142449", lingkar: "#17332f", laptop: "#361a42", buku: "#0b3b43",
  gempa: "#3a2226", tunas: "#113f2f", truk: "#10263f", daring: "#221f5c",
};
export type Scene = keyof typeof SCENES;

export type Slide = {
  id: string;
  kind: "event" | "resource" | "activity" | "disaster" | "opportunity" | "campaign";
  title: string;
  meta: string; // date, how to join, source
  url: string;
  scene: Scene; // illustration only, until partners agree to their photos being used here
  isSample?: boolean;
};

const LABEL: Record<Slide["kind"], string> = {
  event: "Agenda belajar", resource: "Pengetahuan baru", activity: "Kabar jaringan",
  opportunity: "Peluang", campaign: "Galang dana", disaster: "Bencana terkini",
};
const LABEL_EN: Record<Slide["kind"], string> = {
  event: "Learning event", resource: "New knowledge", activity: "Network news",
  opportunity: "Opportunity", campaign: "Fundraising", disaster: "Latest disaster",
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
export function HeroBanner({ slides, lang = "id" }: { slides: Slide[]; lang?: Lang }) {
  const say = tr(lang);
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const reduced = useReducedMotion();
  const moving = !paused && !held && !reduced && slides.length > 1;

  if (!slides.length) return null;
  const go = (n: number) => setI((n + slides.length) % slides.length);
  const btn = "inline-flex size-9 items-center justify-center rounded-full bg-white/15 text-white outline-none backdrop-blur hover:bg-white/30 focus-visible:ring-3 focus-visible:ring-white/70";
  return (
    <section
      aria-roledescription="carousel"
      aria-label={say("Kabar terkini", "Latest news")}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(false)}
      className="relative grid grid-cols-1 overflow-hidden"
    >
      {slides.map((s, n) => {
        const on = n === i;
        const bg = SCENES[s.scene];
        return (
          <div
            key={s.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${n + 1} ${say("dari", "of")} ${slides.length}`}
            inert={!on}
            style={{ backgroundColor: bg }}
            // All slides share one grid cell, so the banner keeps the height of the tallest.
            className={`relative col-start-1 row-start-1 flex flex-col text-white transition-opacity duration-700 lg:min-h-[clamp(27rem,34vw,38rem)] lg:justify-center ${on ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- local illustration */}
            <img src={`/banner/${s.scene}.svg`} alt="" width={1440} height={520} fetchPriority={n === 0 ? "high" : "low"}
              className="h-48 w-full object-cover object-right sm:h-64 lg:absolute lg:inset-0 lg:h-full" />
            <div aria-hidden className="absolute inset-0 hidden lg:block" style={{ backgroundImage: `linear-gradient(90deg, ${bg} 18%, transparent 58%)` }} />
            <div className="relative w-full px-4 pt-5 pb-20 md:px-8 lg:py-20">
              <div className="mx-auto max-w-7xl">
              <div className="flex flex-col gap-4 lg:max-w-[46%]">
                <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-white/85">
                  {(lang === "en" ? LABEL_EN : LABEL)[s.kind]}
                  {s.isSample && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] text-white">{say("Ilustrasi", "Illustrative")}</span>}
                </p>
                <h2 className="line-clamp-4 text-2xl leading-[1.15] font-semibold tracking-tight text-balance md:text-4xl">{s.title}</h2>
                <p className="line-clamp-2 text-sm text-white/80">{s.meta}</p>
                <a href={s.url} target="_blank" rel="noopener noreferrer"
                  className="mt-1 inline-flex h-11 w-fit items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-teal outline-none hover:bg-white/90 focus-visible:ring-3 focus-visible:ring-white/70">
                  {say("Buka di situs asli", "Open the original site")} <ExternalLinkIcon className="size-3.5" aria-hidden />
                </a>
              </div>
              </div>
            </div>
          </div>
        );
      })}
      {slides.length > 1 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-5 px-4 md:px-8">
          <div className="mx-auto flex max-w-7xl items-center gap-2 *:pointer-events-auto">
            <button type="button" className={btn} onClick={() => go(i - 1)} aria-label={say("Kabar sebelumnya", "Previous")}><ChevronLeftIcon className="size-4" aria-hidden /></button>
            <button type="button" className={btn} onClick={() => go(i + 1)} aria-label={say("Kabar berikutnya", "Next")}><ChevronRightIcon className="size-4" aria-hidden /></button>
            {!reduced && (
              <button type="button" className={btn} onClick={() => setPaused((p) => !p)} aria-label={paused ? say("Putar otomatis", "Play") : say("Jeda", "Pause")}>
                {paused ? <PlayIcon className="size-4" aria-hidden /> : <PauseIcon className="size-4" aria-hidden />}
              </button>
            )}
            {/* The bar of the current slide is also the clock: when it is full, the next slide comes. */}
            <div className="ml-2 flex flex-1 gap-1.5 lg:flex-none">
              {slides.map((s, n) => (
                <button key={s.id} type="button" onClick={() => go(n)} aria-label={`${say("Kabar", "Slide")} ${n + 1} ${say("dari", "of")} ${slides.length}`} aria-current={n === i || undefined}
                  className="flex h-9 flex-1 items-center rounded outline-none focus-visible:ring-3 focus-visible:ring-white/70 lg:w-7 lg:flex-none xl:w-10">
                  <span className="h-1 w-full overflow-hidden rounded-full bg-white/30">
                    {n === i && (
                      <span key={i} onAnimationEnd={() => go(i + 1)} className="block h-full origin-left rounded-full bg-white"
                        style={reduced || paused ? undefined : { animation: `slide-progress ${SECONDS}s linear forwards`, animationPlayState: moving ? "running" : "paused" }} />
                    )}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
