"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack } from "@astryxdesign/core/Stack";
import { Check, Link2, Printer, Share2 } from "lucide-react";

export function ArticleActions({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      window.prompt("Copy this article URL:", window.location.href);
    }
  };

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
      } catch {
        // The reader closed the share sheet.
      }
      return;
    }
    await copyLink();
  };

  return (
    <HStack gap={2} wrap="wrap" className="ss-no-print">
      <Button
        size="sm"
        label={copied ? "Copied" : "Copy link"}
        icon={<Icon icon={copied ? Check : Link2} size="sm" />}
        onClick={copyLink}
      />
      <Button size="sm" label="Share" icon={<Icon icon={Share2} size="sm" />} onClick={share} />
      <Button
        size="sm"
        variant="ghost"
        label="Print"
        icon={<Icon icon={Printer} size="sm" />}
        onClick={() => window.print()}
      />
    </HStack>
  );
}
