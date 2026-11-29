import { Metadata } from "next";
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
import { LoadBalancerSimulator } from "@/components/load-balancer-simulator";
import { ConsistentHashingSimulator } from "@/components/consistent-hashing-simulator";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("system-design-internals")!;

export const metadata: Metadata = buildArticleMetadata(article);

const L4_L7_DIAGRAM = String.raw`                 ┌──────────────────────┐
                 │   L4 load balancer   │  reads IP + port only
 clients ──TCP──▶│  (connection-level)  │──▶ pool A (any server)
                 └──────────────────────┘

                 ┌──────────────────────┐   /api/*    ──▶ API pool
 clients ──TLS──▶│   L7 load balancer   │   /static/* ──▶ CDN / static pool
                 │ (terminates TLS,     │   Host: admin ─▶ admin pool
                 │  reads HTTP request) │
                 └──────────────────────┘`;

const RING_DIAGRAM = String.raw`            Node A (hash 0)
                 ●
        key 2 ·      · key 1
              ╱        ╲
            ╱            ╲
  Node C ●                 ● Node B
            ╲            ╱
              ╲   ·    ╱
                key 3

  Walk clockwise from a key's position to the first node:
  key 1 ─▶ Node B    key 3 ─▶ Node C    key 2 ─▶ Node A`;

const SINGLE_FLIGHT = `import "golang.org/x/sync/singleflight"

var group singleflight.Group

// FetchHotKey lets only one goroutine per key reach the database.
// Concurrent callers for the same key wait and share its result.
func FetchHotKey(ctx context.Context, key string) (Data, error) {
\tif v, ok := cache.Get(key); ok {
\t\treturn v, nil
\t}

\tv, err, _ := group.Do(key, func() (any, error) {
\t\t// Re-check: another caller may have filled the cache already.
\t\tif v, ok := cache.Get(key); ok {
\t\t\treturn v, nil
\t\t}
\t\td, err := db.Query(ctx, key)
\t\tif err != nil {
\t\t\treturn nil, err
\t\t}
\t\t// Jitter the TTL so hot keys do not all expire at the same moment.
\t\tcache.Set(key, d, baseTTL+randomJitter())
\t\treturn d, nil
\t})
\tif err != nil {
\t\treturn Data{}, err
\t}
\treturn v.(Data), nil
}`;

const IDEMPOTENT_CONSUMER = `BEGIN;

-- Fails with a unique-violation if this event was already processed.
INSERT INTO processed_events (event_id) VALUES ($1);

UPDATE accounts SET balance = balance - $2 WHERE id = $3;

COMMIT;
-- Only after COMMIT succeeds does the consumer ack the message.`;

export default function ArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        A system that serves a few hundred requests a second can usually run on one well-tuned server. At millions of
        requests a second, the hard part stops being the code inside a server and becomes the coordination between
        servers: who handles which request, where data lives, what happens when a machine disappears, and how copies of
        the same data agree.
      </Text>
      <Text as="p" display="block">
        This article walks through five building blocks that show up in almost every large system: load balancing,
        caching, sharding with consistent hashing, message delivery guarantees, and consensus. Each section covers how
        the mechanism works, where it breaks, and what teams do about it.
      </Text>

      <Divider />

      <Heading level={2} id="load-balancing">
        1. Load balancing: Layer 4 vs Layer 7
      </Heading>
      <Text as="p" display="block">
        A load balancer spreads requests across a pool of servers so that no single machine becomes the bottleneck and
        a failed machine can be taken out of rotation. The main design choice is how much of the request the balancer
        reads before it decides where to send it.
      </Text>

      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        <Card>
          <VStack gap={2}>
            <Badge label="Layer 4 (transport)" />
            <Heading level={3}>L4: route by connection</Heading>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">How it works:</Text> looks at IP addresses and ports, picks a backend, and
              forwards the whole TCP or UDP flow there. It does not parse HTTP.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Strengths:</Text> very fast, low CPU cost, works for any TCP or UDP protocol
              (databases, MQTT, gRPC, game servers). TLS can pass through untouched to the backend.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Limits:</Text> cannot route on paths, headers, or cookies. One long-lived
              connection always lands on one backend, so traffic can stay uneven.
            </Text>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Badge label="Layer 7 (application)" />
            <Heading level={3}>L7: route by request</Heading>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">How it works:</Text> terminates the client connection (and TLS), parses each
              HTTP request, then opens or reuses its own connection to the chosen backend.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Strengths:</Text> content-based routing (send <Code>/api</Code> to one service and{" "}
              <Code>/static</Code> to another), per-request balancing over HTTP/2, header injection, retries, rate
              limits, and central certificate management.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Limits:</Text> more CPU and latency per request, because it must decrypt and
              parse traffic. It also becomes a component that sees plaintext and must be secured.
            </Text>
          </VStack>
        </Card>
      </Grid>

      <CodeBlock code={L4_L7_DIAGRAM} title="L4 vs L7 routing" hasLanguageLabel={false} width="100%" size="sm" />

      <Text as="p" display="block">
        Many production setups use both: an L4 balancer at the edge spreads connections across a fleet of L7 proxies,
        and the L7 proxies make the per-request routing decisions.
      </Text>

      <Heading level={3}>Choosing an algorithm</Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Round robin</Text> sends each new request to the next server in turn. It works
              when requests cost about the same and servers are identical.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Least connections</Text> sends work to the server with the fewest active
              connections. It handles uneven request costs better, such as a mix of quick reads and slow reports.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Hashing</Text> on client IP or a key keeps the same client on the same server,
              which helps local caches but can create hot spots.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Whatever the algorithm, the balancer also needs health checks. Without them it keeps sending traffic to a
        crashed server. Try the algorithms below and watch how load spreads across backends.
      </Text>

      <LoadBalancerSimulator />

      <Divider />

      <Heading level={2} id="caching-strategies">
        2. Caching strategies and the stampede problem
      </Heading>
      <Text as="p" display="block">
        A cache in front of a database can absorb most read traffic, but every cache creates a second copy of the data.
        The strategy you pick decides who keeps the two copies in sync, and what you lose when they drift.
      </Text>

      <VStack gap={3}>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Cache-aside (lazy loading)</Heading>
            <Text type="supporting" color="secondary" display="block">
              The application reads the cache first. On a miss it reads the database, stores the result in the cache,
              and returns it. On a write it updates the database and deletes the cached key.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Trade-off:</Text> a miss costs a cache round trip, a database read, and a cache
              write. If a write path forgets to invalidate, readers see stale data until the TTL expires.
            </Text>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Heading level={3}>Write-through</Heading>
            <Text type="supporting" color="secondary" display="block">
              Every write goes to the cache and the database in the same operation, so the cache is always warm for
              recently written keys.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Trade-off:</Text> writes are slower, and the cache fills with data that may
              never be read.
            </Text>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <Heading level={3}>Write-behind (write-back)</Heading>
            <Text type="supporting" color="secondary" display="block">
              The application writes only to the cache. A background worker later flushes changes to the database,
              often in batches.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">Trade-off:</Text> very low write latency, but writes that have not been flushed
              are lost if the cache node fails. Use it only for data you can afford to lose or rebuild.
            </Text>
          </VStack>
        </Card>
      </VStack>

      <Banner
        status="warning"
        title="Failure mode: the cache stampede (thundering herd)"
        description="When a hot key expires, every concurrent request misses at once and queries the database for the same row. A key read 10,000 times a second can turn into thousands of identical queries in a few milliseconds, enough to overload the database and push the outage outward."
      />

      <Text as="p" display="block">
        The usual fix inside one process is request coalescing: the first caller fetches the value and everyone else
        waits for its result. In Go, <Code>golang.org/x/sync/singleflight</Code> does this per key.
      </Text>

      <CodeBlock language="go" title="Coalescing misses with singleflight" width="100%" code={SINGLE_FLIGHT} />

      <Text as="p" display="block">
        Single-flight only deduplicates within one process. With 200 application servers you can still send 200
        queries for the same key. Add one or more of these as traffic grows:
      </Text>
      <List listStyle="disc">
        <ListItem label={<>TTL jitter, so keys written together do not expire together.</>} />
        <ListItem
          label={<>Early refresh: rebuild a hot key in the background shortly before it expires.</>}
        />
        <ListItem
          label={<>Serve stale while revalidating: return the old value while one worker fetches a new one.</>}
        />
        <ListItem label={<>A short-lived distributed lock so only one server rebuilds a given key.</>} />
      </List>

      <Divider />

      <Heading level={2} id="consistent-hashing">
        3. Sharding and consistent hashing
      </Heading>
      <Text as="p" display="block">
        When one machine can no longer hold the data or the traffic, you split the key space across several machines
        (shards). The simplest rule is <Code>hash(key) % N</Code>, where N is the number of servers. It works until N
        changes.
      </Text>

      <Heading level={3}>Worked example: adding a fifth cache node</Heading>
      <Text as="p" display="block">
        Suppose 1,000,000 keys are spread over 4 cache nodes with <Code>hash(key) % 4</Code>. You add a fifth node and
        switch to <Code>hash(key) % 5</Code>. A key stays put only if both formulas give the same answer, which happens
        for about 1 key in 5. Roughly 800,000 keys now map to a different node. For a cache, that means 80% of
        lookups miss at once, and the database absorbs the difference.
      </Text>
      <Text as="p" display="block">
        <Text weight="semibold">Consistent hashing</Text> avoids this. Both servers and keys are hashed onto the same
        circular range of values (the ring). A key belongs to the first server found by walking clockwise from the
        key&apos;s position.
      </Text>

      <CodeBlock code={RING_DIAGRAM} title="Hash ring" hasLanguageLabel={false} width="100%" size="sm" />

      <Text as="p" display="block">
        When a node joins, it takes over only the keys between itself and its counter-clockwise neighbour. When a node
        leaves, only its keys move to the next node. With K keys and N nodes, about <Code>K/N</Code> keys move. In the
        example above, adding the fifth node moves about 200,000 keys instead of 800,000.
      </Text>
      <Text as="p" display="block">
        With only a few points on the ring, the arcs between nodes are uneven and one node can own far more keys than
        the others. Real systems place each physical node at many positions, called{" "}
        <Text weight="semibold">virtual nodes</Text>. Systems such as Cassandra and DynamoDB-style stores use this to
        even out load and to spread a failed node&apos;s keys across many survivors instead of one neighbour.
      </Text>

      <ConsistentHashingSimulator />

      <Divider />

      <Heading level={2} id="delivery-guarantees">
        4. Message queues and delivery guarantees
      </Heading>
      <Text as="p" display="block">
        Brokers such as Kafka and RabbitMQ let services communicate without waiting on each other. Networks drop
        packets and consumers crash, so every pipeline has to pick what happens when an acknowledgement goes missing.
      </Text>

      <VStack gap={3}>
        <Card>
          <VStack gap={2}>
            <HStack gap={2} justify="between" align="center" wrap="wrap">
              <Heading level={3}>At-most-once</Heading>
              <Badge label="No retries" />
            </HStack>
            <Text type="supporting" color="secondary" display="block">
              The message is sent once and never retried, or the consumer acknowledges it before processing. If
              anything fails, the message is lost. This is acceptable for metrics samples or presence updates where a
              gap is harmless.
            </Text>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <HStack gap={2} justify="between" align="center" wrap="wrap">
              <Heading level={3}>At-least-once</Heading>
              <Badge label="Retries + idempotency" />
            </HStack>
            <Text type="supporting" color="secondary" display="block">
              The producer retries until the broker acknowledges, and the consumer acknowledges only after it has
              finished processing. Nothing is lost, but a crash between &quot;processed&quot; and &quot;acked&quot;
              means the same message arrives again.
            </Text>
            <Text type="supporting" color="secondary" display="block">
              <Text weight="semibold">The fix:</Text> make consumers idempotent, so handling a message twice leaves the
              same state as handling it once. A common pattern stores each event ID under a unique constraint in the
              same transaction as the side effect.
            </Text>
          </VStack>
        </Card>

        <Card>
          <VStack gap={2}>
            <HStack gap={2} justify="between" align="center" wrap="wrap">
              <Heading level={3}>Exactly-once (effectively once)</Heading>
              <Badge label="Transactions" />
            </HStack>
            <Text type="supporting" color="secondary" display="block">
              A network cannot guarantee a message is delivered exactly once. What systems provide is exactly-once
              processing: duplicates may arrive, but their effect is applied once. Kafka&apos;s idempotent producers
              and transactions give this for read-process-write pipelines that stay inside Kafka. Once the side
              effect leaves Kafka (a database write, an email, a payment API call), you are back to at-least-once
              plus idempotency.
            </Text>
          </VStack>
        </Card>
      </VStack>

      <CodeBlock language="sql" title="Idempotent consumer" width="100%" code={IDEMPOTENT_CONSUMER} />

      <Text as="p" display="block">
        If the same event is delivered twice, the second <Code>INSERT</Code> fails, the transaction rolls back, and the
        consumer can ack the duplicate without charging the account again.
      </Text>

      <Divider />

      <Heading level={2} id="consensus-and-replication">
        5. Consensus and the replicated log
      </Heading>
      <Text as="p" display="block">
        Replicating data across servers removes the single point of failure, but creates a new question: when copies
        disagree, which one is right? Consensus protocols such as <Text weight="semibold">Raft</Text> and{" "}
        <Text weight="semibold">Paxos</Text> answer it by making a majority of nodes agree on an ordered log of
        operations. etcd, Consul, and the metadata layers of many databases are built on them.
      </Text>

      <Heading level={3}>How a Raft write commits</Heading>
      <List listStyle="decimal">
        <ListItem label={<>Nodes elect one leader for the current term. All writes go through it.</>} />
        <ListItem label={<>The leader appends the command to its log and sends it to the followers.</>} />
        <ListItem
          label={
            <>
              Once a majority of the cluster, counting the leader, has stored the entry, the leader marks it
              committed.
            </>
          }
        />
        <ListItem
          label={<>The leader applies the entry to its state machine and replies to the client.</>}
        />
        <ListItem label={<>Followers learn the commit index in later messages and apply the entry too.</>} />
      </List>
      <Text as="p" display="block">
        Followers expect regular heartbeats from the leader. If one hears nothing before its randomized election
        timeout, it starts an election for a new term. A candidate wins only with votes from a majority, and only if
        its log is at least as up to date as theirs, so a new leader always has every committed entry.
      </Text>
      <Text as="p" display="block">
        The majority rule sets the fault tolerance. A cluster of 2f + 1 nodes survives f failures: 3 nodes tolerate 1,
        5 tolerate 2. Adding a fourth node to a three-node cluster does not help, because a majority of 4 is 3, so it
        still tolerates only one failure. During a network partition, only the side with a majority can commit
        writes. The minority side stops accepting them instead of creating a second, conflicting history.
      </Text>

      <Divider />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Load balancing without health checks.</Text> The balancer keeps sending a share
              of traffic to a dead server, and users see intermittent errors.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Invalidating the cache before the database write.</Text> A reader can refill
              the cache with the old value in between. Write the database first, then delete the key.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Using the same TTL for every key.</Text> Keys loaded together expire together and
              cause a stampede on a schedule.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Sharding with <Code>hash % N</Code> and then resizing.</Text> Most keys move at
              once. Plan for consistent hashing, or a fixed number of logical shards mapped to machines, from the
              start.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Trusting &quot;exactly-once&quot; across system boundaries.</Text> Assume
              duplicates and make every consumer idempotent.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Running consensus on an even number of nodes.</Text> Four nodes cost more than
              three and tolerate the same single failure.
            </>
          }
        />
      </List>

      <Heading level={2} id="key-takeaways">
        Key takeaways
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              Use <Text weight="semibold">L4 balancing</Text> for raw throughput and non-HTTP protocols; use{" "}
              <Text weight="semibold">L7 balancing</Text> when routing depends on the request itself.
            </>
          }
        />
        <ListItem
          label={
            <>
              Pick a caching strategy by what you can afford to lose: stale reads (cache-aside), slower writes
              (write-through), or unflushed writes (write-behind).
            </>
          }
        />
        <ListItem
          label={
            <>
              Protect hot keys from <Text weight="semibold">stampedes</Text> with request coalescing, TTL jitter, and
              early refresh.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Consistent hashing</Text> with virtual nodes moves about <Code>K/N</Code> keys
              when the cluster changes, instead of nearly all of them.
            </>
          }
        />
        <ListItem
          label={
            <>
              Design pipelines as <Text weight="semibold">at-least-once with idempotent consumers</Text>. That is how
              &quot;exactly-once&quot; is achieved in practice.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Raft</Text> commits an entry once a majority stores it; a cluster of 2f + 1
              nodes survives f failures.
            </>
          }
        />
      </List>
    </ArticleShell>
  );
}
