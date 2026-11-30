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

const article = getArticle("http1-http2-http3")!;
export const metadata: Metadata = buildArticleMetadata(article);

type VersionRow = { id: string; aspect: string; h1: string; h2: string; h3: string };

const VERSION_COLUMNS: TableColumn<VersionRow>[] = [
  { key: "aspect", header: "Aspect" },
  { key: "h1", header: "HTTP/1.1" },
  { key: "h2", header: "HTTP/2" },
  { key: "h3", header: "HTTP/3" },
];

const VERSION_ROWS: VersionRow[] = [
  { id: "spec", aspect: "Spec", h1: "RFC 9112", h2: "RFC 9113", h3: "RFC 9114 (QUIC: RFC 9000)" },
  { id: "transport", aspect: "Transport", h1: "TCP", h2: "TCP", h3: "QUIC over UDP" },
  { id: "format", aspect: "Wire format", h1: "Text lines", h2: "Binary frames", h3: "Binary frames on QUIC streams" },
  { id: "concurrency", aspect: "Concurrency", h1: "One request at a time per connection", h2: "Many streams, one connection", h3: "Many independent streams" },
  { id: "hol", aspect: "Head-of-line blocking", h1: "Per connection, at HTTP level", h2: "Removed at HTTP level, remains in TCP", h3: "Only within a single stream" },
  { id: "headers", aspect: "Header compression", h1: "None", h2: "HPACK", h3: "QPACK" },
  { id: "tls", aspect: "Encryption", h1: "Optional (TLS over TCP)", h2: "TLS in practice (browsers require it)", h3: "TLS 1.3 built into QUIC, mandatory" },
  { id: "setup", aspect: "New connection, TLS 1.3", h1: "2 RTT before request", h2: "2 RTT before request", h3: "1 RTT, or 0 RTT on resumption" },
];

export default function HttpVersionsPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        A page that loads in 400 ms on office Wi-Fi can take four seconds on a train. Bandwidth is rarely the reason.
        The page needs dozens of small requests, every round trip costs 100 ms or more, and a single lost packet can
        stall everything behind it. The three major HTTP versions are three successive answers to that problem: how to
        get many requests across a high-latency, lossy network without waiting on each other.
      </Text>
      <Text as="p" display="block">
        This guide explains what each version changed on the wire, works through the round-trip arithmetic, shows how
        to see which version you are actually using, and covers the failure modes that each one introduced.
      </Text>

      <Heading level={2} id="mental-model">The mental model: semantics vs transport</Heading>
      <Text as="p" display="block">
        Split HTTP into two layers. The <Text weight="semibold">semantics</Text> are methods, status codes, headers,
        caching rules and content negotiation. They are defined once, in RFC 9110, and are the same in every version. A
        {" "}<Code>GET</Code> that returns <Code>304 Not Modified</Code> means exactly the same thing over HTTP/1.1 and
        HTTP/3. The <Text weight="semibold">wire mapping</Text> is how those messages are framed and carried: text over
        TCP, binary frames over TCP, or binary frames over QUIC.
      </Text>
      <Text as="p" display="block">
        So when you upgrade from HTTP/1.1 to HTTP/2, your application code, routes and status codes do not change. What
        changes is how many requests share a connection, how headers are encoded, and what happens when packets are
        lost. If you want a refresher on the semantic layer, read
        {" "}<Link href="/blog/http-status-codes-explained">HTTP status codes explained</Link>.
      </Text>

      <Heading level={2} id="http1">HTTP/1.1: readable, simple, serial</Heading>
      <Text as="p" display="block">
        HTTP/1.1 messages are lines of ASCII text terminated by CRLF. You can type one by hand:
      </Text>
      <CodeBlock
        title="A raw HTTP/1.1 exchange"
        language="bash"
        width="100%"
        code={`printf 'GET / HTTP/1.1\\r\\nHost: example.com\\r\\nConnection: close\\r\\n\\r\\n' \\
  | nc example.com 80

# HTTP/1.1 200 OK
# Content-Type: text/html
# Content-Length: 1256
# ...`}
      />
      <Text as="p" display="block">
        HTTP/1.1 added persistent connections (keep-alive) so one TCP connection can carry many requests, but only one
        at a time. The client sends a request and must wait for the full response before the next one can use that
        connection. Pipelining was specified to let clients send several requests ahead, but responses still had to come
        back in order, and buggy proxies made it unreliable, so browsers never enabled it by default.
      </Text>
      <Text as="p" display="block">
        Browsers worked around this by opening up to 6 parallel connections per origin. Developers worked around that by
        sharding assets across <Code>static1.example.com</Code>, <Code>static2.example.com</Code>, concatenating
        JavaScript into bundles, and packing icons into sprite sheets. All of these are hacks against one limitation:
        a slow response blocks every request queued behind it on the same connection. That is
        {" "}<Text weight="semibold">head-of-line blocking at the HTTP layer</Text>.
      </Text>
      <Text as="p" display="block">
        Headers are also expensive. A typical browser request sends 500 to 800 bytes of headers (cookies, user agent,
        accept headers), repeated verbatim on every request. A page with 80 requests sends 40 to 60 KB of nearly
        identical headers upstream, which on a slow uplink is several round trips of data on its own.
      </Text>

      <Heading level={2} id="round-trip-math">Worked example: round-trip arithmetic</Heading>
      <Text as="p" display="block">
        Assume a 100 ms round-trip time (RTT) between client and server. Count how long until the first byte of the
        response arrives on a brand-new connection:
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Text weight="semibold">TCP + TLS 1.2:</Text> 1 RTT for the TCP handshake, 2 RTT for TLS 1.2,
          1 RTT for the request and response. First byte at <Text weight="semibold">400 ms</Text>.</>} />
        <ListItem label={<><Text weight="semibold">TCP + TLS 1.3:</Text> TLS 1.3 needs only 1 RTT. First byte at
          {" "}<Text weight="semibold">300 ms</Text>. This applies to HTTP/1.1 and HTTP/2 alike.</>} />
        <ListItem label={<><Text weight="semibold">QUIC (HTTP/3):</Text> the transport and TLS 1.3 handshakes are
          combined into 1 RTT. First byte at <Text weight="semibold">200 ms</Text>.</>} />
        <ListItem label={<><Text weight="semibold">QUIC with 0-RTT resumption:</Text> a returning client sends the
          request in its very first packet. First byte at <Text weight="semibold">100 ms</Text>.</>} />
      </List>
      <Text as="p" display="block">
        Now count requests. Suppose a page needs 60 resources of similar size after the HTML. With HTTP/1.1 and 6
        connections, the browser needs at least 10 sequential rounds, roughly 10 RTT or 1 second of pure waiting, on top
        of the handshakes for 6 connections. With HTTP/2 or HTTP/3 on one connection, all 60 requests can be sent in
        the same round trip, and the limit becomes bandwidth and server time instead of latency.
      </Text>
      <Banner
        status="warning"
        title="0-RTT data can be replayed"
        description={
          <>
            An attacker who captures a 0-RTT packet can resend it. Servers should only accept 0-RTT for idempotent
            requests such as <Code>GET</Code>, and can reply <Code>425 Too Early</Code> otherwise.
          </>
        }
      />

      <Heading level={2} id="http2">HTTP/2: binary frames and multiplexing</Heading>
      <Text as="p" display="block">
        HTTP/2 keeps the same semantics but replaces the text format with binary <Text weight="semibold">frames</Text>.
        Every frame has a 9-byte header carrying its length, type, flags and a <Text weight="semibold">stream
        ID</Text>. A stream is one request/response pair. Client-initiated streams use odd IDs (1, 3, 5...), and frames
        from different streams can be interleaved freely on the single connection.
      </Text>
      <List listStyle="disc">
        <ListItem label={<><Code>HEADERS</Code> and <Code>DATA</Code> carry the message itself.</>} />
        <ListItem label={<><Code>SETTINGS</Code> negotiates limits such as <Code>MAX_CONCURRENT_STREAMS</Code>
          {" "}(commonly 100 to 250).</>} />
        <ListItem label={<><Code>WINDOW_UPDATE</Code> implements per-stream and per-connection flow control; the
          initial window is 65,535 bytes.</>} />
        <ListItem label={<><Code>RST_STREAM</Code> cancels one stream without closing the connection;
          {" "}<Code>GOAWAY</Code> shuts the connection down gracefully.</>} />
        <ListItem label={<><Code>PING</Code> measures RTT and keeps idle connections alive.</>} />
      </List>
      <Text as="p" display="block">
        <Text weight="semibold">HPACK</Text> compresses headers with a 61-entry static table of common headers, a
        per-connection dynamic table (4,096 bytes by default) of headers already sent, and Huffman coding for literals.
        After the first request, a repeated 300-byte cookie header costs one or two bytes as an index into the dynamic
        table. HPACK was designed after the CRIME attack showed that generic compression like DEFLATE leaks secrets
        across requests.
      </Text>
      <Text as="p" display="block">
        Browsers only speak HTTP/2 over TLS, negotiated through ALPN with the identifier <Code>h2</Code> during the TLS
        handshake. Cleartext HTTP/2 (<Code>h2c</Code>) exists and is used between internal services, for example by gRPC.
      </Text>
      <Text as="p" display="block">
        Two HTTP/2 features did not survive contact with reality. <Text weight="semibold">Server push</Text> let a server
        send resources before they were requested, but it often pushed assets the browser already had cached. Chrome
        removed it in version 106 in 2022, and <Code>103 Early Hints</Code> is the replacement: the server sends
        {" "}<Code>Link: rel=preload</Code> hints and lets the browser decide. The original
        {" "}<Text weight="semibold">priority tree</Text> was complex and inconsistently implemented; RFC 9113 deprecates
        it in favour of the simpler Extensible Priorities scheme in RFC 9218 (the <Code>Priority</Code> header).
      </Text>

      <Heading level={2} id="tcp-hol">The problem HTTP/2 could not fix</Heading>
      <Text as="p" display="block">
        HTTP/2 removed head-of-line blocking at the HTTP layer and moved it down into TCP. TCP delivers a single,
        ordered byte stream. If one packet is lost, the kernel holds back every byte after it until the retransmission
        arrives, even if those bytes belong to completely different HTTP/2 streams.
      </Text>
      <Text as="p" display="block">
        Put numbers on it. On a connection with a 100 ms RTT, a lost packet costs at least one RTT to recover through
        fast retransmit, and much longer if the retransmission timer has to fire (the minimum RTO on Linux is 200 ms).
        With HTTP/1.1, that loss stalls one of six connections. With HTTP/2, it stalls all 60 in-flight responses on the
        only connection. At around 1 to 2 percent packet loss, which is ordinary on mobile networks, measurements have
        repeatedly shown HTTP/2 performing no better, and sometimes worse, than HTTP/1.1 with multiple connections.
        Fixing this required replacing TCP.
      </Text>

      <Heading level={2} id="http3">HTTP/3 and QUIC</Heading>
      <Text as="p" display="block">
        HTTP/3 maps HTTP semantics onto <Text weight="semibold">QUIC</Text>, a transport protocol that runs over UDP and
        is usually implemented in user space rather than the kernel. QUIC brings four changes that matter:
      </Text>
      <List listStyle="decimal">
        <ListItem label={<><Text weight="semibold">Independent streams.</Text> Loss on one stream only delays that
          stream. The others keep delivering data to the application.</>} />
        <ListItem label={<><Text weight="semibold">Integrated TLS 1.3.</Text> The cryptographic and transport handshakes
          happen together, giving the 1-RTT and 0-RTT setup from the arithmetic above. Almost all of the packet,
          including most transport headers, is encrypted, so middleboxes cannot meddle with it.</>} />
        <ListItem label={<><Text weight="semibold">Connection IDs.</Text> A TCP connection is identified by the IP and
          port 4-tuple, so moving from Wi-Fi to mobile data kills it. QUIC connections are identified by connection IDs
          and can migrate to a new network path without a new handshake.</>} />
        <ListItem label={<><Text weight="semibold">Better loss recovery.</Text> Packet numbers are never reused, so a
          retransmission is never confused with the original, which makes RTT estimates more accurate.</>} />
      </List>
      <Text as="p" display="block">
        HPACK relies on headers arriving in order, which QUIC no longer guarantees across streams. HTTP/3 therefore uses
        {" "}<Text weight="semibold">QPACK</Text> (RFC 9204), which moves dynamic table updates onto dedicated
        unidirectional streams so that header blocks do not reintroduce head-of-line blocking.
      </Text>
      <Text as="p" display="block">
        A client cannot know in advance that a server speaks QUIC, so discovery is indirect. The first visit usually
        goes over HTTP/2, and the server advertises HTTP/3 with an <Code>Alt-Svc: h3=":443"; ma=86400</Code> header.
        The browser tries QUIC on later connections and races it against TCP. Alternatively, an
        {" "}<Code>HTTPS</Code> DNS record (RFC 9460) can advertise <Code>alpn="h3,h2"</Code> before the first
        connection is made.
      </Text>

      <Heading level={2} id="comparison">Side-by-side comparison</Heading>
      <Table<VersionRow> data={VERSION_ROWS} columns={VERSION_COLUMNS} idKey="id" density="compact" verticalAlign="top" />

      <Heading level={2} id="hands-on">See it yourself with curl</Heading>
      <Text as="p" display="block">
        curl can force each version and report timings. HTTP/3 requires a curl build with QUIC support; check with
        {" "}<Code>curl -V</Code> and look for <Code>HTTP3</Code> in the features line.
      </Text>
      <CodeBlock
        title="Compare versions and timings"
        language="bash"
        width="100%"
        code={`URL=https://cloudflare.com/
FMT='%{http_version}  connect=%{time_connect}s  tls=%{time_appconnect}s  ttfb=%{time_starttransfer}s\\n'

curl -so /dev/null --http1.1 -w "$FMT" "$URL"
curl -so /dev/null --http2   -w "$FMT" "$URL"
curl -so /dev/null --http3-only -w "$FMT" "$URL"   # fails instead of falling back

# Is HTTP/3 advertised?
curl -sI --http2 "$URL" | grep -i alt-svc
dig +short HTTPS cloudflare.com

# Watch HTTP/2 frames and negotiated settings
nghttp -nv "$URL" | head -40`}
      />
      <Text as="p" display="block">
        In the output, <Code>time_connect</Code> is when TCP finished, <Code>time_appconnect</Code> when TLS finished, and
        {" "}<Code>time_starttransfer</Code> when the first response byte arrived. On a TCP connection the gaps between
        those numbers show each handshake. For HTTP/3, <Code>time_connect</Code> and <Code>time_appconnect</Code> land
        close together because QUIC does both at once. In browser DevTools, enable the Protocol column in the Network
        panel to see <Code>http/1.1</Code>, <Code>h2</Code> or <Code>h3</Code> for every request.
      </Text>

      <Heading level={2} id="failure-modes">Trade-offs and failure modes</Heading>
      <Heading level={3}>UDP gets blocked</Heading>
      <Text as="p" display="block">
        Some corporate firewalls and networks block or rate-limit UDP on port 443. Clients handle this by racing QUIC
        against TCP and falling back, so HTTP/3 must always be deployed alongside HTTP/2, never instead of it.
      </Text>
      <Heading level={3}>CPU cost</Heading>
      <Text as="p" display="block">
        TCP benefits from decades of kernel optimization and NIC offloads. QUIC runs in user space and encrypts every
        packet individually, so serving the same traffic historically cost noticeably more CPU. UDP segmentation offload
        (GSO) and batching have narrowed the gap but not closed it.
      </Text>
      <Heading level={3}>Multiplexing creates new attack surface</Heading>
      <Text as="p" display="block">
        The HTTP/2 Rapid Reset attack (CVE-2023-44487) opened streams and immediately cancelled them with
        {" "}<Code>RST_STREAM</Code>. Cancelled streams did not count toward the concurrency limit, so one connection could
        generate millions of requests per second of server work. HPACK and QPACK also need limits on dynamic table and
        header list sizes to avoid memory exhaustion. Keep your proxy and server versions current.
      </Text>
      <Heading level={3}>One connection, one bottleneck</Heading>
      <Text as="p" display="block">
        With HTTP/2 a single TCP connection carries everything, so a single congestion window governs the whole page.
        Large uploads on the same connection can also starve small requests unless the server schedules streams well.
      </Text>
      <Heading level={3}>The edge is not end to end</Heading>
      <Text as="p" display="block">
        A CDN or load balancer can speak HTTP/3 to browsers and HTTP/1.1 to your origin. That is usually fine, but
        features that need HTTP/2 across every hop, such as gRPC with its trailers and long-lived streams, break when an
        intermediate hop downgrades.
      </Text>

      <Heading level={2} id="common-mistakes">Common mistakes</Heading>
      <List listStyle="disc">
        <ListItem label={<>Keeping domain sharding after moving to HTTP/2. Separate hostnames force separate connections
          and defeat multiplexing and HPACK.</>} />
        <ListItem label={<>Assuming HTTP/2 makes bundling unnecessary. Per-request overhead is lower, but compression
          works better on larger files and thousands of tiny modules still cost server and parsing time.</>} />
        <ListItem label={<>Enabling HTTP/3 without opening UDP 443 on the firewall or load balancer, so clients try QUIC,
          time out and fall back, adding latency.</>} />
        <ListItem label={<>Relying on server push, which major browsers no longer support. Use
          {" "}<Code>103 Early Hints</Code> or preload links.</>} />
        <ListItem label={<>Accepting non-idempotent requests in 0-RTT data.</>} />
        <ListItem label={<>Benchmarking on a fast, lossless local network, where all three versions look the same. Test
          with added latency and loss, for example <Code>tc qdisc add dev eth0 root netem delay 100ms loss 1%</Code>.</>} />
      </List>

      <Heading level={2} id="recap">Recap checklist</Heading>
      <List listStyle="disc">
        <ListItem label={<>Semantics are shared (RFC 9110); only framing and transport change between versions.</>} />
        <ListItem label={<>HTTP/1.1 is serial per connection; browsers compensate with 6 connections per origin.</>} />
        <ListItem label={<>HTTP/2 multiplexes streams over one TCP connection and compresses headers with HPACK, but a
          lost packet still stalls every stream.</>} />
        <ListItem label={<>HTTP/3 runs on QUIC over UDP: independent streams, 1-RTT setup, connection migration.</>} />
        <ListItem label={<>Serve HTTP/3 and HTTP/2 together, advertise with <Code>Alt-Svc</Code> or an HTTPS record,
          and keep TCP as the fallback.</>} />
        <ListItem label={<>Measure with real RTT and loss before claiming a protocol upgrade made things faster.</>} />
      </List>

      <Text as="p" display="block">
        To see where these protocols sit in the full request path, read
        {" "}<Link href="/blog/what-happens-when-you-type-url">what happens when you type a URL</Link>{" "}
        and the layer-by-layer view in the
        {" "}<Link href="/blog/osi-model-explained">OSI model explainer</Link>.
      </Text>
    </ArticleShell>
  );
}
