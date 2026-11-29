import type { Metadata } from "next";
import { AppIcon } from "@/components/app-icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { PageColumn } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Resources — StackShade",
  description: "A curated starting point for StackShade engineering guides, courses, explainers, simulators, and learning paths.",
  alternates: { canonical: "https://stack-shade.github.io/resources" },
  robots: { index: true, follow: true },
};

const COURSES_URL = "https://stack-shade.github.io/courses/";

const MODES = [
  {
    href: "/blog",
    icon: "BookOpen" as const,
    title: "Engineering Blog",
    body: "Deep, durable articles with mental models, examples, and practical architecture notes.",
  },
  {
    href: "/explainers",
    icon: "Layers" as const,
    title: "Explainers",
    body: "A searchable shelf for quick videos, mini-articles, animations, decks, experiments, and topic ideas.",
  },
  {
    href: COURSES_URL,
    icon: "GraduationCap" as const,
    title: "Structured Courses",
    body: "Topic-by-topic learning paths for DSA, networks, operating systems, system design, Next.js, and DevOps.",
  },
  {
    href: "/projects",
    icon: "Wrench" as const,
    title: "Interactive Tools",
    body: "AlgoForge, CyberQuest and other StackShade projects that connect theory to concrete execution.",
  },
];

const GUIDES = [
  ["/blog/what-happens-when-you-type-url", "What Really Happens When You Type a URL?", "Browser, DNS, TLS, HTTP, servers, and rendering."],
  ["/blog/osi-model-explained", "OSI Model Explained", "Networking layers, encapsulation, TCP, and troubleshooting."],
  ["/blog/dns-resolution-explained", "DNS Resolution Explained", "Recursive resolvers, authoritative servers, records, and TTLs."],
  ["/blog/http1-http2-http3", "HTTP/1.1 vs HTTP/2 vs HTTP/3", "How modern web transport evolved."],
  ["/blog/database-indexes-btree", "Database Indexes & B-Trees", "Query planning, composite indexes, and write tradeoffs."],
  ["/blog/redis-caching", "Redis & Caching", "Cache-aside, TTLs, invalidation, and stampedes."],
  ["/blog/cap-theorem-consistency", "CAP & Consistency", "Distributed failures, partitions, and consistency models."],
  ["/blog/kafka-event-driven", "Kafka & Event-Driven Systems", "Topics, partitions, offsets, consumers, and replay."],
];

const MORE_LINKS = [
  { href: "/explainers", label: "Explainers" },
  { href: COURSES_URL, label: "Courses" },
  { href: "/editorial-policy", label: "Editorial policy" },
  { href: "/about", label: "About StackShade" },
  { href: "/privacy", label: "Privacy policy" },
  { href: "/terms", label: "Terms of use" },
  { href: "/contact", label: "Contact" },
];

export default function ResourcesPage() {
  return (
    <PageColumn>
      <VStack gap={4} as="header" maxWidth={820}>
        <Text type="label" color="secondary">
          StackShade Resources
        </Text>
        <Heading level={1} type="display-2" textWrap="balance">
          Learn in the mode that fits the topic.
        </Heading>
        <Text type="large" color="secondary" display="block" textWrap="pretty">
          Courses are structured. The journal is durable. Explainers are intentionally loose: short videos,
          experiments, visualizations, decks, artifacts, and one-off engineering rabbit holes.
        </Text>
      </VStack>

      <Grid columns={{ minWidth: 220, max: 4 }} gap={4}>
        {MODES.map((mode) => (
          <ClickableCard
            key={mode.title}
            label={mode.title}
            href={mode.href}
            target={mode.href.startsWith("http") ? "_blank" : undefined}
            padding={6}>
            <VStack gap={3}>
              <AppIcon name={mode.icon} size="md" />
              <Heading level={2}>{mode.title}</Heading>
              <Text type="supporting" color="secondary">
                {mode.body}
              </Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>

      <VStack gap={5} as="section" aria-labelledby="guides-heading">
        <VStack gap={1}>
          <Text type="label" color="secondary">
            Featured guides
          </Text>
          <Heading level={2} id="guides-heading">
            Build the mental model first
          </Heading>
        </VStack>
        <Grid columns={{ minWidth: 300, max: 2 }} gap={3}>
          {GUIDES.map(([href, title, description]) => (
            <ClickableCard key={href} label={title} href={href} padding={5}>
              <VStack gap={1}>
                <Heading level={3}>{title}</Heading>
                <Text type="supporting" color="secondary">
                  {description}
                </Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </VStack>

      <VStack gap={4}>
        <Divider />
        <HStack gap={4} wrap="wrap" as="nav" aria-label="More resources">
          {MORE_LINKS.map((link) => (
            <Link key={link.href} href={link.href} hasUnderline isExternalLink={link.href.startsWith("http")}>
              {link.label}
            </Link>
          ))}
        </HStack>
      </VStack>
    </PageColumn>
  );
}
