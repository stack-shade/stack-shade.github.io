import type { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Grid } from "@astryxdesign/core/Grid";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Code } from "@astryxdesign/core/Code";
import { ArticleShell } from "@/components/article-shell";
import { buildArticleMetadata, getArticle } from "@/lib/articles";

const article = getArticle("localhost-explained")!;
export const metadata: Metadata = buildArticleMetadata(article);

function LoopbackDiagram() {
  return (
    <Card padding={3} variant="muted">
      <VStack gap={2}>
        <HStack gap={2} align="center" wrap="wrap">
          <Badge label="Animated mental model" variant="info" />
          <Text type="supporting" color="secondary">Watch the request travel across your own computer.</Text>
        </HStack>
        <svg
          className="h-auto w-full"
          viewBox="0 0 980 320"
          role="img"
          aria-labelledby="loopback-title loopback-description"
        >
          <title id="loopback-title">How a localhost request stays on one computer</title>
          <desc id="loopback-description">
            A browser sends a request to the operating system. The loopback interface routes it to a server process listening on port 3000. The response returns to the browser without travelling over the Internet.
          </desc>
          <defs>
            <marker id="loopback-arrow" markerWidth="10" markerHeight="10" refX="8" refY="3" orient="auto">
              <path d="M0,0 L0,6 L9,3 z" fill="#64748b" />
            </marker>
          </defs>
          <rect x="12" y="12" width="956" height="296" rx="24" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
          <text x="42" y="49" fill="#334155" fontSize="15" fontWeight="800" letterSpacing="1.5">
            ONE COMPUTER · NO INTERNET HOP
          </text>

          <rect x="48" y="88" width="222" height="116" rx="18" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <circle cx="70" cy="109" r="5" fill="#fb7185" />
          <circle cx="87" cy="109" r="5" fill="#fbbf24" />
          <circle cx="104" cy="109" r="5" fill="#34d399" />
          <text x="159" y="147" fill="#0f172a" fontSize="23" fontWeight="750" textAnchor="middle">Browser</text>
          <text x="159" y="176" fill="#475569" fontSize="15" textAnchor="middle">localhost:3000</text>

          <rect x="379" y="88" width="222" height="116" rx="18" fill="#eef2ff" stroke="#818cf8" strokeWidth="2" />
          <text x="490" y="132" fill="#312e81" fontSize="21" fontWeight="750" textAnchor="middle">Operating system</text>
          <text x="490" y="160" fill="#4338ca" fontSize="16" fontWeight="650" textAnchor="middle">127.0.0.1 / ::1</text>
          <text x="490" y="183" fill="#6366f1" fontSize="14" textAnchor="middle">loopback route</text>

          <rect x="710" y="88" width="222" height="116" rx="18" fill="#ecfdf5" stroke="#34d399" strokeWidth="2" />
          <text x="821" y="132" fill="#064e3b" fontSize="21" fontWeight="750" textAnchor="middle">Your dev server</text>
          <text x="821" y="160" fill="#047857" fontSize="16" fontWeight="650" textAnchor="middle">listening on :3000</text>
          <text x="821" y="183" fill="#059669" fontSize="14" textAnchor="middle">your local app</text>

          <path d="M270 146 H379" fill="none" stroke="#64748b" strokeWidth="3" markerEnd="url(#loopback-arrow)" />
          <path d="M601 146 H710" fill="none" stroke="#64748b" strokeWidth="3" markerEnd="url(#loopback-arrow)" />
          <path d="M821 204 V245 H159 V204" fill="none" stroke="#94a3b8" strokeWidth="2.5" strokeDasharray="8 8" markerEnd="url(#loopback-arrow)" />
          <text x="490" y="273" fill="#475569" fontSize="15" textAnchor="middle">
            The response comes back through the same local connection.
          </text>

          <circle r="7" fill="#f59e0b" aria-hidden="true">
            <animateMotion dur="1.7s" repeatCount="indefinite" path="M270 146 L379 146" />
          </circle>
          <circle r="7" fill="#f59e0b" aria-hidden="true">
            <animateMotion begin="1s" dur="1.7s" repeatCount="indefinite" path="M601 146 L710 146" />
          </circle>
          <circle r="6" fill="#0d9488" aria-hidden="true">
            <animateMotion begin="1.8s" dur="4.2s" repeatCount="indefinite" path="M821 204 L821 245 L159 245 L159 204" />
          </circle>
        </svg>
        <Text type="supporting" color="secondary">
          The solid arrows show the request. The moving dots make the request and response easier to follow; the whole route stays inside the device.
        </Text>
      </VStack>
    </Card>
  );
}

export default function LocalhostExplainedPage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        You start a project, run <Code>npm run dev</Code>, and open{" "}
        <Code>http://localhost:3000</Code>. Your website appears. It feels like you have
        opened a website on the Internet, but you have not.
      </Text>

      <Text as="p" display="block">
        You are asking your own computer to talk to a program running on that same
        computer. That is the whole idea behind <Code>localhost</Code>. Once you
        understand it, ports, local servers, and the familiar <Code>127.0.0.1</Code>
        address become much easier.
      </Text>

      <LoopbackDiagram />

      <Heading level={2} id="mental-model">1. The mental model: your computer talks to itself</Heading>
      <Text as="p" display="block">
        Imagine your computer is a building. Your browser is one room, and your
        development server is another room. The operating system works like the
        building&apos;s internal mailroom: it takes a message from the browser and
        delivers it to the right local program.
      </Text>
      <Text as="p" display="block">
        When you open <Code>http://localhost:3000</Code>, the browser asks the operating
        system to connect to a service on your own device. The operating system sends
        that traffic through a special local path called the <strong>loopback interface</strong>.
        The request does not need to travel through your Wi-Fi router or across the
        public Internet.
      </Text>

      <Banner
        status="info"
        title="Remember this sentence"
        description="localhost means this device. It does not mean a remote website, and it does not mean your entire Wi-Fi network."
      />

      <Heading level={2} id="localhost-address">2. What does localhost point to?</Heading>
      <Text as="p" display="block">
        <Code>localhost</Code> is a special hostname. It normally resolves to a loopback
        IP address. The most familiar one is <Code>127.0.0.1</Code>, which is the IPv4
        loopback address. On IPv6, the loopback address is <Code>::1</Code>.
      </Text>

      <Grid columns={{ minWidth: 220, max: 3 }} gap={3}>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="IPv4" variant="info" />
            <Text type="code" weight="semibold">127.0.0.1</Text>
            <Text type="supporting" color="secondary">The classic loopback address. It points back to your own computer.</Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="IPv6" variant="info" />
            <Text type="code" weight="semibold">::1</Text>
            <Text type="supporting" color="secondary">The IPv6 version of loopback. In a URL with a port, write it as [::1].</Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="Friendly name" variant="success" />
            <Text type="code" weight="semibold">localhost</Text>
            <Text type="supporting" color="secondary">A name that your system treats as a local destination.</Text>
          </VStack>
        </Card>
      </Grid>

      <Text as="p" display="block">
        Your system&apos;s name-resolution software handles <Code>localhost</Code> as a
        special local name. It should not need to ask a public DNS server where your
        own computer lives. The exact address selected can depend on whether the
        connection uses IPv4 or IPv6, which is why testing both can help when debugging.
      </Text>

      <Heading level={2} id="ports">3. Why does the port number matter?</Heading>
      <Text as="p" display="block">
        An IP address gets you to a device. A port helps the operating system deliver
        the connection to the right listening service on that device.
      </Text>
      <Text as="p" display="block">
        Think of an apartment building. The street address gets you to the building;
        the apartment number gets you to the right door. In <Code>localhost:3000</Code>,
        <Code>localhost</Code> is the device name and <Code>3000</Code> is the port.
      </Text>

      <Card padding={3} variant="muted">
        <VStack gap={2}>
          <Text type="label" color="secondary">Read this address</Text>
          <Text type="code" weight="semibold">http://localhost:3000/dashboard</Text>
          <Grid columns={{ minWidth: 150, max: 3 }} gap={2}>
            <VStack gap={1}>
              <Text type="label" color="secondary">Protocol</Text>
              <Text weight="semibold">http</Text>
              <Text type="supporting" color="secondary">How the browser speaks</Text>
            </VStack>
            <VStack gap={1}>
              <Text type="label" color="secondary">Host</Text>
              <Text weight="semibold">localhost</Text>
              <Text type="supporting" color="secondary">Which device</Text>
            </VStack>
            <VStack gap={1}>
              <Text type="label" color="secondary">Port</Text>
              <Text weight="semibold">3000</Text>
              <Text type="supporting" color="secondary">Which local service</Text>
            </VStack>
          </Grid>
          <Text type="supporting" color="secondary">
            The path <Code>/dashboard</Code> tells the app which page or route you want.
          </Text>
        </VStack>
      </Card>

      <Text as="p" display="block">
        Port <Code>3000</Code> is a common choice for development servers, but it is
        not magical. Another app can use <Code>3001</Code>, <Code>5173</Code>, or a
        different free port. The server must actually be listening on the address and
        port you open in the browser.
      </Text>

      <Heading level={2} id="address-comparison">4. 127.0.0.1 vs 0.0.0.0 vs your LAN IP</Heading>
      <Text as="p" display="block">
        These addresses look similar, but they are used for different jobs. This is
        one of the most useful distinctions to learn when a project works on your
        laptop but not on your phone.
      </Text>

      <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="Connect to this computer" variant="success" />
            <Text type="code" weight="semibold">127.0.0.1</Text>
            <Text type="supporting" color="secondary">
              Use this when a program on your computer wants to reach a service on the
              same computer.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="Listen on all IPv4 interfaces" variant="warning" />
            <Text type="code" weight="semibold">0.0.0.0</Text>
            <Text type="supporting" color="secondary">
              A server can bind to this address to accept connections on its IPv4
              interfaces. It is not the address you normally type into a browser.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="Reach from your network" variant="info" />
            <Text type="code" weight="semibold">192.168.1.25</Text>
            <Text type="supporting" color="secondary">
              An example private LAN address. Another device on the same network may
              use it to reach your computer, if the server and firewall allow it.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={2}>
            <Badge label="IPv6 loopback" variant="info" />
            <Text type="code" weight="semibold">[::1]</Text>
            <Text type="supporting" color="secondary">
              The IPv6 loopback address. Brackets are used around it when a URL also
              includes a port, for example http://[::1]:3000.
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Banner
        status="warning"
        title="A small security reminder"
        description="Binding a development server to 0.0.0.0 can make it reachable from other devices. Use it only when you need network access, and keep your firewall and server settings in mind."
      />

      <Heading level={2} id="try-it">5. Try it yourself in two minutes</Heading>
      <Text as="p" display="block">
        You can test the idea without installing a framework. Python includes a tiny
        HTTP server that can serve the files in your current folder. Open a terminal
        in a folder you are comfortable sharing and run:
      </Text>
      <CodeBlock
        language="bash"
        width="100%"
        code={"python -m http.server 8000 --bind 127.0.0.1"}
      />
      <Text as="p" display="block">
        Keep that terminal open. Now visit <Code>http://127.0.0.1:8000</Code> or{" "}
        <Code>http://localhost:8000</Code> in your browser. You should see a simple
        directory listing or the page served from that folder.
      </Text>
      <CodeBlock language="bash" width="100%" code={"curl -I http://127.0.0.1:8000"} />
      <Text as="p" display="block">
        The <Code>curl</Code> command sends a request from your terminal to the same
        local server. You can see the request appear in the Python server&apos;s
        terminal window. Press <Code>Ctrl+C</Code> there when you are finished.
      </Text>
      <Text as="p" display="block">
        Now try opening the same server from your phone. It will not work with{" "}
        <Code>localhost</Code>, because on your phone that name points to your phone,
        not your laptop. To share the server on a trusted local network, bind it to an
        address that accepts network connections, use your laptop&apos;s LAN IP in the
        phone&apos;s browser, and allow the connection through your firewall if needed.
      </Text>

      <Heading level={2} id="debugging">6. Common localhost errors</Heading>
      <Grid columns={{ minWidth: 230, max: 2 }} gap={3}>
        <Card padding={3}>
          <VStack gap={1}>
            <Text weight="semibold">ERR_CONNECTION_REFUSED</Text>
            <Text type="supporting" color="secondary">
              Nothing is listening at that address and port, the app stopped, or you
              opened the wrong port. Start the server and check its terminal output.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={1}>
            <Text weight="semibold">EADDRINUSE</Text>
            <Text type="supporting" color="secondary">
              Another process is already using the port. Stop that process or start
              your app on another free port.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={1}>
            <Text weight="semibold">Works on laptop, not phone</Text>
            <Text type="supporting" color="secondary">
              The phone has its own localhost. Check the server&apos;s bind address,
              the laptop&apos;s LAN IP, the Wi-Fi network, and the firewall.
            </Text>
          </VStack>
        </Card>
        <Card padding={3}>
          <VStack gap={1}>
            <Text weight="semibold">localhost behaves differently</Text>
            <Text type="supporting" color="secondary">
              Your system may try IPv6 while the server listens only on IPv4, or the
              other way around. Test 127.0.0.1 and [::1] to narrow it down.
            </Text>
          </VStack>
        </Card>
      </Grid>

      <Text as="p" display="block">
        A good debugging habit is to check three things in order: is the server
        running, which address is it listening on, and which port did it choose?
        Most beginner localhost problems become much easier after those checks.
      </Text>

      <Heading level={2} id="recap">7. The recap</Heading>
      <Banner
        status="success"
        title="The whole idea in four lines"
        description="localhost is a special name for this device. 127.0.0.1 and ::1 are loopback addresses. A port identifies the local service. 0.0.0.0 is commonly used by servers to listen on all IPv4 interfaces."
      />
      <Text as="p" display="block">
        The next time you see <Code>localhost:3000</Code>, remember what is happening:
        your browser sends a request, the operating system routes it back through the
        loopback interface, and the local server returns a response. No distant server
        is required. It is your own computer answering the door.
      </Text>

      <Heading level={2} id="further-reading">Further reading</Heading>
      <Text as="p" display="block">
        <Link href="https://www.rfc-editor.org/rfc/rfc6761.html#section-6.3">RFC 6761: the special-use localhost name</Link>
        {" "}·{" "}
        <Link href="https://docs.python.org/3/library/http.server.html">Python: the http.server command and bind option</Link>
        {" "}·{" "}
        <Link href="https://nextjs.org/docs/app/api-reference/cli/next#next-dev-options">Next.js: next dev CLI options</Link>
      </Text>
    </ArticleShell>
  );
}
