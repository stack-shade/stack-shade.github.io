import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { NlpLearningVisuals } from "@/components/nlp-learning-visuals";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("nlp-from-text-to-transformers")!;

export const metadata: Metadata = buildArticleMetadata(article);

const architecture = [
  ["01", "Text", "Documents, messages, transcripts and other language input."],
  ["02", "Tokenization", "Split text into model units such as words, subwords or bytes, then map them to IDs."],
  ["03", "Representation", "Turn tokens into sparse features, static embeddings or contextual vectors."],
  ["04", "Model", "A statistical model, sequence model or Transformer computes over the representation."],
  ["05", "Task", "Classify, extract, rank, retrieve, translate, summarize or generate."],
  ["06", "System", "Add retrieval, tools, evaluation, safety checks and monitoring around the model."],
];

const TOKENIZATION_EXAMPLE = `Input:        "Tokenization isn't trivial."

Whitespace:   ["Tokenization", "isn't", "trivial."]
Word-level:   ["Tokenization", "is", "n't", "trivial", "."]
Subword:      ["Token", "ization", " isn", "'t", " trivial", "."]
Token IDs:    [ 3681,   2065,     2125,  470,   15349,    13 ]   (illustrative)`;

const TFIDF_EXAMPLE = `tf-idf(t, d) = tf(t, d) × log(N / df(t))

Corpus of N = 1,000 support tickets.
"refund" appears 3 times in ticket d, and in 50 tickets overall:
    3 × log(1000 / 50) = 3 × 3.00 ≈ 9.0

"the" appears 12 times in d, and in all 1,000 tickets:
    12 × log(1000 / 1000) = 12 × 0 = 0`;

const ATTENTION_EXAMPLE = `Sentence: "The animal didn't cross the street because it was tired."

Query for "it" is compared with the key of every token:
    animal   0.61
    street   0.09
    tired    0.12
    (other)  0.18          ← weights after softmax, sum to 1

New vector for "it" = 0.61·v(animal) + 0.09·v(street) + 0.12·v(tired) + ...

Change "tired" to "wide" and a trained model shifts weight toward "street".`;

export default function NlpArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Natural language processing (NLP) looks intimidating because it mixes several fields: linguistics, probability,
        machine learning, information retrieval and systems engineering. The easiest way in is to follow one question
        through all of them: <Text weight="semibold">how does human language become something a machine can compute
        over?</Text>
      </Text>
      <Text as="p" display="block">
        This article follows that question in order: text and tokens, linguistic structure, classical statistical
        models, vector representations, recurrent networks, attention and Transformers, pretraining, and finally the
        system around a modern language model. Each step exists because the previous one hit a limit.
      </Text>

      <Divider />

      <Heading level={2} id="nlp-pipeline">
        The NLP pipeline at a glance
      </Heading>
      <Text as="p" display="block">
        Almost every NLP system, from a 1990s spam filter to a current chat assistant, can be described with the same
        six stages. What changes over time is how much of each stage is hand-built and how much is learned.
      </Text>
      <Grid columns={{ minWidth: 240, max: 2 }} gap={3}>
        {architecture.map(([number, title, body]) => (
          <Card key={number}>
            <HStack gap={4} align="start">
              <Text type="code" color="secondary">
                {number}
              </Text>
              <VStack gap={1}>
                <Heading level={3}>{title}</Heading>
                <Text type="supporting" color="secondary">
                  {body}
                </Text>
              </VStack>
            </HStack>
          </Card>
        ))}
      </Grid>

      <NlpLearningVisuals />

      <Heading level={2} id="text-to-tokens">
        1. Text is not yet a model input
      </Heading>
      <Text as="p" display="block">
        Computers receive bytes. Before a model can predict anything, text has to go through a series of choices:
        Unicode normalization, sentence boundaries, tokenization and special symbols such as start-of-sequence
        markers. Each choice changes what the model can see.
      </Text>
      <CodeBlock
        code="raw text → normalized text → tokens → token IDs → model inputs"
        hasLanguageLabel={false}
        isWrapped
        width="100%"
      />
      <Heading level={3}>Worked example: three ways to split one sentence</Heading>
      <CodeBlock code={TOKENIZATION_EXAMPLE} title="Tokenization strategies" hasLanguageLabel={false} width="100%" />
      <Text as="p" display="block">
        Word-level tokenizers need a huge vocabulary and still fail on words they have never seen. Character-level
        tokenizers never fail but make sequences very long. Most modern models use subword schemes such as byte-pair
        encoding (BPE), WordPiece or SentencePiece: frequent words stay whole, and rare words split into reusable
        pieces. Byte-level BPE, used by GPT-style models, can encode any input at all because it falls back to raw bytes.
      </Text>
      <Text as="p" display="block">
        Preprocessing is a modelling decision, not cleanup. Removing punctuation may help one task and hurt another.
        Lowercasing shrinks the vocabulary but loses the difference between &quot;Apple&quot; and &quot;apple&quot;.
        Aggressive stemming can improve recall in search while blurring precise terminology.
      </Text>

      <Heading level={2} id="linguistic-structure">
        2. Linguistic structure still matters
      </Heading>
      <Text as="p" display="block">
        Part-of-speech tags, named entities, dependency relations and semantic roles were once explicit pipeline
        stages. Modern neural models learn much of this implicitly, but the concepts are still the best vocabulary for
        explaining ambiguity and debugging data. Consider &quot;I saw the man with the telescope&quot;: who has the
        telescope? That is a syntax question, and a model that gets it wrong is making a parsing error, whatever its
        architecture.
      </Text>
      <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
        {[
          ["Syntax", "How words relate structurally."],
          ["Semantics", "What the sentence means."],
          ["Pragmatics", "How context and intent change meaning."],
        ].map(([title, body]) => (
          <Card key={title}>
            <VStack gap={1}>
              <Heading level={3}>{title}</Heading>
              <Text type="supporting" color="secondary">
                {body}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Heading level={2} id="classical-nlp">
        3. Classical NLP: probability before deep learning
      </Heading>
      <Text as="p" display="block">
        N-gram language models, Naive Bayes, logistic regression and hidden Markov models are worth learning because
        they make the core ideas explicit: probability distributions, conditional dependence, features, sequence state
        and decoding.
      </Text>
      <Text as="p" display="block">
        A bigram model, for example, estimates the next word from the previous one by counting:{" "}
        <Code>P(&quot;York&quot; | &quot;New&quot;) = count(&quot;New York&quot;) / count(&quot;New&quot;)</Code>.
        It is fast and easy to inspect, but it cannot see more than one word back, and any pair it never saw gets
        probability zero unless you add smoothing. Those two limits, short context and sparse counts, drive most of
        what comes next.
      </Text>
      <Text as="p" display="block">
        Later models did not prove these methods wrong. They learned richer representations and longer dependencies
        with less hand-built feature engineering. A logistic regression on TF-IDF features is still a strong, cheap
        baseline for many classification tasks.
      </Text>

      <Heading level={2} id="representations">
        4. Representation became geometry
      </Heading>
      <Text as="p" display="block">
        Bag-of-words and TF-IDF represent a document as a sparse vector of word counts. Word embeddings such as
        word2vec and GloVe turned each word into a dense vector where similar words sit close together. Contextual
        representations from models like ELMo and BERT made the vector depend on the surrounding sentence, so
        &quot;bank&quot; in &quot;river bank&quot; and &quot;bank account&quot; get different vectors.
      </Text>
      <Heading level={3}>Worked example: TF-IDF</Heading>
      <CodeBlock code={TFIDF_EXAMPLE} title="Why rare words carry more weight" hasLanguageLabel={false} width="100%" />
      <Text as="p" display="block">
        TF-IDF rewards words that are frequent in one document but rare across the collection (natural log used
        above). Words that appear everywhere score zero, which is why it works without a stop-word list.
      </Text>
      <Grid columns={{ minWidth: 160, max: 3 }} gap={3}>
        {[
          ["Sparse", "TF-IDF", "Interpretable, cheap, strong baseline. No notion of synonyms."],
          ["Static dense", "word2vec", "Similar words get similar vectors. One vector per word, whatever the context."],
          ["Contextual", "Transformer", "Each occurrence gets its own vector based on the sentence."],
        ].map(([kind, name, body]) => (
          <Card key={kind}>
            <VStack gap={2}>
              <Badge label={kind} />
              <Heading level={3}>{name}</Heading>
              <Text type="supporting" color="secondary">
                {body}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      <Heading level={2} id="rnns-and-attention">
        5. RNNs, and the problem attention solved
      </Heading>
      <Text as="p" display="block">
        Recurrent neural networks (RNNs) read a sequence one token at a time and carry a hidden state forward, a
        compressed summary of everything read so far. LSTMs and GRUs added gates to keep information for longer, but
        two problems remained. Gradients still fade over long distances, so early words have little influence on late
        predictions. And each step depends on the previous one, so training cannot be parallelized across the sequence.
      </Text>
      <Text as="p" display="block">
        Attention, first added to RNN translation models around 2014, let each output step look directly at every
        input position and take a weighted mix of them. The 2017 Transformer paper (&quot;Attention Is All You
        Need&quot;) removed the recurrence entirely and built the whole model from attention.
      </Text>

      <Heading level={2} id="self-attention">
        6. Self-attention and the Transformer block
      </Heading>
      <Text as="p" display="block">
        Each token produces three vectors: a query (what am I looking for?), a key (what do I contain?) and a value
        (what do I pass on?). The attention weights compare each query with every key, and the output is a weighted sum
        of values: <Code>Attention(Q, K, V) = softmax(QKᵀ / √d_k) V</Code>. Dividing by √d_k, the square root of the
        key dimension, keeps the scores from growing so large that softmax saturates.
      </Text>
      <Heading level={3}>Worked example: resolving &quot;it&quot;</Heading>
      <CodeBlock code={ATTENTION_EXAMPLE} title="One attention head, simplified" hasLanguageLabel={false} width="100%" />
      <Text as="p" display="block">
        The weights above are illustrative, not taken from a real model. Multi-head attention runs several of these in
        parallel, each with its own learned projections, so one head can track references while another tracks
        syntax. Attention by itself has no sense of order, so position information is added to the embeddings.
        Residual connections, layer normalization and a feed-forward layer complete the block, and models stack dozens
        of these blocks.
      </Text>
      <Card variant="muted">
        <HStack gap={2} wrap="wrap" align="center" justify="center">
          {["Embeddings", "Position", "Attention", "Residual + Norm", "Feed Forward", "Residual + Norm"].map((x, i) => (
            <HStack key={x + i} gap={2} align="center">
              <Badge label={x} />
              {i < 5 && (
                <Text color="secondary" aria-hidden>
                  →
                </Text>
              )}
            </HStack>
          ))}
        </HStack>
      </Card>
      <Text as="p" display="block">
        The cost is that every token attends to every other token, so compute and memory grow with the square of the
        sequence length. Much of the work on long-context models is about reducing that cost.
      </Text>

      <Heading level={2} id="pretraining">
        7. Language-model pretraining
      </Heading>
      <Text as="p" display="block">
        Modern language models learn from large text corpora with self-supervised objectives, where the labels come
        from the text itself. Autoregressive models such as GPT predict the next token. Masked models such as BERT hide
        some tokens and predict them from both sides. Encoder models like BERT are good at understanding tasks
        (classification, retrieval embeddings); decoder models like GPT are built to generate.
      </Text>
      <Text as="p" display="block">
        Pretraining produces a model that is good at continuing text, not at following instructions. Chat assistants
        add further stages: supervised fine-tuning on example conversations, then preference-based training such as
        RLHF. The data mix, tokenizer and objective shape what the final model can do as much as the architecture.
      </Text>

      <Heading level={2} id="rag">
        8. RAG changes the application architecture
      </Heading>
      <Text as="p" display="block">
        A model only knows what was in its training data, up to a cutoff date. Retrieval-augmented generation (RAG)
        fetches relevant documents at query time and puts them in the prompt, so answers can be grounded in current or
        private information.
      </Text>
      <List listStyle="decimal">
        <ListItem label={<>Split documents into chunks and embed each chunk as a vector.</>} />
        <ListItem label={<>Embed the user&apos;s question the same way and find the nearest chunks (often combined with keyword search).</>} />
        <ListItem label={<>Optionally re-rank the candidates with a stronger model.</>} />
        <ListItem label={<>Put the top chunks into the prompt and ask the model to answer from them, citing sources.</>} />
      </List>
      <Text as="p" display="block">
        This splits quality into two separate questions: <Text weight="semibold">did we retrieve the right
        evidence?</Text> and <Text weight="semibold">did the model use it correctly?</Text> Measure them separately. If
        the answer is in the retrieved chunks and the model still gets it wrong, fix the prompt or model. If the answer
        is not in the chunks, no prompt will help; fix chunking, embeddings or search.
      </Text>

      <Heading level={2} id="evaluation">
        9. Evaluation is part of the architecture
      </Heading>
      <Text as="p" display="block">
        For classification, accuracy alone misleads when classes are imbalanced: a fraud model that always says
        &quot;not fraud&quot; can be 99% accurate. Precision (of the items flagged, how many were right?), recall (of
        the real cases, how many were found?) and F1 (their harmonic mean) tell you more.
      </Text>
      <Text as="p" display="block">
        For generation, BLEU and ROUGE measure word overlap with a reference answer and correlate poorly with quality
        for open-ended tasks. Practical evaluation usually combines a task-specific test set built from real inputs,
        human review of a sample, model-graded checks with known biases, grounding checks for RAG, and monitoring in
        production. Build the test set before you start tuning prompts, or you will tune to examples you remember.
      </Text>

      <Heading level={2} id="reliability-and-safety">
        10. Reliability and safety
      </Heading>
      <Text as="p" display="block">
        Fluent output is not evidence of correctness. Production systems need controls for hallucination, data
        leakage, prompt injection, harmful content, bias and drift. The right control depends on where the risk enters:
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Hallucination:</Text> ground answers in retrieved sources and let the system say
              &quot;I don&apos;t know&quot;.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Prompt injection:</Text> treat retrieved documents and tool output as untrusted
              data, and limit what tools the model can call.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Data leakage:</Text> filter what goes into prompts and logs, and enforce access
              control at retrieval time, not in the prompt.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Drift:</Text> keep monitoring after launch, because user inputs change.
            </>
          }
        />
      </List>

      <Divider />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Skipping the baseline.</Text> Try TF-IDF plus logistic regression before a large
              model. If it reaches 92% and the LLM reaches 93%, the cost difference matters.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Using a different tokenizer at inference.</Text> Token IDs only mean something to
              the model they were trained with.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Reporting accuracy on imbalanced data.</Text> Report precision and recall per
              class.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Blaming the model for a retrieval failure.</Text> Check whether the answer was in
              the retrieved context first.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Letting test examples leak into prompts or fine-tuning data.</Text> Scores go up
              and real performance does not.
            </>
          }
        />
      </List>

      <Banner
        status="info"
        title="Recap"
        description="Text becomes tokens, tokens become vectors, and models compute over those vectors. Sparse counts gave way to embeddings, recurrence gave way to attention, and task-specific training gave way to pretraining plus adaptation. A production system adds retrieval, evaluation and safety controls around the model."
      />

      <Heading level={2} id="where-to-go-next">
        Where to go next
      </Heading>
      <Text as="p" display="block">
        To go deeper, implement a bigram model and a TF-IDF classifier by hand, then read the original Transformer
        paper with the attention example above in mind. For more on how decision-style models differ from text
        generators, see{" "}
        <Link href="/blog/jev-model-explained">Jev explained: AI decision models and typed outputs</Link>.
      </Text>
    </ArticleShell>
  );
}
