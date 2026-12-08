"use client";

import { ArrowDown } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

type Mode = "top" | "hidden" | "shown";

/** Sits in the hero, steps aside while reading down, returns when scrolling up. */
export function Header() {
  const [mode, setMode] = useState<Mode>("top");

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setMode("top");
      else if (y > last + 6) setMode("hidden");
      else if (y < last - 6) setMode("shown");
      last = y;
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      onFocus={() => setMode((m) => (m === "hidden" ? "shown" : m))}
      className={`fixed inset-x-0 top-0 z-40 transition-[transform,background-color] duration-500 ease-out-soft ${
        mode === "hidden" ? "-translate-y-full" : ""
      } ${mode === "shown" ? "bg-paper" : ""}`}
    >
      <div
        className={`flex items-center justify-between px-gutter transition-[padding] duration-500 ease-out-soft ${
          mode === "top" ? "py-5 lg:py-7" : "py-3"
        }`}
      >
        <a href="#top" aria-label="Euro Digital Technologies, back to top" className="block">
          <Image
            src="/brand/Euro_Digital_Technologies_Logo.png"
            alt="Euro Digital Technologies L.L.C."
            width={1496}
            height={448}
            sizes="200px"
            loading="eager"
            className="h-auto w-[148px] lg:w-[188px]"
          />
        </a>
        <nav aria-label="Main">
          <a href="#catalogue" className="arrow-link flex min-h-11 items-center gap-2.5 font-medium text-ink">
            Experiences
            <ArrowDown aria-hidden className="arrow arrow-down size-[1.1em]" strokeWidth={1.75} />
          </a>
        </nav>
      </div>
    </header>
  );
}
