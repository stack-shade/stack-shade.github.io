import { AppIcon } from "@/components/app-icon";
import type { Metadata } from "next";
import { Section } from "@astryxdesign/core/Section";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { List, ListItem } from "@astryxdesign/core/List";
import { PageColumn } from "@/components/site-shell";
import { ARTICLES, sortedArticles } from "@/lib/articles";
import { EXPLAINER_IDEAS } from "@/lib/explainers";
import { CHANNEL, PROJECTS } from "@/lib/site";

export const metadata: Metadata = {
  title: "StackShade — Learn Engineering by Understanding the System",
  description:
    "Visual, long-form explanations and interactive labs for networking, web protocols, system design, backend engineering, DevOps and AI.",
  keywords: [
    "StackShade",
    "computer science explained",
    "web protocols",
    "system design",
    "backend engineering",
    "NLP",
    "AI engineering",
    "DevOps",
    "computer networks",
    "technical explainers",
    "software engineering",
  ],
  alternates: {
    canonical: "https://stack-shade.github.io/",
  },
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    title: "StackShade — Learn Engineering by Understanding the System",
    description:
      "Visual explanations and interactive labs for modern software engineering.",
    url: "https://stack-shade.github.io/",
    siteName: "StackShade",
    images: [
      {
        url: "https://stack-shade.github.io/og-image.svg",
        width: 1200,
        height: 630,
        alt: "StackShade — technical learning library",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "StackShade — Learn Engineering by Understanding the System",
    description:
      "Visual explanations and interactive labs for modern software engineering.",
    images: ["https://stack-shade.github.io/og-image.svg"],
  },
};

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <HStack gap={4} align="end" justify="between" wrap="wrap">
      <VStack gap={1} maxWidth={640}>
        <Heading level={2}>{title}</Heading>
        <Text color="secondary">{description}</Text>
      </VStack>
      {action}
    </HStack>
  );
}

/** Playlists ranked by how many published articles they hold. */
function topPlaylists() {
  const counts = new Map<string, number>();
  for (const article of ARTICLES) {
    if (article.playlist) counts.set(article.playlist, (counts.get(article.playlist) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export default function Home() {
  const latest = sortedArticles().slice(0, 6);
  const playlists = topPlaylists();
  const ideas = EXPLAINER_IDEAS.slice(0, 4);

  return (
    <VStack gap={0}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebSite",
                name: "StackShade",
                url: "https://stack-shade.github.io/",
                description:
                  "Visual technical explainers and long-form engineering articles for software engineering and computer science.",
                inLanguage: "en",
              },
              {
                "@type": "Organization",
                name: "StackShade",
                url: "https://stack-shade.github.io/",
                logo: "https://stack-shade.github.io/logo.svg",
                sameAs: [CHANNEL.youtube, CHANNEL.github],
              },
              {
                "@type": "ItemList",
                name: "Latest StackShade articles",
                numberOfItems: latest.length,
                itemListElement: latest.map((article, index) => ({
                  "@type": "ListItem",
                  position: index + 1,
                  name: article.title,
                  url: "https://stack-shade.github.io/blog/" + article.slug,
                })),
              },
            ],
          }),
        }}
      />

      <Section variant="muted" dividers={["bottom"]} padding={0}>
        <VStack gap={6} maxWidth={880} paddingInline={6} paddingBlock={10} hAlign="center" className="mx-auto w-full">
          <Text type="label" color="secondary">
            The StackShade channel
          </Text>
          <Heading level={1} type="display-1" textWrap="balance" justify="center">
            Learn engineering by understanding the system.
          </Heading>
          <Text type="large" color="secondary" display="block" justify="center" textWrap="pretty">
            {CHANNEL.tagline} Visual explanations of networking, system design, backend, DevOps and AI, as videos
            and long-form articles.
          </Text>
          <HStack gap={3} wrap="wrap" justify="center">
            <Button
              label="Start reading"
              variant="primary"
              size="lg"
              icon={<AppIcon name="BookOpen" size="sm" />}
              href="/blog"
            />
            <Button
              label="Watch on YouTube"
              variant="secondary"
              size="lg"
              icon={<AppIcon name="Youtube" size="sm" />}
              href={CHANNEL.youtube}
              target="_blank"
              rel="noopener noreferrer"
            />
          </HStack>
        </VStack>
      </Section>

      <PageColumn>
        <VStack gap={5} as="section" aria-label="Latest articles">
          <SectionHeader
            title="Latest from the journal"
            description="Long-form guides with diagrams, simulators and the edge cases that make concepts stick."
            action={<Button label="All articles" variant="ghost" href="/blog" endContent={<AppIcon name="ArrowRight" size="sm" />} />}
          />
          <Grid columns={{ minWidth: 300, max: 3 }} gap={4}>
            {latest.map((article) => (
              <ClickableCard key={article.slug} label={article.title} href={"/blog/" + article.slug} padding={0}>
                <VStack gap={0}>
                  <AspectRatio ratio={16 / 9} fit="cover">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={article.banner} alt={article.bannerAlt} loading="lazy" />
                  </AspectRatio>
                  <VStack gap={2} padding={5}>
                    <Text type="supporting" color="secondary">
                      {article.category} · {article.readTime}
                    </Text>
                    <Heading level={3} textWrap="pretty" maxLines={3}>
                      {article.title}
                    </Heading>
                    <Text color="secondary" maxLines={2}>
                      {article.description}
                    </Text>
                  </VStack>
                </VStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>

        <VStack gap={4} as="section" aria-label="Playlists">
          <SectionHeader
            title="Browse by playlist"
            description="Every article belongs to a series that mirrors a YouTube playlist."
          />
          <HStack gap={2} wrap="wrap">
            {playlists.map(([name, count]) => (
              <Token
                key={name}
                label={name}
                href={"/blog?playlist=" + encodeURIComponent(name)}
                endContent={
                  <Text type="supporting" color="secondary">
                    {count}
                  </Text>
                }
              />
            ))}
          </HStack>
        </VStack>

        <VStack gap={5} as="section" aria-label="More from StackShade">
          <SectionHeader
            title="More from StackShade"
            description="Courses, interview practice and workshops live in their own repositories."
            action={<Button label="All projects" variant="ghost" href="/projects" endContent={<AppIcon name="ArrowRight" size="sm" />} />}
          />
          <Grid columns={{ minWidth: 240, max: 4 }} gap={4}>
            {PROJECTS.map((project) => (
              <ClickableCard key={project.name} label={project.name} href={project.href} target="_blank" padding={5}>
                <VStack gap={2}>
                  <Text type="supporting" color="secondary">
                    {project.category}
                  </Text>
                  <Heading level={3}>{project.name}</Heading>
                  <Text color="secondary" maxLines={3}>
                    {project.description}
                  </Text>
                </VStack>
              </ClickableCard>
            ))}
          </Grid>
        </VStack>

        <VStack as="section" aria-label="Explainers">
          <Grid columns={{ minWidth: 320, max: 2 }} gap={8}>
            <VStack gap={3}>
              <Heading level={2}>Coming up on the explainer shelf</Heading>
              <Text color="secondary">
                Short videos, animations, decks and interactive artifacts in progress. {EXPLAINER_IDEAS.length} ideas are
                queued; each one starts as a video and grows into an article and a playground.
              </Text>
              <HStack gap={2} wrap="wrap">
                <Button label="Browse explainers" variant="secondary" href="/explainers" />
                <Button
                  label="GitHub"
                  variant="ghost"
                  icon={<AppIcon name="Github" size="sm" />}
                  href={CHANNEL.github}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              </HStack>
            </VStack>
            <List hasDividers>
              {ideas.map((idea) => (
                <ListItem
                  key={idea.slug}
                  label={idea.title}
                  description={
                    <Text type="supporting" color="secondary">
                      {idea.playlist} · {idea.duration}
                    </Text>
                  }
                  href={"/explainers?q=" + encodeURIComponent(idea.title)}
                />
              ))}
            </List>
          </Grid>
        </VStack>
      </PageColumn>
    </VStack>
  );
}
