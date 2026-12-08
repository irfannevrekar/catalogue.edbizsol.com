"use client";

import { ArrowLeft, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Experience } from "@/data/catalogue";

type Load = "loading" | "ready" | "failed";

/** Heavy sites keep loading long after they are usable; show them regardless. */
const SHOW_ANYWAY_MS = 7000;

interface Props {
  entry: Experience & { url: string };
  /** False while the opening wipe still covers the screen; loading starts regardless. */
  shown: boolean;
  onClose: () => void;
}

/** The selected experience, filling the window inside this page. */
export function Viewer({ entry, shown, onClose }: Props) {
  const [load, setLoad] = useState<Load>("loading");
  const [attempt, setAttempt] = useState(0);
  const back = useRef<HTMLButtonElement>(null);
  const { ground, ink, accent } = entry.tone;

  useEffect(() => {
    const control = new AbortController();
    const timer = setTimeout(() => setLoad((l) => (l === "loading" ? "ready" : l)), SHOW_ANYWAY_MS);

    if (navigator.onLine) {
      fetch(`/api/embed-check/${entry.id}`, { signal: control.signal })
        .then((r) => r.json())
        .then((r: { ok: boolean | null }) => {
          if (r.ok === false) setLoad("failed");
        })
        // No answer is not a refusal; the iframe gets its chance.
        .catch(() => {});
    } else {
      queueMicrotask(() => setLoad("failed"));
    }
    return () => {
      control.abort();
      clearTimeout(timer);
    };
  }, [entry.id, attempt]);

  useEffect(() => {
    if (shown) back.current?.focus({ preventScroll: true });
  }, [shown]);

  const retry = useCallback(() => {
    setLoad("loading");
    setAttempt((a) => a + 1);
    back.current?.focus({ preventScroll: true });
  }, []);

  // Once the visitor clicks into the site, key presses go to it. Reaching for
  // the controls brings the keyboard, and with it Escape, back to this page.
  const reclaim = () => back.current?.focus({ preventScroll: true });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={entry.title}
      className="viewer on-dark z-[110] overflow-hidden"
      style={{ background: ground, visibility: shown ? "visible" : "hidden" }}
    >
      <div
        onPointerEnter={reclaim}
        className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-[max(1rem,env(safe-area-inset-left))] z-10 flex rounded-full bg-ink text-white shadow-[0_0_0_1px_rgb(255_255_255/0.22),0_10px_30px_rgb(0_0_0/0.3)] lg:bottom-6 lg:left-6"
      >
        <button
          ref={back}
          type="button"
          onClick={onClose}
          className="arrow-link flex min-h-12 rounded-l-full items-center gap-2.5 pr-4 pl-5 text-[0.95rem] font-medium transition-colors hover:bg-white hover:text-ink focus-visible:outline-offset-2"
        >
          <ArrowLeft aria-hidden className="arrow arrow-left size-[1.15em]" strokeWidth={1.75} />
          Back to Catalogue
        </button>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close experience"
          className="grid min-h-12 w-12 rounded-r-full place-items-center border-l border-white/20 transition-colors hover:bg-white hover:text-ink focus-visible:outline-offset-2"
        >
          <X aria-hidden className="size-[1.15em]" strokeWidth={1.75} />
        </button>
      </div>

      {load !== "failed" && (
        <iframe
          key={attempt}
          src={entry.url}
          title={entry.title}
          onLoad={() => setLoad((l) => (l === "loading" ? "ready" : l))}
          allow="fullscreen; autoplay; clipboard-write; encrypted-media; picture-in-picture; accelerometer; gyroscope; xr-spatial-tracking"
          allowFullScreen
          // Everything a site needs except the right to navigate this page away.
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals allow-downloads allow-pointer-lock allow-presentation allow-orientation-lock"
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute inset-0 size-full border-0 transition-opacity duration-700 ease-out-soft"
          style={{
            opacity: load === "ready" ? 1 : 0,
            background: load === "ready" ? "#fff" : "transparent",
            colorScheme: "light",
          }}
        />
      )}

      <div role="status" className="sr-only">
        {load === "loading" ? `Opening ${entry.title}` : load === "ready" ? `${entry.title} is open` : ""}
      </div>

      {load === "loading" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-gutter text-center"
          style={{ color: ink }}
        >
          <p className="display text-[clamp(2rem,4.4vw,4.4rem)]">{entry.title}</p>
          <span className="relative mt-8 block h-0.5 w-40 overflow-hidden">
            <span className="absolute inset-0 opacity-20" style={{ background: ink }} />
            <span
              className="viewer-progress absolute inset-y-0 left-0 w-[30%]"
              style={{ background: accent }}
            />
          </span>
        </div>
      )}

      {load === "failed" && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-start justify-center px-gutter"
          style={{ color: ink }}
        >
          <p className="display max-w-[16ch] text-[clamp(2.2rem,5vw,5rem)]">
            This experience can’t open right now.
          </p>
          <p className="mt-6 max-w-[48ch] opacity-80">
            It may be offline for a moment, or your connection may have dropped. Your place in the catalogue
            is saved.
          </p>
          <button
            type="button"
            onClick={retry}
            className="mt-9 inline-flex min-h-14 items-center rounded-full border border-current px-8 font-medium"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
