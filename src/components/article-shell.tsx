import React from "react";
import { Breadcrumbs, BreadcrumbItem } from "@astryxdesign/core/Breadcrumbs";
import { Badge } from "@astryxdesign/core/Badge";
import { Token } from "@astryxdesign/core/Token";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { AspectRatio } from "@astryxdesign/core/AspectRatio";
import { HStack, VStack, StackItem } from "@astryxdesign/core/Stack";
import { Article, ARTICLES, articleJsonLd } from "@/lib/articles";
import ExcalidrawSketch from "@/components/excalidraw-sketch";
import { ArticleActions } from "@/components/article-actions";
import { ArticleOutline } from "@/components/article-outline";

interface ArticleShellProps {
  article: Article;
  children: React.ReactNode;
}

function relatedArticles(article: Article) {
  const tags = article.tags ?? [];
  return ARTICLES.filter(
    (item) => item.slug !== article.slug && (item.tags ?? []).some((tag) => tags.includes(tag)),
  ).slice(0, 4);
}

export function ArticleShell({ article, children }: ArticleShellProps) {
  const related = relatedArticles(article);

  return (
    <VStack gap={8} maxWidth={1200} paddingInline={6} paddingBlock={10} className="mx-auto w-full">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd(article)) }}
      />

      <Breadcrumbs label="Article location">
        <BreadcrumbItem href="/">Home</BreadcrumbItem>
        <BreadcrumbItem href="/blog">Journal</BreadcrumbItem>
        <BreadcrumbItem isCurrent>{article.category}</BreadcrumbItem>
      </Breadcrumbs>

      <VStack gap={4} as="header" maxWidth={880}>
        <HStack gap={2} wrap="wrap">
          <Badge label={article.category} variant="blue" />
          {article.playlist && (
            <Token
              label={"Series · " + article.playlist}
              href={"/blog?playlist=" + encodeURIComponent(article.playlist)}
            />
          )}
        </HStack>
        <Heading level={1} type="display-2" textWrap="balance">
          {article.title}
        </Heading>
        <Text type="large" color="secondary" display="block" textWrap="pretty">
          {article.description}
        </Text>
        <Text type="supporting" color="secondary">
          {article.author} · <time dateTime={article.date}>{article.displayDate}</time> · {article.readTime}
        </Text>
        <ArticleActions title={article.title} />
      </VStack>

      <AspectRatio ratio={16 / 7} fit="cover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={article.banner} alt={article.bannerAlt} className="rounded-lg border border-border" />
      </AspectRatio>

      <HStack gap={10} align="start">
        <StackItem size="fill" className="min-w-0">
          <VStack gap={10}>
            <article className="ss-prose max-w-[72ch]">{children}</article>

            <VStack gap={3} className="ss-no-print">
              <Heading level={2}>Sketch the mental model</Heading>
              <ExcalidrawSketch
                title="Sketch the mental model"
                subtitle="Rebuild the system from memory. The canvas is editable and opens fullscreen when you need more room."
                labels={article.sketchLabels ?? [article.category, ...(article.tags ?? []).slice(0, 2), "Apply"]}
                height={360}
              />
            </VStack>
          </VStack>
        </StackItem>

        <StackItem className="ss-no-print hidden w-64 shrink-0 xl:block">
          <VStack gap={6} className="sticky top-24">
            {article.toc && article.toc.length > 0 && (
              <ArticleOutline items={article.toc.map((item) => ({ ...item, level: 2 }))} />
            )}

            {article.tags && article.tags.length > 0 && (
              <VStack gap={2}>
                <Text type="label" weight="semibold">
                  Topics
                </Text>
                <HStack gap={1} wrap="wrap">
                  {article.tags.map((tag) => (
                    <Token key={tag} size="sm" label={tag} href={"/blog?tag=" + encodeURIComponent(tag)} />
                  ))}
                </HStack>
              </VStack>
            )}

            {related.length > 0 && (
              <VStack gap={2}>
                <Divider />
                <Text type="label" weight="semibold">
                  Keep reading
                </Text>
                {related.map((item) => (
                  <Link key={item.slug} href={"/blog/" + item.slug} color="secondary" isStandalone>
                    {item.title}
                  </Link>
                ))}
              </VStack>
            )}
          </VStack>
        </StackItem>
      </HStack>
    </VStack>
  );
}
