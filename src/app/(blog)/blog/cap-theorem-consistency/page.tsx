/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";

const article = getArticle("cap-theorem-consistency")!;
export const metadata: Metadata = buildArticleMetadata(article);

const modelRows = [
  {
    id: "linearizable",
    model: "Linearizable",
    promise: "Every read sees the latest completed write, as if there were one copy",
    cost: "Coordination on every operation; unavailable on the minority side of a partition",
    example: "etcd, ZooKeeper writes, Spanner",
  },
  {
    id: "sequential",
    model: "Sequential",
    promise: "All clients see operations in one order consistent with each client's program order",
    cost: "Still needs agreement on a single global order",
    example: "Rarely offered directly; useful as a reference model",
  },
  {
    id: "causal",
    model: "Causal",
    promise: "If B depends on A, everyone sees A before B; unrelated writes may differ in order",
    cost: "Tracking dependencies (vector clocks or similar)",
    example: "MongoDB causally consistent sessions",
  },
  {
    id: "ryw",
    model: "Read-your-writes",
    promise: "A client always sees its own earlier writes",
    cost: "Sticky routing or tracking a per-client write position",
    example: "Reading from the primary after a write",
  },
  {
    id: "monotonic",
    model: "Monotonic reads",
    promise: "A client never sees data go backwards in time",
    cost: "Pinning a client to one replica, or to a minimum position",
    example: "Session-pinned read replicas",
  },
  {
    id: "eventual",
    model: "Eventual",
    promise: "If writes stop, replicas converge eventually",
    cost: "Cheapest; the application handles stale and conflicting reads",
    example: "DNS, Cassandra at ONE, DynamoDB default reads",
  },
];

const modelColumns = [
  { key: "model" as const, header: "Model" },
  { key: "promise" as const, header: "What a client is promised" },
  { key: "cost" as const, header: "What it costs" },
  { key: "example" as const, header: "Where you meet it" },
];

export default function CapTheoremPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        You run a database with three replicas in three data centres. A fibre cut
        separates data centre C from A and B. Clients in C keep sending writes. The replica
        in C has two choices: accept the writes and risk disagreeing with A and B, or
        refuse them until the link comes back. There is no third option that keeps both
        promises. That forced choice, during a network partition, is all the CAP theorem
        says.
      </Text>
      <Text as="p" display="block">
        CAP is often taught as "pick two of three," which is misleading enough to cause
        real design errors. This guide states the theorem precisely, walks through what
        happens on each side of a partition, introduces the consistency models that
        actually show up in database documentation, and shows how quorums and leaders
        implement them.
      </Text>

      <Heading level={2} id="what-cap-says">
        What CAP actually says
      </Heading>
      <Text as="p" display="block">
        Eric Brewer stated the idea as a conjecture in 2000. Seth Gilbert and Nancy Lynch
        proved a formal version in 2002, using narrow definitions that are worth knowing:
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Consistency (C)</Text> means{" "}
              <Text weight="semibold">linearizability</Text>: every read returns the
              value of the most recent completed write, as if there were a single copy of
              the data. It is not the "C" in ACID, which is about application invariants.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Availability (A)</Text> means every request
              received by a non-failing node gets a non-error response. It is not "99.99%
              uptime"; a system that times out on the minority side of a partition is not
              available in the CAP sense even if the dashboard is green.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Partition tolerance (P)</Text> means the system
              keeps operating even when the network drops or delays an arbitrary number of
              messages between nodes.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        The theorem: in an asynchronous network where partitions can happen, no system
        can guarantee both C and A. Since you cannot choose to have no partitions (switches
        fail, cables get cut, GC pauses and overloaded nodes look exactly like dead links),
        P is not optional for anything running on more than one machine. The real choice
        is what to give up <Text weight="semibold">while a partition is happening</Text>:
        consistency (stay available, possibly return stale or conflicting data) or
        availability (stay correct, refuse some requests).
      </Text>
      <Banner
        status="info"
        title="'CA' is not a distributed design"
        description="A single-node database is 'CA' only because it has no network between replicas to partition. Once you replicate, you have to decide what happens when replicas cannot talk."
      />

      <Heading level={2} id="partition-walkthrough">
        A partition, step by step
      </Heading>
      <Text as="p" display="block">
        Use the opening example: replicas A, B and C, with C cut off. A client in C
        writes <Code>balance = 50</Code> to a key whose current value is 100, and a client
        in A then reads the same key.
      </Text>
      <Heading level={3}>CP behaviour</Heading>
      <Text as="p" display="block">
        A CP system requires a majority (2 of 3) to acknowledge a write before it counts.
        C can reach only itself, so it cannot form a majority. It rejects the write or
        blocks until a timeout. The client in C sees an error. A and B still form a
        majority, so clients on their side read and write normally. When the partition
        heals, C catches up from the others. Nothing ever disagreed, but clients in C were
        unavailable for the duration.
      </Text>
      <Heading level={3}>AP behaviour</Heading>
      <Text as="p" display="block">
        An AP system lets C accept the write locally. The client in A reads 100, which is
        stale. If another client in A writes <Code>balance = 80</Code> during the same
        partition, the system now has two conflicting versions. When the link comes back
        it must reconcile them using some rule: last-writer-wins by timestamp, keeping
        both as siblings for the application to merge, or a data type designed to merge
        automatically (a CRDT, such as a counter that sums per-replica increments).
      </Text>
      <Text as="p" display="block">
        Neither is wrong. A shopping cart that occasionally resurrects a removed item is a
        reasonable trade for never refusing "add to cart." A bank ledger that lets two data
        centres each approve a withdrawal of the full balance is not. The decision is made
        per operation, not per company. Many systems pick CP for money and inventory and
        AP for timelines, view counts and recommendations.
      </Text>

      <Heading level={2} id="consistency-models">
        Consistency is a spectrum
      </Heading>
      <Text as="p" display="block">
        CAP talks about only the strongest model. Real databases offer several weaker
        ones, and most application bugs come from not knowing which one you are getting.
        The table runs from strongest to weakest.
      </Text>
      <Table data={modelRows} columns={modelColumns} idKey="id" density="compact" />
      <Text as="p" display="block">
        Do not confuse linearizability with{" "}
        <Text weight="semibold">serializability</Text>. Serializability is a property of
        transactions: the result is equivalent to running them one at a time in some order.
        Linearizability is a property of single operations on single objects: that order
        must respect real time. A database can be serializable without being
        linearizable, and the combination of both is called strict serializability.
      </Text>
      <Text as="p" display="block">
        The session guarantees in the middle of the table are often all a user-facing
        feature needs. A user who edits a profile and refreshes expects to see the edit
        (read-your-writes) and does not expect it to flicker back to the old value on the
        next refresh (monotonic reads). Neither requires global coordination.
      </Text>

      <Heading level={2} id="quorums">
        Quorums: the arithmetic behind the choice
      </Heading>
      <Text as="p" display="block">
        Leaderless, Dynamo-style systems such as Cassandra replicate each key to N nodes
        and let you choose how many must respond to a write (W) and to a read (R). If{" "}
        <Code>R + W &gt; N</Code>, every read set overlaps every write set in at least one
        node, so a read can see the latest acknowledged write.
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Code>N=3, W=2, R=2</Code>: overlap guaranteed. Tolerates one replica down for
              both reads and writes. The common default.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Code>N=3, W=1, R=1</Code>: fastest and most available, no overlap. A read
              can miss a write that has been acknowledged.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Code>N=3, W=3, R=1</Code>: fast reads, but a single slow or failed replica
              blocks every write.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Quorum overlap is necessary but not sufficient for linearizability. Concurrent
        writes with last-writer-wins can still lose data, a write that fails after
        reaching one replica can be partly visible, and "sloppy quorums" with hinted
        handoff accept writes on nodes outside the key's normal replica set during
        failures. Treat <Code>QUORUM</Code> as "usually fresh," not as a proof.
      </Text>
      <CodeBlock
        language="sql"
        width="100%"
        code={`-- cqlsh: consistency level is chosen per session or per request
CONSISTENCY QUORUM;
INSERT INTO accounts (id, balance) VALUES (42, 50);
SELECT balance FROM accounts WHERE id = 42;

-- Multi-region: require a quorum in the local data centre only,
-- so a cross-region link failure does not block local traffic.
CONSISTENCY LOCAL_QUORUM;

-- Conditional write: uses Paxos, linearizable for this partition key,
-- and roughly four round trips instead of one.
UPDATE accounts SET balance = 30 WHERE id = 42 IF balance = 50;`}
      />
      <Heading level={3}>Leaders and majorities</Heading>
      <Text as="p" display="block">
        Consensus systems such as etcd (Raft), ZooKeeper (ZAB) and Consul take a different
        route. One elected leader orders all writes, and a write commits once a majority
        of nodes have it in their log. A cluster of 2f + 1 nodes tolerates f failures: 3
        nodes survive 1, 5 survive 2. Adding a fourth node to a three-node cluster does not
        help, because the majority rises from 2 to 3 and it still tolerates only one
        failure. When a partition splits the cluster, only the side with the majority can
        elect a leader, which is precisely the CP choice.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`# etcd: linearizable read (default). Confirmed through the leader's quorum.
etcdctl get /config/feature-flags --consistency=l

# Serializable read: answered from the local member, may be stale,
# but still works on the minority side of a partition.
etcdctl get /config/feature-flags --consistency=s

# DynamoDB: reads are eventually consistent unless you ask otherwise.
aws dynamodb get-item --table-name accounts \\
  --key '{"id": {"N": "42"}}' --consistent-read`}
      />

      <Heading level={2} id="pacelc-and-latency">
        PACELC: the trade-off you pay every day
      </Heading>
      <Text as="p" display="block">
        Partitions are rare. Latency is constant. Daniel Abadi's PACELC framing extends
        CAP: if there is a Partition, choose Availability or Consistency;{" "}
        <Text weight="semibold">Else</Text>, choose Latency or Consistency. Even with a
        healthy network, a linearizable write has to wait for other replicas.
      </Text>
      <Text as="p" display="block">
        Put numbers on it. Within one region, replicas in different availability zones are
        around 1 ms apart, so a majority write costs a millisecond or two. Spread the
        replicas across Virginia, Frankfurt and Singapore and a majority write needs at
        least one cross-region round trip, roughly 80 to 150 ms, before the client gets an
        acknowledgement. A checkout flow that does five sequential strongly consistent
        writes now spends over half a second on replication alone. That is why
        multi-region systems usually keep strong consistency within a region and
        replicate asynchronously between regions, or route each user's writes to a home
        region.
      </Text>

      <Heading level={2} id="failure-modes">
        Failure modes that look like CAP but are not
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Split brain.</Text> An old leader pauses for a long
              GC, a new leader is elected, and the old one wakes up still believing it is
              in charge. Raft prevents commits through term numbers, but external systems
              need <Text weight="semibold">fencing tokens</Text>: a monotonically
              increasing number checked by the storage layer, so writes from the stale
              leader are rejected.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Replica lag.</Text> A user updates a record on the
              primary, the next page reads from an asynchronous replica 300 ms behind,
              and the update appears to vanish. This is a read-your-writes violation, not
              a partition.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Clock skew with last-writer-wins.</Text> If node
              clocks differ by 200 ms, a later write stamped by a slow clock loses to an
              earlier write stamped by a fast one, and is silently discarded.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Ambiguous timeouts.</Text> A write that times out
              may or may not have committed. Retrying without an idempotency key can apply
              it twice. Always give mutating requests a client-generated ID the server can
              deduplicate on.
            </>
          }
        />
      </List>
      <CodeBlock
        language="python"
        width="100%"
        code={`import uuid
import requests

# Generate the key once per logical operation, and reuse it on every retry.
idempotency_key = str(uuid.uuid4())

for attempt in range(3):
    try:
        resp = requests.post(
            "https://api.example.com/transfers",
            json={"from": "acct_1", "to": "acct_2", "amount": 50},
            headers={"Idempotency-Key": idempotency_key},
            timeout=2,
        )
        resp.raise_for_status()
        break
    except requests.Timeout:
        continue  # safe: the server stores the key and returns the first result`}
      />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Claiming to be "CA."</Text> Any replicated system
              will see partitions. What matters is the documented behaviour when it does.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Labelling a whole database CP or AP.</Text> Most
              databases are tunable per request. Cassandra at <Code>ONE</Code> and at{" "}
              <Code>QUORUM</Code> behave very differently; so does MongoDB with{" "}
              <Code>w: 1</Code> versus <Code>w: "majority"</Code>.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Treating R + W &gt; N as linearizable.</Text> It
              narrows the window for stale reads but does not close it.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Using wall clocks to order events.</Text> Use
              database-assigned versions, logical clocks, or a consensus log.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Retrying writes without idempotency.</Text>{" "}
              Duplicate charges and double-sent emails usually come from here, not from
              exotic partition behaviour.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Running an even number of consensus nodes.</Text>{" "}
              Four nodes tolerate the same single failure as three, with more coordination
              cost.
            </>
          }
        />
      </List>

      <Heading level={2} id="recap">
        Recap checklist
      </Heading>
      <List listStyle="disc">
        <ListItem label={<>CAP is about behaviour during a partition: choose to refuse requests (CP) or to accept possible inconsistency (AP).</>} />
        <ListItem label={<>"Consistency" in CAP means linearizability, the strongest single-object model.</>} />
        <ListItem label={<>Pick the model per operation: money and uniqueness need coordination; counters and feeds rarely do.</>} />
        <ListItem label={<>For user-facing features, read-your-writes and monotonic reads cover most expectations.</>} />
        <ListItem label={<>Majority quorums of 2f + 1 nodes tolerate f failures; use odd cluster sizes.</>} />
        <ListItem label={<>Account for the latency cost of strong consistency, especially across regions (PACELC).</>} />
        <ListItem label={<>Give every retried write an idempotency key, and fence stale leaders.</>} />
      </List>
      <Text as="p" display="block">
        The same trade-off shows up one layer up, in caches that serve possibly stale data
        to stay fast; see{" "}
        <Link href="/blog/redis-caching">Redis caching patterns</Link>. For how
        asynchronous replication between services is built on an append-only log, read{" "}
        <Link href="/blog/kafka-event-driven">Kafka and event-driven architecture</Link>.
      </Text>
    </ArticleShell>
  );
}
