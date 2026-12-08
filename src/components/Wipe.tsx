"use client";

import { type Ref, useImperativeHandle, useRef } from "react";

export interface WipeHandle {
  /** Draw the experience's colour over the whole screen. Resolves once it is fully covered. */
  cover: (ground: string, accent: string, ms?: number) => Promise<void>;
  /** Draw it away again. */
  uncover: () => Promise<void>;
  /** Remove it at once. */
  clear: () => void;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Animations can stall in a background tab; never leave the visitor stuck.
const finish = (animations: Animation[], ms: number) =>
  Promise.race([Promise.allSettled(animations.map((a) => a.finished)), wait(ms + 600)]);

/** Full-screen transition: the category colour leads, its ground follows and closes over it. */
export function Wipe({ ref }: { ref: Ref<WipeHandle> }) {
  const root = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => {
    const slide = (el: Element, from: string, to: string, duration: number, delay = 0) =>
      el.animate(
        reduced()
          ? { opacity: from === "0%" ? [1, 0] : [0, 1] }
          : { transform: [`translateY(${from})`, `translateY(${to})`] },
        {
          duration: reduced() ? 200 : duration,
          delay: reduced() ? 0 : delay,
          easing: "cubic-bezier(0.76, 0, 0.24, 1)",
          fill: "both",
        },
      );

    const clear = () => {
      const el = root.current;
      if (!el) return;
      el.style.display = "none";
      for (const child of el.children) child.getAnimations().forEach((a) => a.cancel());
    };

    return {
      clear,

      async cover(ground, accent, ms = 920) {
        const el = root.current;
        if (!el) return;
        clear();
        const [lead, follow] = el.children as unknown as HTMLElement[];
        lead.style.background = accent;
        follow.style.background = ground;
        el.style.display = "block";
        await finish(
          [slide(lead, "100%", "0%", ms * 0.92), slide(follow, "100%", "0%", ms * 0.92, ms * 0.08)],
          ms,
        );
      },

      async uncover() {
        const el = root.current;
        if (!el || el.style.display === "none") return;
        const [lead, follow] = el.children as unknown as HTMLElement[];
        await finish([slide(follow, "0%", "-100%", 720), slide(lead, "0%", "-100%", 720, 60)], 780);
        clear();
      },
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden
      className="viewer pointer-events-none z-[120] overflow-hidden"
      style={{ display: "none" }}
    >
      <div className="absolute inset-0" />
      <div className="absolute inset-0" />
    </div>
  );
}
