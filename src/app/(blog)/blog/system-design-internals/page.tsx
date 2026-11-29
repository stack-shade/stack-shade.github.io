import React from "react";
import { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading"
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { ArticleShell } from "@/components/article-shell";
import { LoadBalancerSimulator } from "@/components/load-balancer-simulator";
import { ConsistentHashingSimulator } from "@/components/consistent-hashing-simulator";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("system-design-internals")!;

export const metadata: Metadata = buildArticleMetadata(article);

export default function ArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        When a software system transitions from handling a few hundred requests a second to millions, the primary bottleneck shifts from writing efficient code to coordinate resource communications. Scaling is, at its core, the study of managing bottlenecks, reducing latency, and ensuring data consensus across network boundaries.
      </Text>
      <Text as="p" display="block">
        In this visual deep dive, we will break down the crucial layers of high-scale distributed systems: load balancers, cache consistency patterns, consistent hashing rings, messaging guarantees, and consensus algorithms.
      </Text>

      <Divider />

      {/* Section 1: Load Balancing */}
        <Heading level={2}>1. Load Balancing: Layer 4 vs Layer 7 Routing</Heading>
        <Text as="p" display="block">
          Load balancers act as traffic cops, distributing requests across web servers. However, they route traffic at different abstraction levels of the OSI model:
        </Text>

        <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
          <Card>
            <VStack gap={2}>
              <Badge label="Layer 4 (Transport)" />
              <Heading level={3}>L4 Routing (TCP/UDP)</Heading>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">How it works:</Text> Operates at the transport layer, inspecting packet IP addresses and port numbers. It does not parse the application payloads.
              </Text>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">Pros:</Text> Extremely fast, low CPU consumption, secures TCP connections directly.
              </Text>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">Cons:</Text> Cannot route based on HTTP paths, cookies, or headers. No smart SSL termination.
              </Text>
            </VStack>
          </Card>

          <Card>
            <VStack gap={2}>
              <Badge label="Layer 7 (Application)" />
              <Heading level={3}>L7 Routing (HTTP/HTTPS)</Heading>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">How it works:</Text> Operates at the application layer. Parses full HTTP headers, cookies, query parameters, and payload data.
              </Text>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">Pros:</Text> Smart routing (e.g., routing <Code>/api</Code> to service A, <Code>/static</Code> to CDN), SSL termination, header injection.
              </Text>
              <Text type="supporting" color="secondary" display="block">
                <Text weight="semibold">Cons:</Text> Higher latency, CPU intensive (decrypts SSL packets to read payloads).
              </Text>
            </VStack>
          </Card>
        </Grid>

        {/* L4 vs L7 Diagram */}
        <Card variant="muted">
          <VStack gap={3} align="center">
          <Text type="code" color="secondary">Layer 4 vs Layer 7 Architecture Flow</Text>
          <svg viewBox="0 0 600 200" className="w-full max-w-lg text-foreground fill-none stroke-current" strokeWidth="1.5">
            {/* L4 Path */}
            <text x="10" y="45" fontSize="10" className="font-mono stroke-none fill-muted-foreground">Client Packets</text>
            <rect x="10" y="60" width="70" height="35" rx="5" />
            <text x="45" y="80" fontSize="10" textAnchor="middle" className="stroke-none fill-foreground">Clients</text>

            <path d="M 80 77 L 160 77" strokeDasharray="3 3" />
            <polygon points="160,77 155,74 155,80" className="fill-foreground" />

            <rect x="160" y="30" width="100" height="35" rx="5" />
            <text x="210" y="52" fontSize="9" textAnchor="middle" className="stroke-none fill-foreground">L4 Load Balancer</text>
            <text x="210" y="61" fontSize="7" textAnchor="middle" className="stroke-none fill-muted-foreground">IP/TCP Headers Only</text>

            <path d="M 260 47 L 380 47" />
            <polygon points="380,47 375,44 375,50" className="fill-foreground" />

            {/* L7 Path */}
            <path d="M 80 77 L 160 137" strokeDasharray="3 3" />
            <polygon points="160,137 154,133 158,139" className="fill-foreground" />

            <rect x="160" y="120" width="100" height="35" rx="5" />
            <text x="210" y="142" fontSize="9" textAnchor="middle" className="stroke-none fill-foreground">L7 Load Balancer</text>
            <text x="210" y="151" fontSize="7" textAnchor="middle" className="stroke-none fill-muted-foreground">Parses HTTP Headers</text>

            <path d="M 260 137 L 380 137" />
            <polygon points="380,137 375,134 375,140" className="fill-foreground" />

            {/* Backend Servers */}
            <rect x="380" y="30" width="110" height="35" rx="5" />
            <text x="435" y="52" fontSize="9" textAnchor="middle" className="stroke-none fill-foreground">App Server Pool A</text>

            <rect x="380" y="120" width="110" height="35" rx="5" />
            <text x="435" y="142" fontSize="9" textAnchor="middle" className="stroke-none fill-foreground">App Server Pool B</text>
          </svg>
          </VStack>
        </Card>

        <Text as="p" display="block">
          Experiment below with how different load balancer algorithms distribute traffic to backends:
        </Text>

        <LoadBalancerSimulator />

      <Divider />

      {/* Section 2: Caching */}
        <Heading level={2}>2. Caching Strategies: Cache-Aside vs Write-Behind</Heading>
        <Text as="p" display="block">
          Caching is the single most effective way to optimize database load, but it introduces the hardest problem in computer science: cache invalidation.
        </Text>

        <VStack gap={3}>
          <Card>
            <VStack gap={2}>
              <Heading level={3}>A. Cache-Aside (Lazy Loading)</Heading>
              <Text type="supporting" color="secondary" display="block">
              The application queries the cache first. If there is a cache miss, it reads the data from the database, writes it to the cache, and returns it to the client.
              <br />
              <em>Tradeoff:</em> Cache misses suffer double-query latency. Data can become stale if updates go directly to the DB without purging cache.
              </Text>
            </VStack>
          </Card>

          <Card>
            <VStack gap={2}>
              <Heading level={3}>B. Write-Behind (Write-Back)</Heading>
              <Text type="supporting" color="secondary" display="block">
              The application writes data directly to the cache. An asynchronous worker or queue subsequently syncs this cache change back to the database.
              <br />
              <em>Tradeoff:</em> Extremely low write latency, but if the cache crashes before the data syncs to the DB, data is lost.
              </Text>
            </VStack>
          </Card>
        </VStack>

        <Banner
          status="warning"
          title="Advanced bug: the cache stampede (thundering herd)"
          description="When a hot cache key expires, thousands of concurrent requests might hit the cache simultaneously, see a miss, and query the database at the exact same moment. This can easily trigger database lockouts."
        />
        <CodeBlock language="go" title="Single-flight mutex" width="100%" code={`// Mitigating Cache Stampede using Single-Flight / Mutex Locking
func FetchHotKey(key string) (Data, error) {
  val, ok := Cache.Get(key)
  if ok { return val, nil }

  // Lock so only 1 thread fetches from DB
  Mutex.Lock(key)
  defer Mutex.Unlock(key)

  // Double-check cache inside lock
  val, ok = Cache.Get(key)
  if ok { return val, nil }

  dbVal := Database.Query(key)
  Cache.Set(key, dbVal, expire)
  return dbVal, nil
}`} />

      <Divider />

      {/* Section 3: Consistent Hashing */}
        <Heading level={2}>3. Sharding & Consistent Hashing Rings</Heading>
        <Text as="p" display="block">
          When a database grows too large for a single machine, we shard (partition) it. However, simple sharding algorithms like <Code>Hash(key) % N</Code> (where N is the number of database servers) have a critical flaw: if N changes (adding/removing a node), almost all keys map to new servers. This triggers a massive database query cascade as cache hit rates drop to zero.
        </Text>
        <Text as="p" display="block">
          <Text weight="semibold">Consistent Hashing</Text> solves this by mapping both servers and keys onto a circular ring (hash ring):
        </Text>

        {/* Hash Ring SVG Diagram */}
        <Card variant="muted">
          <VStack gap={3} align="center">
          <Text type="code" color="secondary">The 360° Consistent Hashing Ring</Text>
          <svg viewBox="0 0 300 300" className="w-64 h-64 text-foreground fill-none stroke-current" strokeWidth="1.5">
            <circle cx="150" cy="150" r="100" strokeDasharray="3 3" />

            <circle cx="150" cy="50" r="8" className="fill-foreground" />
            <text x="150" y="38" fontSize="8" textAnchor="middle" className="stroke-none fill-foreground font-semibold font-mono">Node A</text>

            <circle cx="236" cy="200" r="8" className="fill-foreground" />
            <text x="250" y="204" fontSize="8" className="stroke-none fill-foreground font-semibold font-mono">Node B</text>

            <circle cx="64" cy="200" r="8" className="fill-foreground" />
            <text x="50" y="204" fontSize="8" textAnchor="end" className="stroke-none fill-foreground font-semibold font-mono">Node C</text>

            <circle cx="200" cy="70" r="4" className="fill-muted-foreground" />
            <text x="210" y="73" fontSize="8" className="stroke-none fill-muted-foreground font-mono">Key 1 (routes to B)</text>

            <circle cx="95" cy="90" r="4" className="fill-muted-foreground" />
            <text x="90" y="85" fontSize="8" textAnchor="end" className="stroke-none fill-muted-foreground font-mono">Key 2 (routes to A)</text>

            <path d="M 200 70 A 100 100 0 0 1 236 200" strokeDasharray="2 2" />
            <polygon points="236,200 231,194 227,198" className="fill-foreground" />

            <path d="M 95 90 A 100 100 0 0 1 150 50" strokeDasharray="2 2" />
            <polygon points="150,50 144,55 149,57" className="fill-foreground" />
          </svg>
          </VStack>
        </Card>

        <Text as="p" display="block">
          Keys are hashed and mapped to a position on the ring. The system traverses clockwise to find the first server node. When a node is added or removed, only a fraction of keys (roughly <Code>K/N</Code>) need to be remapped to other nodes, leaving the rest of the database cluster unaffected.
        </Text>

        <ConsistentHashingSimulator />

      <Divider />

      {/* Section 4: Message Queues */}
        <Heading level={2}>4. Message Queues & Event Delivery Guarantees</Heading>
        <Text as="p" display="block">
          Event-driven microservices rely on message brokers like Kafka or RabbitMQ. When designing event pipelines, you must choose a delivery guarantee:
        </Text>

        <VStack gap={3}>
          <Card>
            <VStack gap={2}>
              <HStack gap={2} justify="between" align="center" wrap="wrap">
                <Heading level={3}>1. At-Most-Once Delivery</Heading>
                <Badge label="No Retries" />
              </HStack>
              <Text type="supporting" color="secondary" display="block">
              Messages are dispatched without confirmation. If a network blip occurs or a worker crashes, the event is permanently lost.
              </Text>
            </VStack>
          </Card>

          <Card>
            <VStack gap={2}>
              <HStack gap={2} justify="between" align="center" wrap="wrap">
                <Heading level={3}>2. At-Least-Once Delivery</Heading>
                <Badge label="Retries + Idempotency" />
              </HStack>
              <Text type="supporting" color="secondary" display="block">
              The producer keeps retrying until it receives an acknowledgment. This guarantees no message loss, but can deliver duplicates.
              <br />
              <Text weight="semibold">Architectural Solution:</Text> Workers must be <em>idempotent</em> (handling the same event twice results in the same state) by using unique idempotency keys inside a relational database table (e.g., <Code>transaction_id</Code> under a UNIQUE constraint).
              </Text>
            </VStack>
          </Card>

          <Card>
            <VStack gap={2}>
              <HStack gap={2} justify="between" align="center" wrap="wrap">
                <Heading level={3}>3. Exactly-Once Delivery</Heading>
                <Badge label="Transactions" />
              </HStack>
              <Text type="supporting" color="secondary" display="block">
              Guarantees that a message is processed exactly once by using transactional coordination (like Kafka&apos;s transaction API) between producer, broker, and consumer database. This is slow and complex, but crucial for financial structures.
              </Text>
            </VStack>
          </Card>
        </VStack>

      <Divider />

      {/* Section 5: Distributed Consensus */}
        <Heading level={2}>5. Distributed Consensus & Replication Log</Heading>
        <Text as="p" display="block">
          To avoid a single point of failure, data must be replicated across servers. But how do nodes agree on the state of data? This is solved by distributed consensus protocols like <Text weight="semibold">Raft</Text> or <Text weight="semibold">Paxos</Text>.
        </Text>
        <Text as="p" display="block">
          In Raft, one node is elected as the <Text weight="semibold">Leader</Text>, and all client writes go directly to it. The Leader appends the command to its log and broadcasts it to <Text weight="semibold">Follower</Text> nodes. Once a majority (quorum) of followers acknowledge the write, the Leader commits it and notifies the clients.
        </Text>
        <Text as="p" display="block">
          If the Leader crashes, the followers detect the missing heartbeat and elect a new leader automatically.
        </Text>

      <Divider />

      {/* Conclusion */}
        <Heading level={2}>Summary & Key Takeaways</Heading>
        <List listStyle="disc">
          <ListItem label={<>Choose <Text weight="semibold">Layer 4 Load Balancing</Text> for high packet speeds; choose <Text weight="semibold">Layer 7 Load Balancing</Text> for smart Application-routing.</>} />
          <ListItem label={<>Mitigate <Text weight="semibold">Cache Stampede</Text> by implementing a single-flight mutex locking strategy around database calls.</>} />
          <ListItem label={<>Leverage <Text weight="semibold">Consistent Hashing Rings</Text> when sharding relational or key-value database pools to ensure minimal keys remap during scaling events.</>} />
          <ListItem label={<>Always design for <Text weight="semibold">At-Least-Once event streams</Text> by implementing idempotent workers on consumer clusters.</>} />
        </List>
    </ArticleShell>
  );
}
