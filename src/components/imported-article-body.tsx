import { Fragment, type ReactNode } from "react";
import { IMPORTED_BLOGS, sectionId, type ImportedBlog, type ImportedBlock } from "@/lib/imported-blogs";
import { ARTICLES, articleUrl } from "@/lib/articles";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link as AstryxLink } from "@astryxdesign/core/Link";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { Token } from "@astryxdesign/core/Token";
import { List, ListItem } from "@astryxdesign/core/List";

function inline(text: string): ReactNode[] {
  const parts = text.split(/(\[\[.+?\]\](?!\])|\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("[[") && part.endsWith("]]")) {
      return <Code key={i}>{part.slice(2, -2)}</Code>;
    }
    if (part.startsWith("**") && part.endsWith("**")) {
      return <Text key={i} weight="semibold">{inline(part.slice(2, -2))}</Text>;
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

/** Strip inline markup for structured data. */
function plain(text: string) {
  return text.replace(/\[\[|\]\]|\*\*/g, "");
}

function titleFor(slug: string) {
  return (
    IMPORTED_BLOGS.find((blog) => blog.slug === slug)?.title ??
    ARTICLES.find((article) => article.slug === slug)?.title ??
    slug.replace(/-/g, " ")
  );
}

function Block({ block }: { block: ImportedBlock }) {
  if (block.type === "p") {
    return <Text as="p" display="block">{inline(block.text ?? "")}</Text>;
  }
  if (block.type === "bullets") {
    return <List listStyle="disc">{(block.items ?? []).map((item) => <ListItem key={item} label={<>{inline(item)}</>} />)}</List>;
  }
  if (block.type === "steps") {
    return <List listStyle="decimal">{(block.items ?? []).map((item) => <ListItem key={item} label={<>{inline(item)}</>} />)}</List>;
  }
  if (block.type === "code") {
    return <CodeBlock code={block.code ?? ""} language={block.language} title={block.title} width="100%" />;
  }
  if (block.type === "flow") {
    return (
      <Card padding={4}>
        <HStack gap={2} wrap="wrap" vAlign="center">
          {(block.nodes ?? []).map((node, index) => (
            <HStack key={node + index} gap={2} vAlign="center">
              <Token label={node} />
              {index < (block.nodes?.length ?? 0) - 1 && <Text color="secondary" aria-hidden="true">→</Text>}
            </HStack>
          ))}
        </HStack>
      </Card>
    );
  }
  const status = block.tone === "warning" ? "warning" : block.tone === "tip" ? "success" : "info";
  return <Banner status={status} title={block.title ?? ""} description={inline(block.text ?? "")} />;
}

export default function ImportedArticleBody({ blog }: { blog: ImportedBlog }) {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: blog.faqs.map((faq) => ({
      "@type": "Question",
      name: faq[0],
      acceptedAnswer: { "@type": "Answer", text: plain(faq[1]) },
    })),
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "StackShade Blog", item: "https://stack-shade.github.io/blog" },
      { "@type": "ListItem", position: 2, name: blog.title, item: articleUrl(blog.slug) },
    ],
  };
  const citationJsonLd = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: blog.title,
    description: blog.description,
    mainEntityOfPage: articleUrl(blog.slug),
    isBasedOn: { "@type": "CreativeWork", url: blog.sourceUrl, name: blog.sourceTitle },
    citation: blog.sources.map((source) => source[1]),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(citationJsonLd) }} />

      <Text type="large" as="p" display="block">{inline(blog.intro)}</Text>

      <Banner status="info" title="The answer" description={inline(blog.answer)} />

      <Card padding={5}>
        <VStack gap={2}>
          <Text type="label" weight="semibold" color="secondary">SOURCE & ATTRIBUTION</Text>
          <Text as="p" display="block" color="secondary">
            This is an original StackShade rewrite and expansion based on <AstryxLink href={blog.sourceUrl} isExternalLink>{blog.sourceTitle}</AstryxLink> by Imad Saddik, originally published {blog.sourceDate}. The original article and repository materials are credited here for provenance; the StackShade copy and hero illustration are newly written/designed.
          </Text>
        </VStack>
      </Card>

      {blog.sections.map((section) => (
        <VStack key={section.heading} as="section" gap={5}>
          <Heading level={2} id={sectionId(section.heading)}>{section.heading}</Heading>
          <VStack gap={5}>{section.blocks.map((block, i) => <Block key={section.heading + i} block={block} />)}</VStack>
        </VStack>
      ))}

      <VStack as="section" gap={5}>
        <Heading level={2} id="faq">Frequently asked questions</Heading>
        <VStack gap={3}>
          {blog.faqs.map((faq) => (
            <Card key={faq[0]} padding={3}>
              <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{faq[0]}</Text>}>
                <Text as="p" display="block" color="secondary">{inline(faq[1])}</Text>
              </Collapsible>
            </Card>
          ))}
        </VStack>
      </VStack>

      <VStack as="section" gap={5}>
        <Heading level={2}>Keep building the mental model</Heading>
        <Grid columns={{ minWidth: 240 }} gap={3}>
          {blog.related.map((slug) => (
            <ClickableCard key={slug} href={"/blog/" + slug} label={titleFor(slug)}>
              <VStack gap={2}>
                <Text type="label" weight="semibold" color="secondary">Related guide</Text>
                <Text weight="semibold">{titleFor(slug)}</Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </VStack>

      <VStack as="section" gap={5}>
        <Heading level={2}>Sources & further reading</Heading>
        <VStack gap={2}>
          {blog.sources.map((source) => (
            <AstryxLink key={source[1]} href={source[1]} isExternalLink display="block">
              {source[0]}
            </AstryxLink>
          ))}
        </VStack>
      </VStack>
    </>
  );
}
