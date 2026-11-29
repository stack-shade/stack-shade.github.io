import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading"
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { ArticleShell } from "@/components/article-shell";
import { NlpLearningVisuals } from "@/components/nlp-learning-visuals";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";

const article = getArticle("nlp-from-text-to-transformers")!;

export const metadata: Metadata = buildArticleMetadata(article);

const architecture = [
  ["01", "Text", "Documents, messages, speech transcripts and other language-bearing input."],
  ["02", "Tokenization", "Convert text into model units such as words, subwords or characters."],
  ["03", "Representation", "Sparse features, embeddings or contextual representations encode information."],
  ["04", "Model", "Statistical models, sequence models or Transformers transform the representation."],
  ["05", "Task", "Classify, extract, rank, retrieve, translate, summarize or generate."],
  ["06", "System", "Add retrieval, tools, evaluation, safety, monitoring and product constraints."],
];

export default function NlpArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Natural Language Processing looks intimidating because it contains several disciplines at once:
        linguistics, probability, machine learning, deep learning, information retrieval and systems engineering.
        The cleanest way to learn it is to follow one invariant question:
        {" "}<Text weight="semibold"> how does human language become a representation a machine can compute over?</Text>
      </Text>
      <Text as="p" display="block">
        This article follows the same learning path used in the StackShade NLP course: foundations first,
        representations second, neural sequence models third, Transformers fourth, and modern LLM systems
        only after the underlying mechanics are visible.
      </Text>

      <NlpLearningVisuals />

      <Divider />

        <Heading level={2}>The complete NLP architecture</Heading>
        <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
          {architecture.map(([number, title, body]) => (
            <Card key={number}>
              <HStack gap={4} align="start">
                <Text type="code" color="secondary">{number}</Text>
                <VStack gap={1}>
                  <Heading level={3}>{title}</Heading>
                  <Text type="supporting" color="secondary">{body}</Text>
                </VStack>
              </HStack>
            </Card>
          ))}
        </Grid>

        <Heading level={2}>1. Text is not yet a model input</Heading>
        <Text as="p" display="block">
          Computers receive bytes. NLP systems need discrete or continuous representations. Before a model can
          predict anything, the text must pass through choices about Unicode normalization, sentence boundaries,
          tokenization and special symbols.
        </Text>
        <Text as="p" display="block">
          This is why preprocessing is not merely janitorial work. Removing punctuation may help one task and hurt
          another. Lowercasing can reduce vocabulary size while discarding a capitalization signal. Aggressive
          stemming can improve recall while damaging precise terminology.
        </Text>
        <CodeBlock
          code="raw text → normalized text → tokens → token IDs → model inputs"
          hasLanguageLabel={false}
          isWrapped
          width="100%"
        />

        <Heading level={2}>2. Linguistic structure still matters</Heading>
        <Text as="p" display="block">
          Part-of-speech tags, named entities, dependency relations and semantic roles remain useful mental models
          even when a modern neural model learns their signals implicitly. They give engineers a vocabulary for
          explaining ambiguity and debugging data.
        </Text>
        <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
          {[
            ["Syntax", "How words relate structurally."],
            ["Semantics", "What the utterance means."],
            ["Pragmatics", "How context changes meaning."],
          ].map(([title, body]) => (
            <Card key={title}>
              <VStack gap={1}>
                <Heading level={3}>{title}</Heading>
                <Text type="supporting" color="secondary">{body}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>

        <Heading level={2}>3. Classical NLP: probability before deep learning</Heading>
        <Text as="p" display="block">
          N-gram language models, Naive Bayes, logistic regression and hidden Markov models are worth learning
          because they make the core ideas explicit: probability distributions, conditional dependence, feature
          representations, sequence state and decoding.
        </Text>
        <Text as="p" display="block">
          The historical progression is not “old methods were wrong.” It is that later models learned richer
          representations and dependencies with less hand-crafted feature engineering.
        </Text>

        <Heading level={2}>4. Representation became geometry</Heading>
        <Text as="p" display="block">
          Bag-of-words and TF-IDF represent text with sparse counts. Word embeddings turned words into dense vectors.
          Contextual representations later made the vector depend on surrounding text.
        </Text>
        <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
          {[
            ["Sparse", "TF-IDF", "Useful, interpretable baseline."],
            ["Static dense", "Word2Vec", "Compact distributional geometry."],
            ["Contextual", "Transformer", "Representation changes with context."],
          ].map(([kind, name, body]) => (
            <Card key={kind}>
              <VStack gap={2}>
                <Badge label={kind} />
                <Heading level={3}>{name}</Heading>
                <Text type="supporting" color="secondary">{body}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>

        <Heading level={2}>5. RNNs, then the problem that attention solved</Heading>
        <Text as="p" display="block">
          RNNs process sequences recurrently. Their hidden state is a compressed summary of what has already been read.
          That sequential dependency is conceptually elegant but creates optimization and long-range dependency problems.
          Attention changed the architecture by allowing a representation to access a weighted set of context positions
          directly.
        </Text>

        <Heading level={2}>6. Self-attention and the Transformer block</Heading>
        <Text as="p" display="block">
          The key computation is a query–key compatibility score followed by a weighted combination of values:
          {" "}<Code>softmax(QKᵀ / √d<sub>k</sub>)V</Code>. Multi-head attention repeats this idea in parallel learned
          subspaces. Residual paths, normalization and position information turn the attention operation into a
          trainable stack rather than an isolated trick.
        </Text>
        <Card variant="muted">
          <HStack gap={2} wrap="wrap" align="center" justify="center">
            {["Embeddings", "Position", "Attention", "Residual + Norm", "Feed Forward", "Residual + Norm"].map((x, i) => (
              <HStack key={x + i} gap={2} align="center">
                <Badge label={x} />
                {i < 5 && <ArrowRight aria-hidden className="size-4 text-muted-foreground" />}
              </HStack>
            ))}
          </HStack>
        </Card>

        <Heading level={2}>7. Language-model pretraining</Heading>
        <Text as="p" display="block">
          Modern language models learn from large corpora using self-supervised objectives. Autoregressive language
          models predict the next token; masked-language models reconstruct hidden tokens. The data mixture, tokenizer,
          objective and optimization setup are part of the model&apos;s effective learning environment.
        </Text>

        <Heading level={2}>8. RAG changes the application architecture</Heading>
        <Text as="p" display="block">
          A production LLM system often needs information outside the model&apos;s parameters. Retrieval-Augmented
          Generation adds an external retrieval stage so responses can be grounded in selected documents. That creates
          two separate quality questions: <Text weight="semibold">did we retrieve the right evidence?</Text> and
          {" "}<Text weight="semibold"> did the model use it correctly?</Text>
        </Text>

        <Heading level={2}>9. Evaluation is part of the architecture</Heading>
        <Text as="p" display="block">
          Accuracy, precision, recall and F1 are useful for many classification tasks. BLEU and ROUGE can provide
          signals for some generation settings, but modern NLP evaluation often needs task-specific test sets,
          human judgment, robustness tests, grounding checks and production telemetry.
        </Text>

        <Heading level={2}>10. Reliability and safety</Heading>
        <Text as="p" display="block">
          Fluent language is not evidence of correctness. Production systems need controls for hallucination,
          data leakage, prompt injection, harmful content, bias, provenance and model drift. The right control
          depends on where the risk enters the system.
        </Text>

        <Heading level={2}>The learning loop we use in the course</Heading>
        <Grid columns={{ minWidth: 110, max: 6 }} gap={3}>
          {["Predict", "Visualize", "Explain", "Retrieve", "Apply", "Revisit"].map((step, i) => (
            <Card key={step} padding={3}>
              <VStack gap={1}>
                <Text type="code" color="secondary">0{i + 1}</Text>
                <Text weight="semibold">{step}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Text as="p" display="block">
          The course uses retrieval practice, spaced review, chunking, elaboration, generation,
          self-explanation, interleaving and dual coding. The aim is to make you reconstruct the mechanism,
          not recognize it from familiar wording.
        </Text>

        <Heading level={2}>Where to go next</Heading>
        <Text as="p" display="block">
          The dedicated StackShade NLP course turns this architecture into a structured 10-week path with 60 lessons.
          Every lesson has a screen-recordable presentation deck with a shared design system, keyboard navigation,
          fullscreen mode, presenter notes, animation, active recall and a closing teach-back challenge.
        </Text>
        <HStack gap={2} wrap="wrap">
          <Badge label="Foundations" />
          <Badge label="Classical NLP" />
          <Badge label="Embeddings" />
          <Badge label="RNNs" />
          <Badge label="Attention" />
          <Badge label="Transformers" />
          <Badge label="LLMs" />
          <Badge label="RAG" />
          <Badge label="Evaluation" />
          <Badge label="Production" />
        </HStack>
    </ArticleShell>
  );
}
