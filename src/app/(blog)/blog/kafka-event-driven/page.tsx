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

const article = getArticle("kafka-event-driven")!;
export const metadata: Metadata = buildArticleMetadata(article);

const semanticsRows = [
  {
    id: "at-most-once",
    name: "At-most-once",
    how: "Commit the offset, then process",
    crash: "Crash after commit: the event is skipped",
    use: "Metrics where a small loss is acceptable",
  },
  {
    id: "at-least-once",
    name: "At-least-once",
    how: "Process, then commit the offset",
    crash: "Crash before commit: the event is processed again",
    use: "The default for most services, with idempotent handlers",
  },
  {
    id: "exactly-once",
    name: "Exactly-once (in Kafka)",
    how: "Transactional producer writes output and offsets atomically",
    crash: "Aborted transaction is invisible to read_committed consumers",
    use: "Kafka-to-Kafka stream processing",
  },
];

const semanticsColumns = [
  { key: "name" as const, header: "Guarantee" },
  { key: "how" as const, header: "How it is achieved" },
  { key: "crash" as const, header: "What a crash does" },
  { key: "use" as const, header: "Typical use" },
];

export default function KafkaEventDrivenPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        An order service calls the payment, inventory, email and analytics services
        synchronously after every purchase. When the email provider slows down, checkout
        slows down. When analytics deploys, orders fail. Every new team that needs to know
        about orders asks the order team to add another call. The order service has
        become responsible for the uptime of everything downstream of it.
      </Text>
      <Text as="p" display="block">
        Event-driven architecture reverses that dependency. The order service records the
        fact <Code>OrderPlaced</Code> once, in a durable log, and moves on. Each
        downstream service reads the log at its own pace. Apache Kafka is the most common
        implementation of that log. This guide explains Kafka from the storage model up:
        partitions and offsets, consumer groups, replication and acknowledgements,
        delivery guarantees, and the design mistakes that cause most production
        incidents.
      </Text>

      <Heading level={2} id="mental-model">
        The mental model: a replicated, partitioned log
      </Heading>
      <Text as="p" display="block">
        Kafka is not a queue that deletes messages once they are read. It is an{" "}
        <Text weight="semibold">append-only log</Text>. Producers append records to the
        end. Each record gets a sequential <Text weight="semibold">offset</Text>. Consumers
        read from an offset forward and remember how far they got. Reading does not
        remove anything; records are deleted only by retention policy (by default after
        seven days, <Code>retention.ms=604800000</Code>) or replaced by key under log
        compaction.
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              A <Text weight="semibold">topic</Text> is a named stream, such as{" "}
              <Code>orders</Code>.
            </>
          }
        />
        <ListItem
          label={
            <>
              A topic is split into <Text weight="semibold">partitions</Text>. Each
              partition is an independent ordered log stored on a broker. Partitions are
              the unit of parallelism, ordering and replication.
            </>
          }
        />
        <ListItem
          label={
            <>
              A record has an optional <Text weight="semibold">key</Text>. The default
              partitioner hashes the key (murmur2) modulo the partition count, so all
              records with the same key land in the same partition, in order.
            </>
          }
        />
        <ListItem
          label={
            <>
              Since Kafka 4.0, cluster metadata is managed by Kafka's own Raft-based
              controller quorum (KRaft); ZooKeeper is no longer used.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Because the log is retained, a new consumer can start from the beginning and
        rebuild its state, a buggy consumer can be rewound and replayed, and five services
        can read the same events without the producer knowing any of them exist.
      </Text>

      <Heading level={2} id="ordering-and-keys">
        Ordering is per partition, so choose keys deliberately
      </Heading>
      <Text as="p" display="block">
        Kafka guarantees order <Text weight="semibold">within a partition only</Text>. If{" "}
        <Code>OrderPlaced</Code> and <Code>OrderCancelled</Code> for order 981 land in
        different partitions, a consumer can see the cancellation first. Keying by{" "}
        <Code>order_id</Code> puts every event for that order in one partition, which
        preserves its sequence while orders for different customers still spread across
        partitions.
      </Text>
      <Text as="p" display="block">
        The key is a trade-off between ordering scope and load balance. Key by{" "}
        <Code>tenant_id</Code> and one large tenant generating 40% of traffic makes one
        partition, and the one consumer reading it, carry 40% of the load. Key by a random
        value and load is perfectly even, but you lose any ordering. Pick the narrowest
        entity whose events must stay ordered.
      </Text>
      <Banner
        status="warning"
        title="Adding partitions changes where keys go"
        description="hash(key) % 12 and hash(key) % 24 differ, so after an increase new events for a key may land in a different partition from its old events. Kafka cannot reduce the partition count at all. Size partitions up front."
      />

      <Heading level={2} id="consumer-groups">
        Consumer groups and scaling
      </Heading>
      <Text as="p" display="block">
        Consumers that share a <Code>group.id</Code> form a consumer group. Kafka assigns
        each partition to exactly one consumer in the group, so the group processes each
        record once, in partition order. Different groups are fully independent: billing
        and analytics each have their own offsets and each see every event.
      </Text>
      <List listStyle="disc">
        <ListItem label={<>12 partitions, 4 consumers: each consumer reads 3 partitions.</>} />
        <ListItem label={<>12 partitions, 12 consumers: one partition each, maximum parallelism.</>} />
        <ListItem
          label={<>12 partitions, 16 consumers: 4 consumers sit idle. The partition count caps parallelism.</>}
        />
      </List>
      <Text as="p" display="block">
        When consumers join, leave or crash, the group{" "}
        <Text weight="semibold">rebalances</Text> partitions among the members. A
        consumer that does not call <Code>poll()</Code> within{" "}
        <Code>max.poll.interval.ms</Code> (default 5 minutes) is considered dead and its
        partitions are taken away, even if it is alive and busy. A slow handler can
        therefore cause a rebalance loop: it is kicked out, its partitions move, the batch
        is reprocessed elsewhere, and it happens again. The cooperative sticky assignor
        reduces the disruption by moving only the partitions that need to move.
      </Text>

      <Heading level={2} id="sizing-example">
        A worked sizing example
      </Heading>
      <Text as="p" display="block">
        Suppose peak traffic is 50,000 events per second at 1 KB each, which is 50 MB/s
        into the topic. Load testing shows one consumer instance processes about 2,000
        events per second, because each event needs a database write.
      </Text>
      <List listStyle="decimal">
        <ListItem
          label={<>Consumers needed at peak: 50,000 / 2,000 = 25. Partitions must be at least 25.</>}
        />
        <ListItem
          label={
            <>
              Add headroom for growth and catch-up after an outage: choose 48. After a
              one-hour outage, 48 consumers at 2,000 events per second process 96,000 per
              second, so the 180 million event backlog clears in about an hour while
              live traffic keeps arriving.
            </>
          }
        />
        <ListItem
          label={
            <>
              Storage for 7 days: 50 MB/s × 604,800 s ≈ 30 TB. With a replication factor of
              3 that is about 91 TB on disk across the cluster, before compression. LZ4 or
              zstd on JSON commonly cuts this by more than half.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        The numbers drive design decisions. If 91 TB is too much, shorten retention,
        compress, or move older data to tiered storage. If the consumer is the
        bottleneck, batch the database writes before adding partitions.
      </Text>

      <Heading level={2} id="durability">
        Durability: replication, acks and in-sync replicas
      </Heading>
      <Text as="p" display="block">
        Each partition has one leader replica and some followers. Producers write to the
        leader; followers copy from it. Followers that are caught up form the{" "}
        <Text weight="semibold">in-sync replica set</Text> (ISR). Three settings together
        decide whether an acknowledged write can be lost:
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Code>replication.factor=3</Code>: three copies of every partition, on three
              brokers.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Code>acks=all</Code> on the producer: the leader acknowledges only after
              every replica in the ISR has the record. <Code>acks=1</Code> acknowledges
              once the leader has it, so a leader crash before replication loses the
              write.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Code>min.insync.replicas=2</Code> on the topic: if the ISR shrinks below 2,
              writes with <Code>acks=all</Code> fail with{" "}
              <Code>NotEnoughReplicas</Code> instead of silently succeeding on a single
              copy.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        With all three, the cluster tolerates one broker failure without losing
        acknowledged writes and without blocking producers. Lose a second broker holding
        that partition and producers block rather than accept under-replicated data. That
        is the CP choice described in{" "}
        <Link href="/blog/cap-theorem-consistency">the CAP theorem guide</Link>.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`# Create a durable topic
kafka-topics.sh --bootstrap-server localhost:9092 --create \\
  --topic orders --partitions 48 --replication-factor 3 \\
  --config min.insync.replicas=2 \\
  --config retention.ms=604800000

# Produce keyed records from the terminal (key:value per line)
kafka-console-producer.sh --bootstrap-server localhost:9092 --topic orders \\
  --property parse.key=true --property key.separator=:
# 981:{"type":"OrderPlaced","order_id":981,"total":4200}

# Read from the beginning, printing keys and partitions
kafka-console-consumer.sh --bootstrap-server localhost:9092 --topic orders \\
  --from-beginning --property print.key=true --property print.partition=true

# Per-partition lag for a consumer group
kafka-consumer-groups.sh --bootstrap-server localhost:9092 \\
  --describe --group billing`}
      />
      <Text as="p" display="block">
        The <Code>LAG</Code> column in the last command is the gap between the newest
        offset in each partition and the group's committed offset. It is the single most
        useful Kafka metric. Steady lag is fine; growing lag means consumers are slower
        than producers.
      </Text>

      <Heading level={2} id="delivery-guarantees">
        Delivery guarantees, precisely
      </Heading>
      <Text as="p" display="block">
        Delivery semantics depend on when the consumer commits its offset relative to
        doing the work.
      </Text>
      <Table data={semanticsRows} columns={semanticsColumns} idKey="id" density="compact" />
      <Text as="p" display="block">
        Exactly-once in Kafka covers reading from Kafka and writing to Kafka. The moment a
        consumer charges a card, sends an email or writes to Postgres, the external side
        effect is outside the transaction. For those, use at-least-once delivery and make
        the handler <Text weight="semibold">idempotent</Text>: record each event ID in the
        same database transaction as the effect, with a unique constraint, and skip IDs
        already seen.
      </Text>
      <CodeBlock
        language="python"
        width="100%"
        code={`import json
from confluent_kafka import Consumer, Producer

producer = Producer({
    "bootstrap.servers": "localhost:9092",
    "acks": "all",
    "enable.idempotence": True,   # no duplicates from producer retries
    "compression.type": "zstd",
})

def publish_order_placed(order: dict) -> None:
    event = {"event_id": order["event_id"], "type": "OrderPlaced", **order}
    producer.produce("orders", key=str(order["order_id"]),
                     value=json.dumps(event))
    producer.flush()

consumer = Consumer({
    "bootstrap.servers": "localhost:9092",
    "group.id": "billing",
    "enable.auto.commit": False,      # commit only after the work is done
    "auto.offset.reset": "earliest",
})
consumer.subscribe(["orders"])

while True:
    msg = consumer.poll(1.0)
    if msg is None:
        continue
    if msg.error():
        print("consumer error:", msg.error())
        continue
    event = json.loads(msg.value())
    with db.transaction() as tx:
        # INSERT ... ON CONFLICT DO NOTHING returns 0 rows for a duplicate
        if tx.insert_processed_event(event["event_id"]):
            tx.create_invoice(event)
    consumer.commit(message=msg, asynchronous=False)`}
      />
      <Text as="p" display="block">
        Here <Code>db</Code> stands for your database layer. If the process crashes after
        the transaction but before the commit, the event is redelivered, the insert into
        the processed-events table conflicts, and no second invoice is created.
      </Text>

      <Heading level={2} id="outbox">
        The dual-write problem and the outbox pattern
      </Heading>
      <Text as="p" display="block">
        The producer above has a hidden bug when used from the order service. It writes
        the order to Postgres and then publishes to Kafka. If the process dies between the
        two, the order exists but no event was ever sent. Reverse the order and you can
        publish an event for an order that was rolled back. Two systems cannot be updated
        atomically without a distributed transaction.
      </Text>
      <Text as="p" display="block">
        The <Text weight="semibold">transactional outbox</Text> fixes this. In the same
        database transaction that creates the order, insert a row into an{" "}
        <Code>outbox</Code> table describing the event. A separate relay, commonly
        Debezium reading the database's change log, publishes outbox rows to Kafka. The
        order and its event now commit or roll back together, and the relay gives
        at-least-once delivery, which the idempotent consumer already handles.
      </Text>
      <CodeBlock
        language="sql"
        width="100%"
        code={`BEGIN;
INSERT INTO orders (id, customer_id, total_cents) VALUES (981, 17, 4200);
INSERT INTO outbox (id, aggregate_id, type, payload)
VALUES (gen_random_uuid(), 981, 'OrderPlaced',
        '{"order_id": 981, "customer_id": 17, "total_cents": 4200}');
COMMIT;`}
      />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Too few partitions.</Text> You cannot reduce them
              later and increasing them remaps keys. Size for peak plus catch-up headroom.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Hot partitions from skewed keys.</Text> Check
              per-partition throughput, not just topic totals.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Auto-commit with side effects.</Text>{" "}
              <Code>enable.auto.commit=true</Code> commits on a timer, which can commit
              offsets for records not yet processed. A crash then skips them.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">acks=1 or min.insync.replicas=1 for important
              data.</Text>{" "}
              Both allow an acknowledged write to exist on only one disk.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Blocking on a poison message.</Text> One record that
              always fails stalls its whole partition. After a bounded number of retries,
              send it to a dead-letter topic with the error and move on.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Large messages.</Text> The broker default limit is
              about 1 MB. Store large payloads in object storage and publish a reference.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">No schema discipline.</Text> Events are a public API.
              Use a schema registry with Avro, Protobuf or JSON Schema and only make
              backward-compatible changes, such as adding optional fields.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Using Kafka for request/response.</Text> If the
              caller needs an answer now, an HTTP or gRPC call is simpler and easier to
              debug.
            </>
          }
        />
      </List>

      <Heading level={2} id="recap">
        Recap checklist
      </Heading>
      <List listStyle="disc">
        <ListItem label={<>Kafka is a retained, partitioned log; consumers track offsets and can replay.</>} />
        <ListItem label={<>Ordering holds within a partition; key by the entity whose events must stay in order.</>} />
        <ListItem label={<>Partition count caps consumer parallelism; size it from measured per-consumer throughput.</>} />
        <ListItem label={<>For durability: replication factor 3, <Code>acks=all</Code>, <Code>min.insync.replicas=2</Code>.</>} />
        <ListItem label={<>Disable auto-commit, commit after processing, and make handlers idempotent.</>} />
        <ListItem label={<>Use the outbox pattern instead of writing to the database and Kafka separately.</>} />
        <ListItem label={<>Alert on consumer lag growth, and route poison messages to a dead-letter topic.</>} />
      </List>
      <Text as="p" display="block">
        Kafka is also the usual transport for cache invalidation driven by change data
        capture, covered in{" "}
        <Link href="/blog/redis-caching">Redis caching patterns</Link>. For where a log
        fits among the other building blocks of a backend, see{" "}
        <Link href="/blog/system-design-internals">system design internals</Link>.
      </Text>
    </ArticleShell>
  );
}
