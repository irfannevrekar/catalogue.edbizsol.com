"use client";

import Image from "next/image";
import { type RefObject, useEffect, useRef, useState } from "react";
import { catalogue } from "@/data/catalogue";
import type { Cube } from "@/lib/cube";

/** Once the page has loaded and the browser has nothing better to do. */
const idle = () =>
  new Promise<void>((resolve) => {
    const wait = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(() => resolve(), { timeout: 1200 });
      else setTimeout(resolve, 200);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
  });

interface Props {
  area: RefObject<HTMLElement | null>;
  active: number;
  paused: boolean;
  onSelect: (index: number) => void;
}

/** The 3D cube beside the headline. Decorative: the list below it does the same job. */
export function HeroCube({ area, active, paused, onSelect }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const select = useRef(onSelect);
  const [cube, setCube] = useState<Cube | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const el = canvas.current;
    const host = area.current;
    if (!el || !host) return;
    let gone = false;
    let made: Cube | undefined;

    // three.js is sizeable, so it is fetched once the page itself is up.
    idle()
      .then(() => import("@/lib/cube"))
      .then(({ createCube }) =>
        gone
          ? undefined
          : createCube({
              canvas: el,
              area: host,
              images: catalogue.map((e) => e.heroImage),
              still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
              onSelect: (i) => select.current(i),
            }),
      )
      .then((c) => {
        if (!c) return;
        made = c;
        if (gone) c.dispose();
        else setCube(c);
      })
      // No WebGL: a still picture stands in.
      .catch(() => !gone && setFailed(true));

    return () => {
      gone = true;
      made?.dispose();
    };
  }, [area]);

  useEffect(() => cube?.show(active), [cube, active]);
  useEffect(() => cube?.setPaused(paused), [cube, paused]);

  if (failed) {
    return (
      <Image
        src="/hero-cube.webp"
        alt=""
        fill
        sizes="(min-width: 1024px) 58vw, 125vw"
        className="object-contain"
      />
    );
  }
  // Larger than its frame, to give flying blocks room: see OVERSCAN in lib/cube.
  return <canvas ref={canvas} aria-hidden className="absolute -inset-[15%] size-[130%] max-w-none" />;
}
