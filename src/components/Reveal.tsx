"use client";

import { domAnimation, LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";

const ease = [0.16, 1, 0.3, 1] as const;

export function MotionRoot({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}

/** Words rise out of their own baseline, one after another. */
export function Words({ text }: { text: string }) {
  return (
    <m.span
      className="block"
      initial="out"
      whileInView="in"
      viewport={{ once: true, amount: 0.4 }}
      transition={{ staggerChildren: 0.055 }}
    >
      {text.split(" ").map((word, i) => (
        <span key={i}>
          <span className="-mt-[0.1em] -mb-[0.18em] inline-block overflow-hidden pt-[0.1em] pb-[0.18em] align-bottom">
            <m.span
              data-reveal
              className="inline-block origin-bottom-left"
              variants={{ out: { y: "115%" }, in: { y: "0%", transition: { duration: 1, ease } } }}
            >
              {word}
            </m.span>
          </span>{" "}
        </span>
      ))}
    </m.span>
  );
}

/** A quiet lift for supporting content. */
export function Lift({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <m.div
      data-reveal
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.95, ease, delay }}
    >
      {children}
    </m.div>
  );
}
