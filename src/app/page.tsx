import { Catalogue } from "@/components/Catalogue";
import { ExperienceProvider } from "@/components/ExperienceProvider";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";

export default function Home() {
  return (
    <ExperienceProvider>
      <a
        href="#catalogue"
        className="sr-only z-50 bg-ink px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to the catalogue
      </a>
      <Header />
      <main>
        <Hero />
        <Catalogue />
      </main>
      <Footer />
    </ExperienceProvider>
  );
}
