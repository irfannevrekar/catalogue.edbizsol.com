"use client";

import { ArrowUpRight } from "lucide-react";
import { type CatalogueEntry, experienceNumber, isLive } from "@/data/catalogue";
import { useExperience } from "./ExperienceProvider";
import { Plate } from "./Plate";
import { Lift, Words } from "./Reveal";
import { Tally } from "./Tally";

function Number({ entry }: { entry: CatalogueEntry }) {
  return (
    <div className="flex items-center gap-4">
      <Tally count={entry.order} />
      <span className="text-[1.05rem] font-medium tabular-nums">{experienceNumber(entry)}</span>
    </div>
  );
}

function Launch({ entry }: { entry: CatalogueEntry }) {
  const { open } = useExperience();

  if (!isLive(entry)) {
    return (
      <p className="inline-flex min-h-14 items-center rounded-full border border-current px-8 font-medium">
        Coming Soon
      </p>
    );
  }
  return (
    <button
      type="button"
      onClick={(e) => open(entry.id, e.currentTarget)}
      aria-label={`Explore Experience: ${entry.title}`}
      className="stroke-button inline-flex min-h-14 items-center gap-3 rounded-full bg-white px-8 font-medium text-ink"
      style={{ "--sweep": entry.tone.accent } as React.CSSProperties}
    >
      Explore Experience
      <ArrowUpRight aria-hidden className="arrow arrow-out size-[1.2em]" strokeWidth={1.75} />
    </button>
  );
}

/** The image fills the window and darkens downwards; the text sits over it. */
export function Exhibit({ entry }: { entry: CatalogueEntry }) {
  return (
    <article
      id={entry.id}
      className="on-dark relative isolate overflow-clip bg-night pb-24 text-white last:pb-0 lg:pb-20"
    >
      <Plate
        entry={entry}
        className={`!absolute inset-x-0 top-0 ${
          entry.wordy ? "h-[max(78svh,140vw)] sm:h-[66vw]" : "h-[78svh] lg:h-[max(112svh,54rem)]"
        }`}
      />
      {!entry.wordy && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 z-[6] h-[78svh] lg:h-[max(112svh,54rem)]"
          style={{
            // The same fade for all; a pale image needs it a little deeper for the text to read.
            background: entry.hung
              ? "linear-gradient(to bottom, rgb(22 24 26 / 0) 34%, rgb(22 24 26 / 0.05) 41%, rgb(22 24 26 / 0.17) 47%, rgb(22 24 26 / 0.44) 55%, rgb(22 24 26 / 0.72) 63%, rgb(22 24 26 / 0.9) 78%, rgb(22 24 26) 100%)"
              : "linear-gradient(to bottom, rgb(22 24 26 / 0) 38%, rgb(22 24 26 / 0.64) 68%, rgb(22 24 26 / 0.9) 88%, rgb(22 24 26) 100%)",
          }}
        />
      )}
      <div
        className={`pointer-events-none relative z-10 flex flex-col ${
          entry.wordy
            ? "pt-[max(54svh,112vw)] sm:pt-[45vw] lg:pt-[clamp(45vw,108svh-19rem,52vw)]"
            : "pt-[54svh] lg:min-h-[max(108svh,52rem)] lg:justify-end lg:pt-0"
        }`}
      >
        <div data-caption className="relative grid gap-7 px-gutter lg:grid-cols-12 lg:gap-x-8">
          {/* Tied to the text, so whatever the window's shape nothing in the image shows through behind it. */}
          {entry.wordy && <div aria-hidden className="caption-ground" />}
          <div className="lg:col-span-8">
            <Number entry={entry} />
            <h3 className="display mt-5 max-w-[12ch] text-[clamp(2.6rem,6.6vw,7.6rem)] lg:mt-7">
              <Words text={entry.title} />
            </h3>
          </div>
          <Lift className="flex flex-col items-start gap-8 lg:col-span-4 lg:self-end lg:pb-3" delay={0.1}>
            <p className="max-w-[46ch] text-white/85">{entry.description}</p>
            <div className="pointer-events-auto">
              <Launch entry={entry} />
            </div>
          </Lift>
        </div>
      </div>
    </article>
  );
}
