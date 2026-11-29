import type { Metadata } from "next";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { JevArchitecture, JevDecisionLab } from "@/components/jev-artifacts";
import { Blockquote } from "@astryxdesign/core/Blockquote";
import { Code } from "@astryxdesign/core/Code";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("jev-model-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

const POLICY_EXAMPLE = `decision = jev.ask(
    state=ticket_text,
    question=Choice("Which team should handle this ticket?",
                    options=["billing", "technical", "sales", "account"]),
)

top = decision.answer          # e.g. "billing"
p   = decision.probabilities   # e.g. {"billing": 0.96, "account": 0.03, ...}

if p[top] >= 0.90:             # threshold chosen from your own evaluation set
    route(ticket, top)
elif p[top] >= 0.60:
    route(ticket, top, needs_review=True)
else:
    send_to_human_triage(ticket)`;

export default function JevModelExplainedPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Many AI applications send every task to a general-purpose language model. But a lot of production work is
        smaller than a conversation: classify, route, score, verify, gate, retry, escalate, or choose a tool. Each of
        these is a decision with a fixed set of possible answers.
      </Text>
      <Text as="p" display="block">
        <Text weight="semibold">Jev</Text> is a model from TypeSafe AI, released in early access, that targets this
        kind of work. TypeSafe calls it a &quot;System One&quot; model. The interface is: send application state plus
        typed questions, and get back typed answers with probabilities that ordinary code can act on. This article
        explains that design, how it differs from prompting an LLM for JSON, and what it does not solve. It is based on
        TypeSafe&apos;s public material; StackShade has not benchmarked the model.
      </Text>
      <JevArchitecture />

      <Heading level={2} id="writer-vs-switchboard">
        The writer vs. switchboard analogy
      </Heading>
      <Text as="p" display="block">
        Imagine ten thousand customer messages arriving at a company. A writer can explain each message in prose. A
        switchboard operator only needs to decide where each message goes. The first job is generation; the second is
        decision-making.
      </Text>
      <Text as="p" display="block">
        That is the mental model for decision models like Jev: keep a general LLM for open-ended generation, and use a
        decision layer for the narrow branches of the workflow where the output is one of a known set of answers.
      </Text>

      <Heading level={2} id="how-it-fits">
        How it fits into an application
      </Heading>
      <CodeBlock
        code={String.raw`Application state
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
      └── escalate`}
        width="100%"
        hasLanguageLabel={false}
      />

      <Heading level={2} id="question-primitives">
        The three question types
      </Heading>
      <Text as="p" display="block">
        TypeSafe&apos;s material describes three question types. Each one constrains the answer to a shape the
        application already knows how to handle.
      </Text>
      <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
        {[
          ["Choice", "Which one?", "Pick one option from a list you define. Returns the choice and a probability for each option."],
          ["Score", "How much?", "Pick a level on an ordered scale you define. Returns the level and a probability for each level."],
          ["Noul", "Is it true?", "Evaluate a yes-or-no condition. Returns the probability that it is true."],
        ].map(([name, question, detail]) => (
          <Card key={name}>
            <VStack gap={2}>
              <Badge label={name} variant="info" />
              <Heading level={3}>{question}</Heading>
              <Text type="supporting" color="secondary">
                {detail}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>
      <JevDecisionLab />

      <Heading level={2} id="why-not-an-llm">
        Why not just ask a general LLM?
      </Heading>
      <Text as="p" display="block">
        You can. A general-purpose LLM can classify text and return JSON. The difference is what the model is built to
        produce and how much work the application does before it can act.
      </Text>
      <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
        <CodeBlock
          title="Text-generation path"
          hasLanguageLabel={false}
          width="100%"
          code={String.raw`Prompt
 ↓
LLM
 ↓
generated text / JSON
 ↓
parse + validate
 ↓
decision`}
        />
        <CodeBlock
          title="Decision path"
          hasLanguageLabel={false}
          width="100%"
          code={String.raw`State + question
 ↓
Jev
 ↓
typed decision
 ↓
application policy`}
        />
      </Grid>
      <Text as="p" display="block">
        In the generation path, the model writes tokens one at a time and the application has to parse them, handle
        malformed output, and often ask the model to rate its own confidence in words. In the decision path, the answer
        is already one of the allowed values, and the probabilities come from the model rather than from text it wrote
        about itself. Whether that trade is worth it depends on the task, and on whether the model is accurate enough
        for it.
      </Text>

      <Heading level={2} id="is-this-json-mode">
        Is this just JSON mode?
      </Heading>
      <Text as="p" display="block">
        Not quite. Structured-output features constrain a general-purpose model so that its text matches a schema. The
        model is still generating text; the schema only limits which tokens it may pick. TypeSafe describes Jev as
        built around decisions from the start: the question types above, per-option probabilities, and a sampler that
        produces all outputs in one pass instead of token by token.
      </Text>
      <Text as="p" display="block">
        In both cases the output is guaranteed to have the right shape. Neither guarantees that the value is right.
      </Text>

      <Heading level={2} id="confidence-and-policy">
        Confidence becomes a policy decision
      </Heading>
      <Text as="p" display="block">
        TypeSafe says Jev returns calibrated probabilities and a confidence score with every answer. If that holds for
        your data, the application can set its own thresholds instead of treating every answer as equally reliable.
      </Text>
      <Grid columns={{ minWidth: 180, max: 3 }} gap={3}>
        {(
          [
            ["High confidence", "Automate", "Only after evaluation on your data supports the threshold.", "success"],
            ["Uncertain", "Verify", "Use another model, a rule, or a review queue.", "warning"],
            ["Low confidence", "Escalate", "Send to a human or a stronger verification path.", "error"],
          ] as const
        ).map(([title, action, detail, variant]) => (
          <Card key={title}>
            <VStack gap={2}>
              <Badge label={title} variant={variant} />
              <Heading level={3}>{action}</Heading>
              <Text type="supporting" color="secondary">
                {detail}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Heading level={3}>Worked example: routing support tickets</Heading>
      <Text as="p" display="block">
        The sketch below shows the pattern. It is pseudocode, not the real SDK; check TypeSafe&apos;s API documentation
        for actual names. The point is that the thresholds live in your code and are tuned on your own labelled tickets.
      </Text>
      <CodeBlock language="python" title="Threshold policy (pseudocode)" width="100%" code={POLICY_EXAMPLE} />
      <Text as="p" display="block">
        To choose the thresholds, run the model on a few hundred tickets with known correct teams. For each candidate
        threshold, measure how many tickets would be routed automatically and how many of those would be wrong. Pick
        the point where the error rate is acceptable for the cost of a misrouted ticket.
      </Text>

      <Heading level={2} id="agents-as-decision-loops">
        AI agents are decision loops
      </Heading>
      <Text as="p" display="block">
        An agent repeatedly decides what to inspect, which tool to call, whether to retry, whether the result is good
        enough, whether to escalate, and whether to stop. Many of those steps are small decisions with a fixed set of
        answers, which is where a decision model could sit.
      </Text>
      <CodeBlock
        code={String.raw`observe state
    ↓
choose action
    ↓
execute tool
    ↓
inspect result
    ↓
retry / continue / escalate / stop
    ↓
repeat`}
        width="100%"
        hasLanguageLabel={false}
      />

      <Heading level={2} id="where-it-fits">
        Where decision models can fit
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Customer support:</Text> route tickets to billing, sales, engineering, account
              teams, or human review.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Search and ranking:</Text> score or filter candidates before an LLM writes the
              final answer.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Moderation:</Text> classify content and send uncertain cases to another check.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Fraud and risk:</Text> turn transaction context into a risk level or review
              branch, alongside domain-specific rules.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Coding agents:</Text> decide whether to retry a tool, switch strategy, escalate,
              or stop after an execution result.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        It is a poor fit when the output is open-ended (writing, summarizing, explaining) or when the set of possible
        answers is not known in advance.
      </Text>

      <Heading level={2} id="speed-and-cost">
        Speed and cost claims
      </Heading>
      <Text as="p" display="block">
        TypeSafe publishes latency and per-token pricing figures for Jev, along with workflow evaluations comparing it
        with large LLMs. Treat these as vendor claims. TypeSafe notes that its speed tests were run from its own
        machines, that its evaluation reference answers come from large LLMs rather than human labels, and that it
        cannot show its early-access pricing is not subsidized. Check the current figures on TypeSafe&apos;s site and
        measure on your own workload before relying on them.
      </Text>

      <Heading level={2} id="limitations">
        The important limitation
      </Heading>
      <Blockquote>
        <Text as="p" display="block">
          <Text weight="semibold">Typed does not mean correct. Confident does not mean certain.</Text>
        </Text>
      </Blockquote>
      <Text as="p" display="block">
        A typed interface removes parsing errors and invalid outputs. It does not remove wrong answers: a model can pick
        a valid option that is the wrong option. Calibration claims also need checking on your own data, because a
        model can be well calibrated on one distribution and overconfident on another.
      </Text>

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={<>Picking a confidence threshold by intuition instead of measuring error rates on labelled data.</>}
        />
        <ListItem
          label={<>Treating a schema-valid answer as a verified answer and skipping evaluation.</>}
        />
        <ListItem
          label={
            <>
              Asking one broad question (&quot;handle this ticket&quot;) instead of several narrow ones (&quot;which
              team?&quot;, &quot;is it urgent?&quot;, &quot;is the customer threatening to cancel?&quot;).
            </>
          }
        />
        <ListItem
          label={<>Automating high-impact decisions (refunds, account bans, fraud blocks) without a human review path.</>}
        />
        <ListItem label={<>Not monitoring for drift once the input distribution changes.</>} />
      </List>

      <Heading level={2} id="decide-as-a-primitive">
        The bigger idea: decide() as a primitive
      </Heading>
      <Text as="p" display="block">
        Software already has primitives such as <Code>if</Code>, <Code>sort</Code>, <Code>search</Code>, and{" "}
        <Code>query</Code>. LLMs added generation. Decision models suggest treating intelligent branching as another
        composable operation alongside them.
      </Text>
      <CodeBlock
        code={String.raw`retrieve()
decide()
generate()
verify()
execute()`}
        width="100%"
        hasLanguageLabel={false}
      />

      <Heading level={2} id="takeaway">
        Takeaway
      </Heading>
      <Text as="p" display="block">
        The useful question is not whether Jev replaces general-purpose LLMs. It is where your software currently asks a
        text generator to make a small, bounded decision, and whether a model built for decisions does that job more
        cheaply and predictably once you have measured it.
      </Text>
      <Banner
        status="info"
        title="Generation and decisions are different jobs"
        description="Use generators for open-ended text, decision models or rules for bounded choices, and your own code and evaluations to decide when to trust either."
      />

      <Heading level={2} id="sources">
        Sources and further reading
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Link isExternalLink href="https://typesafe.ai/blog/introducing-system-one-models-and-jev" rel="noreferrer">
                TypeSafe AI: Introducing System One Models &amp; Jev
              </Link>
            </>
          }
        />
        <ListItem
          label={
            <>
              <Link isExternalLink href="https://api.typesafe.ai/docs" rel="noreferrer">
                TypeSafe API documentation
              </Link>
            </>
          }
        />
        <ListItem
          label={
            <>
              <Link isExternalLink href="https://evals.typesafe.ai/" rel="noreferrer">
                TypeSafe workflow evaluations
              </Link>
            </>
          }
        />
        <ListItem
          label={
            <>
              <Link isExternalLink href="https://madewithjev.com/what-is-jev" rel="noreferrer">
                Made with Jev: What is Jev?
              </Link>
            </>
          }
        />
      </List>
    </ArticleShell>
  );
}
