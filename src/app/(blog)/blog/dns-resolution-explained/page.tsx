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

const article = getArticle("dns-resolution-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

export default function DnsResolutionExplainedPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        DNS, the Domain Name System, is the naming layer that lets people use names such
        as <Code>stack-shade.github.io</Code> instead of remembering numeric IP
        addresses. It looks simple at the browser level, but DNS is a distributed,
        cached hierarchy designed to scale to an enormous number of queries.
      </Text>

      <Heading level={2}>Why DNS exists</Heading>
      <Text as="p" display="block">
        Humans prefer stable names while networks need routable addresses. DNS decouples
        the two. A domain can move between servers or CDNs while the public name remains
        the same, as long as DNS records are updated.
      </Text>

      <Heading level={2}>The hierarchy</Heading>
      <Text as="p" display="block">
        DNS is organized from right to left. The root zone delegates to top-level
        domains such as <Code>.com</Code>, <Code>.org</Code>, and country-code TLDs.
        A TLD then points queries toward authoritative name servers for a specific
        domain.
      </Text>

      <Heading level={2}>Recursive vs authoritative servers</Heading>
      <Text as="p" display="block">
        Your device usually talks to a recursive resolver. The resolver performs work
        on your behalf and caches answers. Authoritative servers are the source of
        truth for a domain's records. This separation keeps end-user queries fast
        while distributing responsibility across the hierarchy.
      </Text>

      <Heading level={2}>Step-by-step resolution</Heading>
      <List listStyle="decimal">
        <ListItem label={<>The browser and operating system check local caches.</>} />
        <ListItem label={<>If necessary, the configured recursive resolver is queried.</>} />
        <ListItem label={<>The resolver asks a root server where to find the relevant TLD.</>} />
        <ListItem label={<>The TLD server points the resolver to the domain's authoritative servers.</>} />
        <ListItem label={<>The authoritative server returns a record such as A or AAAA.</>} />
        <ListItem label={<>The resolver caches the result for its TTL and returns it to the client.</>} />
      </List>

      <Heading level={2}>Important record types</Heading>
      <Text as="p" display="block">
        An <Text weight="semibold">A</Text> record maps a hostname to an IPv4 address, while
        {" "}<Text weight="semibold">AAAA</Text> is used for IPv6. <Text weight="semibold">CNAME</Text> creates an
        alias to another hostname. <Text weight="semibold">MX</Text> controls mail delivery.
        {" "}<Text weight="semibold">TXT</Text> stores text used for many verification and policy
        mechanisms, including email authentication.
      </Text>

      <Heading level={2}>What TTL really changes</Heading>
      <Text as="p" display="block">
        Every cacheable DNS answer can have a time-to-live. A shorter TTL lets changes
        propagate through caches sooner but can increase resolver traffic. A longer TTL
        reduces query volume but means changes may remain cached longer.
      </Text>

      <Heading level={2}>DNS and CDNs</Heading>
      <Text as="p" display="block">
        DNS is often part of traffic steering. A CDN can answer a hostname with an
        edge address chosen according to geography, availability, load, or network
        policy. This is one reason a single domain can serve users from different
        physical locations.
      </Text>

      <Heading level={2}>Useful debugging commands</Heading>
      <CodeBlock code={`dig example.com
dig A example.com
dig AAAA example.com
dig +trace example.com
nslookup example.com`} language="bash" width="100%" />

      <Text as="p" display="block">
        The <Code>+trace</Code> command is especially useful for learning because it
        shows the delegation chain instead of hiding it behind a recursive resolver.
      </Text>

      <Heading level={2}>Common failure modes</Heading>
      <List listStyle="disc">
        <ListItem label={<>A missing or incorrect record can produce NXDOMAIN or other resolution errors.</>} />
        <ListItem label={<>Stale cached answers can make a recently changed domain appear inconsistent.</>} />
        <ListItem label={<>DNS may be healthy while the actual server, TLS configuration, or HTTP layer is failing.</>} />
      </List>

      <Heading level={2}>Related reading</Heading>
      <Text as="p" display="block">
        Once DNS makes sense, the next step is understanding the rest of the request
        path. Continue with
        {" "}<Link href="/blog/what-happens-when-you-type-url">
          what happens when you type a URL
        </Link>{" "}
        or compare
        {" "}<Link href="/blog/http1-http2-http3">
          HTTP/1.1, HTTP/2, and HTTP/3
        </Link>.
      </Text>
    </ArticleShell>
  );
}
