import React from "react";
import { Metadata } from "next";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Card } from "@astryxdesign/core/Card";
import { CodeBlock } from "@astryxdesign/core/CodeBlock";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { ScrollableArea } from "@astryxdesign/core/ScrollableArea";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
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
    q: "Why does the OSI model have 7 layers?",
    a: "To split networking into separate jobs. Each layer does one job and relies only on the layer below it, which makes protocols easier to design, replace and troubleshoot independently.",
  },
  {
    q: "Which layer uses IP addresses?",
    a: "The Network layer (Layer 3). IP addresses are logical addresses used to route packets between networks.",
  },
  {
    q: "Which layer uses MAC addresses?",
    a: "The Data Link layer (Layer 2). A MAC address identifies a network interface on the local link and is used for delivery within one network segment.",
  },
  {
    q: "Which layer uses port numbers?",
    a: "The Transport layer (Layer 4). Ports identify which application on a host should receive the data, for example HTTP on 80, HTTPS on 443, SSH on 22 and DNS on 53.",
  },
  {
    q: "Which layer handles encryption?",
    a: "In the OSI model, the Presentation layer (Layer 6) is responsible for encryption, compression and data formatting. In practice TLS runs on top of TCP and below the application, so it does not fit one OSI layer cleanly. IPsec encrypts at Layer 3 and Wi-Fi (WPA2/WPA3) at Layer 2.",
  },
  {
    q: "Which layer is responsible for routing?",
    a: "The Network layer (Layer 3). Routers read the destination IP address and forward the packet toward the next hop.",
  },
  {
    q: "Which layer provides reliability?",
    a: "The Transport layer (Layer 4), mainly through TCP sequence numbers, acknowledgements and retransmissions. UDP is also Layer 4 but provides no reliability.",
  },
  {
    q: "What device works at Layer 3? Layer 2? Layer 1?",
    a: "A router works at Layer 3, a switch at Layer 2, and a hub or repeater at Layer 1. Many modern switches also route (Layer 3 switches).",
  },
];

const SENDER_STACK = ["Application", "Presentation", "Session", "Transport", "Network", "Data Link", "Physical"];

function LayerStack({
  title,
  layers,
  numberFor,
  edgeIndex,
}: {
  title: string;
  layers: string[];
  numberFor: (index: number) => number;
  edgeIndex: number;
}) {
  return (
    <VStack gap={1}>
      <Text type="label" color="secondary">
        {title}
      </Text>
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

function SimpleTable({ label, headers, rows }: { label: string; headers: string[]; rows: React.ReactNode[][] }) {
  return (
    <ScrollableArea axis="inline" label={label}>
      <Table>
        <TableHeader>
          <TableRow>
            {headers.map((header) => (
              <TableHeaderCell key={header}>{header}</TableHeaderCell>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => (
            <TableRow key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <TableCell key={cellIndex}>{cell}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </ScrollableArea>
  );
}

export default function ArticlePage() {
  return (
    <ArticleShell article={article}>
      <Text as="p" display="block">
        The <Text weight="semibold">OSI (Open Systems Interconnection) model</Text> is a reference model that splits
        network communication into seven layers. Each layer has one job, from turning bits into signals on a cable up
        to giving applications a way to talk to each other. A chat message, an email or a webpage request can all be
        described as data moving down those layers on one machine and back up on another.
      </Text>
      <Text as="p" display="block">
        Real networks run on the simpler TCP/IP model, but OSI is still the shared vocabulary engineers use. When
        someone says &quot;that&apos;s a Layer 2 problem&quot; or &quot;we need an L7 load balancer&quot;, they are
        using OSI numbering. It also shows up in courses and certifications such as CCNA, CompTIA Network+ and GATE.
        This guide pairs each idea with an explorer, a simulator or a quiz.
      </Text>

      <Divider />

      <Heading level={2} id="what-is-the-osi-model">
        What the OSI model is and why it exists
      </Heading>
      <Text as="p" display="block">
        The model was published by the <Text weight="semibold">International Organization for Standardization (ISO)</Text>{" "}
        in 1984 as ISO 7498. The goal was a common reference so that equipment and software from different vendors
        could interoperate.
      </Text>
      <Text as="p" display="block">
        Without shared layers, every vendor would need custom glue to talk to every other vendor. With layers, a Wi-Fi
        card only has to deliver frames correctly; it does not care whether those frames carry a video call or a file
        download. Each layer offers a service to the layer above and uses the service of the layer below, so one layer
        can change (copper to fibre, IPv4 to IPv6) without rewriting the others.
      </Text>

      <Grid columns={{ minWidth: 240, max: 2 }} gap={4}>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>The parcel analogy</Heading>
            <Text type="supporting" color="secondary">
              Networking works like sending a parcel:
            </Text>
            <Text type="code">Write message → Pack it → Label it → Transport it → Deliver it → Unpack it → Read it</Text>
            <Text type="supporting" color="secondary">
              Each step can be done by a different party who only needs to understand their own step.
            </Text>
          </VStack>
        </Card>
        <Card>
          <VStack gap={2}>
            <Heading level={3}>What layering buys you</Heading>
            <List listStyle="disc">
              <ListItem label={<>Standard interfaces between parts of the stack</>} />
              <ListItem label={<>Faster troubleshooting, one layer at a time</>} />
              <ListItem label={<>Interoperability between vendors</>} />
              <ListItem label={<>Freedom to replace one layer without touching the rest</>} />
            </List>
          </VStack>
        </Card>
      </Grid>

      <Divider />

      <Heading level={2} id="seven-layers">
        The seven layers
      </Heading>
      <Text as="p" display="block">
        Layers are numbered from 1 (closest to the wire) up to 7 (closest to the application). On the sender, data
        moves down from Layer 7 to Layer 1. On the receiver, it moves back up from Layer 1 to Layer 7.
      </Text>

      <Banner status="info" title="Memory mnemonics" collapsible={false}>
        <Grid columns={{ minWidth: 220, max: 2 }} gap={3}>
          <VStack gap={1}>
            <Text type="label" color="secondary">
              Top to bottom (7 to 1)
            </Text>
            <Text weight="semibold">All People Seem To Need Data Processing</Text>
          </VStack>
          <VStack gap={1}>
            <Text type="label" color="secondary">
              Bottom to top (1 to 7)
            </Text>
            <Text weight="semibold">Please Do Not Throw Sausage Pizza Away</Text>
          </VStack>
        </Grid>
      </Banner>

      <OSILayerExplorer />

      <Divider />

      <Heading level={2} id="how-data-flows">
        How data flows between two machines
      </Heading>
      <Text as="p" display="block">
        Suppose you open a browser and visit <Code>https://google.com</Code>. Your request goes down from Layer 7 to
        Layer 1, crosses the physical medium as signals, then climbs from Layer 1 to Layer 7 on Google&apos;s server.
        The three stages are called <Text weight="semibold">encapsulation, transmission and decapsulation</Text>.
      </Text>

      <Card variant="muted">
        <Grid columns={3} gap={4} align="center">
          <LayerStack title="Sender ↓" layers={SENDER_STACK} numberFor={(i) => 7 - i} edgeIndex={6} />
          <VStack gap={2} align="center">
            <Text type="label" color="secondary">
              Physical medium
            </Text>
            <Text type="code" color="secondary">
              bits · signals
            </Text>
            <Text type="supporting" color="secondary">
              cable / fibre / Wi-Fi
            </Text>
          </VStack>
          <LayerStack
            title="Receiver ↑"
            layers={[...SENDER_STACK].reverse()}
            numberFor={(i) => i + 1}
            edgeIndex={0}
          />
        </Grid>
      </Card>

      <Divider />

      <Heading level={2} id="layer-by-layer">
        Layer by layer
      </Heading>

      <LayerCard layer="L7" title="Application layer">
        <Text color="secondary" display="block">
          The layer closest to the user. It defines the protocols applications use to exchange data, such as HTTP for
          the web or SMTP for mail. The application itself (Chrome, Outlook) is not Layer 7; the protocol it speaks
          is.
        </Text>
        <ProtocolBadges items={["HTTP", "HTTPS", "FTP", "SMTP", "POP3", "IMAP", "DNS", "SSH"]} />
        <Text type="supporting" color="secondary" display="block">
          Analogy: you tell a waiter what you want to eat. The waiter is the Application layer; the kitchen is
          everything below.
        </Text>
      </LayerCard>

      <LayerCard layer="L6" title="Presentation layer: the translator">
        <Text color="secondary" display="block">
          Converts data into a form both sides understand: character encoding, serialization, compression and, in the
          OSI model, encryption. In modern stacks these jobs are usually done by libraries inside the application
          (JSON parsers, gzip, TLS), not by a separate protocol layer.
        </Text>
        <CodeBlock
          code={"Plain text → AES encryption → ciphertext\nRaw image → JPEG compression → smaller file\nObject → JSON serialization → UTF-8 bytes"}
          hasLanguageLabel={false}
          isWrapped
          width="100%"
          size="sm"
        />
        <ProtocolBadges items={["TLS (often placed here)", "JPEG", "PNG", "MP4", "UTF-8", "JSON"]} />
      </LayerCard>

      <LayerCard layer="L5" title="Session layer">
        <Text color="secondary" display="block">
          Opens, maintains and closes a dialogue between two applications, and can add checkpoints so a long
          transfer can resume. Think of a phone call: connect, talk, hang up. In TCP/IP, these jobs live inside
          applications and protocols, for example TLS session resumption or a login session tracked with cookies.
        </Text>
        <ProtocolBadges items={["NetBIOS session service", "RPC"]} />
      </LayerCard>

      <LayerCard layer="L4" title="Transport layer: end-to-end delivery">
        <Text color="secondary" display="block">
          Moves data between processes on two hosts. Sending a 5 GB file? Transport splits the byte stream into
          segments, and the receiver reassembles them in order. TCP adds reliability, flow control and congestion
          control on top; UDP sends independent datagrams and leaves reliability to the application.
        </Text>
        <Grid columns={{ minWidth: 200, max: 2 }} gap={3}>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Heading level={4}>TCP: reliable</Heading>
              <Text type="supporting" color="secondary">
                Connection-oriented, acknowledged, ordered delivery. Used for web pages, logins, email and file
                downloads.
              </Text>
            </VStack>
          </Card>
          <Card variant="muted" padding={3}>
            <VStack gap={1}>
              <Heading level={4}>UDP: lightweight</Heading>
              <Text type="supporting" color="secondary">
                Connectionless, no acknowledgements, no ordering. Used for most DNS queries, voice and video calls,
                games, and as the base for QUIC (HTTP/3).
              </Text>
            </VStack>
          </Card>
        </Grid>
        <Text type="supporting" color="secondary" display="block">
          Well-known ports:
        </Text>
        <ProtocolBadges items={["HTTP 80", "HTTPS 443", "FTP 21", "SSH 22", "DNS 53"]} />
      </LayerCard>

      <LayerCard layer="L3" title="Network layer: routing">
        <Text color="secondary" display="block">
          Moves packets between networks using logical addresses. If data must travel from India to the USA, Layer 3
          is where each router picks the next hop. It uses IP addresses such as <Code>192.168.1.20</Code> or{" "}
          <Code>2001:db8::1</Code>. Routers build their forwarding tables with routing protocols such as OSPF and
          BGP. Devices: <Text weight="semibold">routers</Text> and Layer 3 switches.
        </Text>
        <ProtocolBadges items={["IPv4", "IPv6", "ICMP", "IPsec"]} />
      </LayerCard>

      <LayerCard layer="L2" title="Data Link layer: local delivery">
        <Text color="secondary" display="block">
          Delivers frames between devices on the same local network using MAC addresses such as{" "}
          <Code>00:1A:2B:3C:4D:5E</Code>. It handles framing, error detection (the frame check sequence) and access to
          the shared medium. MAC addresses are assigned by the manufacturer, though operating systems can override
          them and phones often randomize them per Wi-Fi network. Devices: <Text weight="semibold">switches</Text>,
          bridges and wireless access points.
        </Text>
        <ProtocolBadges items={["Ethernet", "Wi-Fi (802.11)", "PPP", "ARP (links L2 and L3)"]} />
      </LayerCard>

      <LayerCard layer="L1" title="Physical layer: raw bits">
        <Text color="secondary" display="block">
          Sends raw bits (<Code>0 1 0 1 1 0</Code>) as electrical, optical or radio signals. It defines cables,
          connectors, voltages, frequencies and bit timing, but knows nothing about addresses or packets. Media include
          copper Ethernet cable, fibre and Wi-Fi radio. Devices: <Text weight="semibold">hubs, repeaters</Text>,
          cables and connectors.
        </Text>
      </LayerCard>

      <Divider />

      <Heading level={2} id="encapsulation">
        Encapsulation and decapsulation
      </Heading>
      <Text as="p" display="block">
        As data moves down the stack, each layer wraps what it received in its own header, and Layer 2 also adds a
        trailer. This is <Text weight="semibold">encapsulation</Text>. The receiver strips the headers off in reverse
        order, which is <Text weight="semibold">decapsulation</Text>. The unit of data at each layer has its own name,
        the <Text weight="semibold">PDU (protocol data unit)</Text>.
      </Text>

      <EncapsulationSimulator />

      <SimpleTable
        label="Protocol data units by layer"
        headers={["Layer", "PDU", "What gets added"]}
        rows={[
          ["Application / Presentation / Session", <Code key="d">Data</Code>, "Application headers (for example HTTP)"],
          ["Transport", <Code key="s">Segment (TCP) / Datagram (UDP)</Code>, "Ports, sequence numbers, checksum"],
          ["Network", <Code key="p">Packet</Code>, "Source and destination IP, TTL"],
          ["Data Link", <Code key="f">Frame</Code>, "Source and destination MAC, FCS trailer"],
          ["Physical", <Code key="b">Bits</Code>, "Signals on the medium"],
        ]}
      />

      <Heading level={3}>Worked example: what changes at each hop</Heading>
      <Text as="p" display="block">
        Your laptop (<Code>192.168.1.20</Code>) sends a packet to a server at <Code>203.0.113.10</Code> through two
        routers. On every hop, the router removes the incoming frame, reads the IP header, decrements the TTL, and
        wraps the packet in a new frame for the next link.
      </Text>
      <SimpleTable
        label="Addresses on each hop"
        headers={["Hop", "Source MAC → Destination MAC", "Source IP → Destination IP"]}
        rows={[
          ["Laptop → Router 1", "Laptop → Router 1", "192.168.1.20 → 203.0.113.10"],
          ["Router 1 → Router 2", "Router 1 → Router 2", "Public IP (after NAT) → 203.0.113.10"],
          ["Router 2 → Server", "Router 2 → Server", "Public IP → 203.0.113.10"],
        ]}
      />
      <Text as="p" display="block">
        The MAC addresses change on every link because Layer 2 only covers one link. The destination IP stays the
        same end to end because Layer 3 covers the whole path. The source IP changes once here only because the home
        router performs NAT.
      </Text>

      <Divider />

      <Heading level={2} id="devices-by-layer">
        Devices at each layer
      </Heading>
      <SimpleTable
        label="Network devices by layer"
        headers={["Layer", "Typical devices", "What they look at"]}
        rows={[
          ["Application (L7)", "Proxies, L7 load balancers, web application firewalls", "HTTP methods, paths, headers"],
          ["Presentation / Session (L6–L5)", "Usually software, not separate devices", "Encoding, TLS, session state"],
          ["Transport (L4)", "Stateful firewalls, L4 load balancers", "Ports and connection state"],
          ["Network (L3)", "Routers, Layer 3 switches", "IP addresses"],
          ["Data Link (L2)", "Switches, bridges, wireless access points", "MAC addresses"],
          ["Physical (L1)", "Hubs, repeaters, cables, transceivers", "Raw signals"],
        ]}
      />

      <Divider />

      <Heading level={2} id="osi-vs-tcp-ip">
        OSI vs the TCP/IP model
      </Heading>
      <Text as="p" display="block">
        OSI is a <Text weight="semibold">reference model</Text>. The Internet runs on the{" "}
        <Text weight="semibold">TCP/IP model</Text>, which groups the same functions into four layers: Application
        (OSI 5–7), Transport (4), Internet (3) and Link (1–2).
      </Text>

      <OSIvsTCPIP />

      <SimpleTable
        label="OSI compared with TCP/IP"
        headers={["OSI model", "TCP/IP model"]}
        rows={[
          ["7 layers", "4 layers"],
          ["Reference model, published by ISO in 1984", "Grew out of DARPA research in the 1970s; described in RFC 1122 (1989)"],
          ["Model came first, protocols were designed to fit it", "Protocols came first, the model describes them"],
          ["Used for teaching and as shared vocabulary", "What real networks implement"],
        ]}
      />

      <Divider />

      <Heading level={2} id="tcp-handshake">
        Before data flows: the TCP three-way handshake
      </Heading>
      <Text as="p" display="block">
        Before a browser sends an HTTP request over TCP, the two hosts open a connection with three messages:{" "}
        <Text weight="semibold">SYN, SYN-ACK, ACK</Text>. Each side picks a starting sequence number and confirms the
        other&apos;s, so lost or reordered segments can be detected later.
      </Text>

      <TcpHandshakeSimulator />

      <Divider />

      <Heading level={2} id="webpage-walkthrough">
        How a webpage request maps to the layers
      </Heading>
      <Text as="p" display="block">
        You type <Code>www.youtube.com</Code> and press Enter. Here is what each layer contributes:
      </Text>

      <VStack gap={2}>
        {[
          ["7 · Application", "The browser builds an HTTP request. Before that, DNS (also Layer 7) resolves the name to an IP address."],
          ["6 · Presentation", "TLS encrypts the request so devices on the path cannot read it."],
          ["5 · Session", "The browser keeps the connection and TLS session open and reuses them for later requests."],
          ["4 · Transport", "TCP opens a connection to port 443 with the three-way handshake and carries the data as segments."],
          ["3 · Network", "Each segment is placed in an IP packet with source and destination addresses; routers forward it hop by hop."],
          ["2 · Data Link", "Each packet is placed in a frame addressed to the next device on the local link."],
          ["1 · Physical", "Frames become electrical, optical or radio signals on the medium."],
        ].map(([layer, desc]) => (
          <Card key={layer} padding={3}>
            <HStack gap={3} align="start">
              <Badge label={layer} />
              <Text type="supporting" color="secondary">
                {desc}
              </Text>
            </HStack>
          </Card>
        ))}
      </VStack>

      <Banner
        status="info"
        title="Layers are not a timeline"
        description="The list above shows what each layer adds, not the order events happen in. In time order, the browser does the DNS lookup, then the TCP handshake, then the TLS handshake, and only then sends the HTTP request."
      />

      <Text as="p" display="block">
        The server decapsulates from Layer 1 up to Layer 7, handles the request, and sends the response back down its
        own stack.
      </Text>

      <Divider />

      <Heading level={2} id="troubleshooting-by-layer">
        Troubleshooting by layer
      </Heading>
      <Text as="p" display="block">
        The most practical use of the model is structured troubleshooting. Start at the bottom and rule out one layer
        at a time:
      </Text>
      <VStack gap={2}>
        {[
          ["L1 · Physical", "Is the cable plugged in? Is Wi-Fi on? Are the link lights lit?", "No link at all"],
          ["L2 · Data Link", "Is the interface up? Is it on the right switch port or VLAN? Does ARP resolve the gateway?", "Link up, but no local connectivity"],
          ["L3 · Network", "Do you have an IP address? Can you ping the gateway? Can you ping 8.8.8.8?", "Local network works, Internet does not"],
          ["L4 · Transport", "Is a firewall blocking the port? Is the service listening on 443?", "IP connectivity works, one service fails"],
          ["L7 · Application", "Does DNS resolve the name? Is the app returning errors?", "ping 8.8.8.8 works, google.com does not"],
        ].map(([layer, checks, symptom]) => (
          <Card key={layer} padding={3}>
            <VStack gap={1}>
              <HStack gap={2} align="center" wrap="wrap">
                <Badge label={layer} />
                <Text type="supporting" color="secondary">
                  Symptom: {symptom}
                </Text>
              </HStack>
              <Text type="supporting">{checks}</Text>
            </VStack>
          </Card>
        ))}
      </VStack>

      <Divider />

      <Heading level={2} id="common-mistakes">
        Common mistakes
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              <Text weight="semibold">Expecting every protocol to fit one layer.</Text> TLS, ARP and BGP all sit
              between layers or reuse another layer&apos;s transport. OSI is a map, not a law.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Thinking MAC addresses travel end to end.</Text> They are rewritten on every
              link. Only the IP addresses (NAT aside) survive the whole path.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Assuming a switch is always Layer 2 and a firewall always Layer 4.</Text>{" "}
              Layer 3 switches route, and modern firewalls inspect application traffic.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Saying DNS uses only UDP.</Text> DNS uses UDP for most queries but falls back to
              TCP for large responses and zone transfers.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Reading the layer list as a sequence of events.</Text> Encapsulation describes
              nesting, not timing.
            </>
          }
        />
      </List>

      <Divider />

      <Heading level={2} id="interview-questions">
        Common interview questions
      </Heading>
      <CollapsibleGroup type="multiple" hasDividers>
        {faqs.map((f) => (
          <Collapsible key={f.q} value={f.q} trigger={<Text weight="semibold">{f.q}</Text>}>
            <Text color="secondary" display="block">
              {f.a}
            </Text>
          </Collapsible>
        ))}
      </CollapsibleGroup>

      <OSIQuiz />

      <Divider />

      <Heading level={2} id="key-takeaways">
        Key takeaways
      </Heading>
      <List listStyle="disc">
        <ListItem
          label={
            <>
              The OSI model is a <Text weight="semibold">7-layer reference model</Text> (ISO, 1984) for describing
              network communication.
            </>
          }
        />
        <ListItem
          label={
            <>
              Each layer has <Text weight="semibold">one responsibility</Text> and relies only on the layer below it.
            </>
          }
        />
        <ListItem
          label={
            <>
              Data goes <Text weight="semibold">down from Layer 7 to Layer 1</Text> when sending (encapsulation) and{" "}
              <Text weight="semibold">up from Layer 1 to Layer 7</Text> when receiving (decapsulation).
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Layer 4</Text> delivers data between processes, reliably with TCP or lightly
              with UDP, and uses port numbers.
            </>
          }
        />
        <ListItem
          label={
            <>
              <Text weight="semibold">Layer 3</Text> routes packets between networks using IP addresses;{" "}
              <Text weight="semibold">Layer 2</Text> delivers frames on one link using MAC addresses.
            </>
          }
        />
        <ListItem
          label={
            <>
              PDUs change name as data descends: <Text weight="semibold">data, segment, packet, frame, bits</Text>.
            </>
          }
        />
        <ListItem
          label={
            <>
              OSI is the vocabulary; the 4-layer <Text weight="semibold">TCP/IP model</Text> is what the Internet
              runs on.
            </>
          }
        />
      </List>
      <Text as="p" display="block">
        With this map in place, topics such as routing protocols, VLANs, firewalls, DNS, VPNs and cloud networking
        each slot into a layer you already understand.
      </Text>
    </ArticleShell>
  );
}
