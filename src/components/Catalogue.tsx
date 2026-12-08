import { catalogue } from "@/data/catalogue";
import { Exhibit } from "./Exhibit";
import { Lift, Words } from "./Reveal";

export function Catalogue() {
  return (
    <section id="catalogue" aria-labelledby="catalogue-title">
      <div className="grid gap-6 px-gutter pt-28 pb-16 lg:grid-cols-12 lg:items-end lg:pt-48 lg:pb-24">
        <h2 id="catalogue-title" className="display text-[clamp(2.6rem,6vw,6.6rem)] lg:col-span-8">
          <Words text="Step inside the work." />
        </h2>
        <Lift className="lg:col-span-4 lg:pb-3" delay={0.15}>
          <p className="max-w-[38ch] text-soft">
            Each experience opens right here, full screen. Close it and you are back exactly where you left
            off.
          </p>
        </Lift>
      </div>
      {catalogue.map((entry) => (
        <Exhibit key={entry.id} entry={entry} />
      ))}
    </section>
  );
}
