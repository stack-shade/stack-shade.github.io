import { AppIcon } from "@/components/app-icon";
import { Metadata } from "next";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { PageColumn } from "@/components/site-shell";
import { CHANNEL } from "@/lib/site";

export const metadata: Metadata = {
  title: "About — StackShade",
  description: "Learn more about StackShade, its creator Shaswat Raj, and the mission to make engineering education visual and accessible.",
  alternates: {
    canonical: "https://stack-shade.github.io/about",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const FOCUS_AREAS = [
  "Data Structures & Algorithm patterns",
  "System Design & Architecture",
  "Backend Engineering & Infrastructure",
  "Next.js, AI Engineering, and modern web stacks",
];

export default function AboutPage() {
  return (
    <PageColumn width={760}>
      <VStack gap={4} as="header">
        <Heading level={1} type="display-2">
          About StackShade
        </Heading>
        <Text type="large" display="block" textWrap="pretty">
          StackShade is a visual engineering education platform dedicated to making complex computer science topics
          simple, intuitive, and memorable.
        </Text>
      </VStack>

      <VStack gap={3} as="section">
        <Heading level={2}>Our Mission</Heading>
        <Text color="secondary" display="block">
          We believe that the best way to learn engineering is by seeing it. Too many resources rely on dense text and
          abstract notation. StackShade replaces that with visual execution traces, interactive simulators, and
          structured roadmaps, so you can build real intuition for how systems work.
        </Text>
        <Text color="secondary" display="block">
          Our focus areas include:
        </Text>
        <List listStyle="disc" density="compact">
          {FOCUS_AREAS.map((area) => (
            <ListItem key={area} label={area} />
          ))}
        </List>
        <Text color="secondary" display="block">
          Structured, multi-week learning paths live in{" "}
          <Link href="https://stack-shade.github.io/courses/" isExternalLink>
            StackShade Courses
          </Link>
          ; see every related project on the <Link href="/projects">Projects page</Link>.
        </Text>
      </VStack>

      <VStack gap={3} as="section">
        <Heading level={2}>Meet the Creator</Heading>
        <HStack gap={5} align="start">
          <Avatar src="https://avatars.githubusercontent.com/u/66713844" name="Shaswat Raj" size={96} tooltip={false} />
          <VStack gap={2}>
            <Heading level={3}>Shaswat Raj</Heading>
            <Text type="code" color="secondary">
              Software Engineer & Tech Educator
            </Text>
            <Text color="secondary" display="block">
              Shaswat is a software developer and the creator of StackShade. Driven by the philosophy of{" "}
              <em>&ldquo;learn deeply, build practically, and explain visually,&rdquo;</em> he focuses on demystifying
              complex concepts in computer science, system design, and AI engineering for developers worldwide.
            </Text>
          </VStack>
        </HStack>
      </VStack>

      <VStack gap={3} as="section">
        <Heading level={2}>Connect</Heading>
        <HStack gap={2} wrap="wrap">
          <Button
            label="Portfolio"
            size="sm"
            icon={<AppIcon name="Globe" size="sm" />}
            href="https://sh20raj.github.io/"
            target="_blank"
            rel="noopener noreferrer"
          />
          <Button
            label="GitHub"
            size="sm"
            icon={<AppIcon name="Github" size="sm" />}
            href="https://github.com/sh20raj/"
            target="_blank"
            rel="noopener noreferrer"
          />
          <Button
            label="YouTube"
            size="sm"
            icon={<AppIcon name="Youtube" size="sm" />}
            href={CHANNEL.youtube}
            target="_blank"
            rel="noopener noreferrer"
          />
        </HStack>
      </VStack>
    </PageColumn>
  );
}
