/**
 * The catalogue. Every experience on the site is described here and nowhere else.
 *
 * To add one: append an entry, drop its images in /public/experiences/<id>/,
 * and give it the next `order`.
 *
 * To launch a "coming-soon" entry: set `url` and change `status` to "live".
 */

export type ExperienceStatus = "live" | "coming-soon";

export interface Experience {
  id: string;
  /** Display order, 1-based. Also drives the category number. */
  order: number;
  title: string;
  description: string;
  /** Destination opened in the full-screen viewer. Null until it is available. */
  url: string | null;
  status: ExperienceStatus;
  /** Full-screen image for the category. Keep the subject in the upper half: the text sits over the lower. */
  thumbnail: string;
  /** Further images, shown as the pointer travels across the lead image. */
  frames: string[];
  /** Upright images, shown on phones instead when the lead image does not crop well. */
  tall?: string[];
  /** The images contain words: they are shown full width from the top and fade out completely above the text. */
  wordy?: boolean;
  /** The image is held by its top edge, which is never trimmed. Keep words out of its lower half, behind the text. */
  hung?: boolean;
  /** Square image for one side of the hero cube. */
  heroImage: string;
  tone: {
    /** Fills the screen while the experience opens and closes. */
    ground: string;
    /** Text on that ground. */
    ink: string;
    /** The category's own colour: launch marker, loading line. */
    accent: string;
  };
}

export const experiences: Experience[] = [
  {
    id: "luxury-brand-websites",
    order: 1,
    title: "Luxury Brand Websites",
    description:
      "Premium website design and development agency specializing in luxury real estate, horology, yachts, and private aviation. Delivering elegant digital experiences powered by AI agents and 24/7 support.",
    url: "https://sample.edbizsol.com/",
    status: "live",
    thumbnail: "/experiences/luxury-brand-websites/wide-1.webp",
    frames: ["/experiences/luxury-brand-websites/wide-2.webp"],
    heroImage: "/experiences/luxury-brand-websites/cube.webp",
    tone: { ground: "#0c0b0a", ink: "#f4efe6", accent: "#d9a860" },
  },
  {
    id: "ai-industry-research",
    order: 2,
    title: "AI Industry Research",
    description:
      "An interactive industry research platform exploring how artificial intelligence is transforming the creative economy. Features comprehensive data visualizations, AI adoption statistics, leading AI tools and models, creative workflows, earnings insights, and emerging AI-powered career opportunities.",
    url: "https://creative-intelligence-report-arya-2340s-projects.vercel.app/",
    status: "live",
    thumbnail: "/experiences/ai-industry-research/ai-models.webp",
    frames: [],
    tall: ["/experiences/ai-industry-research/ai-models-mobile.webp"],
    wordy: true,
    heroImage: "/experiences/ai-industry-research/models-cube.webp",
    tone: { ground: "#03170f", ink: "#f3f6ee", accent: "#a5d95c" },
  },
  {
    id: "visual-software-development",
    order: 3,
    title: "Visual Software Development",
    description:
      "An innovative visual development platform that unifies design and code. Create, manage, version, and publish reusable code components directly from a collaborative canvas, with AI-powered workflows and seamless integration into existing codebases.",
    url: "https://my-site-rebuild.vercel.app/",
    status: "live",
    thumbnail: "/experiences/visual-software-development/app-editor.webp",
    frames: ["/experiences/visual-software-development/app-editor-code.webp"],
    tall: ["/experiences/visual-software-development/app-editor-mobile.webp"],
    hung: true,
    heroImage: "/experiences/visual-software-development/cube.webp",
    tone: { ground: "#e3eff6", ink: "#23282c", accent: "#00aeef" },
  },
  {
    id: "interior-architecture-investment",
    order: 4,
    title: "Interior and Architecture Investment",
    description:
      "A premium real estate investment brand focused on supporting architects, visionary builders, and property developers. Features an immersive 3D web experience with cinematic storytelling, interactive environments, and a luxury architectural identity.",
    url: "https://eurodigital-interiors.vercel.app/",
    status: "live",
    thumbnail: "/experiences/interior-architecture-investment/1.webp",
    frames: [
      "/experiences/interior-architecture-investment/2.webp",
      "/experiences/interior-architecture-investment/3.webp",
      "/experiences/interior-architecture-investment/4.webp",
    ],
    heroImage: "/experiences/interior-architecture-investment/cube.webp",
    tone: { ground: "#16181a", ink: "#f3efe9", accent: "#cdb698" },
  },
];

export const catalogue = [...experiences].sort((a, b) => a.order - b.order);

export type CatalogueEntry = Experience;

export const isLive = <T extends Experience>(e: T): e is T & { url: string } =>
  e.status === "live" && e.url !== null;

export const experienceNumber = (e: Experience) => String(e.order).padStart(2, "0");
