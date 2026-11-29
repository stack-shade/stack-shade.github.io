import React from "react";
import { Metadata } from "next";
import { Radio } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading"
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text"
import { ArticleShell } from "@/components/article-shell";
import { OSILayerExplorer } from "@/components/osi-layer-explorer";
import { EncapsulationSimulator } from "@/components/encapsulation-simulator";
import { TcpHandshakeSimulator } from "@/components/tcp-handshake-simulator";
import { OSIvsTCPIP } from "@/components/osi-vs-tcpip";
import { OSIQuiz } from "@/components/osi-quiz";
import { buildArticleMetadata, getArticle } from "@/lib/articles";
import { Code } from "@astryxdesign/core/Code";
import { List, ListItem } from "@astryxdesign/core/List";

const article = getArticle("osi-model-explained")!;

export const metadata: Metadata = buildArticleMetadata(article);

const faqs = [
  {
    q: "Why does the OSI Model have 7 layers?",
    a: "To divide networking into modular functions. Each layer does one job and talks only to its neighbors, which makes systems easier to design, maintain, standardize and troubleshoot.",
  },
  {
    q: "Which layer uses IP addresses?",
    a: "The Network layer (Layer 3). IP addresses are logical addresses used for routing packets across networks.",
  },
  {
    q: "Which layer uses MAC addresses?",
    a: "The Data Link layer (Layer 2). MAC addresses are physical addresses burned into network cards, used for delivery inside the local network.",
  },
  {
    q: "Which layer uses port numbers?",
    a: "The Transport layer (Layer 4). Ports identify which application should receive the data — HTTP:80, HTTPS:443, SSH:22, DNS:53.",
  },
  {
    q: "Which layer handles encryption?",
    a: "The Presentation layer (Layer 6) — the translator layer responsible for encryption, decryption, compression and data formatting.",
  },
  {
    q: "Which layer is responsible for routing?",
    a: "The Network layer (Layer 3). Routers examine destination IP addresses and choose the best path.",
  },
  {
    q: "Which layer provides reliability?",
    a: "The Transport layer (Layer 4), primarily through TCP's acknowledgements, retransmissions and sequence numbers.",
  },
  {
    q: "What device works at Layer 3? Layer 2? Layer 1?",
    a: "Router at Layer 3, Switch at Layer 2, Hub and Repeater at Layer 1.",
  },
];


const SENDER_STACK = ["Application", "Presentation", "Session", "Transport", "Network", "Data Link", "Physical"];

function LayerStack({ title, layers, numberFor, edgeIndex }: { title: string; layers: string[]; numberFor: (index: number) => number; edgeIndex: number }) {
  return (
    <VStack gap={1}>
      <Text type="label" color="secondary">{title}</Text>
      {layers.map((layer, index) => (
        <Card key={layer} padding={1.5} variant={index === edgeIndex ? "blue" : "default"}>
          <Text type="supporting" weight="semibold">
            {numberFor(index)} · {layer}
          </Text>
        </Card>
      ))}
    </VStack>
  );
}

function ProtocolBadges({ items }: { items: string[] }) {
  return (
    <HStack gap={1.5} wrap="wrap">
      {items.map((item) => (
        <Badge key={item} label={item} />
      ))}
    </HStack>
  );
}

function LayerCard({ layer, title, children }: { layer: string; title: string; children: React.ReactNode }) {
  return (
    <Card>
      <VStack gap={3}>
        <HStack gap={2} align="center">
          <Badge label={layer} variant="info" />
          <Heading level={3}>{title}</Heading>
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

export default function ArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        The <Text weight="semibold">OSI (Open Systems Interconnection) Model</Text> is a conceptual framework that explains
        how data travels from one device to another over a network. Every message you send — a WhatsApp text,
        an email, a YouTube video, a webpage request — passes through these seven layers before reaching its
        destination.
      </Text>
      <Text as="p" display="block">
        Understanding the OSI model is one of the most important networking concepts because it explains how
        the Internet works, helps you troubleshoot network issues, and shows up constantly in interviews and
        certifications like <Text weight="semibold">CCNA, CompTIA Network+, GATE, and university exams</Text>. This guide
        comes with interactive explorers, simulators and a quiz — treat it like a mini networking course.
      </Text>

      <Divider />

      <Heading level={2}>What is the OSI Model &amp; Why Do We Need It?</Heading>
      <Text as="p" display="block">
        The OSI Model was developed by the <Text weight="semibold">International Organization for Standardization (ISO)</Text> in
        1984 to standardize communication between different computer systems, regardless of manufacturer or
        operating system.
      </Text>
      <Text as="p" display="block">
        Imagine Cisco, Microsoft, Apple, Samsung and Linux all invented their own incompatible ways to
        communicate — a Windows PC could never talk to a Linux server. The OSI model solves this by defining
        common standards, dividing communication into <Text weight="semibold">7 independent layers</Text> where each layer
        performs one specific job and communicates only with the layers directly above and below it.
      </Text>

      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>The Parcel Analogy</Heading>
            <Text type="supporting" color="secondary">Networking works like delivering a parcel:</Text>
            <Text type="code">
              Write message → Pack it → Label it → Transport it → Deliver it → Unpack it → Read it
            </Text>
            <Text type="supporting" color="secondary">Each step is independent — exactly how OSI layers behave.</Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>Benefits of a Layered Model</Heading>
            <List listStyle="disc">
              <ListItem label={<>Standardization of communication</>} />
              <ListItem label={<>Easier troubleshooting (isolate by layer)</>} />
              <ListItem label={<>Vendor independence &amp; interoperability</>} />
              <ListItem label={<>Modular design — change one layer, keep the rest</>} />
              <ListItem label={<>Easier protocol development</>} />
            </List>
          </VStack>
        </Card>
      </Grid>

      <Divider />

      <Heading level={2}>The Seven Layers — Interactive Explorer</Heading>
      <Text as="p" display="block">
        The layers are numbered from 7 (closest to the user) down to 1 (closest to the wire). Data moves
        from Layer 7 down to Layer 1 on the sender, and from Layer 1 up to Layer 7 on the receiver.
      </Text>

      <Banner status="info" title="Memory mnemonics" collapsible={false}>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
          <VStack gap={1}>
            <Text type="label" color="secondary">Top → Bottom (7→1)</Text>
            <Text weight="semibold">All People Seem To Need Data Processing</Text>
          </VStack>
          <VStack gap={1}>
            <Text type="label" color="secondary">Bottom → Top (1→7)</Text>
            <Text weight="semibold">Please Do Not Throw Sausage Pizza Away</Text>
          </VStack>
        </Grid>
      </Banner>

      <OSILayerExplorer />

      <Divider />

      <Heading level={2}>How Data Flows: A Real Example</Heading>
      <Text as="p" display="block">
        Suppose you open Chrome and visit <Code>https://google.com</Code>. Your request travels from Layer 7
        down to Layer 1, crosses the physical medium, then climbs from Layer 1 up to Layer 7 on Google&apos;s
        server. This is called <Text weight="semibold">Encapsulation → Transmission → Decapsulation</Text>.
      </Text>

      <Card variant="muted">
        <Grid columns={3} gap={4} align="center">
          <LayerStack title="Sender ↓" layers={SENDER_STACK} numberFor={(i) => 7 - i} edgeIndex={6} />
          <VStack gap={2} align="center">
            <Text type="label" color="secondary">Physical medium</Text>
            <Radio aria-hidden className="size-4" />
            <Text type="code" color="secondary">bits · signals</Text>
            <Text type="supporting" color="secondary">cable / fiber / Wi-Fi</Text>
          </VStack>
          <LayerStack title="Receiver ↑" layers={[...SENDER_STACK].reverse()} numberFor={(i) => i + 1} edgeIndex={0} />
        </Grid>
      </Card>

      <Divider />

      <Heading level={2}>Layer-by-Layer Deep Dive</Heading>

      <LayerCard layer="L7" title="Application Layer">
        <Text color="secondary" display="block">
          The layer closest to the user — it provides network services to software applications. Important:
          the Application Layer is <Text weight="semibold">NOT</Text> the application itself; it&apos;s the networking
          interface apps use. Chrome, Outlook, Gmail and WhatsApp all talk through it.
        </Text>
        <ProtocolBadges items={["HTTP", "HTTPS", "FTP", "SMTP", "POP3", "IMAP", "DNS"]} />
        <Text type="supporting" color="secondary" display="block">
          <em>Analogy: you tell a waiter what food you want — the waiter is the Application Layer.</em>
        </Text>
      </LayerCard>

      <LayerCard layer="L6" title="Presentation Layer — The Translator">
        <Text color="secondary" display="block">
          Different systems store data differently. This layer converts data into a common format and handles
          encryption, decryption, compression and decompression. Without it, a Windows computer might not
          understand data from another system.
        </Text>
        <CodeBlock
          code={"Plain Text → AES Encryption → Encrypted Data\nImage → JPEG Compression → Smaller File"}
          hasLanguageLabel={false}
          isWrapped
          width="100%"
          size="sm"
        />
        <ProtocolBadges items={["SSL/TLS", "JPEG", "PNG", "GIF", "MP3", "MP4", "MPEG"]} />
      </LayerCard>

      <LayerCard layer="L5" title="Session Layer">
        <Text color="secondary" display="block">
          Establishes, maintains, synchronizes and terminates communication sessions — exactly like a phone
          call: connection established → conversation maintained → connection closed.
        </Text>
        <ProtocolBadges items={["NetBIOS", "RPC", "PPTP"]} />
      </LayerCard>

      <LayerCard layer="L4" title="Transport Layer — End-to-End Delivery">
        <Text color="secondary" display="block">
          One of the most important layers. Sending a 5 GB movie? The Transport layer divides it into
          thousands of segments and the receiver reassembles them. It owns reliability, error recovery, flow
          control, segmentation and reassembly.
        </Text>
        <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Heading level={4}>TCP — Reliable</Heading>
              <Text type="supporting" color="secondary">
                Connection-oriented, acknowledgements, guaranteed delivery. Used by banking, logins, email and
                file downloads.
              </Text>
            </VStack>
          </Card>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Heading level={4}>UDP — Fast</Heading>
              <Text type="supporting" color="secondary">
                Connectionless, no acknowledgement, no delivery guarantee. Used by live streaming, video calls,
                gaming and DNS queries.
              </Text>
            </VStack>
          </Card>
        </Grid>
        <ProtocolBadges items={["HTTP :80", "HTTPS :443", "FTP :21", "SSH :22", "DNS :53"]} />
      </LayerCard>

      <LayerCard layer="L3" title="Network Layer — Routing">
        <Text color="secondary" display="block">
          Finds the best path across networks using logical addressing. If data must travel from India to the
          USA, the Network layer decides the route. Uses IP addresses like <Code>192.168.1.20</Code>. Devices:{" "}
          <Text weight="semibold">routers</Text>.
        </Text>
        <ProtocolBadges items={["IPv4", "IPv6", "ICMP", "OSPF", "RIP", "BGP"]} />
      </LayerCard>

      <LayerCard layer="L2" title="Data Link Layer — Local Delivery">
        <Text color="secondary" display="block">
          Handles communication inside the local network using permanently assigned MAC addresses like{" "}
          <Code>00:1A:2B:3C:4D:5E</Code>. Responsible for framing, error detection, physical addressing and
          media access control. Devices: <Text weight="semibold">switches and bridges</Text>.
        </Text>
        <ProtocolBadges items={["Ethernet", "PPP", "HDLC"]} />
      </LayerCard>

      <LayerCard layer="L1" title="Physical Layer — Raw Bits">
        <Text color="secondary" display="block">
          The lowest layer: transmits raw bits — <Code>0 1 0 1 1 0</Code> — as electrical, optical or radio signals.
          No packets, no IP addresses. Media includes Ethernet cable, fiber optics, Wi-Fi radio waves,
          Bluetooth and USB. Devices: <Text weight="semibold">hubs, repeaters, cables, connectors</Text>.
        </Text>
      </LayerCard>

      <Divider />

      <Heading level={2}>Encapsulation &amp; Decapsulation</Heading>
      <Text as="p" display="block">
        As data moves downward through the layers, each layer adds its own header (and sometimes a trailer) —
        this is <Text weight="semibold">encapsulation</Text>. At the receiver, headers are stripped off one by one in
        reverse — <Text weight="semibold">decapsulation</Text>. Each stage of data has its own name, called a{" "}
        <Text weight="semibold">PDU (Protocol Data Unit)</Text>.
      </Text>

      <EncapsulationSimulator />

      <ScrollableArea axis="inline" label="Protocol data units by layer">
        <table>
          <thead>
            <tr><th>Layer</th><th>PDU</th><th>What Gets Added</th></tr>
          </thead>
          <tbody>
            <tr><td>Application / Presentation / Session</td><td><Code>Data</Code></td><td>—</td></tr>
            <tr><td>Transport</td><td><Code>Segment (TCP) / Datagram (UDP)</Code></td><td>Ports, sequence numbers, checksum</td></tr>
            <tr><td>Network</td><td><Code>Packet</Code></td><td>Source &amp; destination IP</td></tr>
            <tr><td>Data Link</td><td><Code>Frame</Code></td><td>Source &amp; destination MAC + FCS trailer</td></tr>
            <tr><td>Physical</td><td><Code>Bits</Code></td><td>Signals on the medium</td></tr>
          </tbody>
        </table>
      </ScrollableArea>

      <Divider />

      <Heading level={2}>Devices at Each Layer</Heading>
      <ScrollableArea axis="inline" label="Network devices by layer">
        <table>
          <thead>
            <tr><th>Layer</th><th>Devices</th><th>Why There</th></tr>
          </thead>
          <tbody>
            <tr><td>Application</td><td>Proxy Server</td><td>Understands full HTTP requests</td></tr>
            <tr><td>Presentation</td><td>SSL Accelerator</td><td>Offloads encryption work</td></tr>
            <tr><td>Session</td><td>Gateway</td><td>Manages sessions between systems</td></tr>
            <tr><td>Transport</td><td>Firewall</td><td>Filters by port &amp; connection state</td></tr>
            <tr><td>Network</td><td>Router</td><td>Routes by IP address</td></tr>
            <tr><td>Data Link</td><td>Switch, Bridge</td><td>Forwards frames by MAC address</td></tr>
            <tr><td>Physical</td><td>Hub, Repeater</td><td>Regenerates raw signals</td></tr>
          </tbody>
        </table>
      </ScrollableArea>

      <Divider />

      <Heading level={2}>OSI vs TCP/IP Model</Heading>
      <Text as="p" display="block">
        The OSI model is the <Text weight="semibold">theoretical</Text> 7-layer teaching model. The modern Internet actually
        runs on the <Text weight="semibold">TCP/IP model</Text>, which collapses those seven layers into four practical ones.
      </Text>

      <OSIvsTCPIP />

      <ScrollableArea axis="inline" label="OSI compared with TCP/IP">
        <table>
          <thead>
            <tr><th>OSI Model</th><th>TCP/IP Model</th></tr>
          </thead>
          <tbody>
            <tr><td>7 layers</td><td>4 layers</td></tr>
            <tr><td>Theoretical reference model</td><td>Practical, implemented model</td></tr>
            <tr><td>ISO standard (1984)</td><td>Internet standard (ARPANET)</td></tr>
            <tr><td>Used for learning &amp; troubleshooting</td><td>Used in real networks today</td></tr>
          </tbody>
        </table>
      </ScrollableArea>

      <Divider />

      <Heading level={2}>Before Data Flows: The TCP Three-Way Handshake</Heading>
      <Text as="p" display="block">
        Before your browser sends a single HTTP request, the Transport layer opens a reliable connection with
        a three-message exchange: <Text weight="semibold">SYN → SYN-ACK → ACK</Text>. Both sides agree on starting sequence
        numbers so lost or reordered segments can be detected and fixed later.
      </Text>

      <TcpHandshakeSimulator />

      <Divider />

      <Heading level={2}>How a Webpage Loads — Full OSI Walkthrough</Heading>
      <Text as="p" display="block">You type <Code>www.youtube.com</Code> and press Enter. Here&apos;s the complete journey:</Text>

      <VStack gap={2}>
        {[
          ["7 · Application", "Your browser creates an HTTP/HTTPS request. DNS resolves youtube.com to an IP address first."],
          ["6 · Presentation", "The request is encrypted using TLS so nobody on the path can read it."],
          ["5 · Session", "A communication session with YouTube's server is established and maintained."],
          ["4 · Transport", "TCP performs the three-way handshake, then divides the request into reliably-delivered segments (port 443)."],
          ["3 · Network", "Each segment gets source and destination IP addresses; routers choose the best path across the Internet."],
          ["2 · Data Link", "Frames are built with MAC addresses for hop-to-hop delivery inside each local network."],
          ["1 · Physical", "Frames become electrical, optical or wireless signals and physically travel the medium."],
        ].map(([layer, desc]) => (
          <Card key={layer} padding={3}>
            <HStack gap={3} align="start">
              <Badge label={layer} />
              <Text type="supporting" color="secondary">{desc}</Text>
            </HStack>
          </Card>
        ))}
      </VStack>

      <Text as="p" display="block">
        The receiving server then performs the exact reverse — decapsulating from Layer 1 up to Layer 7,
        reconstructing your original request, processing it, and sending the webpage back through the same
        pipeline.
      </Text>

      <Divider />

      <Heading level={2}>The Letter-Delivery Analogy</Heading>
      <ScrollableArea axis="inline" label="Letter delivery analogy">
        <table>
          <thead>
            <tr><th>Real World</th><th>OSI Layer</th></tr>
          </thead>
          <tbody>
            <tr><td>Write the letter</td><td>Application</td></tr>
            <tr><td>Translate the language</td><td>Presentation</td></tr>
            <tr><td>Seal the envelope</td><td>Session</td></tr>
            <tr><td>Courier service</td><td>Transport</td></tr>
            <tr><td>Highway route</td><td>Network</td></tr>
            <tr><td>Local post office</td><td>Data Link</td></tr>
            <tr><td>Road / cable</td><td>Physical</td></tr>
          </tbody>
        </table>
      </ScrollableArea>

      <Divider />

      <Heading level={2}>Troubleshooting by Layer (Bottom-Up)</Heading>
      <Text as="p" display="block">
        The OSI model&apos;s superpower is structured troubleshooting. Pros debug bottom-up, eliminating one
        layer at a time:
      </Text>
      <VStack gap={2}>
        {[
          ["L1 · Physical", "Is the cable plugged in? Wi-Fi on? Any link lights?", "No signal at all"],
          ["L2 · Data Link", "Is the NIC working? Connected to the right switch/VLAN?", "Link up, but no local connectivity"],
          ["L3 · Network", "Do you have an IP? Can you ping the gateway? ping 8.8.8.8?", "Local network fine, no Internet"],
          ["L4 · Transport", "Is a firewall blocking the port? Is the service listening on 443?", "IP works, specific app blocked"],
          ["L7 · Application", "Does DNS resolve? Is the app configured correctly?", "ping 8.8.8.8 works, google.com doesn't"],
        ].map(([layer, checks, symptom]) => (
          <Card key={layer} padding={3}>
            <VStack gap={1}>
              <HStack gap={2} align="center" wrap="wrap">
                <Badge label={layer} />
                <Text type="supporting" color="secondary">Symptom: {symptom}</Text>
              </HStack>
              <Text type="supporting">{checks}</Text>
            </VStack>
          </Card>
        ))}
      </VStack>

      <Divider />

      <Heading level={2}>Common Interview Questions</Heading>
      <CollapsibleGroup type="multiple" hasDividers>
        {faqs.map((f) => (
          <Collapsible key={f.q} value={f.q} trigger={<Text weight="semibold">{f.q}</Text>}>
            <Text color="secondary" display="block">{f.a}</Text>
          </Collapsible>
        ))}
      </CollapsibleGroup>

      <OSIQuiz />

      <Divider />

      <Heading level={2}>Key Takeaways</Heading>
      <List listStyle="disc">
        <ListItem label={<>The OSI Model is a <Text weight="semibold">7-layer conceptual framework</Text> (ISO, 1984) that standardizes network communication.</>} />
        <ListItem label={<>Each layer has <Text weight="semibold">one specific responsibility</Text> and talks only to its adjacent layers.</>} />
        <ListItem label={<>Data flows <Text weight="semibold">Layer 7 → Layer 1</Text> when sending (encapsulation) and <Text weight="semibold">Layer 1 → Layer 7</Text> when receiving (decapsulation).</>} />
        <ListItem label={<><Text weight="semibold">Layer 4 (Transport)</Text> gives reliable delivery via TCP or fast delivery via UDP — identified by port numbers.</>} />
        <ListItem label={<><Text weight="semibold">Layer 3 (Network)</Text> routes packets across the Internet using IP addresses; routers live here.</>} />
        <ListItem label={<><Text weight="semibold">Layer 2 (Data Link)</Text> handles local delivery using MAC addresses; switches live here.</>} />
        <ListItem label={<><Text weight="semibold">Layer 1 (Physical)</Text> transmits raw bits over cables, fiber or radio.</>} />
        <ListItem label={<>PDUs transform as data descends: <Text weight="semibold">Data → Segment → Packet → Frame → Bits</Text>.</>} />
        <ListItem label={<>OSI is for <Text weight="semibold">learning and troubleshooting</Text>; the 4-layer <Text weight="semibold">TCP/IP model</Text> is what the real Internet runs on.</>} />
      </List>
      <Text as="p" display="block">
        This foundation unlocks the advanced topics: routing protocols, switching, VLANs, firewalls, DNS,
        VPNs, cloud networking and network security.
      </Text>
    </ArticleShell>
  );
}
