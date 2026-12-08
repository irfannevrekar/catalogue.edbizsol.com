"use client";

import { ArrowUp } from "lucide-react";
import Image from "next/image";
import { useSyncExternalStore } from "react";
import { contact, services } from "@/data/company";
import { Words } from "./Reveal";

const subscribe = () => () => {};
const year = () => new Date().getFullYear();

function Heading({ children }: { children: string }) {
  return <h2 className="mb-4 text-[1.1em] font-semibold">{children}</h2>;
}

function ContactLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      className="inline-flex min-h-11 items-center font-medium whitespace-nowrap underline decoration-white/30 decoration-1 underline-offset-[0.3em] transition-colors hover:decoration-white"
    >
      {children}
    </a>
  );
}

export function Footer() {
  // Rendered at build time, then corrected to the visitor's year.
  const currentYear = useSyncExternalStore(subscribe, year, year);

  return (
    <footer className="on-dark bg-night text-white">
      <div className="px-gutter pt-28 pb-10 lg:pt-44 lg:pb-12">
        <p className="display max-w-[17ch] text-[clamp(2.3rem,5.4vw,6rem)]">
          <Words text="Building Intelligent Digital Experiences for a World in Transformation." />
        </p>

        <div className="mt-20 grid gap-x-8 gap-y-12 border-t border-white/15 pt-12 sm:grid-cols-2 lg:mt-28 lg:grid-cols-12 lg:pt-14">
          {services.map(({ title, items }) => (
            <section key={title} className="lg:col-span-4">
              <Heading>{title}</Heading>
              <ul className="space-y-2 text-white/75">
                {items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
          <section className="sm:col-span-2 lg:col-span-4">
            <Heading>Contact Us</Heading>
            <address className="grid gap-x-8 gap-y-5 not-italic sm:grid-cols-2 lg:grid-cols-1">
              <p className="text-white/75">
                <span className="text-white">{contact.name}</span>
                {contact.address.map((line) => (
                  <span key={line} className="block">
                    {line}
                  </span>
                ))}
              </p>
              <div className="flex flex-col items-start">
                <ContactLink href={`mailto:${contact.email}`}>{contact.email}</ContactLink>
                {contact.phones.map((phone) => (
                  <ContactLink key={phone} href={`tel:${phone.replaceAll(" ", "")}`}>
                    {phone}
                  </ContactLink>
                ))}
              </div>
            </address>
          </section>
        </div>

        <div className="mt-20 flex flex-col gap-10 lg:mt-28 lg:flex-row lg:items-end lg:justify-between">
          <Image
            src="/brand/Euro_Digital_Technologies_Footer_Logo.png"
            alt="Euro Digital Technologies L.L.C."
            width={2000}
            height={578}
            sizes="280px"
            className="h-auto w-[220px] lg:w-[270px]"
          />
          <div className="flex flex-col-reverse gap-6 sm:flex-row sm:items-center sm:gap-12">
            <p className="text-[0.95rem] text-white/70">© {currentYear} Euro Digital Technologies L.L.C.</p>
            <a href="#top" className="arrow-link flex min-h-11 items-center gap-2.5 self-start font-medium">
              Back to top
              <ArrowUp aria-hidden className="arrow arrow-up size-[1.1em]" strokeWidth={1.75} />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
