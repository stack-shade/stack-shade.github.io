/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading"
import { Text } from "@astryxdesign/core/Text"
import { Link } from "@astryxdesign/core/Link";
import { PageColumn } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Editorial Policy — StackShade",
  description: "How StackShade researches, writes, reviews, and updates its engineering education content.",
  alternates: { canonical: "https://stack-shade.github.io/editorial-policy" },
  robots: { index: true, follow: true },
};

export default function EditorialPolicyPage() {
  return (
    <PageColumn width={760}>
      <VStack gap={4} as="header">
        <Heading level={1} type="display-2">
          Editorial Policy
        </Heading>
        <Text type="large" color="secondary" display="block">
          StackShade publishes practical engineering education for developers and students. This page explains how we
          approach originality, accuracy, examples, and updates.
        </Text>
      </VStack>

      <article className="ss-prose">
        <Heading level={2}>Original work</Heading>
        <Text as="p" display="block">
          Articles are written for StackShade and are intended to add explanation, examples, diagrams, comparisons, or
          practical debugging guidance rather than simply reproduce material from another website. External
          documentation and standards may be consulted when researching technical topics.
        </Text>

        <Heading level={2}>Technical accuracy</Heading>
        <Text as="p" display="block">
          We try to distinguish conceptual teaching models from implementation details. Examples are simplified when
          that makes a concept easier to learn, and the article text should make important assumptions clear.
          Technical articles may be updated when tools, protocols, or best practices change.
        </Text>

        <Heading level={2}>Interactive learning</Heading>
        <Text as="p" display="block">
          StackShade uses visual explanations and interactive demonstrations where they improve understanding.
          Interactive elements are educational aids; readers should still understand the underlying concept instead of
          relying on an animation alone.
        </Text>

        <Heading level={2}>Corrections</Heading>
        <Text as="p" display="block">
          When a factual or technical error is identified, we aim to correct it in the article and update the relevant
          revision date. Readers can report issues through the <Link href="/contact">Contact page</Link> or the
          project's GitHub repository.
        </Text>

        <Heading level={2}>Author</Heading>
        <Text as="p" display="block">
          StackShade is created and maintained by Shaswat Raj, a software developer and technology educator. See the{" "}
          <Link href="/about">About page</Link> for the creator profile and links to related work.
        </Text>
      </article>

      <HStack>
        <Button label="Explore the engineering blog" variant="secondary" href="/blog" />
      </HStack>
    </PageColumn>
  );
}
