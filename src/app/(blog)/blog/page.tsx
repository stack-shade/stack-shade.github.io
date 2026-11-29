import { AppIcon } from "@/components/app-icon";
import type { Metadata } from "next";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { PageColumn } from "@/components/site-shell";
import { ContentBrowser, type BrowseItem } from "@/components/content-browser";
import { sortedArticles } from "@/lib/articles";
import { IMPORTED_BLOGS } from "@/lib/imported-blogs";

export const metadata: Metadata = {
  title: "Engineering Blog — StackShade",
  description:
    "A deep technical reading room for software engineers: practical guides on web protocols, AI, networking, systems, databases, DevOps, Linux, and modern development.",
  alternates: { canonical: "https://stack-shade.github.io/blog" },
  openGraph: {
    title: "Engineering Blog — StackShade",
    description:
      "Long-form engineering stories, practical mental models, protocol references, and systems explainers.",
    url: "https://stack-shade.github.io/blog",
    siteName: "StackShade",
    images: [
      {
        url: "https://stack-shade.github.io/og-image.png",
        width: 1200,
        height: 630,
        alt: "StackShade Engineering Blog",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Engineering Blog — StackShade",
    description:
      "Long-form engineering stories, practical mental models, protocol references, and systems explainers.",
    images: ["https://stack-shade.github.io/og-image.png"],
  },
  robots: { index: true, follow: true },
};

/** Imported posts carry their original publish date; prefer it for sorting. */
const importedDates = new Map(
  IMPORTED_BLOGS.map((blog) => {
    const parsed = new Date(blog.sourceDate);
    return [blog.slug, Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString().slice(0, 10)];
  }),
);

// ARTICLES already includes IMPORTED_ARTICLES, so every post appears once.
const articles = sortedArticles();

const blogItems: BrowseItem[] = articles
  .map((article) => ({
    id: article.slug,
    title: article.title,
    description: article.description,
    category: article.category,
    tags: article.tags ?? [],
    playlist: article.playlist ?? "StackShade Journal",
    formats: ["article"],
    duration: article.readTime,
    status: "published" as const,
    href: "/blog/" + article.slug,
    date: importedDates.get(article.slug) ?? article.date,
    displayDate: IMPORTED_BLOGS.find((blog) => blog.slug === article.slug)?.sourceDate ?? article.displayDate,
    featured: article.featured,
  }))
  .sort((a, b) => b.date.localeCompare(a.date));

const categoryCount = new Set(blogItems.map((item) => item.category)).size;
const tagCount = new Set(blogItems.flatMap((item) => item.tags)).size;

export default function BlogIndex() {
  const featured = articles.find((article) => article.featured) ?? articles[0];

  return (
    <PageColumn>
      <VStack gap={4} as="header" maxWidth={820}>
        <Text type="label" color="secondary">
          StackShade Journal · {blogItems.length} stories · {categoryCount} topics · {tagCount} tags
        </Text>
        <Heading level={1} type="display-2" textWrap="balance">
          Engineering ideas, written to be read all the way through.
        </Heading>
        <Text type="large" color="secondary" display="block" textWrap="pretty">
          A reading room for concepts that deserve more than a snippet: protocols, distributed systems, AI, frontend
          mechanics, infrastructure, debugging playbooks, and the small details that make software click.
        </Text>
        <HStack gap={2} wrap="wrap">
          <Button
            label="RSS feed"
            variant="secondary"
            size="sm"
            icon={<AppIcon name="Rss" size="sm" />}
            href="/blog/feed.xml"
          />
          <Button
            label="HTTP Observatory"
            variant="ghost"
            size="sm"
            href="http://observatory.campusloop.space/"
            target="_blank"
            rel="noopener noreferrer"
          />
        </HStack>
      </VStack>

      {featured && (
        <ClickableCard label={"Featured: " + featured.title} href={"/blog/" + featured.slug} padding={0}>
          <Grid columns={{ minWidth: 320, max: 2 }} gap={0} align="center">
            <AspectRatio ratio={16 / 9} fit="cover">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={featured.banner} alt={featured.bannerAlt} />
            </AspectRatio>
            <VStack gap={3} padding={6}>
              <HStack gap={1} wrap="wrap">
                <Token size="sm" color="blue" label="Featured" />
                <Token size="sm" label={featured.category} />
              </HStack>
              <Heading level={2} textWrap="balance">
                {featured.title}
              </Heading>
              <Text color="secondary" maxLines={4}>
                {featured.description}
              </Text>
              <HStack gap={2} align="center">
                <Text type="supporting" color="secondary">
                  {featured.readTime} · <time dateTime={featured.date}>{featured.displayDate}</time>
                </Text>
                <AppIcon name="ArrowRight" size="sm" />
              </HStack>
            </VStack>
          </Grid>
        </ClickableCard>
      )}

      <VStack gap={4} as="section" aria-labelledby="library-heading">
        <VStack gap={1}>
          <Heading level={2} id="library-heading">
            Find the piece of the stack you need
          </Heading>
          <Text color="secondary">
            Search, filter by topic, playlist or tag, and share the exact view: filters live in the address bar.
          </Text>
        </VStack>
        <ContentBrowser
          items={blogItems}
          pageSize={12}
          searchLabel="Search the journal"
          emptyLabel="Try a broader search or clear one of the active filters."
        />
      </VStack>
    </PageColumn>
  );
}
