import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid, GridSpan } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { ArticleShell } from "@/components/article-shell";
import {
  DebugPlaybook,
  ProtocolComparison,
  URLJourneyLab,
} from "@/components/url-journey-lab";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { URLJourneyDeepDive } from "@/components/url-journey-deep-dive";
import { Blockquote } from "@astryxdesign/core/Blockquote";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";

const article = getArticle("what-happens-when-you-type-url")!;
export const metadata: Metadata = buildArticleMetadata(article);

interface InfoItem {
  eyebrow?: string;
  title?: string;
  code?: string;
  body?: string;
}

/** A responsive grid of small labelled cards. */
function InfoGrid({ items, minWidth = 180, max = 3 }: { items: InfoItem[]; minWidth?: number; max?: number }) {
  return (
    <Grid columns={{ minWidth, max }} gap={3}>
      {items.map((item) => (
        <Card key={(item.eyebrow ?? "") + (item.title ?? "") + (item.code ?? "")} padding={3}>
          <VStack gap={1}>
            {item.eyebrow && <Text type="label" color="secondary">{item.eyebrow}</Text>}
            {item.title && <Text weight="semibold">{item.title}</Text>}
            {item.code && <Text type="code" weight="semibold">{item.code}</Text>}
            {item.body && <Text type="supporting" color="secondary">{item.body}</Text>}
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

/** A left-to-right chain of steps, wrapping on narrow screens. */
function StepChain({ steps }: { steps: Array<[string, string]> }) {
  return (
    <Card variant="muted">
      <HStack gap={2} wrap="wrap" align="center">
        {steps.map(([title, detail], index) => (
          <HStack key={title} gap={2} align="center">
            <Card padding={2}>
              <VStack gap={0.5}>
                <Text type="supporting" weight="semibold">{title}</Text>
                <Text type="code" color="secondary">{detail}</Text>
              </VStack>
            </Card>
            {index < steps.length - 1 && <Text color="secondary" aria-hidden>→</Text>}
          </HStack>
        ))}
      </HStack>
    </Card>
  );
}

// Conceptual waterfall on a 20-column timeline: [resource, start column, duration columns].
const WATERFALL: Array<[string, number, number]> = [
  ["document", 0, 6],
  ["style.css", 4, 6],
  ["app.js", 5, 9],
  ["hero.webp", 8, 6],
  ["font.woff2", 9, 4],
  ["api/products", 11, 7],
];

export default function WhatHappensWhenYouTypeUrlPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        You type <Code>https://example.com/products?id=42#reviews</Code>, press Enter,
        and a page appears. It feels like one action. Under the hood, it is a
        distributed choreography between the browser, operating system, DNS, routers,
        transport protocols, TLS, edge infrastructure, application servers, databases,
        and the rendering engine.
      </Text>

      <Text as="p" display="block">
        This guide follows one request from the address bar to the first useful pixels.
        The goal is a mental model you can use: to explain web performance, debug
        outages, reason about networking, and answer the classic interview question
        without hand-waving.
      </Text>

      <URLJourneyLab />

      <Heading level={2} id="parse-the-url">1. The URL is a structured instruction</Heading>
      <Text as="p" display="block">
        A URL tells the browser much more than “which website”. Consider{" "}
        <Code>https://www.example.com:443/products?id=42#reviews</Code>. The scheme is{" "}
        <Code>https</Code>, the hostname is <Code>www.example.com</Code>, the explicit
        port is <Code>443</Code>, the path is <Code>/products</Code>, the query is{" "}
        <Code>?id=42</Code>, and the fragment is <Code>#reviews</Code>.
      </Text>

      <InfoGrid
        items={[
          { eyebrow: "Scheme", code: "https", body: "Which protocol family should be used?" },
          { eyebrow: "Host", code: "www.example.com", body: "Which network name should be resolved?" },
          { eyebrow: "Port", code: "443", body: "Which service endpoint should receive the connection?" },
          { eyebrow: "Path", code: "/products", body: "Which resource or route is requested?" },
          { eyebrow: "Query", code: "?id=42", body: "What extra input should the server/application consider?" },
          { eyebrow: "Fragment", code: "#reviews", body: "Which document position should the browser show?" },
        ]}
      />

      <Banner
        status="info"
        title="Mental shortcut"
        description="URL = protocol + destination + resource + optional inputs + optional viewport hint."
      />

      <Heading level={2} id="local-checks">2. Before DNS, the browser checks what it already knows</Heading>
      <Text as="p" display="block">
        First the browser decides whether you typed a URL or a search query. If it is a
        URL without a scheme, the browser picks one. If the site is on the HSTS list
        (preloaded, or remembered from an earlier <Code>Strict-Transport-Security</Code>{" "}
        header), the browser upgrades <Code>http://</Code> to <Code>https://</Code> itself,
        without sending an insecure request first.
      </Text>
      <Text as="p" display="block">
        A fast page load often starts with work you never see because it is already
        cached. The browser may have the response in its HTTP cache, a DNS answer in
        its own cache, or an open connection to the same origin that it can reuse. The
        operating system keeps a DNS cache too, and checks the hosts file. Some
        networks add a proxy or an enterprise resolver.
      </Text>

      <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
        <Card padding={3}>
          <VStack gap={2}>
            <HStack gap={2} align="center">
              <Badge label="W" variant="success" />
              <Text weight="semibold">Warm path</Text>
            </HStack>
            <Text type="supporting" color="secondary">
              A cache hit can remove a lookup or reuse an existing connection, shrinking
              the amount of fresh work needed before the request reaches the server.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <HStack gap={2} align="center">
              <Badge label="C" variant="info" />
              <Text weight="semibold">Cold path</Text>
            </HStack>
            <Text type="supporting" color="secondary">
              No useful cache state means more discovery: name resolution, connection
              setup, security negotiation, and server work all become visible.
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Heading level={2} id="dns-lookup">3. DNS answers the first question: where?</Heading>
      <Text as="p" display="block">
        Routers forward packets toward IP addresses, while humans use names. DNS is
        the distributed naming system that bridges those two worlds. A recursive
        resolver can answer from cache or walk the hierarchy: root, top-level domain,
        and the authoritative servers for the domain.
      </Text>

      <StepChain
        steps={[
          ["Client", "“Where is example.com?”"],
          ["Recursive resolver", "checks cache / asks onward"],
          ["Authoritative DNS", "returns the zone answer"],
        ]}
      />
      <Text type="supporting" color="secondary" display="block">
        The resolver can cache answers according to their TTL. A cache hit avoids
        repeating the whole hierarchy for every visitor.
      </Text>

      <Text as="p" display="block">
        DNS is a major reason one domain can front different physical locations. CDNs
        and traffic-management systems can steer a hostname toward an edge endpoint
        rather than a single permanent server.{" "}
        <Link href="/blog/dns-resolution-explained">Go deeper with the DNS guide.</Link>
      </Text>

      <Heading level={2} id="routing">4. The operating system turns an IP address into a path</Heading>
      <Text as="p" display="block">
        Once the destination address is known, the operating system checks its routing
        table. A public address is not on the local network, so the packet goes to the
        default gateway, usually your home or office router. To put the packet in a
        frame, the OS needs the router&apos;s MAC address, which it learns with ARP
        (IPv4) or Neighbor Discovery (IPv6). It looks up the router&apos;s MAC, not the
        server&apos;s.
      </Text>
      <Text as="p" display="block">
        A switch moves frames inside the local network, while routers forward packets
        between networks. Your router usually rewrites the private source address with
        NAT. Across the Internet, traffic can pass through several networks and
        autonomous systems before reaching an edge location or origin.
      </Text>

      <StepChain
        steps={[
          ["Laptop / phone", "local stack"],
          ["Wi-Fi / Ethernet", "link"],
          ["Router", "next hop"],
          ["ISP + transit", "many hops"],
          ["CDN / origin", "destination"],
        ]}
      />

      <Text as="p" display="block">
        This is why <Code>traceroute</Code> or <Code>tracert</Code> is useful when
        learning: it reveals the observable hop sequence instead of treating the
        Internet as a single magic pipe.
      </Text>

      <Heading level={2} id="transport">5. Transport: how do we talk reliably?</Heading>
      <Text as="p" display="block">
        A common HTTPS path uses TCP. The familiar three-way handshake is{" "}
        <Code>SYN → SYN-ACK → ACK</Code>. It establishes state on both ends before
        application data flows, and costs one round trip. HTTP/3 replaces this with
        QUIC over UDP, which combines transport setup and the TLS handshake into a
        single round trip and carries independent streams.
      </Text>

      <InfoGrid
        items={[
          { code: "SYN", body: "Client proposes a new TCP connection." },
          { code: "SYN-ACK", body: "Server acknowledges and proposes its sequence state." },
          { code: "ACK", body: "Client acknowledges; the TCP connection can carry application data." },
        ]}
      />

      <Heading level={2} id="tls">6. TLS: can we trust this endpoint and encrypt the conversation?</Heading>
      <Text as="p" display="block">
        HTTPS layers TLS on top of the connection. In a TLS 1.3 handshake the client
        and server agree on a cipher suite and a shared key, the server sends a
        certificate chain for the hostname, and it signs the handshake with the
        certificate&apos;s private key to prove it owns that certificate. The browser
        checks the chain against its trusted roots and the hostname. A full TLS 1.3
        handshake takes one round trip; TLS 1.2 took two.
      </Text>

      <InfoGrid
        minWidth={130}
        max={5}
        items={[
          ["ClientHello", "versions, cipher suites, key share, server name (SNI)"],
          ["ServerHello", "chosen cipher suite + server key share"],
          ["Certificate", "certificate chain for the hostname"],
          ["CertificateVerify", "signature proving the server holds the private key"],
          ["Finished", "each side confirms the handshake was not tampered with"],
        ].map(([title, body], index) => ({ eyebrow: "0" + (index + 1), title, body }))}
      />

      <Banner
        status="warning"
        title="Important nuance"
        description="TLS hides the path, headers and body, but not everything. IP addresses are visible, and the hostname is usually visible in the SNI field of the ClientHello unless Encrypted Client Hello (ECH) is in use."
      />

      <Heading level={2} id="http-request">7. HTTP says what the browser wants</Heading>
      <Text as="p" display="block">
        Once the connection is ready, the browser sends an HTTP request. Written out as
        HTTP/1.1 text, it looks like this. The fragment (<Code>#reviews</Code>) is never
        sent; it stays in the browser.
      </Text>

      <CodeBlock
        language="http"
        width="100%"
        code={"GET /products?id=42 HTTP/1.1\nHost: example.com\nAccept: text/html\nAccept-Language: en-US\nAccept-Encoding: gzip, br\nCookie: session=…\n\n[optional request body]"}
      />

      <Text as="p" display="block">
        The method, target, headers, and optional body become inputs for the server.
        The actual wire representation depends on the HTTP version: HTTP/1.1 uses
        textual messages, while HTTP/2 and HTTP/3 use binary framing.
      </Text>

      <Banner
        status="info"
        title="The useful question"
        description="Don’t stop at “Did the request reach the server?” Ask “Which layer answered it?”"
        collapsible={false}
      >
        <HStack gap={2} wrap="wrap">
          {["Browser cache", "CDN / proxy", "Application", "Database / dependency"].map((item) => (
            <Badge key={item} label={item} />
          ))}
        </HStack>
      </Banner>

      <Heading level={2} id="server-path">8. The server side is a chain, not one machine</Heading>
      <Text as="p" display="block">
        A production request can pass through a CDN, reverse proxy, load balancer, API
        gateway, application service, cache, and database. A cache hit may end the
        journey early. A miss can trigger business logic, authentication, database
        queries, downstream API calls, rendering, and only then a response.
      </Text>

      <StepChain
        steps={[
          ["EDGE", "cache / security"],
          ["LB", "choose a backend"],
          ["APP", "business logic"],
          ["CACHE", "reuse data"],
          ["DB", "persistent state"],
          ["RESPONSE", "bytes return"],
        ]}
      />

      <Heading level={2} id="request-waterfall">9. One document request becomes many resource requests</Heading>
      <Text as="p" display="block">
        The initial HTML is often just the beginning. Parsing it can reveal stylesheets,
        JavaScript modules, images, fonts, manifests, analytics, API calls, and other
        assets. A single navigation can therefore create a request waterfall with many
        independent rows.
      </Text>

      <Card>
        <VStack gap={2}>
          <Text type="label" color="secondary">Request waterfall · conceptual</Text>
          {WATERFALL.map(([name, start, duration]) => (
            <Grid key={name} columns={24} gap={1} align="center">
              <GridSpan columns={4}>
                <Text type="code" color="secondary">{name}</Text>
              </GridSpan>
              {start > 0 && <GridSpan columns={start}>{null}</GridSpan>}
              <GridSpan columns={duration}>
                <Card variant="blue" padding={0} height={24} aria-label={name + " request timing bar"}>
                  {null}
                </Card>
              </GridSpan>
            </Grid>
          ))}
        </VStack>
      </Card>

      <Text as="p" display="block">
        This is also why “the server returned in 200 ms” does not necessarily mean “the
        page was visible in 200 ms”. The browser may still need to download, decode,
        execute, layout, paint, and compose a second wave of resources.
      </Text>

      <Heading level={2} id="rendering">10. The browser turns bytes into pixels</Heading>
      <Text as="p" display="block">
        HTML is parsed into a DOM. CSS is parsed into a CSSOM. The browser combines
        relevant information into a renderable representation, calculates layout,
        paints visual fragments, and composites layers into what you actually see.
      </Text>

      <InfoGrid
        minWidth={130}
        max={5}
        items={[
          { eyebrow: "HTML", title: "DOM", body: "turn markup into a node tree" },
          { eyebrow: "CSS", title: "CSSOM", body: "turn rules into computed style information" },
          { eyebrow: "DOM + CSSOM", title: "Render tree", body: "decide what can actually be displayed" },
          { eyebrow: "Geometry", title: "Layout", body: "calculate boxes, positions and line wraps" },
          { eyebrow: "Pixels", title: "Paint → Composite", body: "rasterize and combine visual layers" },
        ]}
      />

      <Text as="p" display="block">
        This is the moment where networking concepts become browser-engine concepts:
        a page can have a fast server response and still feel slow because the main
        thread has too much JavaScript, too much layout work, or expensive image
        decoding.
      </Text>

      <Heading level={2} id="javascript">11. JavaScript creates a second wave of work</Heading>
      <Text as="p" display="block">
        The browser can execute JavaScript after initial HTML arrives. Scripts may
        attach event handlers, update the DOM, request JSON from an API, hydrate
        application state, lazy-load media, or trigger further layout and paint work.
      </Text>

      <InfoGrid
        items={[
          { title: "HTML arrives", body: "Initial structure becomes available." },
          { title: "JS runs", body: "Application logic starts requesting or mutating state." },
          { title: "UI changes", body: "DOM/layout/paint can run again." },
        ]}
      />

      <Text as="p" display="block">
        Cookies can join this story too. A response may set a cookie, and later
        requests can send it back. That is one mechanism behind session identifiers,
        preferences, experiments, and login state.
      </Text>

      <Heading level={2} id="http-versions">12. HTTP/1.1, HTTP/2 and HTTP/3 change the shape of the journey</Heading>
      <Text as="p" display="block">
        The application intent can be identical while the transport machinery differs.
        HTTP/1.1 commonly uses persistent TCP connections. HTTP/2 multiplexes multiple
        streams over a TCP connection and uses binary framing plus header compression.
        HTTP/3 maps HTTP semantics onto QUIC, which runs over UDP and supports
        independent streams with transport features such as connection migration.
      </Text>
      <Text as="p" display="block">
        The useful lesson is not “HTTP/3 is always faster”. Network conditions,
        implementation details, server configuration, cache behaviour, and page
        structure determine the real result.
      </Text>

      <ProtocolComparison />

      <Heading level={2} id="caching">13. Caching removes work from the path</Heading>
      <Text as="p" display="block">
        Caching can happen at multiple layers: browser, DNS resolver, CDN, reverse
        proxy, application cache, database buffer or query cache, and more. A cache hit
        can remove an entire stage of work. A cache miss often turns a short request
        into a longer dependency chain.
      </Text>

      <InfoGrid
        minWidth={150}
        max={4}
        items={[
          { eyebrow: "Browser", body: "reuse already downloaded bytes" },
          { eyebrow: "DNS", body: "reuse name → address answers" },
          { eyebrow: "CDN", body: "serve content from an edge" },
          { eyebrow: "App", body: "reuse expensive computed data" },
        ]}
      />

      <Banner
        status="success"
        title="A performance mindset"
        description="Instead of asking “How can I make this step faster?”, also ask “Can I make this step unnecessary on the next request?”"
      />

      <Heading level={2} id="mobile-path">14. On mobile, the same path starts with a radio link</Heading>
      <Text as="p" display="block">
        On a phone, packets may travel from the browser over Wi-Fi to a local router
        or over a cellular radio to a carrier network. The downstream architecture is
        still recognisable: naming, routing, transport/security, HTTP, server-side
        processing, and rendering.
      </Text>
      <Text as="p" display="block">
        The medium changes latency and loss characteristics, but the mental model
        survives. That is why the same debugging vocabulary applies to laptops,
        phones, cloud VMs, and edge devices.
      </Text>

      <DebugPlaybook />

      <Heading level={2} id="where-time-goes">15. Where did the milliseconds go?</Heading>
      <Text as="p" display="block">
        “Page load” is not one timer. A browser can spend time discovering the
        destination, establishing a connection, negotiating TLS, waiting for the first
        byte, transferring the body, parsing resources, running JavaScript, calculating
        layout, painting, and compositing.
      </Text>

      <InfoGrid
        minWidth={90}
        max={7}
        items={["DNS", "Connect", "TLS", "Request", "TTFB", "Download", "Render"].map((title, index) => ({
          eyebrow: "0" + (index + 1),
          title,
        }))}
      />
      <Heading level={3}>Worked example: a cold load at 50 ms round-trip time</Heading>
      <Text as="p" display="block">
        Take a first visit over HTTP/2 to a server 50 ms away (one round trip), with
        nothing cached and a server that needs 100 ms to build the page:
      </Text>
      <CodeBlock
        hasLanguageLabel={false}
        width="100%"
        code={"DNS lookup (resolver cache miss)   ~50 ms   can be far more\nTCP handshake                       50 ms   1 RTT\nTLS 1.3 handshake                   50 ms   1 RTT\nRequest sent, first byte back       50 ms   1 RTT\nServer work                        100 ms\n-----------------------------------------------\nTime to first byte                ~300 ms"}
      />
      <Text as="p" display="block">
        Two thirds of that is waiting on round trips, not server work. That is why
        connection reuse, HTTP/3 (one round trip for transport and TLS together), CDNs
        (shorter round trips), and DNS caching often help more than optimising the
        application. On a repeat visit with a warm DNS cache and a reused connection,
        the same request costs one round trip plus server work: about 150 ms.
      </Text>
      <Text type="supporting" color="secondary" display="block">
        Real timings vary by cache state, protocol version, distance, congestion,
        server load, resource priority, device hardware, and page architecture.
      </Text>

      <Heading level={2} id="common-misconceptions">16. Common misconceptions</Heading>
      <InfoGrid
        minWidth={260}
        max={1}
        items={[
          ["“DNS returns the server.”", "DNS returns records. The resulting address can point to an edge, proxy, gateway, or other front door rather than the application process itself."],
          ["“HTTPS means everything is hidden.”", "TLS protects application contents, but not every piece of connection metadata."],
          ["“200 OK means the page is done.”", "A successful response can still trigger many subresource requests and substantial browser-side work."],
          ["“The browser talks directly to one server.”", "CDNs, reverse proxies, load balancers, caches and services often sit between the browser and application logic."],
          ["“HTTP/3 is just HTTP/2 with a new number.”", "HTTP/3 changes the transport substrate by running HTTP semantics over QUIC."],
          ["“Slow website = slow server.”", "The bottleneck may be DNS, connection setup, TLS, transfer, JavaScript, layout, image decoding, or any downstream dependency."],
        ].map(([title, body]) => ({ title, body }))}
      />

      <URLJourneyDeepDive />

      <Heading level={2} id="interview-answer">The 10-second interview answer</Heading>
      <Blockquote>
        <Text as="p" display="block">
          “The browser parses the URL, checks local state and resolves the hostname
          with DNS, reaches the destination, establishes TCP/TLS or QUIC/TLS,
          sends an HTTP request, gets a response through the edge/server stack,
          then parses HTML/CSS and executes JavaScript to build, layout, paint,
          and composite the page. The page may trigger many more network requests
          along the way.”
        </Text>
      </Blockquote>

      <Heading level={2} id="mental-model">The mental model to keep</Heading>
      <Text as="p" display="block">Memorise the questions, not the boxes:</Text>
      <InfoGrid
        minWidth={220}
        max={2}
        items={[
          ["WHERE?", "DNS → IP / endpoint"],
          ["HOW CONNECT?", "TCP or QUIC → transport state"],
          ["HOW TRUST?", "TLS → identity + encryption"],
          ["WHAT?", "HTTP → resource + metadata"],
          ["WHO ANSWERS?", "cache → CDN → proxy → app → dependency"],
          ["HOW VISIBLE?", "HTML/CSS/JS → DOM/CSSOM → layout → paint → composite"],
        ].map(([eyebrow, title]) => ({ eyebrow, title }))}
      />

      <Text as="p" display="block">
        Once this chain is familiar, the web stops looking like a black box. You can
        point to the layer where a failure happens, choose a tool that observes that
        layer, and reason about whether the fix is reducing work, moving work, caching
        work, or eliminating work.
      </Text>

      <Text as="p" display="block">
        Continue with the dedicated{" "}
        <Link href="/blog/dns-resolution-explained">DNS resolution guide</Link> and the{" "}
        <Link href="/blog/http1-http2-http3">HTTP/1.1 vs HTTP/2 vs HTTP/3 guide</Link>{" "}
        to go one layer deeper.
      </Text>
    </ArticleShell>
  );
}
