"use client";

import { ArrowDown, Pause, Play } from "lucide-react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { useEffect, useRef, useState } from "react";
import { catalogue, experienceNumber } from "@/data/catalogue";
import { HeroCube } from "./HeroCube";

const lines = ["Explore the", "Next Dimension", "of Digital", "Experiences."];

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const drift = useTransform(scrollYProgress, [0, 1], ["0%", "-8%"]);

  const paused = stopped || held || !visible;

  return (
    <section
      id="top"
      ref={ref}
      className="relative flex min-h-svh touch-pan-y flex-col overflow-hidden pt-28"
    >
      <m.div
        style={{ y: drift }}
        className="pointer-events-none absolute right-[-28vw] bottom-24 h-[40svh] w-[125vw] sm:right-[-18vw] sm:h-[52svh] sm:w-[100vw] lg:top-[6svh] lg:right-[-6.5vw] lg:bottom-auto lg:h-[84svh] lg:w-[58vw]"
      >
        <HeroCube area={ref} active={active} paused={stopped} onSelect={setActive} />
      </m.div>

      <div className="relative flex flex-1 flex-col px-gutter lg:justify-center lg:pb-6">
        <p className="hero-fade text-[0.8rem] font-semibold tracking-[0.14em] text-soft">
          EURO DIGITAL TECHNOLOGIES
        </p>
        <h1 className="display hero-title mt-4 lg:mt-6" aria-label={lines.join(" ")}>
          {lines.map((line, i) => (
            <span key={line} aria-hidden className="hero-line">
              <span style={{ "--i": i } as React.CSSProperties}>{line}</span>
            </span>
          ))}
        </h1>
        <p
          className="hero-fade mt-5 max-w-[52ch] text-soft lg:mt-7"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          Discover a curated collection of intelligent platforms, immersive websites, and innovative digital
          solutions designed to redefine how businesses experience technology.
        </p>
        <div className="hero-fade mt-6 lg:mt-8" style={{ "--i": 2 } as React.CSSProperties}>
          <a
            href="#catalogue"
            className="stroke-button inline-flex min-h-14 items-center gap-3 rounded-full bg-ink px-6 font-medium whitespace-nowrap text-white sm:px-8"
          >
            Explore Our Experiences
            <ArrowDown aria-hidden className="arrow arrow-down size-[1.15em]" strokeWidth={1.75} />
          </a>
        </div>
      </div>

      {/* Contents of the exhibition: what the cube is showing, and the way there. */}
      <nav
        aria-label="Catalogue contents"
        className="hero-fade relative mt-[40svh] flex items-end gap-4 px-gutter pb-5 sm:mt-[44svh] lg:mt-0 lg:pb-8"
        style={{ "--i": 4 } as React.CSSProperties}
        onPointerLeave={() => setHeld(false)}
      >
        <div className="flex-1">
          <p aria-hidden className="pb-3 font-medium lg:hidden">
            {catalogue[active].title}
          </p>
          <ol
            className="grid gap-2 lg:gap-6"
            style={{ gridTemplateColumns: `repeat(${Math.min(catalogue.length, 4)}, minmax(0, 1fr))` }}
          >
            {catalogue.map((e, i) => (
              <li key={e.id}>
                <a
                  href={`#${e.id}`}
                  className="group relative block pt-3 lg:pt-4"
                  onPointerEnter={(ev) => {
                    if (ev.pointerType !== "mouse") return;
                    setHeld(true);
                    setActive(i);
                  }}
                  onFocus={() => setActive(i)}
                >
                  <span className="absolute inset-x-0 top-0 h-0.5 bg-ink/15">
                    {i === active && (
                      <span
                        key={active}
                        className="hero-timer block h-full bg-ink"
                        data-paused={paused}
                        onAnimationEnd={() => setActive((a) => (a + 1) % catalogue.length)}
                      />
                    )}
                  </span>
                  <span className="flex gap-3 text-[0.95rem] leading-snug">
                    <span className="text-soft tabular-nums">{experienceNumber(e)}</span>
                    <span
                      className={`max-lg:sr-only lg:transition-colors ${
                        i === active ? "text-ink" : "text-soft group-hover:text-ink"
                      }`}
                    >
                      {e.title}
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <button
          type="button"
          onClick={() => setStopped((s) => !s)}
          aria-label={stopped ? "Play the hero sequence" : "Pause the hero sequence"}
          className="-mr-3 grid size-11 shrink-0 place-items-center text-soft hover:text-ink motion-reduce:hidden"
        >
          {stopped ? (
            <Play aria-hidden className="size-4" strokeWidth={1.75} />
          ) : (
            <Pause aria-hidden className="size-4" strokeWidth={1.75} />
          )}
        </button>
      </nav>
    </section>
  );
}
