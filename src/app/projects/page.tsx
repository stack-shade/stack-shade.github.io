import { AppIcon } from "@/components/app-icon";
import type { Metadata } from "next";
import { Card } from "@astryxdesign/core/Card";
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { PageColumn } from "@/components/site-shell";
import { CHANNEL, PROJECTS } from "@/lib/site";

export const metadata: Metadata = {
  title: "Projects — StackShade",
  description:
    "The StackShade ecosystem: structured courses, AlgoForge interview practice, the CyberQuest security workshop and open lab projects, each in its own repository.",
  alternates: { canonical: "https://stack-shade.github.io/projects" },
  robots: { index: true, follow: true },
  openGraph: {
    title: "Projects — StackShade",
    description: "Courses, interview practice, workshops and lab projects from StackShade.",
    url: "https://stack-shade.github.io/projects",
    siteName: "StackShade",
    type: "website",
    images: [
      {
        url: "https://stack-shade.github.io/og-image.svg",
        width: 1200,
        height: 630,
        alt: "StackShade projects",
      },
    ],
  },
};

const CATEGORY_COLOR = {
  Learning: "blue",
  Practice: "green",
  Workshop: "orange",
  "Lab project": "purple",
} as const;

export default function ProjectsPage() {
  return (
    <PageColumn>
      <VStack gap={4} as="header" maxWidth={820}>
        <Text type="label" color="secondary">
          The StackShade ecosystem
        </Text>
        <Heading level={1} type="display-2" textWrap="balance">
          Everything StackShade builds, in one place.
        </Heading>
        <Text type="large" color="secondary" display="block" textWrap="pretty">
          This site is the channel and the journal. Courses, practice tools and workshops ship as separate,
          open-source projects under the stack-shade GitHub organization.
        </Text>
      </VStack>

      <Grid columns={{ minWidth: 300, max: 2 }} gap={4}>
        {PROJECTS.map((project) => (
          <Card key={project.name} padding={6}>
            <VStack gap={3}>
              <HStack gap={1}>
                <Token size="sm" color={CATEGORY_COLOR[project.category]} label={project.category} />
              </HStack>
              <Heading level={2}>{project.name}</Heading>
              <Text color="secondary">{project.description}</Text>
              <HStack gap={2} wrap="wrap">
                <Button
                  label="Open site"
                  variant="primary"
                  size="sm"
                  icon={<AppIcon name="ExternalLink" size="sm" />}
                  href={project.href}
                  target="_blank"
                  rel="noopener noreferrer"
                />
                <Button
                  label="Repository"
                  variant="secondary"
                  size="sm"
                  icon={<AppIcon name="Github" size="sm" />}
                  href={project.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                />
              </HStack>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Card padding={6} variant="muted">
        <HStack gap={4} align="center" justify="between" wrap="wrap">
          <VStack gap={1} maxWidth={640}>
            <Heading level={2}>Build with us</Heading>
            <Text color="secondary">
              Every project is open source. Issues, fixes and new lessons are welcome on GitHub.
            </Text>
          </VStack>
          <Button
            label="stack-shade on GitHub"
            variant="secondary"
            icon={<AppIcon name="Github" size="sm" />}
            href={CHANNEL.github}
            target="_blank"
            rel="noopener noreferrer"
          />
        </HStack>
      </Card>
    </PageColumn>
  );
}
