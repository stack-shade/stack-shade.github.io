import type { Metadata } from "next";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading"
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { JevArchitecture, JevDecisionLab } from "@/components/jev-artifacts";
import { Blockquote } from "@astryxdesign/core/Blockquote";
import { Code } from "@astryxdesign/core/Code";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("jev-model-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function JevModelExplainedPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Many AI applications use a language model for every intelligent task. But a large class
        of production operations are smaller than a conversation: classify, route, score, verify,
        gate, retry, escalate, or choose a tool.
      </Text>
      <Text as="p" display="block">
        <Text weight="semibold">Jev</Text> is TypeSafe AI&apos;s first public System One model. Its core idea is:
        pass application state plus typed questions, then consume typed probabilistic decisions
        in ordinary software.
      </Text>
      <JevArchitecture />
        <Heading level={2}>The writer vs. switchboard analogy</Heading>
        <Text as="p" display="block">
          Imagine ten thousand customer messages arriving at a company. A writer can explain each
          message in prose. A switchboard operator mainly needs to decide where each message goes.
          The first job is generation; the second is decision-making.
        </Text>
        <Text as="p" display="block">
          This is the useful mental model for Jev: keep a general LLM for open-ended generation,
          while a decision layer can handle a narrow branch of the workflow.
        </Text>
        <Heading level={2}>Jev in one diagram</Heading>
        <CodeBlock code={String.raw`Application state
      │
      ├── question: Choice / Score / Noul
      │
      ▼
     Jev
      │
      ├── typed answer
      ├── probabilities
      └── confidence
      │
      ▼
 application policy
      │
      ├── automate
      ├── verify
      └── escalate`} width="100%" hasLanguageLabel={false} />
        <Heading level={2}>The three question primitives</Heading>
        <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
          {[
            ["Choice", "Which one?", "Select from a predefined set of options."],
            ["Score", "How much?", "Return a rating on an ordered scale."],
            ["Noul", "Is it true?", "Answer a yes/no question with probability."],
          ].map(([name, question, detail]) => (
            <Card key={name}>
              <VStack gap={2}>
                <Badge label={name} variant="info" />
                <Heading level={3}>{question}</Heading>
                <Text type="supporting" color="secondary">{detail}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <JevDecisionLab />
        <Heading level={2}>Why not just ask GPT or Claude?</Heading>
        <Text as="p" display="block">
          You can. A general-purpose LLM can classify text and produce JSON. The architectural
          difference is what the model is optimized to produce and how much parsing and validation
          the application needs before acting.
        </Text>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
          <CodeBlock title="Text-generation path" hasLanguageLabel={false} width="100%" code={String.raw`Prompt
 ↓
LLM
 ↓
generated text / JSON
 ↓
parse + validate
 ↓
decision`} />
          <CodeBlock title="Decision path" hasLanguageLabel={false} width="100%" code={String.raw`State + question
 ↓
Jev
 ↓
typed decision
 ↓
application policy`} />
        </Grid>
        <Heading level={2}>AI agents are decision loops</Heading>
        <Text as="p" display="block">
          An agent repeatedly decides what to inspect, which tool to call, whether to retry,
          whether the result is sufficient, whether to escalate, and whether to stop.
        </Text>
        <CodeBlock code={String.raw`observe state
    ↓
choose action
    ↓
execute tool
    ↓
inspect result
    ↓
retry / continue / escalate / stop
    ↓
repeat`} width="100%" hasLanguageLabel={false} />
        <Heading level={2}>Confidence changes automation</Heading>
        <Text as="p" display="block">
          TypeSafe says Jev returns probabilities and confidence with its decisions. Applications
          can then define their own policies for uncertain cases rather than treating every answer
          as equally reliable.
        </Text>
        <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
          {([
            ["High confidence", "Automate", "Only after evaluation supports the threshold.", "success"],
            ["Uncertain", "Verify", "Use another model, rules, or review.", "warning"],
            ["Low confidence", "Escalate", "Ask a human or stronger verification path.", "error"],
          ] as const).map(([title, action, detail, variant]) => (
            <Card key={title}>
              <VStack gap={2}>
                <Badge label={title} variant={variant} />
                <Heading level={3}>{action}</Heading>
                <Text type="supporting" color="secondary">{detail}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Heading level={2}>Where decision models can fit</Heading>
        <Heading level={3}>Customer support</Heading>
        <Text as="p" display="block">Route tickets to billing, sales, engineering, account teams, or human review.</Text>
        <Heading level={3}>Search and ranking</Heading>
        <Text as="p" display="block">Score or select candidates before an LLM writes the final synthesis.</Text>
        <Heading level={3}>Moderation</Heading>
        <Text as="p" display="block">Classify content and send uncertain cases through another check.</Text>
        <Heading level={3}>Fraud and risk</Heading>
        <Text as="p" display="block">Turn transaction context into a risk score or review branch, with domain-specific controls.</Text>
        <Heading level={3}>Coding agents</Heading>
        <Text as="p" display="block">Decide whether to retry a tool, switch strategy, escalate, or stop after an execution result.</Text>
        <Heading level={2}>Is this just JSON mode?</Heading>
        <Text as="p" display="block">
          Not quite. Structured-output features make a general-purpose model emit data that matches
          a schema. TypeSafe&apos;s pitch is that Jev is natively oriented around typed decisions:
          Choice, Score and Noul questions, probabilities, confidence, and parallel decision
          sampling.
        </Text>
        <Text as="p" display="block">
          Its public workflow evaluations also decompose tasks into narrow questions and deterministic
          programmatic rules rather than asking one prompt to do everything.
        </Text>
        <Heading level={2}>Speed and cost: read the fine print</Heading>
        <Text as="p" display="block">
          TypeSafe currently reports Jev responses around <Text weight="semibold">70–500 ms</Text> and input
          pricing of <Text weight="semibold">$0.042 per million tokens</Text>. These are vendor-published
          figures, not a universal benchmark; actual results depend on workload and system design.
        </Text>
        <Text as="p" display="block">
          TypeSafe also publishes larger relative speed and cost improvements for its own workflow
          evaluations. Read those numbers together with the evaluation methodology.
        </Text>
        <Heading level={2}>The important limitation</Heading>
        <Blockquote>
          <Text as="p" display="block"><Text weight="semibold">Typed does not mean correct. Confident does not mean certain.</Text></Text>
        </Blockquote>
        <Text as="p" display="block">
          A structured interface solves an integration problem; it does not eliminate model error.
          Production systems still need evaluation, monitoring, fallbacks, sensible thresholds,
          deterministic rules where appropriate, and human review for high-impact decisions.
        </Text>
        <Heading level={2}>The bigger idea: make decide() a first-class primitive</Heading>
        <Text as="p" display="block">
          Traditional software already has primitives such as <Code>if</Code>, <Code>sort</Code>,
          {" "}<Code>search</Code>, and <Code>query</Code>. AI added powerful generation capabilities.
          Decision-oriented models suggest making intelligent branching a composable operation.
        </Text>
        <CodeBlock code={String.raw`retrieve()
decide()
generate()
verify()
execute()`} width="100%" hasLanguageLabel={false} />
        <Heading level={2}>Takeaway</Heading>
        <Text as="p" display="block">
          The interesting question is not whether Jev replaces general-purpose LLMs. It is where
          software is currently forcing a language generator to make a small decision.
        </Text>
        <Banner status="info" title="LLMs generate. Jev decides. Code executes." />
        <Heading level={2}>Sources and further reading</Heading>
        <List listStyle="disc">
          <ListItem label={<><Link isExternalLink href="https://typesafe.ai/blog/introducing-system-one-models-and-jev" rel="noreferrer">TypeSafe AI — Introducing System One Models &amp; Jev</Link></>} />
          <ListItem label={<><Link isExternalLink href="https://api.typesafe.ai/docs" rel="noreferrer">TypeSafe API documentation</Link></>} />
          <ListItem label={<><Link isExternalLink href="https://evals.typesafe.ai/" rel="noreferrer">TypeSafe workflow evaluations</Link></>} />
          <ListItem label={<><Link isExternalLink href="https://madewithjev.com/what-is-jev" rel="noreferrer">Made with Jev — What is Jev?</Link></>} />
        </List>
    </ArticleShell>
  );
}