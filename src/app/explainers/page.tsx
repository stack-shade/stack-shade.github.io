import type { Metadata } from "next";
import { AppIcon } from "@/components/app-icon";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { PageColumn } from "@/components/site-shell";
import { ContentBrowser, type BrowseItem } from "@/components/content-browser";
import { EXPLAINER_IDEAS } from "@/lib/explainers";
import { sortedArticles } from "@/lib/articles";

export const metadata: Metadata = {
  title: "Explainers — StackShade",
  description:
    "A growing shelf of short engineering videos, mini-articles, visualizations, animations, decks, and interactive artifacts from StackShade.",
  alternates: { canonical: "https://stack-shade.github.io/explainers" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Explainers — StackShade",
    description:
      "Short engineering explainers, experiments, visuals, artifacts, and video-ready topic ideas.",
    url: "https://stack-shade.github.io/explainers",
    siteName: "StackShade",
    type: "website",
    images: [
      {
        url: "https://stack-shade.github.io/og-image.svg",
        width: 1200,
        height: 630,
        alt: "StackShade Explainers",
      },
    ],
  },
};

const published: BrowseItem[] = sortedArticles().map((article) => ({
  id: "article-" + article.slug,
  title: article.title,
  description: article.description,
  category: article.category,
  tags: article.tags ?? [],
  playlist: article.playlist ?? "StackShade Journal",
  formats: ["article"],
  duration: article.readTime,
  status: "published",
  href: "/blog/" + article.slug,
  date: article.date,
  displayDate: article.displayDate,
  featured: article.featured,
}));

const backlog: BrowseItem[] = EXPLAINER_IDEAS.map((idea) => ({
  id: idea.slug,
  title: idea.title,
  description: idea.description,
  category: idea.category,
  tags: idea.tags,
  playlist: idea.playlist,
  formats: idea.formats,
  duration: idea.duration,
  status: idea.status,
  hook: idea.hook,
  artifact: idea.artifact,
}));

// Ideas first: this shelf is about what is coming next.
const items = [...backlog, ...published];

const PRINCIPLES = [
  {
    icon: "PlayCircle" as const,
    title: "Video-ready",
    body: "Hooks, timings and playlists are part of the content model.",
  },
  {
    icon: "Shapes" as const,
    title: "Visual by default",
    body: "Prefer diagrams, traces, simulators and artifacts over walls of prose.",
  },
  {
    icon: "Layers" as const,
    title: "Scalable taxonomy",
    body: "Tags, formats and playlists keep a large library navigable.",
  },
];

export default function ExplainersPage() {
  return (
    <PageColumn>
      <VStack gap={4} as="header" maxWidth={820}>
        <Text type="label" color="secondary">
          The unstructured shelf · {EXPLAINER_IDEAS.length} ready-to-record ideas
        </Text>
        <Heading level={1} type="display-2" textWrap="balance">
          Explainers, experiments and engineering rabbit holes.
        </Heading>
        <Text type="large" color="secondary" display="block" textWrap="pretty">
          A fast-moving shelf for short videos, deep visual guides, interactive artifacts and presentation-ready topics.
          Everything stays searchable without forcing it into a rigid course.
        </Text>
      </VStack>

      <Grid columns={{ minWidth: 240, max: 3 }} gap={4}>
        {PRINCIPLES.map((item) => (
          <Card key={item.title} padding={5} variant="muted">
            <VStack gap={2}>
              <AppIcon name={item.icon} size="md" />
              <Heading level={3}>{item.title}</Heading>
              <Text type="supporting" color="secondary">
                {item.body}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <VStack gap={4} as="section" aria-labelledby="shelf-heading">
        <VStack gap={1}>
          <Heading level={2} id="shelf-heading">
            Browse the shelf
          </Heading>
          <Text color="secondary">
            Published articles and future video ideas live in one index. Filter by status, topic, playlist or tag.
          </Text>
        </VStack>
        <ContentBrowser
          items={items}
          pageSize={9}
          searchLabel="Search explainers"
          emptyLabel="Try a broader search or reset the topic filter."
        />
      </VStack>

      <Card padding={6}>
        <HStack gap={4} align="center" justify="between" wrap="wrap">
          <VStack gap={1} maxWidth={640}>
            <Text type="label" color="secondary">
              Recommended workflow
            </Text>
            <Heading level={2}>Idea, video, article, artifact</Heading>
            <Text color="secondary">
              Publish the fastest useful explanation first, then deepen the same mental model into durable reading and an
              inspectable artifact.
            </Text>
          </VStack>
          <Button label="Browse the journal" variant="secondary" href="/blog" />
        </HStack>
      </Card>
    </PageColumn>
  );
}
