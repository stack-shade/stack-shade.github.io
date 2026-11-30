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

const article = getArticle("redis-caching")!;
export const metadata: Metadata = buildArticleMetadata(article);

const patternRows = [
  {
    id: "aside",
    pattern: "Cache-aside (lazy loading)",
    who: "Application reads cache, falls back to DB, fills cache",
    good: "Read-heavy data, cache is optional",
    risk: "Stale window after writes; stampede on cold keys",
  },
  {
    id: "read-through",
    pattern: "Read-through",
    who: "A cache library or proxy loads from the DB on a miss",
    good: "Centralising loading logic in one client",
    risk: "Same staleness as cache-aside, hidden inside a library",
  },
  {
    id: "write-through",
    pattern: "Write-through",
    who: "Every write goes to the DB and then the cache",
    good: "Data read soon after it is written",
    risk: "Slower writes; caches data nobody reads",
  },
  {
    id: "write-behind",
    pattern: "Write-behind (write-back)",
    who: "Write goes to the cache; DB is updated later in batches",
    good: "Very high write rates, counters, metrics",
    risk: "Data loss if the cache dies before the flush",
  },
];

const patternColumns = [
  { key: "pattern" as const, header: "Pattern" },
  { key: "who" as const, header: "Who writes the cache" },
  { key: "good" as const, header: "Good fit" },
  { key: "risk" as const, header: "Main risk" },
];

export default function RedisCachingPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Your product page makes four database queries and one call to a pricing service.
        At 200 requests per second it is fine. At 5,000 requests per second the database
        CPU sits at 90%, p99 latency climbs past a second, and adding read replicas buys
        you a few weeks. Most of those requests ask for the same few thousand products,
        and the answers change maybe once an hour. That is the problem a cache solves:
        stop recomputing answers that have not changed.
      </Text>
      <Text as="p" display="block">
        Redis is the usual tool for this because it keeps data in memory, answers simple
        commands in well under a millisecond, and has data structures beyond plain
        strings. This guide covers how to put it in front of a database without trading a
        load problem for a correctness problem: cache-aside, TTLs, eviction,
        invalidation races, stampedes, hot keys, and what happens when Redis itself
        goes down.
      </Text>

      <Heading level={2} id="why-cache">
        The arithmetic of a cache
      </Heading>
      <Text as="p" display="block">
        A cache is worth exactly as much as its hit rate. Take a service that receives
        10,000 reads per second. A Redis round trip inside the same availability zone
        costs roughly 0.3 ms. The database query it replaces costs about 15 ms.
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              At a <Text weight="semibold">95% hit rate</Text>, 500 reads per second
              reach the database. Average latency is 0.95 × 0.3 + 0.05 × (0.3 + 15) ≈
              1.05 ms.
            </>
          }
        />
        <ListItem
          label={
            <>
              At a <Text weight="semibold">99% hit rate</Text>, only 100 reads per second
              reach the database. Average latency drops to about 0.45 ms.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Moving from 95% to 99% looks like a four-point improvement, but it cuts database
        load by a factor of five. The reverse is also true: a deploy that flushes the
        cache, or a key format change that makes every key new, sends the full 10,000
        reads per second to a database sized for 500. Plan capacity for the miss path, not
        just the happy path.
      </Text>
      <Text as="p" display="block">
        Averages also hide the tail. With a 95% hit rate, one request in twenty pays the
        full database cost, so p95 latency is essentially your database latency. If a
        page makes ten independent cache lookups, the chance that all ten hit is 0.95^10 ≈
        60%, so 40% of page loads touch the database at least once.
      </Text>

      <Heading level={2} id="mental-model">
        A precise mental model
      </Heading>
      <Text as="p" display="block">
        Treat the cache as a{" "}
        <Text weight="semibold">disposable, possibly stale copy</Text> of data whose
        source of truth lives elsewhere. Three consequences follow from that sentence:
      </Text>
      <List listStyle="decimal">
        <ListItem
          label={
            <>
              Any key can disappear at any moment: through TTL expiry, eviction under
              memory pressure, a failover, or someone running <Code>FLUSHALL</Code>. Code
              must always be able to rebuild a value from the source.
            </>
          }
        />
        <ListItem
          label={
            <>
              Any value can be older than the database. The question is never "is the
              cache consistent?" but "how stale can this value be, and for how long?"
            </>
          }
        />
        <ListItem
          label={
            <>
              Redis executes commands one at a time on a single main thread. Each command
              is atomic, but a sequence of commands from your application is not, unless
              you use <Code>MULTI</Code>/<Code>EXEC</Code> or a Lua script.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        The single-threaded execution model is also why one slow command hurts everyone.{" "}
        <Code>KEYS *</Code> on a ten-million-key instance blocks every other client until
        it finishes. Use <Code>SCAN</Code> for iteration, and watch{" "}
        <Code>SLOWLOG GET</Code> for commands that take more than a few milliseconds.
      </Text>

      <Heading level={2} id="cache-aside">
        Cache-aside, done properly
      </Heading>
      <Text as="p" display="block">
        In cache-aside the application owns both paths. On a read it asks Redis first; on a
        miss it loads from the database and writes the result back with an expiry. The
        version below, using <Code>redis-py</Code>, handles the details that the
        three-line pseudocode usually skips: serialization, a versioned key name, TTL
        jitter, and caching "not found" so missing IDs do not hammer the database.
      </Text>
      <CodeBlock
        language="python"
        width="100%"
        code={`import json
import random

import redis

r = redis.Redis(host="localhost", port=6379, decode_responses=True,
                socket_timeout=0.05)  # 50 ms: a slow cache is worse than none

BASE_TTL = 300          # seconds
NOT_FOUND = "__nil__"   # sentinel for negative caching
NOT_FOUND_TTL = 30

def user_key(user_id: int) -> str:
    # Bump v2 -> v3 when the cached shape changes; old keys simply expire.
    return f"user:v2:{user_id}"

def get_user(user_id: int, db) -> dict | None:
    key = user_key(user_id)
    cached = r.get(key)
    if cached == NOT_FOUND:
        return None
    if cached is not None:
        return json.loads(cached)

    user = db.fetch_user(user_id)          # source of truth
    if user is None:
        r.set(key, NOT_FOUND, ex=NOT_FOUND_TTL)
        return None

    ttl = BASE_TTL + random.randint(-30, 30)   # +/-10% jitter
    r.set(key, json.dumps(user), ex=ttl)
    return user

def update_user_email(user_id: int, email: str, db) -> None:
    db.update_email(user_id, email)   # 1. write the source of truth
    r.delete(user_key(user_id))       # 2. invalidate, do not overwrite`}
      />
      <Text as="p" display="block">
        Notice the write path deletes the key instead of writing the new value. If two
        writers update the same user at nearly the same time, "set cache after DB write"
        can leave the older value in Redis: writer A updates the DB, writer B updates the
        DB, writer B sets the cache, writer A sets the cache last with stale data.
        Deleting is idempotent, so the order of deletes does not matter, and the next
        reader loads fresh data.
      </Text>
      <Text as="p" display="block">
        Cache-aside is one of several patterns. The table compares them.
      </Text>
      <Table data={patternRows} columns={patternColumns} idKey="id" density="compact" />

      <Heading level={2} id="ttl-and-eviction">
        TTLs and eviction are different mechanisms
      </Heading>
      <Text as="p" display="block">
        A <Text weight="semibold">TTL</Text> is a freshness policy you choose per key. A{" "}
        <Text weight="semibold">maxmemory policy</Text> is what Redis does when it runs
        out of room. Confusing them leads to surprises in both directions.
      </Text>
      <Heading level={3}>Choosing a TTL</Heading>
      <Text as="p" display="block">
        Start from the business question: how long can a user see an old value before it
        causes harm? A product description can be an hour stale. A stock count shown on a
        checkout page probably cannot be more than a few seconds stale. An account's
        permissions after an admin revokes access should not rely on TTL at all; delete
        the key explicitly. Then check the load side: a 5-second TTL on a key read 2,000
        times per second still means one database query every 5 seconds per key, which is
        cheap. A 5-second TTL on a million distinct keys each read once a minute gives
        you almost no hits.
      </Text>
      <Text as="p" display="block">
        Add jitter. If a batch job warms 100,000 keys with exactly{" "}
        <Code>EX 3600</Code>, they all expire in the same second an hour later. Spreading
        TTLs by ±10% turns that cliff into a slope.
      </Text>
      <Heading level={3}>How expiry actually happens</Heading>
      <Text as="p" display="block">
        Redis does not run a timer per key. An expired key is removed lazily when a client
        touches it, and an active cycle samples keys with TTLs several times a second,
        deleting the expired ones and repeating when a large fraction of the sample was
        expired. Expired keys therefore stop being returned immediately, but their memory
        may be reclaimed slightly later.
      </Text>
      <Heading level={3}>Eviction policies</Heading>
      <Text as="p" display="block">
        The default <Code>maxmemory-policy</Code> is <Code>noeviction</Code>: when memory
        is full, writes fail with an <Code>OOM</Code> error. That is right for a primary
        datastore and wrong for a cache. For a pure cache, use{" "}
        <Code>allkeys-lru</Code> or <Code>allkeys-lfu</Code>. LFU keeps keys that are read
        often even if they were not read in the last few seconds, which suits skewed
        workloads. The <Code>volatile-*</Code> variants only evict keys that have a TTL,
        which is useful when one instance mixes cache entries with data you cannot lose.
        LRU and LFU are approximations: Redis samples a handful of keys (
        <Code>maxmemory-samples</Code>, default 5) and evicts the best candidate among them.
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={`# Configure a 2 GB cache that evicts least-frequently-used keys
redis-cli CONFIG SET maxmemory 2gb
redis-cli CONFIG SET maxmemory-policy allkeys-lfu

# Write with a TTL, then inspect it
redis-cli SET product:v1:42 '{"name":"Desk lamp","price":3900}' EX 3600
redis-cli TTL product:v1:42          # -> 3600 (seconds left)
redis-cli TTL product:v1:missing     # -> -2 (key does not exist)
redis-cli SET counter 1
redis-cli TTL counter                # -> -1 (no expiry set)

# Hit rate and evictions since start
redis-cli INFO stats | grep -E 'keyspace_(hits|misses)|evicted_keys|expired_keys'`}
      />
      <Text as="p" display="block">
        Hit rate is <Code>keyspace_hits / (keyspace_hits + keyspace_misses)</Code>. If{" "}
        <Code>evicted_keys</Code> climbs steadily, the working set does not fit and TTL
        choices are being overridden by memory pressure. Size the instance from real
        numbers: one million entries of 1 KB is about 1 GB of values, plus per-key
        overhead in the range of tens of bytes, plus headroom for fragmentation and
        replication buffers.
      </Text>

      <Heading level={2} id="invalidation">
        Invalidation and the stale-write race
      </Heading>
      <Text as="p" display="block">
        Even "write DB, then delete key" has a race. It needs a slow reader:
      </Text>
      <List listStyle="decimal">
        <ListItem label={<>Reader misses the cache and reads version 1 from the database.</>} />
        <ListItem label={<>Writer updates the database to version 2 and deletes the key.</>} />
        <ListItem
          label={<>Reader, which was paused (GC, slow network), writes version 1 into the cache.</>}
        />
        <ListItem label={<>Every request now sees version 1 until the TTL expires.</>} />
      </List>
      <Text as="p" display="block">
        The window is small, and the TTL bounds the damage, which is one more reason never
        to cache without a TTL. When the window matters, there are three standard fixes:
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Delayed double delete.</Text> Delete the key, then
              delete it again a second or so later to remove any value a slow reader
              slipped in.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Versioned values.</Text> Store the row's version or{" "}
              <Code>updated_at</Code> with the value and only overwrite when the incoming
              version is newer, checked atomically in a Lua script.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Change data capture.</Text> Drive invalidation from
              the database's change log (for example with Debezium into{" "}
              <Link href="/blog/kafka-event-driven">Kafka</Link>) so every committed write
              triggers a delete, including writes from other services and scripts.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        The last point is the bigger lesson. Invalidation in application code only works
        if every writer goes through that code. A manual SQL fix, a migration, or a second
        service writing the same table will leave the cache stale until the TTL runs out.
      </Text>

      <Heading level={2} id="stampedes-and-hot-keys">
        Stampedes and hot keys
      </Heading>
      <Text as="p" display="block">
        A <Text weight="semibold">cache stampede</Text> (or dogpile) happens when a popular
        key expires and many requests miss at the same moment. If the homepage key is read
        3,000 times per second and the query that rebuilds it takes 200 ms, roughly 600
        requests run the same expensive query before the first one writes the result back.
        That spike arrives exactly when traffic is highest.
      </Text>
      <Heading level={3}>Fix 1: a rebuild lock</Heading>
      <Text as="p" display="block">
        Let one request rebuild while others wait briefly or serve a stale copy.{" "}
        <Code>SET ... NX PX</Code> creates the lock atomically with its own expiry, so a
        crashed holder cannot block rebuilds forever. The release checks a token so a
        holder whose lock already expired does not delete someone else's lock.
      </Text>
      <CodeBlock
        language="python"
        width="100%"
        code={`import json
import time
import uuid

RELEASE = r.register_script("""
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
""")

def get_or_rebuild(key: str, loader, ttl: int = 300) -> dict:
    cached = r.get(key)
    if cached is not None:
        return json.loads(cached)

    lock_key, token = f"lock:{key}", str(uuid.uuid4())
    if r.set(lock_key, token, nx=True, px=5000):     # we won the race
        try:
            value = loader()
            r.set(key, json.dumps(value), ex=ttl)
            return value
        finally:
            RELEASE(keys=[lock_key], args=[token])

    for _ in range(20):                                # others wait up to ~1 s
        time.sleep(0.05)
        cached = r.get(key)
        if cached is not None:
            return json.loads(cached)
    return loader()                                    # give up waiting`}
      />
      <Heading level={3}>Fix 2: refresh before expiry</Heading>
      <Text as="p" display="block">
        Store a soft expiry inside the value, longer hard TTL on the key. When a reader
        sees the soft expiry has passed, it serves the cached value and triggers a
        background refresh. A probabilistic variant (sometimes called XFetch) has each
        reader refresh early with a probability that rises as expiry approaches, so on
        average one request refreshes slightly ahead of time and no lock is needed.
      </Text>
      <Heading level={3}>Hot keys</Heading>
      <Text as="p" display="block">
        In Redis Cluster each key hashes to one of 16,384 slots and each slot lives on one
        primary. A single key read 80,000 times per second therefore lands on one node, no
        matter how many nodes you add. Find hot keys with{" "}
        <Code>redis-cli --hotkeys</Code> (requires an LFU policy) and big keys with{" "}
        <Code>redis-cli --bigkeys</Code>. Mitigations: keep a small in-process cache with
        a 1 to 5 second TTL in front of Redis for the hottest keys, or write N copies (
        <Code>config:v1:#0</Code> to <Code>config:v1:#7</Code>) and have readers pick one
        at random.
      </Text>

      <Heading level={2} id="data-structures">
        Use the right data structure
      </Heading>
      <Text as="p" display="block">
        Serializing everything to a JSON string works, but Redis can often do the work on
        the server and save a read-modify-write cycle:
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Hashes</Text> for objects whose fields change
              independently: <Code>HINCRBY cart:7 sku:42 1</Code> updates one field
              without rewriting the whole cart.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Sorted sets</Text> for rankings and time windows:{" "}
              <Code>ZADD leaderboard 1520 alice</Code>, then{" "}
              <Code>ZREVRANGE leaderboard 0 9 WITHSCORES</Code> returns the top ten in
              O(log N + 10).
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">INCR with EXPIRE</Text> for fixed-window rate
              limits: increment <Code>rl:user:7:202611291405</Code> and set a 60-second
              expiry on first use.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Sets</Text> for membership and tag-based
              invalidation: keep the keys that depend on a product in{" "}
              <Code>deps:product:42</Code> and delete them together on change.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        Keep values small. A 5 MB value takes milliseconds to serialize and transfer, and
        while Redis writes it to the socket other clients wait. If you need to cache a
        large blob, split it or put it in object storage and cache the pointer.
      </Text>

      <Heading level={2} id="failure-modes">
        When Redis is slow or down
      </Heading>
      <Text as="p" display="block">
        Decide in advance what the application does when the cache fails, because the
        default behaviour is usually the worst one. Without a socket timeout, a Redis node
        that stops responding makes every request hang until the client library gives up,
        which can be tens of seconds. With a timeout but no limit on fallback, every
        request "fails open" to the database at once, and a database sized for 5% of
        traffic receives 100%.
      </Text>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              Set a short timeout on cache calls, such as 20 to 50 ms, and treat a timeout
              as a miss.
            </>
          }
        />
        <ListItem
          label={
            <>
              Put a circuit breaker on the cache client so that after repeated failures
              you skip Redis entirely for a few seconds instead of paying the timeout on
              every call.
            </>
          }
        />
        <ListItem
          label={
            <>
              Limit concurrent database fallbacks (a semaphore or bulkhead) and shed load
              or serve degraded responses beyond that limit.
            </>
          }
        />
        <ListItem
          label={
            <>
              Remember that replication is asynchronous. After a failover, the new primary
              may be missing the last writes, including recent deletes, which means stale
              values can reappear. TTLs bound that too.
            </>
          }
        />
      </List>
      <Banner
        status="warning"
        title="A cache that cannot fail is not a cache"
        description="If the system falls over whenever Redis is cold or unavailable, Redis has quietly become part of your primary storage. Load-test the miss path and a cold start before you rely on it."
      />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">No TTL.</Text> Every invalidation bug becomes
              permanent. Give every cache key an expiry, even a long one.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Updating the cache on write.</Text> Concurrent
              writers can leave the older value cached. Delete instead.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Not caching misses.</Text> Requests for IDs that do
              not exist bypass the cache every time, which is also a cheap way for an
              attacker to load your database. Cache a sentinel with a short TTL.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Leaving noeviction on a cache.</Text> When memory
              fills, writes start failing with OOM errors instead of old keys being
              evicted.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Unbounded key cardinality.</Text> Caching per
              request URL with query strings, or per user and per page, creates millions of
              keys that are read once.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Running KEYS or FLUSHALL in production.</Text> Both
              block or wipe the instance. Use <Code>SCAN</Code> and targeted deletes.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Caching before measuring.</Text> If the query takes
              2 ms with the right index, a cache adds a network hop, a failure mode and a
              consistency question for little gain. See{" "}
              <Link href="/blog/database-indexes-btree">how B-tree indexes work</Link>{" "}
              before reaching for Redis.
            </>
          }
        />
      </List>

      <Heading level={2} id="recap">
        Recap checklist
      </Heading>
      <List listStyle="disc">
        <ListItem label={<>Measure hit rate and model the miss path: what load does the database see at 0% hits?</>} />
        <ListItem label={<>Pick TTLs from how stale each value may be, and add ±10% jitter.</>} />
        <ListItem label={<>Use <Code>allkeys-lru</Code> or <Code>allkeys-lfu</Code> for a dedicated cache.</>} />
        <ListItem label={<>On writes, update the database first, then delete the key.</>} />
        <ListItem label={<>Cache "not found" results with a short TTL.</>} />
        <ListItem label={<>Protect hot keys from stampedes with a lock or early refresh.</>} />
        <ListItem label={<>Set short client timeouts and a circuit breaker; cap database fallbacks.</>} />
        <ListItem label={<>Version key names so a schema change does not require a flush.</>} />
      </List>
      <Text as="p" display="block">
        Caching is one instance of a broader trade between freshness and availability. For
        the theory behind that trade, read the{" "}
        <Link href="/blog/cap-theorem-consistency">CAP theorem and consistency models</Link>{" "}
        guide, and for how caching fits a full request path, see{" "}
        <Link href="/blog/system-design-internals">system design internals</Link>.
      </Text>
    </ArticleShell>
  );
}
