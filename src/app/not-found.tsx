import { AppIcon } from "@/components/app-icon";
import type { Metadata } from "next";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Button } from "@astryxdesign/core/Button";
import { PageColumn } from "@/components/site-shell";

export const metadata: Metadata = {
  title: "Page not found — StackShade",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <PageColumn width={720}>
      <EmptyState
        headingLevel={1}
        icon={<AppIcon name="Compass" size="lg" />}
        title="This page took a wrong turn"
        description="The link may be old, or the page moved. Courses now live at stack-shade.github.io/courses."
        actions={
          <>
            <Button label="Go home" variant="primary" href="/" />
            <Button label="Read the journal" variant="secondary" href="/blog" />
          </>
        }
      />
    </PageColumn>
  );
}
