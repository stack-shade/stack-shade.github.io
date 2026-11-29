import type { Metadata } from "next";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("redis-caching")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function RedisCachingPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Redis is commonly introduced as a fast key-value store, but its real value in
        application architecture is more specific: it gives a service a very fast place
        to keep data that is cheaper to access than recomputing it or repeatedly reading
        a primary database.
      </Text>

      <Heading level={2}>What a cache actually does</Heading>
      <Text as="p" display="block">
        A cache stores a copy of data closer to the code that needs it. A request checks
        the cache first. When the value is present, the application avoids an expensive
        database query or downstream API call. When it is absent, the application loads
        the source of truth and may populate the cache.
      </Text>

      <Heading level={2}>Cache-aside: the common pattern</Heading>
      <Text as="p" display="block">
        In cache-aside, the application owns cache reads and writes. On a miss, it reads
        from the database and then stores the result in Redis with an expiry. This is
        simple and works well when the cache is an optimization rather than the canonical
        source of truth.
      </Text>

      <CodeBlock code={`value = redis.get(key)

if value is missing:
    value = database.get(id)
    redis.set(key, value, ttl=300)

return value`} language="python" width="100%" />

      <Heading level={2}>TTL is a policy, not a magic number</Heading>
      <Text as="p" display="block">
        A five-minute TTL is not automatically correct. The right value depends on how
        quickly data changes, how expensive stale data is, and how much database load the
        application needs to absorb. Short TTLs reduce staleness but create more misses.
      </Text>

      <Heading level={2}>Cache invalidation</Heading>
      <Text as="p" display="block">
        When data changes, cached copies can become stale. One strategy is to delete or
        update the key whenever the source data changes. Another is to accept bounded
        staleness and rely on TTL expiration. The correct approach depends on the product
        requirement.
      </Text>

      <Heading level={2}>Hot keys and stampedes</Heading>
      <Text as="p" display="block">
        A very popular key can become a hot spot. Worse, when a popular key expires,
        many requests can miss at once and all hit the database. This cache stampede can
        overwhelm the system precisely when traffic is high.
      </Text>

      <Text as="p" display="block">
        Common protections include request coalescing, randomized TTLs, stale-while-
        revalidate behavior, and proactive refresh of very hot data.
      </Text>

      <Heading level={2}>What Redis stores</Heading>
      <Text as="p" display="block">
        Redis supports strings as well as structures such as lists, sets, sorted sets,
        hashes, and streams. The data structure should match the operation you need.
        For example, sorted sets are useful for ranked collections, while hashes can
        represent compact object-like records.
      </Text>

      <Heading level={2}>Cache consistency questions</Heading>
      <List listStyle="disc">
        <ListItem label={<>Can users temporarily see an older value?</>} />
        <ListItem label={<>Which service is the source of truth?</>} />
        <ListItem label={<>What happens if Redis becomes unavailable?</>} />
        <ListItem label={<>How is a cache entry invalidated after a write?</>} />
      </List>

      <Heading level={2}>When not to add Redis</Heading>
      <Text as="p" display="block">
        A cache is not free. It adds another network hop, another failure mode, another
        data lifecycle, and operational overhead. Start by measuring the actual bottleneck.
        If the database query is already fast and traffic is low, adding a distributed
        cache may provide little value.
      </Text>

      <Text as="p" display="block">
        This is the same performance mindset used in
        {" "}<Link href="/blog/database-indexes-btree">
          database indexing
        </Link>:
        optimize the workload you can actually measure.
      </Text>
    </ArticleShell>
  );
}
