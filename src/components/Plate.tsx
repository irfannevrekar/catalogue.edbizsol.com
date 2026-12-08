"use client";

import { ArrowUpRight } from "lucide-react";
import { useReducedMotion, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { type CatalogueEntry, isLive } from "@/data/catalogue";
import { useExperience } from "./ExperienceProvider";

/**
 * The lead image of an exhibit. Moving across it shows more of the category;
 * pressing it opens the experience.
 */
export function Plate({ entry, className = "" }: { entry: CatalogueEntry; className?: string }) {
  const { open } = useExperience();
  const live = isLive(entry);
  const root = useRef<HTMLDivElement>(null);
  const markerRef = useRef<HTMLSpanElement>(null);
  const still = useReducedMotion();
  const [frame, setFrame] = useState(0);
  const [awake, setAwake] = useState(false);
  const [following, setFollowing] = useState(false);
  const wide = [entry.thumbnail, ...entry.frames];
  const tall = entry.tall ?? [];
  // Held by its top edge, which stays in view.
  const hung = entry.hung || entry.wordy;

  const { scrollYProgress } = useScroll({ target: root, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-5%", "5%"]);

  // Without a mouse to lead it, the plate turns its own pages while in view.
  useEffect(() => {
    const el = root.current;
    if (!el || still || window.matchMedia("(hover: hover)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const observer = new IntersectionObserver(
      ([e]) => {
        clearInterval(timer);
        if (!e.isIntersecting) return setFrame(0);
        setAwake(true);
        timer = setInterval(() => setFrame((f) => f + 1), 2600);
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => {
      clearInterval(timer);
      observer.disconnect();
    };
  }, [still]);

  const track = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !root.current) return;
    const box = root.current.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width;
    setAwake(true);
    setFrame(Math.min(wide.length - 1, Math.max(0, Math.floor(x * wide.length))));

    const mk = markerRef.current;
    if (!mk) return;
    mk.style.setProperty("--mx", `${e.clientX - box.left - mk.offsetWidth / 2}px`);
    mk.style.setProperty("--my", `${e.clientY - box.top - mk.offsetHeight / 2}px`);
    // The marker stays off the text, which lies over the lower part of the plate.
    const caption = root.current.closest("article")?.querySelector("[data-caption]");
    const limit = caption ? caption.getBoundingClientRect().top - mk.offsetHeight : Infinity;
    setFollowing(e.clientY < limit);
  };

  const leave = () => {
    setFrame(0);
    setFollowing(false);
  };

  const stack = (sources: string[], visibility: string, imageSizes: string) =>
    sources.map((src, i) => {
      const current = frame % sources.length;
      return i === 0 || awake ? (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes={imageSizes}
          quality={85}
          className={`plate-frame object-cover ${hung ? "object-top" : ""} ${visibility}`}
          style={{ opacity: i === 0 || i === current ? 1 : 0, zIndex: i === current ? 1 : 0 }}
        />
      ) : null;
    });

  return (
    <div
      ref={root}
      onPointerMove={track}
      onPointerLeave={leave}
      // The labelled button beside the plate is the accessible control.
      onClick={
        live ? (e) => open(entry.id, e.currentTarget.closest("article")?.querySelector("button")) : undefined
      }
      className={`relative overflow-hidden ${live ? "cursor-pointer" : ""} ${
        live && following ? "[@media(hover:hover)]:cursor-none" : ""
      } ${className}`}
      style={{ background: entry.tone.ground }}
    >
      <m.div
        className={`absolute ${entry.hung ? "plate-hung" : "inset-x-0"} ${hung ? "inset-y-0" : "-inset-y-[6%]"}`}
        style={still || hung ? undefined : { y }}
      >
        <m.div
          className={`absolute inset-0 ${hung ? "origin-top" : ""}`}
          initial={{ scale: 1.09 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 2.2, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Cropped to fill, so on upright screens it is drawn wider than the window. */}
          {stack(
            wide,
            tall.length ? "max-sm:hidden" : "",
            hung ? "(orientation: portrait) 140vw, 110vw" : "(orientation: portrait) 200vw, 110vw",
          )}
          {stack(tall, "sm:hidden", "110vw")}
        </m.div>
      </m.div>

      {live && (
        <span
          ref={markerRef}
          aria-hidden
          data-following={following}
          className="launch-marker pointer-events-none absolute top-0 left-0 z-10 flex items-center gap-2 rounded-full px-5 py-3 text-[0.95rem] font-medium text-ink"
          style={{ background: entry.tone.accent }}
        >
          Explore
          <ArrowUpRight className="size-[1.1em]" strokeWidth={2} />
        </span>
      )}
    </div>
  );
}
