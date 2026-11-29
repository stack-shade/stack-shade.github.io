"use client";

import { usePathname } from "next/navigation";
import { AppShell } from "@astryxdesign/core/AppShell";
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { NavIcon } from "@astryxdesign/core/NavIcon";
import { Section } from "@astryxdesign/core/Section";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Link } from "@astryxdesign/core/Link";
import { Divider } from "@astryxdesign/core/Divider";
import { Layers, Moon, Sun, Youtube } from "lucide-react";
import { useColorMode } from "@/app/providers";
import { CHANNEL, NAV_LINKS, FOOTER_GROUPS } from "@/lib/site";

function isActive(pathname: string, href: string) {
  if (href.startsWith("http")) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

function SiteFooter() {
  return (
    <Section variant="muted" dividers={["top"]} padding={8}>
      <VStack gap={8} maxWidth={1120} className="mx-auto w-full">
        <Grid columns={{ minWidth: 180, max: 4 }} gap={8}>
          <VStack gap={2}>
            <Heading level={2}>StackShade</Heading>
            <Text color="secondary">{CHANNEL.tagline}</Text>
          </VStack>
          {FOOTER_GROUPS.map((group) => (
            <VStack key={group.title} gap={2} as="nav" aria-label={group.title}>
              <Text type="label" weight="semibold">
                {group.title}
              </Text>
              {group.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  color="secondary"
                  isExternalLink={link.href.startsWith("http")}>
                  {link.label}
                </Link>
              ))}
            </VStack>
          ))}
        </Grid>
        <Divider />
        <Text type="supporting" color="secondary">
          © {new Date().getFullYear()} StackShade. Visual explanations for engineers.
        </Text>
      </VStack>
    </Section>
  );
}

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const { mode, toggle } = useColorMode();

  return (
    <AppShell
      height="auto"
      variant="surface"
      topNav={
        <TopNav
          label="StackShade navigation"
          heading={
            <TopNavHeading
              heading="StackShade"
              headingHref="/"
              logo={<NavIcon icon={<Icon icon={Layers} size="sm" />} />}
            />
          }
          centerContent={
            <>
              {NAV_LINKS.map((link) => (
                <TopNavItem
                  key={link.href}
                  label={link.label}
                  href={link.href}
                  isSelected={isActive(pathname, link.href)}
                />
              ))}
            </>
          }
          endContent={
            <>
              <IconButton
                label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
                tooltip={mode === "dark" ? "Light mode" : "Dark mode"}
                variant="ghost"
                icon={<Icon icon={mode === "dark" ? Sun : Moon} size="sm" />}
                onClick={toggle}
              />
              <Button
                label="YouTube"
                variant="primary"
                icon={<Icon icon={Youtube} size="sm" />}
                href={CHANNEL.youtube}
                target="_blank"
                rel="noopener noreferrer"
              />
            </>
          }
        />
      }>
      <VStack gap={0}>
        {children}
        <SiteFooter />
      </VStack>
    </AppShell>
  );
}

/** Centered page column used by every page body. */
export function PageColumn({
  children,
  width = 1120,
}: {
  children: React.ReactNode;
  width?: number;
}) {
  return (
    <VStack gap={10} maxWidth={width} paddingInline={6} paddingBlock={10} className="mx-auto w-full">
      {children}
    </VStack>
  );
}

