/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("database-indexes-btree")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function DatabaseIndexesPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        A database index is an extra data structure that helps a database find rows
        without scanning an entire table. The tradeoff is important: an index can
        dramatically reduce read work, but it consumes memory and storage and adds work
        to inserts, updates, and deletes.
      </Text>

      <Heading level={2}>Table scan vs indexed lookup</Heading>
      <Text as="p" display="block">
        Imagine a users table with ten million rows and a query filtering by email.
        Without an appropriate index, the database may inspect row after row. An index
        lets it navigate a smaller structure to locate matching keys and then fetch the
        required table rows.
      </Text>

      <Heading level={2}>Why B-trees are so common</Heading>
      <Text as="p" display="block">
        B-trees keep keys ordered while keeping the tree relatively shallow. Each node
        can contain many keys, which reduces the number of levels that must be visited.
        Database pages map naturally onto this structure, making B-trees a practical
        choice for equality, range, and ordered queries.
      </Text>

      <Heading level={2}>Equality and range queries</Heading>
      <Text as="p" display="block">
        An index on <Code>created_at</Code> can help answer queries such as
        “show orders created after Tuesday” because the keys are ordered. This is one
        reason indexes are useful for sorting, range predicates, and prefix-compatible
        access patterns.
      </Text>

      <Heading level={2}>Composite indexes</Heading>
      <Text as="p" display="block">
        A composite index stores multiple columns in a defined order. For a query like
        {" "}<Code>WHERE tenant_id = ? AND created_at &gt; ?</Code>, an index beginning with
        {" "}<Code>tenant_id, created_at</Code> can be a strong fit. Column order matters
        because the database navigates the index from the leading columns.
      </Text>

      <Heading level={2}>Covering indexes</Heading>
      <Text as="p" display="block">
        Sometimes the index contains every column needed by a query. The database can
        then answer the request using the index alone, avoiding additional table lookups.
        This can reduce random I/O, but wider indexes cost more storage and make writes
        more expensive.
      </Text>

      <Heading level={2}>When an index hurts</Heading>
      <List listStyle="disc">
        <ListItem label={<>Every additional index adds write and maintenance cost.</>} />
        <ListItem label={<>Low-selectivity columns may not benefit much from a traditional index.</>} />
        <ListItem label={<>Large or unused indexes consume storage and memory.</>} />
        <ListItem label={<>An index that does not match the query shape can be effectively ignored.</>} />
      </List>

      <Heading level={2}>Use the query planner</Heading>
      <Text as="p" display="block">
        Do not choose indexes by intuition alone. PostgreSQL, MySQL, and other systems
        expose query plans. In PostgreSQL, <Code>EXPLAIN (ANALYZE, BUFFERS)</Code> can
        reveal whether an index was used and where the query spent time.
      </Text>

      <CodeBlock code={`CREATE INDEX idx_orders_tenant_created
ON orders (tenant_id, created_at);

EXPLAIN (ANALYZE, BUFFERS)
SELECT id, total
FROM orders
WHERE tenant_id = 42
  AND created_at >= '2026-09-01';`} language="sql" width="100%" />

      <Heading level={2}>A useful mental model</Heading>
      <Text as="p" display="block">
        Think of an index as a library catalog. The catalog costs space and has to be
        updated when books move, but it saves you from walking every shelf. Good database
        design balances lookup speed, write cost, memory, and the workload's real query
        patterns.
      </Text>

      <Text as="p" display="block">
        For the next layer of performance, connect indexes with
        {" "}<Link href="/blog/redis-caching">
          caching strategies
        </Link>{" "}
        and
        {" "}<Link href="/blog/cap-theorem-consistency">
          distributed consistency
        </Link>.
      </Text>
    </ArticleShell>
  );
}
