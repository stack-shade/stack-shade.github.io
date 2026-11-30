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

const article = getArticle("nextjs-server-components")!;
export const metadata: Metadata = buildArticleMetadata(article);

const capabilityRows = [
  { id: "async", task: "Be an async function and await data", server: "Yes", client: "No (use a hook or pass data in)" },
  { id: "db", task: "Read a database, file system or secret", server: "Yes", client: "No" },
  { id: "state", task: "useState, useReducer, useEffect", server: "No", client: "Yes" },
  { id: "events", task: "onClick, onChange and other handlers", server: "No", client: "Yes" },
  { id: "browser", task: "window, localStorage, IntersectionObserver", server: "No", client: "Yes, after mount" },
  { id: "context", task: "Provide or read React context", server: "No", client: "Yes" },
  { id: "js", task: "Code sent to the browser", server: "None", client: "The component and everything it imports" },
  { id: "html", task: "Rendered to HTML on first load", server: "Yes", client: "Yes (pre-rendered, then hydrated)" },
];

const capabilityColumns = [
  { key: "task" as const, header: "Capability" },
  { key: "server" as const, header: "Server Component" },
  { key: "client" as const, header: "Client Component" },
];

export default function NextjsServerComponentsPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        A blog post page in a classic React single-page app ships the Markdown parser, the
        syntax highlighter, the date library and the component code to every visitor,
        then fetches the post from an API after the JavaScript loads. The visitor
        downloads a few hundred kilobytes of code to produce HTML that never changes. React
        Server Components, the default in the Next.js App Router, exist to stop doing
        that: run the parts that only produce markup on the server, and send the browser
        only the code for the parts that are actually interactive.
      </Text>
      <Text as="p" display="block">
        The model is simple to state and easy to misapply. This guide explains what runs
        where, what crosses the boundary between server and client, how data fetching and
        caching work in Next.js 15, and the mistakes that quietly turn a server-rendered
        app back into a large client bundle.
      </Text>

      <Heading level={2} id="mental-model">
        The mental model: two module graphs
      </Heading>
      <Text as="p" display="block">
        Every file in the <Code>app</Code> directory is a{" "}
        <Text weight="semibold">Server Component</Text> unless it, or a file that imports
        it, says otherwise. Server Components run only on the server, at build time or per
        request. Their code is never sent to the browser. They can be{" "}
        <Code>async</Code>, read from a database, and use secrets.
      </Text>
      <Text as="p" display="block">
        Adding <Code>"use client"</Code> at the top of a file marks a{" "}
        <Text weight="semibold">boundary</Text>. That file and{" "}
        <Text weight="semibold">every module it imports</Text> become part of the client
        bundle. The directive does not mean "render only in the browser." Client
        Components are still pre-rendered to HTML on the server for the first load; then
        their JavaScript downloads and React <Text weight="semibold">hydrates</Text> them,
        attaching event handlers and state.
      </Text>
      <Text as="p" display="block">
        The key word is "imports." The boundary follows the module graph, not the
        rendered tree. A Server Component can render a Client Component, and a Client
        Component can render a Server Component only if that Server Component is passed to
        it as a prop, typically <Code>children</Code>. A Client Component cannot import a
        Server Component file; if it does, that file is treated as client code.
      </Text>
      <Table data={capabilityRows} columns={capabilityColumns} idKey="id" density="compact" />

      <Heading level={2} id="what-gets-sent">
        What actually crosses the network
      </Heading>
      <Text as="p" display="block">
        On the first request for a page, the server renders the component tree and sends
        three things:
      </Text>
      <List listStyle="decimal">
        <ListItem label={<>HTML, so the page is visible before any JavaScript runs.</>} />
        <ListItem
          label={
            <>
              The <Text weight="semibold">RSC payload</Text>: a compact serialized
              description of the rendered Server Component tree, with placeholders that
              say "render Client Component X here with these props."
            </>
          }
        />
        <ListItem label={<>JavaScript chunks for the Client Components that appear on the page, and nothing else.</>} />
      </List>
      <Text as="p" display="block">
        On later client-side navigations, the router fetches only the RSC payload for the
        new route and merges it into the existing tree, so client state in shared layouts
        survives navigation.
      </Text>
      <Text as="p" display="block">
        A worked example. Say a post page renders Markdown with a parser and a syntax
        highlighter that together weigh 180 KB gzipped, plus a 3 KB like button. In a
        client-rendered app every visitor downloads all 183 KB before the post appears. As
        a Server Component page with one Client Component, the parser and highlighter run
        once on the server, the visitor receives HTML plus the 3 KB button chunk (plus the
        shared React runtime the app needs anyway), and the bundle no longer grows when
        you add another highlighter language.
      </Text>

      <Heading level={2} id="composition">
        Composition: push the boundary down
      </Heading>
      <Text as="p" display="block">
        The practical rule is to make the interactive part as small as possible and keep
        everything else on the server. Here the page fetches data on the server and only
        the like button is a Client Component.
      </Text>
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// app/posts/[slug]/page.tsx  (Server Component: no directive)
import { getPost } from "@/lib/posts";
import { renderMarkdown } from "@/lib/markdown"; // heavy, stays on the server
import { LikeButton } from "./like-button";

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>; // a Promise in Next.js 15
}) {
  const { slug } = await params;
  const post = await getPost(slug);
  const html = await renderMarkdown(post.body);

  return (
    <article>
      <h1>{post.title}</h1>
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <LikeButton postId={post.id} initialCount={post.likes} />
    </article>
  );
}`}
      />
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// app/posts/[slug]/like-button.tsx
"use client";

import { useState } from "react";

export function LikeButton({ postId, initialCount }: {
  postId: string;
  initialCount: number;
}) {
  const [count, setCount] = useState(initialCount);
  return (
    <button
      onClick={async () => {
        setCount((c) => c + 1);
        await fetch("/api/likes", {
          method: "POST",
          body: JSON.stringify({ postId }),
        });
      }}
    >
      {count} likes
    </button>
  );
}`}
      />
      <Heading level={3}>Passing Server Components through Client Components</Heading>
      <Text as="p" display="block">
        Sometimes a wrapper must be a Client Component, such as a collapsible panel or a
        context provider, but its contents should not be. Accept{" "}
        <Code>children</Code> and let the server parent fill it in. The children are
        rendered on the server and arrive in the RSC payload as finished output.
      </Text>
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// app/components/collapsible.tsx
"use client";
import { useState, type ReactNode } from "react";

export function Collapsible({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <section>
      <button onClick={() => setOpen(!open)}>{title}</button>
      {open && children}
    </section>
  );
}

// app/page.tsx (Server Component)
// <Collapsible title="Changelog">
//   <Changelog />   {/* async Server Component, its code never ships */}
// </Collapsible>`}
      />
      <Text as="p" display="block">
        The same trick applies to context: put the provider in a small{" "}
        <Code>"use client"</Code> file that renders <Code>children</Code>, and wrap it
        around the tree in a layout. The provider becomes client code; the pages inside it
        do not.
      </Text>

      <Heading level={2} id="serialization">
        The boundary is a serialization boundary
      </Heading>
      <Text as="p" display="block">
        Props passed from a Server Component to a Client Component are serialized into the
        RSC payload. They must be values React can serialize: strings, numbers, booleans,{" "}
        <Code>null</Code>, plain objects and arrays, <Code>Date</Code>, <Code>Map</Code>,{" "}
        <Code>Set</Code>, <Code>BigInt</Code>, typed arrays, promises, and JSX. Ordinary
        functions and class instances cannot cross. The one function type allowed is a
        Server Function marked with <Code>"use server"</Code>, which is passed as a
        reference the client can call.
      </Text>
      <Text as="p" display="block">
        Serialization has two consequences people miss. First, every prop ends up in the
        page source. Passing a whole user record to a client avatar component publishes
        the user's email, internal IDs and anything else on that object. Pass only the
        fields the component needs. Second, size: passing a 2,000-row array to a client
        table embeds all 2,000 rows in the payload, even if only 20 are visible.
      </Text>
      <Banner
        status="warning"
        title="Guard server-only modules"
        description='Add import "server-only" at the top of modules that read secrets or the database. If a Client Component ever imports one, the build fails instead of bundling it. Only variables prefixed NEXT_PUBLIC_ are inlined into client code; anything else reads as undefined in the browser.'
      />

      <Heading level={2} id="data-fetching">
        Data fetching, waterfalls and caching
      </Heading>
      <Text as="p" display="block">
        Server Components fetch data by awaiting it directly. That makes sequential
        waterfalls easy to write by accident. If the user lookup takes 80 ms, the orders
        query 120 ms and the recommendations call 150 ms, the version below takes about
        350 ms.
      </Text>
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// Sequential: ~80 + 120 + 150 = 350 ms
const user = await getUser(id);
const orders = await getOrders(id);
const recs = await getRecommendations(id);

// Parallel: ~max(80, 120, 150) = 150 ms
const [user2, orders2, recs2] = await Promise.all([
  getUser(id),
  getOrders(id),
  getRecommendations(id),
]);`}
      />
      <Text as="p" display="block">
        Await in sequence only when one request truly needs the result of another. When
        part of the page is slow, wrap it in <Code>&lt;Suspense&gt;</Code> (or add a{" "}
        <Code>loading.tsx</Code> for the route). Next.js streams the shell immediately and
        sends the slow section's HTML in the same response when it is ready.
      </Text>
      <Text as="p" display="block">
        If several components in one render need the same data, such as the current user
        in the header and in the page, wrap the loader in React's <Code>cache()</Code>.
        Calls with the same arguments during one request then share one result.
      </Text>
      <Heading level={3}>Caching changed in Next.js 15</Heading>
      <Text as="p" display="block">
        Next.js 14 cached <Code>fetch</Code> responses by default. Next.js 15 reversed
        that: <Code>fetch</Code> responses and <Code>GET</Code> route handlers are not
        cached unless you opt in. Request-specific APIs such as <Code>cookies()</Code>,{" "}
        <Code>headers()</Code> and <Code>params</Code> are now asynchronous and must be
        awaited, and using <Code>cookies()</Code> or <Code>headers()</Code> makes the
        route render dynamically per request.
      </Text>
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// Cache this response and refresh it at most once an hour
const res = await fetch("https://api.example.com/products", {
  next: { revalidate: 3600 },
});

// Or set it for the whole route segment
export const revalidate = 3600;

// Cache until explicitly invalidated, tagged for targeted purges
const pricing = await fetch("https://api.example.com/pricing", {
  cache: "force-cache",
  next: { tags: ["pricing"] },
});
// elsewhere, in a Server Action: revalidateTag("pricing");`}
      />
      <Text as="p" display="block">
        A static export (<Code>output: "export"</Code>), which is how this site is built,
        runs every Server Component once at build time and writes plain HTML and RSC
        payload files. Everything above still applies except features that need a running
        server: per-request rendering, cookies, Server Actions and on-demand
        revalidation.
      </Text>

      <Heading level={2} id="server-actions">
        Server Actions for mutations
      </Heading>
      <Text as="p" display="block">
        A Server Action is an async function marked <Code>"use server"</Code>. A form can
        call it directly, and Next.js turns the call into a POST to the server. It is the
        App Router's answer to "how does a Server Component page handle writes."
      </Text>
      <CodeBlock
        language="tsx"
        width="100%"
        code={`// app/posts/[slug]/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function addComment(formData: FormData) {
  const session = await auth();                  // always re-check auth
  if (!session) throw new Error("Unauthorized");

  const body = String(formData.get("body") ?? "").trim();
  if (body.length === 0 || body.length > 2000) {
    throw new Error("Invalid comment");          // always validate input
  }
  const slug = String(formData.get("slug"));
  await db.comment.create({ data: { slug, body, userId: session.userId } });
  revalidatePath("/posts/" + slug);
}`}
      />
      <Text as="p" display="block">
        Treat every Server Action as a public HTTP endpoint. Anyone can call it with any
        arguments, whether or not your UI shows the button. Authentication, authorization
        and validation belong inside the action, not in the component that renders the
        form.
      </Text>

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">"use client" on a layout or page.</Text> It moves the
              whole subtree that file imports into the bundle. Put the directive on the
              smallest interactive leaf instead.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Believing Client Components skip SSR.</Text> They
              are pre-rendered too. Code that touches <Code>window</Code> during render
              will throw on the server; move it into <Code>useEffect</Code>.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Over-sharing props.</Text> Whole database rows
              passed to Client Components leak fields and bloat the payload.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Accidental waterfalls.</Text> Independent awaits in
              sequence add their latencies. Use <Code>Promise.all</Code> or separate
              Suspense boundaries.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Assuming Next.js 14 caching.</Text> In Next.js 15,
              an un-annotated <Code>fetch</Code> is not cached. Set{" "}
              <Code>revalidate</Code> or <Code>cache</Code> explicitly.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Unprotected Server Actions.</Text> Hiding a button
              is not access control.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Fetching your own route handler from a Server
              Component.</Text>{" "}
              That adds an HTTP hop to reach code in the same process. Call the data
              function directly.
            </>
          }
        />
      </List>

      <Heading level={2} id="recap">
        Recap checklist
      </Heading>
      <List listStyle="disc">
        <ListItem label={<>Components in <Code>app</Code> are Server Components by default; their code never ships.</>} />
        <ListItem label={<><Code>"use client"</Code> marks a boundary in the import graph; keep it on small interactive leaves.</>} />
        <ListItem label={<>Pass Server Components into Client Components as <Code>children</Code> rather than importing them.</>} />
        <ListItem label={<>Props crossing the boundary are serialized and public; pass only what is needed.</>} />
        <ListItem label={<>Parallelize independent data fetching and stream slow sections with Suspense.</>} />
        <ListItem label={<>In Next.js 15, opt in to caching explicitly and await <Code>params</Code>, <Code>cookies()</Code> and <Code>headers()</Code>.</>} />
        <ListItem label={<>Authenticate and validate inside every Server Action.</>} />
      </List>
      <Text as="p" display="block">
        Server rendering only pays off if the bytes get to the browser quickly. For the
        network side of that story, read{" "}
        <Link href="/blog/what-happens-when-you-type-url">what happens when you type a URL</Link>{" "}
        and{" "}
        <Link href="/blog/http1-http2-http3">HTTP/1.1 vs HTTP/2 vs HTTP/3</Link>.
      </Text>
    </ArticleShell>
  );
}
