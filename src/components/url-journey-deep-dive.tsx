import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { VStack } from "@astryxdesign/core/Stack";
import { Code } from "@astryxdesign/core/Code";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text"

function Diagram({ code, language = "plaintext" }: { code: string; language?: string }) {
  return <CodeBlock code={code} language={language} hasLanguageLabel={false} width="100%" />;
}

function InfoCards({ items, minWidth, kicker = false }: { items: string[][]; minWidth: number; kicker?: boolean }) {
  return (
    <Grid columns={{ minWidth }} gap={3} className="not-prose my-6">
      {items.map(([title, body]) => (
        <Card key={title} padding={4}>
          <VStack gap={2}>
            {kicker ? (
              <Text type="label" weight="semibold" color="secondary">{title}</Text>
            ) : (
              <Text size="xsm" weight="bold">{title}</Text>
            )}
            <Text size="xsm" color="secondary">{body}</Text>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

export function URLJourneyDeepDive() {
  return (
    <>
      <section>
        <Heading level={2} id="navigation-is-many-requests">17. A navigation is not one request</Heading>
        <Text as="p" display="block">It is tempting to imagine that opening a website is simply one request from a browser to a server. A modern navigation is closer to a cascade of dependent operations: URL parsing, cache checks, DNS, local networking, routing, connection setup, TLS, HTTP, edge infrastructure, application work, and finally browser rendering.</Text>
        <Diagram code={`Navigation
│
├── URL parsing
├── Browser / OS cache checks
├── DNS resolution
├── Local network + routing
├── TCP + TLS or QUIC
├── HTTP request
├── CDN / proxy / load balancer
├── Application + database
├── HTTP response
│
└── Browser discovers more resources
    ├── CSS
    ├── JavaScript
    ├── fonts
    ├── images
    └── API requests`} />
        <Text as="p" display="block">Many of these operations can overlap or be reused. That is why the real journey is better understood as a graph of work than a perfectly linear checklist.</Text>
      </section>

      <section>
        <Heading level={2} id="caches-at-many-layers">18. Caches exist at many layers</Heading>
        <Text as="p" display="block">“The cache” is not one thing. A browser can reuse HTTP resources, DNS answers, memory-resident data, service-worker responses, and connections. Farther away, CDNs, reverse proxies, application caches, and database caches can also remove work from the path.</Text>
        <InfoCards
          minWidth={160}
          kicker
          items={[
            ["Browser", "Reuse downloaded resources."],
            ["DNS", "Reuse domain-to-address answers."],
            ["CDN", "Serve cacheable content near users."],
            ["Application", "Reuse expensive computed data."],
          ]}
        />
        <Text as="p" display="block">A cache hit can remove an entire stage. A miss can turn a short request into a chain involving an origin, database, or downstream API. This is why cache invalidation and cache keys are architecture concerns, not merely optimisations.</Text>
      </section>

      <section>
        <Heading level={2} id="local-router-first">19. Your laptop reaches a router before the Internet</Heading>
        <Text as="p" display="block">Your computer normally does not send an Internet packet directly to a distant web server. A typical path begins on a local link and then moves through a gateway and provider network.</Text>
        <Diagram code={`Laptop
  ↓
Wi-Fi / Ethernet
  ↓
Default gateway / router
  ↓
ISP
  ↓
Internet
  ↓
CDN / origin network
  ↓
Server`} />
        <Text as="p" display="block">On IPv4 networks, ARP can help discover the link-layer address of a local gateway. IPv6 uses Neighbor Discovery for the corresponding family of functions. This local-network work is easy to forget because the browser hides it completely.</Text>
      </section>

      <section>
        <Heading level={2} id="frames-packets-segments">20. Frame, packet, segment and request are different things</Heading>
        <Text as="p" display="block">Network data is wrapped as it moves through different layers. An HTTP request is an application-level concept; the network may transport that data inside TLS records, TCP segments or QUIC packets, IP packets, and finally local Ethernet or Wi-Fi frames.</Text>
        <Diagram code={`┌──────────────────────────────────────┐
│ Ethernet / Wi-Fi Frame               │
│  ┌────────────────────────────────┐  │
│  │ IP Packet                      │  │
│  │  ┌──────────────────────────┐  │  │
│  │  │ TCP Segment / QUIC Packet│  │  │
│  │  │  ┌────────────────────┐  │  │  │
│  │  │  │ TLS / HTTP data    │  │  │  │
│  │  │  └────────────────────┘  │  │  │
│  │  └──────────────────────────┘  │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘`} />
        <Text as="p" display="block">Keeping these terms separate makes packet captures, browser DevTools, and networking documentation much easier to understand.</Text>
      </section>

      <section>
        <Heading level={2} id="internet-routing">21. How the Internet knows where to send a packet</Heading>
        <Text as="p" display="block">Routers use routing information to choose a next hop. The Internet is not one network; it is a collection of interconnected networks called autonomous systems. Between those networks, BGP is a fundamental routing protocol.</Text>
        <Diagram code={`Your device
   ↓
Home / campus router
   ↓
ISP
   ↓
Regional / transit network
   ↓
Peering / transit
   ↓
Destination network
   ↓
CDN / origin`} />
        <Text as="p" display="block">The exact route can vary. A traceroute can expose an observable sequence of hops, but missing replies do not automatically mean that a router or link is broken because network devices can filter or deprioritise diagnostic probes.</Text>
      </section>

      <section>
        <Heading level={2} id="nat">22. NAT: your private IP is not the public endpoint</Heading>
        <Text as="p" display="block">A laptop on a typical IPv4 home or campus network might have a private address such as <Code>192.168.1.20</Code>. The router can translate connections to a public address using Network Address Translation.</Text>
        <Diagram code={`Laptop
192.168.1.20:53000
      ↓
Router / NAT
      ↓
Public Internet
      ↓
Web server :443`} />
        <Text as="p" display="block">The router tracks connection state so returning traffic can be associated with the internal device. This is one reason a website generally cannot see your laptop&apos;s private LAN address.</Text>
      </section>

      <section>
        <Heading level={2} id="ports">23. IP addresses still need ports</Heading>
        <Text as="p" display="block">An IP address identifies a network endpoint, but a host can run many services. Ports help the transport layer deliver traffic to the intended service.</Text>
        <Grid columns={{ minWidth: 120 }} gap={2} className="not-prose my-6">
          {[
            ["80", "HTTP"],
            ["443", "HTTPS"],
            ["22", "SSH"],
            ["53", "DNS"],
          ].map(([port, service]) => (
            <Card key={port} padding={4}>
              <VStack gap={1} hAlign="center">
                <Text type="code" size="lg" weight="bold">{port}</Text>
                <Text size="2xs" color="secondary">{service}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Text as="p" display="block">So a destination can conceptually look like <Code>93.184.216.34:443</Code>: the address identifies the host and the port identifies the service endpoint.</Text>
      </section>

      <section>
        <Heading level={2} id="tls-beyond-encryption">24. TLS is more than encryption</Heading>
        <Text as="p" display="block">TLS provides several important properties. It protects application data from straightforward network observation, detects tampering with protected data, and gives the browser a way to authenticate the server through certificates and its trust model.</Text>
        <InfoCards
          minWidth={180}
          items={[
            ["Confidentiality", "Protected application data is encrypted."],
            ["Integrity", "Unexpected modification of protected data is detectable."],
            ["Authentication", "Certificates help the client validate the server identity."],
          ]}
        />
        <Text as="p" display="block">A simplified modern handshake establishes authentication and key material, after which symmetric encryption protects the bulk application traffic efficiently. HTTPS therefore is not simply “public-key encryption for every byte”.</Text>
      </section>

      <section>
        <Heading level={2} id="redirects">25. Redirects can add another full request</Heading>
        <Text as="p" display="block">The URL you enter does not have to be the final resource URL. A server can return a redirect and tell the browser where to continue.</Text>
        <Diagram code={`http://example.com
      ↓
   301 / 308
      ↓
https://example.com
      ↓
   200 OK`} />
        <Text as="p" display="block">A long redirect chain can add latency because each redirect may require another navigation step. Redirects are therefore worth inspecting when diagnosing a slow first load.</Text>
      </section>

      <section>
        <Heading level={2} id="compression">26. Compression makes the network carry fewer bytes</Heading>
        <Text as="p" display="block">Text-heavy resources such as HTML, CSS, JavaScript, JSON, and SVG often benefit from HTTP content compression. The server sends a compressed representation and the browser decompresses it before using the content.</Text>
        <Diagram code={`Original HTML
      ↓
Compression
      ↓
Smaller response
      ↓
Network
      ↓
Browser
      ↓
Decompression`} />
        <Text as="p" display="block">Common content encodings include gzip, Brotli (<Code>br</Code>), and, where supported, newer formats such as zstd. Compression reduces transferred bytes, but it does not eliminate the browser&apos;s parsing and execution cost.</Text>
      </section>

      <section>
        <Heading level={2} id="browser-security-boundaries">27. The browser enforces security boundaries after the response arrives</Heading>
        <Text as="p" display="block">Security is not finished when TLS succeeds. Browsers enforce policies around origins, cookies, scripts, embedded resources, and cross-origin requests.</Text>
        <InfoCards
          minWidth={160}
          items={[
            ["Same-Origin Policy", "Separates web origins."],
            ["CORS", "Controls browser cross-origin access when a server opts in."],
            ["CSP", "Restricts where scripts and other resources may come from."],
            ["HSTS", "Tells browsers to prefer HTTPS for a site."],
          ]}
        />
        <Text as="p" display="block">CORS is especially misunderstood: it is primarily a browser security mechanism governing JavaScript access across origins. It is not a generic replacement for server-to-server authentication or network firewall rules.</Text>
      </section>

      <section>
        <Heading level={2} id="cookies">28. Cookies make stateless HTTP feel stateful</Heading>
        <Text as="p" display="block">HTTP requests are individually understandable, but applications often need to associate many requests with the same browser session. Cookies are one common mechanism.</Text>
        <Diagram code={`Server
  ↓
Set-Cookie: session=abc123
  ↓
Browser stores cookie
  ↓
Later request
  ↓
Cookie: session=abc123
  ↓
Server identifies session`} />
        <Text as="p" display="block">Cookie attributes such as <Code>Secure</Code>, <Code>HttpOnly</Code>, and <Code>SameSite</Code> affect how browsers handle cookies. Login state, preferences, and other application state can therefore become part of the navigation story.</Text>
      </section>

      <section>
        <Heading level={2} id="ssr-vs-csr">29. Server-side and client-side rendering move work around</Heading>
        <Text as="p" display="block">A website does not have to generate all UI in the same place. With server-side rendering, the server can produce useful HTML before the browser executes the application&apos;s JavaScript. With client-side rendering, the browser can receive a smaller shell and construct more of the interface after JavaScript and API data arrive.</Text>
        <Diagram code={`Server-side rendering
Browser → Server → HTML → Browser

Client-side rendering
Browser → HTML shell → JavaScript → API → UI

Hybrid
Server-rendered content + client interactivity + API requests`} />
        <Text as="p" display="block">Modern frameworks often combine these approaches. The important point is that “the server returned the page” and “the browser finished rendering the app” can be very different milestones.</Text>
      </section>

      <section>
        <Heading level={2} id="websockets">30. WebSockets keep the conversation open</Heading>
        <Text as="p" display="block">A normal page navigation is request/response oriented. Real-time applications such as chats, collaborative editors, and some dashboards may establish a persistent WebSocket connection so both sides can exchange messages over time.</Text>
        <Diagram code={`Initial page
   ↓
JavaScript
   ↓
WebSocket connection
   ⇅
Events / messages / updates
   ⇅
Server`} />
        <Text as="p" display="block">Opening a website can therefore be the beginning of a long-lived session rather than the end of a single request.</Text>
      </section>

      <section>
        <Heading level={2} id="devtools-waterfall">31. Reading the DevTools waterfall</Heading>
        <Text as="p" display="block">The Network panel is one of the best tools for turning this entire theory into something observable. Reload with DevTools open and inspect the first document request, then inspect its Timing, Headers, Initiator, and Response.</Text>
        <Diagram code={`DNS       ███
Connect      ███
TLS              ███
Request             █
Waiting             ███████
Download                   ██
Render                      ████`} />
        <InfoCards
          minWidth={220}
          items={[
            ["Large DNS time", "Investigate resolution and resolver behaviour."],
            ["Large connection time", "Investigate network path and connection setup."],
            ["Large waiting / TTFB", "Investigate application, database, or upstream services."],
            ["Large download", "Investigate payload size, compression, bandwidth, or cache."],
            ["Large rendering", "Investigate JavaScript, style/layout, images, and main-thread work."],
            ["Unexpected requests", "Inspect the Initiator column and application code."],
          ]}
        />
      </section>

      <section>
        <Heading level={2} id="investigate-yourself">32. Investigate the journey yourself</Heading>
        <Text as="p" display="block">You can observe different layers with different tools. No single command shows the entire journey.</Text>
        <Diagram language="bash" code={`# DNS
dig example.com

# HTTP headers
curl -I https://example.com

# Verbose connection + TLS + HTTP details
curl -v https://example.com

# Network path
traceroute example.com

# Windows
tracert example.com`} />
        <Text as="p" display="block">Then compare those observations with Chrome or Edge DevTools. DNS gives you naming information, traceroute gives you an imperfect view of path hops, curl exposes what its own client observed, and DevTools shows browser-level request and rendering behaviour.</Text>
      </section>

      <section>
        <Heading level={2} id="debugging-checklist">33. Use the stack as a debugging checklist</Heading>
        <Text as="p" display="block">When a website is slow or broken, stop saying “the Internet is slow” and locate the layer where the pipeline stops.</Text>
        <Grid columns={{ minWidth: 180 }} gap={2} className="not-prose my-6">
          {[
            "URL correct?", "DNS resolves?", "Correct endpoint?", "Local network working?",
            "Route available?", "Port reachable?", "TLS valid?", "Redirect chain reasonable?",
            "HTTP status expected?", "CDN behaving correctly?", "Server / TTFB healthy?",
            "Database / API healthy?", "Response compressed?", "Cache configured?",
            "JavaScript expensive?", "Images too large?", "Fonts delaying content?",
            "Layout / paint expensive?",
          ].map((item) => (
            <Card key={item} padding={2}>
              <Text size="xsm" color="secondary">□ {item}</Text>
            </Card>
          ))}
        </Grid>
        <Text as="p" display="block">This turns the URL journey into a practical engineering method: identify the layer, choose a tool that observes that layer, measure the failure, and then decide whether work should be reduced, moved, cached, or eliminated.</Text>
      </section>

      <section>
        <Heading level={2} id="bigger-lesson">34. The bigger lesson: a webpage is a distributed system meeting a browser runtime</Heading>
        <Text as="p" display="block">The visible page is only the final layer. Underneath it are naming systems, routers, transport protocols, cryptography, CDNs, proxies, load balancers, application code, caches, databases, APIs, JavaScript engines, layout systems, and graphics pipelines.</Text>
        <Diagram code={`                    🖥️ Pixels
                       ▲
                    Rendering
                       ▲
                 HTML / CSS / JS
                       ▲
                      HTTP
                       ▲
                  TLS / QUIC
                       ▲
                  TCP / UDP
                       ▲
                       IP
                       ▲
             Routers / Networks
                       ▲
             Wi-Fi / Ethernet
                       ▲
                    Hardware`} />
        <Text as="p" display="block">The most useful mental model is to remember five questions rather than memorising dozens of boxes:</Text>
        <Grid columns={{ minWidth: 120 }} gap={2} className="not-prose my-6">
          {[
            ["WHERE?", "DNS"],
            ["HOW?", "IP + routing + transport"],
            ["TRUST?", "TLS / HTTPS"],
            ["WHAT?", "HTTP"],
            ["HOW VISIBLE?", "DOM → layout → paint → composite"],
          ].map(([q, a]) => (
            <Card key={q} padding={4}>
              <VStack gap={2} hAlign="center">
                <Text type="label" weight="semibold" color="secondary">{q}</Text>
                <Text size="xsm" weight="bold" justify="center">{a}</Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Text as="p" display="block">Once this chain becomes familiar, the web stops looking like a black box. The next time a page takes five seconds to load, you can ask a much better question: <Text weight="semibold">where exactly did those five seconds go?</Text></Text>
      </section>
    </>
  );
}
