"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { catalogue, isLive } from "@/data/catalogue";
import { MotionRoot } from "./Reveal";
import { Wipe, type WipeHandle } from "./Wipe";
import { Viewer } from "./Viewer";

type Phase = "idle" | "opening" | "open" | "closing";

interface ExperienceContext {
  /** Open an experience in place. `trigger` regains focus when it closes. */
  open: (id: string, trigger?: HTMLElement | null) => void;
}

const Context = createContext<ExperienceContext | null>(null);

export function useExperience() {
  const value = useContext(Context);
  if (!value) throw new Error("useExperience must be used inside ExperienceProvider");
  return value;
}

export function ExperienceProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [activeId, setActiveId] = useState<string | null>(null);
  const wipe = useRef<WipeHandle>(null);
  // Mirrors `phase` so that rapid clicks and key presses see the current value.
  const phaseRef = useRef<Phase>("idle");
  const trigger = useRef<HTMLElement | null>(null);
  const scrollY = useRef(0);
  const inHistory = useRef(false);

  const setPhase = useCallback((p: Phase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const entry = activeId ? (catalogue.find((e) => e.id === activeId) ?? null) : null;

  const open = useCallback(
    async (id: string, from?: HTMLElement | null) => {
      const target = catalogue.find((e) => e.id === id);
      if (!target || !isLive(target) || phaseRef.current !== "idle") return;

      trigger.current = from ?? (document.activeElement as HTMLElement | null);
      scrollY.current = window.scrollY;
      setActiveId(id);
      setPhase("opening");

      // Same address, one extra entry: the browser's Back button closes the viewer.
      window.history.pushState({ ...window.history.state, edtViewer: true }, "");
      inHistory.current = true;

      await wipe.current?.cover(target.tone.ground, target.tone.accent);
      setPhase("open");
      // The viewer is now painted in the same colour underneath.
      requestAnimationFrame(() => requestAnimationFrame(() => wipe.current?.clear()));
    },
    [setPhase],
  );

  const close = useCallback(async () => {
    if (phaseRef.current !== "open") return;
    const target = catalogue.find((e) => e.id === activeId);
    setPhase("closing");
    if (target) await wipe.current?.cover(target.tone.ground, target.tone.accent, 760);

    // Unmounts the iframe, which ends its scripts, media and connections.
    setActiveId(null);
    window.scrollTo({ top: scrollY.current, behavior: "instant" });
    if (inHistory.current) {
      inHistory.current = false;
      window.history.back();
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    setPhase("idle");
    await wipe.current?.uncover();
  }, [activeId, setPhase]);

  // Once the page is interactive again, return focus to what opened the viewer.
  useEffect(() => {
    if (phase === "idle" && trigger.current) {
      trigger.current.focus({ preventScroll: true });
      trigger.current = null;
    }
  }, [phase]);

  // Hold the page still underneath.
  useEffect(() => {
    if (phase === "idle") return;
    const root = document.documentElement;
    const gap = window.innerWidth - root.clientWidth;
    root.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    return () => {
      root.style.overflow = "";
      document.body.style.paddingRight = "";
    };
  }, [phase]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onPop = () => {
      if (phaseRef.current === "idle") return;
      inHistory.current = false;
      close();
    };
    // An embedded site may ask to be closed, e.g. when Escape is pressed inside it.
    const onMessage = (e: MessageEvent) => {
      const current = catalogue.find((c) => c.id === activeId);
      if (!current || !isLive(current)) return;
      if (e.origin === new URL(current.url).origin && e.data === "edt:close") close();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPop);
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("message", onMessage);
    };
  }, [activeId, close]);

  const value = useMemo(() => ({ open }), [open]);

  return (
    <Context.Provider value={value}>
      <MotionRoot>
        <div inert={phase !== "idle"}>{children}</div>
        {entry && isLive(entry) && (
          <Viewer key={entry.id} entry={entry} shown={phase !== "opening"} onClose={close} />
        )}
        <Wipe ref={wipe} />
      </MotionRoot>
    </Context.Provider>
  );
}
