"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, SearchX } from "lucide-react";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Selector } from "@astryxdesign/core/Selector";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { Token } from "@astryxdesign/core/Token";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";

export type BrowseStatus = "published" | "idea";

export interface BrowseItem {
  id: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  playlist: string;
  formats: string[];
  duration: string;
  status: BrowseStatus;
  href?: string;
  date?: string;
  displayDate?: string;
  featured?: boolean;
  hook?: string;
  artifact?: string;
}

interface ContentBrowserProps {
  items: BrowseItem[];
  /** Number of cards shown before "Show more". */
  pageSize?: number;
  /** Accessible label for the search box. */
  searchLabel?: string;
  emptyLabel?: string;
}

const ALL = "all";

const FORMAT_LABELS: Record<string, string> = {
  video: "Video",
  article: "Article",
  visualization: "Visualization",
  artifact: "Artifact",
  animation: "Animation",
  deck: "Deck",
};

function uniqueSorted(values: string[]) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

function matchesQuery(item: BrowseItem, query: string) {
  if (!query) return true;
  const haystack = [item.title, item.description, item.category, item.playlist, item.hook ?? "", ...item.tags]
    .join(" ")
    .toLowerCase();
  return query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));
}

function ResultCard({ item }: { item: BrowseItem }) {
  const meta = [item.category, item.duration, item.displayDate].filter(Boolean).join(" · ");
  const body = (
    <VStack gap={3}>
      <Text type="supporting" color="secondary">
        {meta}
      </Text>
      <Heading level={3} textWrap="pretty">
        {item.title}
      </Heading>
      <Text color="secondary" maxLines={3}>
        {item.description}
      </Text>
      {item.hook && (
        <Text type="supporting" color="secondary">
          Hook: {item.hook}
        </Text>
      )}
      <HStack gap={1} wrap="wrap">
        {item.status === "idea" && <Token size="sm" color="yellow" label="Idea" />}
        {item.status === "idea" &&
          item.formats.map((format) => (
            <Token key={format} size="sm" label={FORMAT_LABELS[format] ?? format} />
          ))}
        {item.status === "published" &&
          item.tags.slice(0, 3).map((tag) => <Token key={tag} size="sm" label={tag} />)}
      </HStack>
    </VStack>
  );

  if (item.href) {
    return (
      <ClickableCard label={item.title} href={item.href} padding={5}>
        {body}
      </ClickableCard>
    );
  }
  return (
    <Card padding={5} variant="muted">
      {body}
    </Card>
  );
}

function Browser({ items, pageSize = 12, searchLabel = "Search", emptyLabel }: ContentBrowserProps) {
  const router = useRouter();
  const pathname = usePathname() ?? "";
  const params = useSearchParams();

  const query = params.get("q") ?? "";
  const tag = params.get("tag") ?? ALL;
  const playlist = params.get("playlist") ?? ALL;
  const category = params.get("category") ?? ALL;
  const status = params.get("status") ?? ALL;

  const [visible, setVisible] = useState(pageSize);
  // Local draft so typing does not wait on navigation.
  const [draft, setDraft] = useState<string | null>(null);
  const searchValue = draft ?? query;

  const setParam = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      if (!value || value === ALL) next.delete(key);
      else next.set(key, value);
      const search = next.toString();
      router.replace(search ? pathname + "?" + search : pathname, { scroll: false });
      setVisible(pageSize);
    },
    [params, pathname, pageSize, router],
  );

  const clearAll = useCallback(() => {
    setDraft(null);
    router.replace(pathname, { scroll: false });
    setVisible(pageSize);
  }, [pathname, pageSize, router]);

  const categories = useMemo(() => uniqueSorted(items.map((item) => item.category)), [items]);
  const playlists = useMemo(() => uniqueSorted(items.map((item) => item.playlist)), [items]);
  const hasIdeas = useMemo(() => items.some((item) => item.status === "idea"), [items]);
  const topTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of items) for (const t of item.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    const ranked = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 16)
      .map(([t]) => t);
    if (tag !== ALL && !ranked.includes(tag)) ranked.unshift(tag);
    return ranked;
  }, [items, tag]);

  const filtered = useMemo(
    () =>
      items.filter(
        (item) =>
          matchesQuery(item, searchValue.trim()) &&
          (tag === ALL || item.tags.includes(tag)) &&
          (playlist === ALL || item.playlist === playlist) &&
          (category === ALL || item.category === category) &&
          (status === ALL || item.status === status),
      ),
    [items, searchValue, tag, playlist, category, status],
  );

  const hasFilters =
    searchValue !== "" || tag !== ALL || playlist !== ALL || category !== ALL || status !== ALL;
  const shown = filtered.slice(0, visible);

  return (
    <VStack gap={6}>
      <VStack gap={4}>
        <Grid columns={{ minWidth: 220, max: 3 }} gap={3}>
          <TextInput
            type="search"
            label={searchLabel}
            isLabelHidden
            placeholder="Search titles, topics and tags"
            startIcon={<Icon icon={Search} size="sm" />}
            value={searchValue}
            hasClear
            onChange={(value) => {
              setDraft(value);
              setVisible(pageSize);
            }}
            onEnter={() => setParam("q", searchValue.trim())}
          />
          <Selector
            label="Topic"
            isLabelHidden
            options={[{ value: ALL, label: "All topics" }, ...categories.map((c) => ({ value: c, label: c }))]}
            value={category}
            onChange={(value) => setParam("category", value ?? ALL)}
          />
          <Selector
            label="Playlist"
            isLabelHidden
            options={[{ value: ALL, label: "All playlists" }, ...playlists.map((p) => ({ value: p, label: p }))]}
            value={playlist}
            onChange={(value) => setParam("playlist", value ?? ALL)}
          />
        </Grid>

        {hasIdeas && (
          <TabList value={status} onChange={(value) => setParam("status", value)} hasDivider>
            <Tab value={ALL} label="Everything" />
            <Tab value="published" label="Published" />
            <Tab value="idea" label="Ideas" />
          </TabList>
        )}

        <HStack gap={1} wrap="wrap" role="group" aria-label="Filter by tag">
          {topTags.map((t) => (
            <Token
              key={t}
              size="sm"
              label={t}
              color={t === tag ? "blue" : "default"}
              description={t === tag ? "Selected tag, click to clear" : "Filter by this tag"}
              onClick={() => setParam("tag", t === tag ? ALL : t)}
            />
          ))}
        </HStack>

        <HStack gap={2} align="center" justify="between" wrap="wrap">
          <Text type="supporting" color="secondary">
            {filtered.length} of {items.length} {items.length === 1 ? "entry" : "entries"}
          </Text>
          {hasFilters && <Button label="Clear filters" variant="ghost" size="sm" onClick={clearAll} />}
        </HStack>
      </VStack>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Icon icon={SearchX} size="lg" />}
          title="Nothing matches yet"
          description={emptyLabel ?? "Try a broader search or clear one of the filters."}
          actions={<Button label="Clear filters" variant="secondary" onClick={clearAll} />}
        />
      ) : (
        <Grid columns={{ minWidth: 300, max: 3 }} gap={4}>
          {shown.map((item) => (
            <ResultCard key={item.id} item={item} />
          ))}
        </Grid>
      )}

      {filtered.length > shown.length && (
        <HStack justify="center">
          <Button
            label={"Show more (" + (filtered.length - shown.length) + " left)"}
            variant="secondary"
            onClick={() => setVisible((count) => count + pageSize)}
          />
        </HStack>
      )}
    </VStack>
  );
}

/**
 * Searchable, filterable library. Filters live in the URL (`q`, `tag`,
 * `playlist`, `category`, `status`) so views are shareable. Reading the
 * query string needs a Suspense boundary under static export.
 */
export function ContentBrowser(props: ContentBrowserProps) {
  return (
    <Suspense
      fallback={
        <Grid columns={{ minWidth: 300, max: 3 }} gap={4}>
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={200} />
          ))}
        </Grid>
      }>
      <Browser {...props} />
    </Suspense>
  );
}
