import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading"
import { Text } from "@astryxdesign/core/Text"
import { Link } from "@astryxdesign/core/Link";
import { PageColumn } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Terms of Use — StackShade",
  description: "Terms for using StackShade articles, explainers, visualizations, and educational resources.",
  alternates: { canonical: "https://stack-shade.github.io/terms" },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <PageColumn width={760}>
      <VStack gap={3} as="header">
        <Heading level={1} type="display-2">
          Terms of Use
        </Heading>
        <Text color="secondary">Last updated: September 20, 2026</Text>
      </VStack>

      <article className="ss-prose">
        <Heading level={2}>Educational purpose</Heading>
        <Text as="p" display="block">
          StackShade provides educational articles, explainers, examples, and interactive visualizations. The material
          is provided for learning and general information. It is not a guarantee that a particular implementation will
          be suitable for a production environment. Courses are published separately at{" "}
          <Link href="https://stack-shade.github.io/courses/">stack-shade.github.io/courses</Link> and follow these
          same terms.
        </Text>

        <Heading level={2}>Acceptable use</Heading>
        <Text as="p" display="block">
          You may use the public educational material for personal learning and legitimate study or development work.
          Do not attempt to disrupt the website, abuse interactive services, circumvent security controls, or use the
          site for unlawful activity.
        </Text>

        <Heading level={2}>Third-party links</Heading>
        <Text as="p" display="block">
          StackShade links to services including GitHub, YouTube, Notion, and other external resources. Those services
          operate under their own terms and privacy policies. StackShade does not control third-party websites.
        </Text>

        <Heading level={2}>Intellectual property</Heading>
        <Text as="p" display="block">
          Unless otherwise stated, original StackShade text, graphics, and website code are owned by their respective
          authors or contributors. Third-party trademarks, protocols, libraries, and product names remain the property
          of their owners.
        </Text>

        <Heading level={2}>Changes</Heading>
        <Text as="p" display="block">
          The site and these terms may change as StackShade adds articles, explainers, and features. The current version
          is the version published on this page.
        </Text>

        <Heading level={2}>Questions</Heading>
        <Text as="p" display="block">
          For questions about these terms, use the <Link href="/contact">Contact page</Link>.
        </Text>
      </article>

      <HStack>
        <Button label="Back to StackShade" variant="secondary" href="/" />
      </HStack>
    </PageColumn>
  );
}
