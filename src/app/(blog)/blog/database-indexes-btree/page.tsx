/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { Banner } from "@astryxdesign/core/Banner";
import { Code } from "@astryxdesign/core/Code";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";

const article = getArticle("database-indexes-btree")!;
export const metadata: Metadata = buildArticleMetadata(article);

type QueryRow = { id: string; query: string; uses: string };

const QUERY_COLUMNS: TableColumn<QueryRow>[] = [
  { key: "query", header: "Predicate with index on (tenant_id, created_at)" },
  { key: "uses", header: "How the B-tree helps" },
];

const QUERY_ROWS: QueryRow[] = [
  { id: "eq", query: "tenant_id = 42", uses: "Seeks to the first tenant 42 entry, reads a contiguous range" },
  { id: "eq-range", query: "tenant_id = 42 AND created_at > now() - interval '7 days'", uses: "Seeks directly to the start of the range; best case" },
  { id: "eq-order", query: "tenant_id = 42 ORDER BY created_at DESC LIMIT 20", uses: "Walks the range backwards and stops after 20 rows; no sort" },
  { id: "range-only", query: "created_at > now() - interval '7 days'", uses: "Leading column missing: full index scan, or skip scan on PostgreSQL 18+ when tenants are few" },
  { id: "in", query: "tenant_id IN (1, 2, 3) AND created_at > ...", uses: "One range seek per tenant" },
  { id: "range-eq", query: "tenant_id > 40 AND created_at = '2026-01-01'", uses: "Range on the leading column; created_at is only a filter inside it" },
];

type TypeRow = { id: string; type: string; good: string };

const TYPE_COLUMNS: TableColumn<TypeRow>[] = [
  { key: "type", header: "Index type" },
  { key: "good", header: "Use it for" },
];

const TYPE_ROWS: TypeRow[] = [
  { id: "btree", type: "B-tree", good: "Equality, ranges, ORDER BY, prefix LIKE. The default for a reason." },
  { id: "hash", type: "Hash", good: "Equality only. Rarely better than a B-tree in practice." },
  { id: "gin", type: "GIN", good: "Values containing many keys: jsonb, arrays, full-text search, trigrams." },
  { id: "gist", type: "GiST / SP-GiST", good: "Geometry, ranges, nearest-neighbour searches." },
  { id: "brin", type: "BRIN", good: "Huge append-only tables where values follow physical order, such as event timestamps." },
];

export default function DatabaseIndexesPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        A login endpoint that took 2 ms in development takes 900 ms in production. The query is the same:
        {" "}<Code>SELECT id FROM users WHERE email = $1</Code>. The difference is that production has ten million rows
        and no index on <Code>email</Code>, so the database reads every row to find one. Indexes are the fix, but adding
        them blindly creates new problems: slower writes, bloated storage, and indexes the planner never uses.
      </Text>
      <Text as="p" display="block">
        This article explains how a B-tree index is laid out on disk, works through the arithmetic of why it is fast,
        shows how to read <Code>EXPLAIN ANALYZE</Code> before and after, and covers the rules that decide whether an
        index gets used. Examples use PostgreSQL; the ideas apply to MySQL, SQL Server and SQLite with small differences.
      </Text>

      <Heading level={2} id="mental-model">The mental model</Heading>
      <Text as="p" display="block">
        A table, which PostgreSQL calls the <Text weight="semibold">heap</Text>, stores rows in whatever order they were
        written, in fixed-size pages (8 KB in PostgreSQL, 16 KB in MySQL's InnoDB). Finding rows by value means reading
        pages until you find them.
      </Text>
      <Text as="p" display="block">
        An index is a separate, sorted copy of one or more columns, where each entry points back to its row. In
        PostgreSQL the pointer is a tuple ID (TID): a page number and a slot within that page. Because the copy is
        sorted, the database can binary-search it instead of scanning, and can read any range of values as a contiguous
        run. Everything else about indexes, good and bad, follows from "sorted copy that must be kept in sync".
      </Text>

      <Heading level={2} id="btree-structure">How a B-tree is laid out</Heading>
      <Text as="p" display="block">
        Databases use a variant called a B+tree. It has three kinds of pages:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">Leaf pages</Text> hold the actual index entries, sorted by key, each
          with its TID. Leaves are linked to their neighbours in both directions, so a range scan finds the first key and
          then follows the links.</>} />
        <ListItem label={<><Text weight="semibold">Internal pages</Text> hold separator keys and pointers to child pages.
          They act as a routing table: "keys below <Code>m@x.com</Code> are in page 812, keys from there up to
          {" "}<Code>p@y.com</Code> are in page 431".</>} />
        <ListItem label={<><Text weight="semibold">The root page</Text> is the single entry point at the top.</>} />
      </List>
      <CodeBlock
        title="A three-level B+tree"
        language="plaintext"
        width="100%"
        code={`                      [ root:  g | p ]
                     /        |        \\
       [ a | c | e ]   [ h | k | m ]   [ q | t | w ]      internal pages
        /  |  |  \\       ...               ...
   [a..][c..][e..]...  leaf pages, sorted, linked:  [a..] <-> [c..] <-> [e..] <-> ...
     |     |                                             each entry -> (page, slot) in heap`}
      />
      <Text as="p" display="block">
        Every lookup starts at the root and descends one page per level until it reaches a leaf. Inserts go into the
        right leaf; when a leaf is full it <Text weight="semibold">splits</Text> into two and pushes a new separator into
        its parent, which may split in turn. Splits keep the tree balanced: every leaf is always at the same depth.
      </Text>

      <Heading level={2} id="why-its-fast">Worked numbers: why the tree is shallow</Heading>
      <Text as="p" display="block">
        The key property is <Text weight="semibold">fanout</Text>, the number of children per page. For a
        {" "}<Code>bigint</Code> key in PostgreSQL, an index entry is about 16 bytes plus a 4-byte line pointer, so an
        8 KB page holds roughly 400 entries (about 360 at the default 90 percent fill factor). Then:
      </Text>
      <List listStyle="disc">
        <ListItem label={<>2 levels address 400 × 400 = 160,000 rows.</>} />
        <ListItem label={<>3 levels address 400³ = 64 million rows.</>} />
        <ListItem label={<>4 levels address about 25 billion rows.</>} />
      </List>
      <Text as="p" display="block">
        For a text key like an email of around 30 bytes, entries are larger and fanout drops to perhaps 150 to 200, so
        ten million emails fit in 3 to 4 levels. Compare that with a balanced binary tree, which would need
        log₂(10,000,000) ≈ 24 levels. The B-tree is wide on purpose because each level is a page read.
      </Text>
      <Text as="p" display="block">
        Now the scan. Ten million rows at about 100 bytes each is roughly 1 GB, or 125,000 pages. A sequential scan reads
        all of them. An index lookup reads 3 or 4 index pages plus one heap page. The root and internal pages are hot
        and almost always cached in memory, so in practice it is one or two page reads that might touch disk. That is
        the gap between 900 ms and well under 1 ms.
      </Text>

      <Heading level={2} id="explain-analyze">Reading EXPLAIN ANALYZE</Heading>
      <Text as="p" display="block">
        Build a test table with one million rows and look at the plan before indexing:
      </Text>
      <CodeBlock
        title="Setup"
        language="sql"
        width="100%"
        code={`CREATE TABLE users (
  id         bigserial PRIMARY KEY,
  email      text        NOT NULL,
  tenant_id  int         NOT NULL,
  created_at timestamptz NOT NULL
);

INSERT INTO users (email, tenant_id, created_at)
SELECT 'user' || g || '@example.com',
       g % 1000,
       now() - g * interval '1 minute'
FROM generate_series(1, 1000000) AS g;

ANALYZE users;

EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM users WHERE email = 'user424242@example.com';`}
      />
      <CodeBlock
        title="Before: no index (illustrative output)"
        language="plaintext"
        width="100%"
        code={`Gather  (cost=1000.00..15554.43 rows=1 width=8) (actual time=21.6..46.9 rows=1 loops=1)
  Workers Planned: 2
  Workers Launched: 2
  Buffers: shared hit=8334
  ->  Parallel Seq Scan on users  (cost=0.00..14554.33 rows=1 width=8) (actual time=29.8..37.1 rows=0 loops=3)
        Filter: (email = 'user424242@example.com'::text)
        Rows Removed by Filter: 333333
Execution Time: 47.1 ms`}
      />
      <Text as="p" display="block">
        Read it from the innermost node outward. Three processes (two workers plus the leader, hence
        {" "}<Code>loops=3</Code>) each scanned a third of the table and threw away 333,333 rows to find one.
        {" "}<Code>shared hit=8334</Code> means 8,334 pages were read, all from cache here. On a cold cache they would come
        from disk. Now add the index and run the same query:
      </Text>
      <CodeBlock
        title="After: with an index (illustrative output)"
        language="sql"
        width="100%"
        code={`CREATE INDEX CONCURRENTLY users_email_idx ON users (email);

-- Index Scan using users_email_idx on users  (cost=0.42..8.44 rows=1 width=8)
--                                            (actual time=0.031..0.032 rows=1 loops=1)
--   Index Cond: (email = 'user424242@example.com'::text)
--   Buffers: shared hit=4
-- Execution Time: 0.05 ms`}
      />
      <Text as="p" display="block">
        Four buffers instead of 8,334: three index levels plus one heap page. Your exact timings will differ, but that
        ratio is the point. When reading plans, compare the planner's estimated <Code>rows</Code> with the actual
        {" "}<Code>rows</Code>. When they differ by orders of magnitude, statistics are stale or the predicate is hard to
        estimate, and the planner may be choosing the wrong plan. Run <Code>ANALYZE</Code> and check again.
      </Text>

      <Heading level={2} id="composite-indexes">Composite indexes and column order</Heading>
      <Text as="p" display="block">
        A composite index on <Code>(tenant_id, created_at)</Code> is sorted by <Code>tenant_id</Code> first and by
        {" "}<Code>created_at</Code> within each tenant, like a phone book sorted by last name and then first name. It
        can find "Smith, any first name" or "Smith, first names from J to M" quickly. It cannot find "anyone named John"
        without reading the whole book. This is the <Text weight="semibold">leftmost prefix</Text> rule.
      </Text>
      <Table<QueryRow> data={QUERY_ROWS} columns={QUERY_COLUMNS} idKey="id" density="compact" verticalAlign="top" />
      <Text as="p" display="block">
        The rule of thumb is <Text weight="semibold">equality columns first, then the range or sort column</Text>. Once
        the index hits a range condition, columns after it can only filter, not seek. PostgreSQL 18 and MySQL 8.0.13+
        can sometimes skip-scan a missing leading column, but that only pays off when the leading column has few
        distinct values. Do not design around it.
      </Text>

      <Heading level={2} id="covering-indexes">Covering indexes and index-only scans</Heading>
      <Text as="p" display="block">
        After finding an entry, the database normally visits the heap to fetch the remaining columns. If every column
        the query needs is in the index, it can skip that step. PostgreSQL lets you add non-key payload columns with
        {" "}<Code>INCLUDE</Code>:
      </Text>
      <CodeBlock
        language="sql"
        width="100%"
        code={`CREATE INDEX orders_tenant_created_idx
  ON orders (tenant_id, created_at DESC)
  INCLUDE (status, total_cents);

-- Can be answered from the index alone:
SELECT created_at, status, total_cents
FROM orders
WHERE tenant_id = 42
ORDER BY created_at DESC
LIMIT 20;`}
      />
      <Text as="p" display="block">
        In PostgreSQL there is a catch. Row visibility (which transaction can see which version) lives in the heap, not
        the index. An index-only scan can skip the heap only for pages marked all-visible in the
        {" "}<Text weight="semibold">visibility map</Text>, which <Code>VACUUM</Code> maintains. Look for
        {" "}<Code>Heap Fetches: 0</Code> in the plan. A high number means autovacuum is falling behind on that table.
      </Text>

      <Heading level={2} id="when-ignored">When the planner ignores your index</Heading>
      <Text as="p" display="block">
        An index lookup is a series of random page reads; a sequential scan is a streaming read. PostgreSQL's default
        cost settings model a random page as 4 times the cost of a sequential one (<Code>random_page_cost = 4</Code>,
        {" "}<Code>seq_page_cost = 1</Code>). If a query matches a large share of the table, scanning is cheaper. As a
        rough guide, once a predicate matches more than a few percent of rows, expect a bitmap heap scan (which collects
        matching TIDs, sorts them by page, and reads each page once) or a sequential scan instead of a plain index scan.
        This is correct behaviour, not a bug. On SSD-backed storage, lowering <Code>random_page_cost</Code> to around
        1.1 is common.
      </Text>
      <Text as="p" display="block">
        The other reason is that the predicate cannot use the index's sort order at all:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Code>WHERE lower(email) = 'a@b.com'</Code> on an index over <Code>email</Code>. The index
          stores <Code>email</Code>, not <Code>lower(email)</Code>. Create an expression index on
          {" "}<Code>(lower(email))</Code>.</>} />
        <ListItem label={<><Code>WHERE email LIKE '%@gmail.com'</Code>. A leading wildcard has no prefix to seek to. Use
          a trigram GIN index (<Code>pg_trgm</Code>) or store the domain in its own column.</>} />
        <ListItem label={<><Code>WHERE email LIKE 'user42%'</Code> in a non-C collation. PostgreSQL needs a
          {" "}<Code>text_pattern_ops</Code> index for prefix matching unless the column uses the C collation.</>} />
        <ListItem label={<>Type mismatches, such as comparing a <Code>varchar</Code> column in MySQL to an integer
          literal, which casts every row and defeats the index.</>} />
        <ListItem label={<><Code>WHERE a = 1 OR b = 2</Code> with a composite index on <Code>(a, b)</Code>. The second
          branch has no leading column. Separate indexes on <Code>a</Code> and <Code>b</Code> allow a BitmapOr.</>} />
      </List>

      <Heading level={2} id="write-cost">The write cost</Heading>
      <Text as="p" display="block">
        Every index is a sorted structure that must be updated on every insert, on every delete, and on every update
        that changes an indexed column. A table with 8 indexes performs 9 structure updates per insert, each potentially
        touching a different random page and each writing to the write-ahead log. Insert throughput on heavily indexed
        tables can drop by several times.
      </Text>
      <Text as="p" display="block">
        PostgreSQL has an extra subtlety. An update that changes no indexed column and fits on the same page can be a
        {" "}<Text weight="semibold">HOT</Text> (heap-only tuple) update, which skips index maintenance entirely. Add an
        index on a frequently updated column like <Code>last_seen_at</Code> and every one of those updates now writes to
        every index on the table.
      </Text>
      <Text as="p" display="block">
        InnoDB has a different subtlety. Its table is itself a B-tree clustered on the primary key, and secondary
        indexes store the primary key instead of a physical pointer. A lookup via a secondary index is therefore two
        tree descents, and a wide primary key makes every secondary index larger. Random primary keys such as UUIDv4
        insert all over the tree, splitting pages and wrecking cache locality. Time-ordered keys (auto-increment, UUIDv7)
        append to the right edge instead.
      </Text>
      <Banner
        status="info"
        title="Building indexes on a live table"
        description={
          <>
            A plain <Code>CREATE INDEX</Code> in PostgreSQL blocks writes for the whole build. Use
            {" "}<Code>CREATE INDEX CONCURRENTLY</Code>, which takes longer and cannot run inside a transaction block. If it
            fails, it leaves an <Code>INVALID</Code> index behind that you must drop and retry.
          </>
        }
      />

      <Heading level={2} id="other-index-types">Beyond B-trees</Heading>
      <Table<TypeRow> data={TYPE_ROWS} columns={TYPE_COLUMNS} idKey="id" density="compact" verticalAlign="top" />
      <Text as="p" display="block">
        Write-heavy stores such as RocksDB, Cassandra and many time-series databases use log-structured merge trees
        instead. They buffer writes in memory and flush sorted files, trading slower reads and background compaction for
        much cheaper writes.
      </Text>

      <Heading level={2} id="common-mistakes">Common mistakes</Heading>
      <List listStyle="disc">
        <ListItem label={<>Indexing every column "just in case". Each one slows writes and competes for cache.</>} />
        <ListItem label={<>Creating <Code>(a)</Code> and <Code>(a, b)</Code>. The composite index already serves
          queries on <Code>a</Code> alone, so the single-column index is redundant.</>} />
        <ListItem label={<>Putting the range column before the equality column in a composite index.</>} />
        <ListItem label={<>Forgetting foreign key columns. PostgreSQL does not index them automatically, so deleting a
          parent row scans the child table.</>} />
        <ListItem label={<>Wrapping indexed columns in functions or casts in the <Code>WHERE</Code> clause.</>} />
        <ListItem label={<>Testing on a 1,000-row dev database, where every plan is a sequential scan and every query is
          fast.</>} />
        <ListItem label={<>Never removing indexes. Check <Code>pg_stat_user_indexes</Code> for <Code>idx_scan = 0</Code>
          {" "}on long-running systems, and drop them after confirming replicas do not use them either.</>} />
      </List>

      <Heading level={2} id="recap">Recap checklist</Heading>
      <List listStyle="disc">
        <ListItem label={<>An index is a sorted copy of columns with pointers to rows; B+trees keep it 3 to 4 levels
          deep for billions of rows.</>} />
        <ListItem label={<>Start from a real slow query and its <Code>EXPLAIN (ANALYZE, BUFFERS)</Code> output, not from
          the schema.</>} />
        <ListItem label={<>Order composite columns: equality first, then range or sort.</>} />
        <ListItem label={<>Use <Code>INCLUDE</Code> for index-only scans, and keep vacuum healthy so they skip the heap.</>} />
        <ListItem label={<>Match the predicate to the index: expression indexes for functions, trigram indexes for
          infix search.</>} />
        <ListItem label={<>Count the write cost, build with <Code>CONCURRENTLY</Code>, and drop unused indexes.</>} />
      </List>

      <Text as="p" display="block">
        Indexes make the database cheaper to ask; a cache avoids asking it at all. Continue with
        {" "}<Link href="/blog/redis-caching">Redis caching patterns</Link>{" "}
        or see how storage fits into larger architectures in
        {" "}<Link href="/blog/system-design-internals">system design internals</Link>.
      </Text>
    </ArticleShell>
  );
}
