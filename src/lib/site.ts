/**
 * Single source of truth for site-wide navigation and the StackShade
 * project ecosystem. Courses live in their own repository
 * (github.com/stack-shade/courses) and are linked, not built, here.
 */

export const CHANNEL = {
  name: "StackShade",
  tagline: "Learn faster, understand deeper, remember longer, and build like real engineers.",
  youtube: "https://www.youtube.com/@StackShade",
  github: "https://github.com/stack-shade",
  site: "https://stack-shade.github.io",
} as const;

export interface NavLink {
  label: string;
  href: string;
}

export const NAV_LINKS: NavLink[] = [
  { label: "Journal", href: "/blog" },
  { label: "Explainers", href: "/explainers" },
  { label: "Projects", href: "/projects" },
  { label: "Resources", href: "/resources" },
  { label: "About", href: "/about" },
];

export interface Project {
  name: string;
  description: string;
  href: string;
  repo: string;
  category: "Learning" | "Practice" | "Workshop" | "Lab project";
}

/** Separate repositories in the stack-shade organization. */
export const PROJECTS: Project[] = [
  {
    name: "StackShade Courses",
    description:
      "Free beginner-to-advanced courses on System Design, LLM apps, Linux and DevOps, databases and DSA, with animated lessons, slide decks, labs and checkpoints.",
    href: "https://stack-shade.github.io/courses/",
    repo: "https://github.com/stack-shade/courses",
    category: "Learning",
  },
  {
    name: "AlgoForge",
    description:
      "Master coding interviews with patterns, roadmaps and original explanations instead of random problem grinding.",
    href: "https://stack-shade.github.io/algoforge/",
    repo: "https://github.com/stack-shade/algoforge",
    category: "Practice",
  },
  {
    name: "CyberQuest",
    description: "A hands-on cybersecurity workshop that goes from fundamentals to intermediate topics.",
    href: "https://cyberquest-workshop.surge.sh/#/",
    repo: "https://github.com/stack-shade/CYBERQUEST-cybersecurity-workshop",
    category: "Workshop",
  },
  {
    name: "Book Recommendation System",
    description: "TF-IDF and cosine similarity recommender built with Streamlit, from an AI/ML lab.",
    href: "https://book-reccomendation-system.streamlit.app",
    repo: "https://github.com/stack-shade/book-reccomendation-system",
    category: "Lab project",
  },
];

export const FOOTER_GROUPS: { title: string; links: NavLink[] }[] = [
  {
    title: "Learn",
    links: [
      { label: "Journal", href: "/blog" },
      { label: "Explainers", href: "/explainers" },
      { label: "All courses", href: "https://stack-shade.github.io/courses/" },
      { label: "System Design course", href: "https://stack-shade.github.io/courses/system-design/" },
      { label: "Build LLM Apps course", href: "https://stack-shade.github.io/courses/llm-apps/" },
      { label: "Linux and DevOps course", href: "https://stack-shade.github.io/courses/linux-devops/" },
      { label: "Databases course", href: "https://stack-shade.github.io/courses/databases/" },
      { label: "DSA course", href: "https://stack-shade.github.io/courses/dsa/" },
      { label: "AlgoForge", href: "https://stack-shade.github.io/algoforge/" },
    ],
  },
  {
    title: "StackShade",
    links: [
      { label: "About", href: "/about" },
      { label: "Projects", href: "/projects" },
      { label: "Resources", href: "/resources" },
      { label: "Contact", href: "/contact" },
    ],
  },
  {
    title: "Policies",
    links: [
      { label: "Editorial policy", href: "/editorial-policy" },
      { label: "Privacy", href: "/privacy" },
      { label: "Terms", href: "/terms" },
      { label: "RSS feed", href: "/blog/feed.xml" },
    ],
  },
];
