"use client";
import { useState } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";

const PIPELINE = [
  ["STATE", "ticket / email / trace / event"],
  ["QUESTION", "Choice / Score / Noul"],
  ["JEV", "typed probabilistic answer"],
  ["POLICY", "rules + thresholds"],
  ["ACTION", "route / verify / execute"],
] as const;

export function JevArchitecture() {
  return (
    <Card padding={5} className="not-prose my-8">
      <VStack gap={4}>
        <Text type="label" weight="semibold" color="secondary">Decision pipeline</Text>
        <HStack gap={2} wrap="wrap" vAlign="center">
          {PIPELINE.map(([title, body], i) => (
            <HStack key={title} gap={2} vAlign="center">
              <Card padding={3} variant="muted">
                <VStack gap={1}>
                  <Text type="code" size="xsm" color="secondary">{title}</Text>
                  <Text size="sm" weight="bold">{body}</Text>
                </VStack>
              </Card>
              {i < PIPELINE.length - 1 && <Text color="secondary" aria-hidden="true">→</Text>}
            </HStack>
          ))}
        </HStack>
      </VStack>
    </Card>
  );
}

type JevMode = "choice" | "score" | "noul";

export function JevDecisionLab() {
  const [active, setActive] = useState<JevMode>("choice");
  const cards = {
    choice: { question: "Which team receives this ticket?", rows: [["Billing", "96%"], ["Technical", "1%"], ["Sales", "0%"], ["Account", "3%"]] },
    score: { question: "How urgent is this request?", rows: [["Low", "4%"], ["Medium", "11%"], ["High", "72%"], ["Critical", "13%"]] },
    noul: { question: "Should this be escalated?", rows: [["P(true)", "0.82"]] },
  } as const;
  const card = cards[active];
  return (
    <Card padding={5} variant="muted" className="not-prose my-8">
      <VStack gap={5}>
        <SegmentedControl label="Jev question type" value={active} onChange={(v) => setActive(v as JevMode)}>
          <SegmentedControlItem value="choice" label="Choice" />
          <SegmentedControlItem value="score" label="Score" />
          <SegmentedControlItem value="noul" label="Noul" />
        </SegmentedControl>
        <Grid columns={{ minWidth: 240 }} gap={4}>
          <VStack gap={2}>
            <Text type="label" weight="semibold" color="secondary">{active}</Text>
            <Heading level={3}>{card.question}</Heading>
            <Text type="supporting" color="secondary">Illustrative values for understanding the output shape.</Text>
          </VStack>
          <Card padding={2}>
            <List hasDividers density="compact">
              {card.rows.map(([label, value]) => (
                <Item key={label} label={<Text type="code">{label}</Text>} endContent={<Text weight="bold">{value}</Text>} />
              ))}
            </List>
          </Card>
        </Grid>
      </VStack>
    </Card>
  );
}
