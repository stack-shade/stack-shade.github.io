/* eslint-disable react/no-unescaped-entities */
import { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading"
import { Text } from "@astryxdesign/core/Text"
import { Link } from "@astryxdesign/core/Link";
import { PageColumn } from "@/components/site-shell";
import { List, ListItem } from "@astryxdesign/core/List";

export const metadata: Metadata = {
  title: "Privacy Policy — StackShade",
  description: "Privacy policy for StackShade. Learn how we collect, use, and protect your data.",
  alternates: {
    canonical: "https://stack-shade.github.io/privacy",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function PrivacyPage() {
  return (
    <PageColumn width={760}>
      <VStack gap={3} as="header">
        <Heading level={1} type="display-2">
          Privacy Policy
        </Heading>
        <Text color="secondary">Last updated: September 20, 2026</Text>
      </VStack>

      <article className="ss-prose">
        <Heading level={2}>Overview</Heading>
        <Text as="p" display="block">
          StackShade ("we", "our", or "us") is committed to protecting your privacy. This Privacy Policy explains how we
          collect, use, and safeguard information when you visit{" "}
          <Link href="https://stack-shade.github.io">https://stack-shade.github.io</Link>.
        </Text>

        <Heading level={2}>Information We Collect</Heading>
        <Text as="p" display="block">
          We may collect non-personally identifiable information such as browser type, operating system, referring
          URLs, pages visited, approximate device information, and analytics events. This helps us understand how the
          site is used and improve the content and experience.
        </Text>
        <Text as="p" display="block">
          We do not intentionally collect personally identifiable information unless you voluntarily provide it through
          a form, email, or another feature.
        </Text>

        <Heading level={2}>Cookies, Analytics, and Advertising</Heading>
        <Text as="p" display="block">
          StackShade uses cookies and similar technologies for analytics, site operation, and advertising. Google
          Analytics may process usage information to help us understand traffic and improve the site.
        </Text>
        <Text as="p" display="block">
          Google AdSense and its advertising partners may use cookies and similar technologies to serve or measure
          advertisements, including ads based on a visitor's prior visits to this or other websites. Depending on a
          user's location and applicable consent requirements, personalized advertising may require consent before it
          is shown.
        </Text>
        <List listStyle="disc">
          <ListItem label={<>
            <Text weight="semibold">Google Analytics:</Text> site analytics and measurement.
          </>} />
          <ListItem label={<>
            <Text weight="semibold">Google AdSense:</Text> advertising, measurement, and related ad services.
          </>} />
          <ListItem label={<>
            <Text weight="semibold">Essential technologies:</Text> required for core functionality.
          </>} />
        </List>
        <Text as="p" display="block">
          You can manage browser cookie controls through your browser settings. For Google advertising personalization
          preferences, visit{" "}
          <Link href="https://adssettings.google.com/" isExternalLink>
            Google Ads Settings
          </Link>
          .
        </Text>

        <Heading level={2}>Third-Party Services</Heading>
        <Text as="p" display="block">
          The site may link to or use services including Google Analytics, Google AdSense, YouTube, GitHub, and Notion.
          These services operate under their own policies and may process information according to their respective
          terms and privacy notices.
        </Text>
        <List listStyle="disc">
          <ListItem label={<>
            <Text weight="semibold">Google Analytics:</Text> <Link href="https://analytics.google.com">analytics.google.com</Link>
          </>} />
          <ListItem label={<>
            <Text weight="semibold">Google AdSense:</Text> <Link href="https://www.google.com/adsense">google.com/adsense</Link>
          </>} />
          <ListItem label={<>
            <Text weight="semibold">YouTube:</Text> embedded content and external links may be subject to Google's privacy policy.
          </>} />
          <ListItem label={<>
            <Text weight="semibold">Notion:</Text> external StackShade HQ links are subject to Notion's privacy policy.
          </>} />
        </List>

        <Heading level={2}>Data Security</Heading>
        <Text as="p" display="block">
          We use reasonable measures to protect information processed through the site. No method of Internet
          transmission or storage can be guaranteed to be completely secure.
        </Text>

        <Heading level={2}>Children's Privacy</Heading>
        <Text as="p" display="block">
          StackShade is educational in nature but is not directed specifically to children. We do not knowingly collect
          personal information from children under 13.
        </Text>

        <Heading level={2}>Changes to This Policy</Heading>
        <Text as="p" display="block">
          We may update this Privacy Policy as the website, services, or applicable requirements change. The current
          version is always published on this page.
        </Text>

        <Heading level={2}>Contact Us</Heading>
        <Text as="p" display="block">
          For privacy questions, visit our <Link href="/contact">Contact page</Link> or reach out through the{" "}
          <Link href="https://github.com/sh20raj" isExternalLink>
            GitHub profile
          </Link>
          .
        </Text>
      </article>

      <HStack>
        <Button label="Back to Home" variant="secondary" href="/" />
      </HStack>
    </PageColumn>
  );
}
