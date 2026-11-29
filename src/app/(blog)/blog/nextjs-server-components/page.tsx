/* eslint-disable react/no-unescaped-entities */
import type { Metadata } from "next";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";

const article = getArticle("nextjs-server-components")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function NextjsServerComponentsPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        Next.js App Router changes the default way a React application thinks about
        rendering. Server Components run on the server and can access server-side data
        without shipping their implementation to the browser. Client Components are used
        when a UI needs browser state, effects, event handlers, or other client-only APIs.
      </Text>

      <Heading level={2}>Why server and client boundaries matter</Heading>
      <Text as="p" display="block">
        A browser does not need every piece of application code. If a component only
        reads data and renders HTML, keeping it on the server can reduce client-side
        JavaScript. Interactive controls such as a search box, drag-and-drop editor, or
        button with local state can be isolated into a Client Component.
      </Text>

      <Heading level={2}>The default is intentional</Heading>
      <Text as="p" display="block">
        In the App Router, a component is a Server Component unless it opts into client
        behavior with <Code>"use client"</Code>. This encourages developers to make the
        client boundary as small as practical instead of turning an entire page into one
        large client bundle.
      </Text>

      <Heading level={2}>Data fetching on the server</Heading>
      <Text as="p" display="block">
        Server Components can fetch data close to the rendering environment. The result
        can be used directly to produce the page without first loading an API route into
        the browser just to fetch the same data. Authentication and database access also
        remain on the server where appropriate.
      </Text>

      <Heading level={2}>When to use a Client Component</Heading>
      <List listStyle="disc">
        <ListItem label={<>Interactive event handlers such as onClick or onChange.</>} />
        <ListItem label={<>Browser APIs such as localStorage, geolocation, or window.</>} />
        <ListItem label={<>Client-side state and effects.</>} />
        <ListItem label={<>Third-party components that require a browser runtime.</>} />
      </List>

      <Heading level={2}>A common mistake</Heading>
      <Text as="p" display="block">
        Adding <Code>"use client"</Code> to a high-level layout or page can pull much
        more code into the browser than necessary. Start with the interactive leaf
        component and move the boundary upward only when the composition actually
        requires it.
      </Text>

      <Heading level={2}>Streaming and loading states</Heading>
      <Text as="p" display="block">
        App Router applications can stream parts of a page as data becomes available.
        Loading UI can make slow sections feel responsive while the rest of the interface
        is already visible. This is a rendering strategy, not a substitute for fixing
        slow queries or expensive server work.
      </Text>

      <Heading level={2}>SEO and progressive rendering</Heading>
      <Text as="p" display="block">
        Server-rendered content is naturally useful for search engines because important
        text can be delivered as part of the initial document. Good metadata, canonical
        URLs, headings, internal links, and genuinely useful copy still matter; rendering
        technology alone does not create search value.
      </Text>

      <Heading level={2}>A practical architecture</Heading>
      <Text as="p" display="block">
        Think of the server as the place for data, composition, and secure operations,
        and the browser as the place for interaction. This separation can make a
        production application easier to reason about and can keep client bundles small.
      </Text>

      <Text as="p" display="block">
        For the networking side of a modern web app, continue with our
        {" "}<Link href="/blog/http1-http2-http3">
          HTTP versions guide
        </Link>{" "}
        and our full
        {" "}<Link href="/blog/what-happens-when-you-type-url">
          browser request walkthrough
        </Link>.
      </Text>
    </ArticleShell>
  );
}
