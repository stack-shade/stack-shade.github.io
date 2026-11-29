import { Metadata } from "next";
import { AppIcon } from "@/components/app-icon";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { PageColumn } from "@/components/site-shell";
import { CHANNEL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact — StackShade",
  description: "Get in touch with StackShade. Reach out for collaborations, feedback, or questions about engineering education.",
  alternates: {
    canonical: "https://stack-shade.github.io/contact",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const CHANNELS = [
  {
    title: "GitHub",
    body: "Open an issue or reach out directly on GitHub.",
    href: "https://github.com/sh20raj",
    icon: "Github" as const,
  },
  {
    title: "YouTube",
    body: "Comment on videos or reach out via channel contact.",
    href: CHANNEL.youtube,
    icon: "Youtube" as const,
  },
];

export default function ContactPage() {
  return (
    <PageColumn width={760}>
      <VStack gap={4} as="header">
        <Heading level={1} type="display-2">
          Contact
        </Heading>
        <Text type="large" color="secondary" display="block">
          Have a question, feedback, or collaboration idea? We&apos;d love to hear from you.
        </Text>
      </VStack>

      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        {CHANNELS.map((item) => (
          <ClickableCard key={item.title} label={item.title} href={item.href} target="_blank" padding={6}>
            <VStack gap={2}>
              <AppIcon name={item.icon} size="md" />
              <Heading level={2}>{item.title}</Heading>
              <Text type="supporting" color="secondary">
                {item.body}
              </Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
    </PageColumn>
  );
}
