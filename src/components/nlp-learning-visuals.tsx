'use client';

import { useState } from "react";
import { ArrowRight, BrainCircuit, Database, FileText, GitBranch, Search, Sparkles } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { SelectableCard } from "@astryxdesign/core/SelectableCard";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { ComponentType, ReactNode, SVGProps } from "react";

function VisualCard({ icon, title, children }: { icon: ComponentType<SVGProps<SVGSVGElement>>; title: string; children: ReactNode }) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack gap={2} vAlign="center">
          <Icon icon={icon} size="sm" />
          <Heading level={4}>{title}</Heading>
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

function StepTile({ index, title, detail, isSelected, onSelect }: { index: number; title: string; detail: string; isSelected: boolean; onSelect: () => void }) {
  return (
    <SelectableCard label={title} isSelected={isSelected} onChange={onSelect} padding={4}>
      <VStack gap={1}>
        <Text type="code" size="2xs" color="secondary">0{index + 1}</Text>
        <Text size="sm" weight="bold">{title}</Text>
        <Text size="xsm" color="secondary">{detail}</Text>
      </VStack>
    </SelectableCard>
  );
}

const STAGES = [
  ["Raw text", "Messy language"],
  ["Tokens", "Discrete units"],
  ["Representations", "Features / vectors"],
  ["Model", "Statistical or neural"],
  ["Output", "Prediction / generation"],
] as const;

function PipelineVisual() {
  const [active, setActive] = useState(0);
  return (
    <VisualCard icon={GitBranch} title="The NLP stack in five moves">
      <Grid columns={{ minWidth: 130 }} gap={2}>
        {STAGES.map(([title, detail], index) => (
          <StepTile key={title} index={index} title={title} detail={detail} isSelected={active === index} onSelect={() => setActive(index)} />
        ))}
      </Grid>
      <Card padding={4} variant="muted">
        <Text color="secondary">
          Current focus: <Text weight="semibold" color="primary">{STAGES[active][0]}</Text> — {STAGES[active][1]}.
        </Text>
      </Card>
    </VisualCard>
  );
}

function AttentionVisual() {
  const words = ["The", "cat", "sat", "because", "it", "was", "tired"];
  const [selected, setSelected] = useState(4);
  return (
    <VisualCard icon={BrainCircuit} title="Self-attention as selective context">
      <HStack gap={2} wrap="wrap">
        {words.map((word, index) => {
          const distance = Math.abs(index - selected);
          const strength = Math.max(0.2, 1 - distance * 0.16);
          return (
            <Button
              key={word + index}
              size="sm"
              label={word}
              variant={index === selected ? "primary" : "secondary"}
              aria-pressed={index === selected}
              onClick={() => setSelected(index)}
              style={{ opacity: index === selected ? 1 : strength }}
            />
          );
        })}
      </HStack>
      <Grid columns={{ minWidth: 160 }} gap={3}>
        {[
          ["Query", "What does this token need?"],
          ["Keys", "Which positions look relevant?"],
          ["Values", "What information gets mixed in?"],
        ].map(([title, body]) => (
          <Card key={title} padding={3} variant="muted">
            <VStack gap={1}>
              <Text size="xsm" weight="bold">{title}</Text>
              <Text size="xsm" color="secondary">{body}</Text>
            </VStack>
          </Card>
        ))}
      </Grid>
    </VisualCard>
  );
}

function RAGVisual() {
  const [step, setStep] = useState(0);
  const steps = [
    ["Question", "What does the user need?"],
    ["Retrieve", "Find relevant chunks."],
    ["Ground", "Put evidence into context."],
    ["Generate", "Produce the answer."],
  ];
  return (
    <VisualCard icon={Search} title="RAG: retrieve before you generate">
      <Grid columns={{ minWidth: 140 }} gap={2}>
        {steps.map(([title, body], index) => (
          <StepTile key={title} index={index} title={title} detail={body} isSelected={step === index} onSelect={() => setStep(index)} />
        ))}
      </Grid>
      <HStack gap={2} wrap="wrap" vAlign="center">
        <Icon icon={FileText} size="sm" color="secondary" />
        <Text size="xsm" color="secondary">Documents</Text>
        <Icon icon={ArrowRight} size="sm" color="secondary" />
        <Icon icon={Database} size="sm" color="secondary" />
        <Text size="xsm" color="secondary">Search index</Text>
        <Icon icon={ArrowRight} size="sm" color="secondary" />
        <Icon icon={Sparkles} size="sm" color="secondary" />
        <Text size="xsm" color="secondary">LLM</Text>
      </HStack>
    </VisualCard>
  );
}

export function NlpLearningVisuals() {
  return (
    <VStack gap={5}>
      <PipelineVisual />
      <AttentionVisual />
      <RAGVisual />
    </VStack>
  );
}
