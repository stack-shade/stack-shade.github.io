'use client';

import React, { useState } from "react";
import { Layers, MousePointerClick, Network, Cable, Box } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

interface LayerInfo {
  number: number;
  name: string;
  pdu: string;
  tagline: string;
  description: string;
  protocols: string[];
  devices: string[];
  analogy: string;
  examples: string;
}

const LAYERS: LayerInfo[] = [
  {
    number: 7,
    name: "Application",
    pdu: "Data",
    tagline: "Network services for end-user applications",
    description:
      "The layer closest to the user. It is NOT the application itself — it provides the networking interface that applications use to communicate over a network.",
    protocols: ["HTTP", "HTTPS", "FTP", "SMTP", "POP3", "IMAP", "DNS"],
    devices: ["Proxy Server", "Application Gateway"],
    analogy: "You tell a waiter what food you want. The waiter is the interface between you and the kitchen.",
    examples: "Chrome requesting a webpage, Outlook sending email, WhatsApp delivering a message.",
  },
  {
    number: 6,
    name: "Presentation",
    pdu: "Data",
    tagline: "The translator of the OSI model",
    description:
      "Converts data into a common format so different systems can understand each other. Handles encryption, decryption, compression and decompression.",
    protocols: ["SSL/TLS", "AES", "JPEG", "PNG", "MPEG", "MP3", "ASCII"],
    devices: ["SSL Accelerator"],
    analogy: "A translator converting a letter into a language the receiver understands — and sealing it so nobody else can read it.",
    examples: "TLS encrypting your HTTPS request, JPEG compressing a photo before upload.",
  },
  {
    number: 5,
    name: "Session",
    pdu: "Data",
    tagline: "Opens, maintains and closes conversations",
    description:
      "Establishes, manages, synchronizes and terminates communication sessions between two devices — like dialing a call, talking, and hanging up.",
    protocols: ["NetBIOS", "RPC", "PPTP", "SOCKS"],
    devices: ["Session Gateway"],
    analogy: "Making a phone call: the connection is established, the conversation is maintained, then the call is terminated.",
    examples: "Keeping you logged into YouTube while you browse multiple videos.",
  },
  {
    number: 4,
    name: "Transport",
    pdu: "Segment",
    tagline: "Reliable end-to-end delivery",
    description:
      "Breaks data into segments, numbers them, and reassembles them at the destination. Uses port numbers to tell applications apart, and (with TCP) provides reliability, error recovery and flow control.",
    protocols: ["TCP", "UDP"],
    devices: ["Firewall", "L4 Load Balancer"],
    analogy: "A courier splitting a 5 GB movie into thousands of numbered parcels, then verifying every single one arrived.",
    examples: "TCP for banking and logins (reliable), UDP for live streams and gaming (fast).",
  },
  {
    number: 3,
    name: "Network",
    pdu: "Packet",
    tagline: "Routing across the Internet",
    description:
      "Adds logical addressing (IP addresses) and determines the best path for packets to travel from source to destination across multiple networks.",
    protocols: ["IPv4", "IPv6", "ICMP", "OSPF", "BGP", "RIP"],
    devices: ["Router", "L3 Switch"],
    analogy: "A GPS choosing the fastest highway route from India to the USA.",
    examples: "Your packet hopping through routers in Singapore and Germany to reach a US server.",
  },
  {
    number: 2,
    name: "Data Link",
    pdu: "Frame",
    tagline: "Hop-to-hop delivery inside the local network",
    description:
      "Packages packets into frames with physical MAC addresses, detects transmission errors, and controls access to the shared medium.",
    protocols: ["Ethernet", "PPP", "HDLC", "ARP", "VLAN (802.1Q)"],
    devices: ["Switch", "Bridge"],
    analogy: "The local post office that knows exactly which house on the street each letter goes to.",
    examples: "A switch forwarding a frame to your laptop using its MAC address (00:1A:2B:3C:4D:5E).",
  },
  {
    number: 1,
    name: "Physical",
    pdu: "Bits",
    tagline: "Raw 0s and 1s on the wire",
    description:
      "Transmits raw bits as electrical, optical or radio signals. No packets, no addresses — just voltage levels, light pulses and waves.",
    protocols: ["Ethernet PHY", "USB", "DSL", "Wi-Fi Radio (802.11)", "Bluetooth"],
    devices: ["Hub", "Repeater", "Cables", "Connectors"],
    analogy: "The actual road, asphalt and trucks that physically carry the parcels.",
    examples: "Fiber optic light pulses, Wi-Fi radio waves, electrical signals in a copper cable.",
  },
];

export function OSILayerExplorer() {
  const [selected, setSelected] = useState<number>(7);
  const layer = LAYERS.find((l) => l.number === selected)!;

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={5}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={Layers} size="md" />
            <Heading level={3}>Interactive OSI Layer Explorer</Heading>
          </HStack>
          <HStack gap={1.5} vAlign="center">
            <Icon icon={MousePointerClick} size="sm" color="secondary" />
            <Text type="supporting" color="secondary">Click any layer to reveal its protocols, devices, PDU and a real-world analogy.</Text>
          </HStack>
        </VStack>

        <Grid columns={{ minWidth: 260 }} gap={6} align="start">
          {/* Layer Stack */}
          <VStack gap={1.5}>
            {LAYERS.map((l) => (
              <button
                key={l.number}
                type="button"
                onClick={() => setSelected(l.number)}
                aria-pressed={selected === l.number}
                className={`flex items-center justify-between border rounded-lg px-3 py-2.5 text-left transition-all duration-300 cursor-pointer ${
                  selected === l.number
                    ? "bg-foreground text-background border-foreground scale-[1.02] shadow-sm"
                    : "bg-background/40 border-border hover:border-foreground/40 hover:bg-muted/30"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={`font-mono text-[10px] w-5 h-5 rounded flex items-center justify-center border ${
                      selected === l.number ? "border-background/40" : "border-border"
                    }`}
                  >
                    {l.number}
                  </span>
                  <Text size="sm" weight="bold" color="inherit">{l.name}</Text>
                </span>
                <Text type="code" size="2xs" color={selected === l.number ? "inherit" : "secondary"}>{l.pdu}</Text>
              </button>
            ))}
          </VStack>

          {/* Detail Panel */}
          <Card padding={5} variant="muted">
            <VStack gap={4}>
              <VStack gap={1}>
                <HStack gap={2} vAlign="center">
                  <Token size="sm" color="blue" label={`Layer ${layer.number}`} />
                  <Token size="sm" label={`PDU: ${layer.pdu}`} />
                </HStack>
                <Heading level={4}>{layer.name} Layer</Heading>
                <Text type="supporting" color="secondary">{layer.tagline}</Text>
              </VStack>

              <Text as="p" display="block" color="secondary">{layer.description}</Text>

              <VStack gap={1.5}>
                <HStack gap={1.5} vAlign="center">
                  <Icon icon={Network} size="sm" color="secondary" />
                  <Text type="label" weight="semibold" color="secondary">Protocols</Text>
                </HStack>
                <HStack gap={1.5} wrap="wrap">
                  {layer.protocols.map((p) => (
                    <Token key={p} size="sm" label={p} />
                  ))}
                </HStack>
              </VStack>

              <VStack gap={1.5}>
                <HStack gap={1.5} vAlign="center">
                  <Icon icon={Cable} size="sm" color="secondary" />
                  <Text type="label" weight="semibold" color="secondary">Devices</Text>
                </HStack>
                <HStack gap={1.5} wrap="wrap">
                  {layer.devices.map((d) => (
                    <Token key={d} size="sm" color="gray" label={d} />
                  ))}
                </HStack>
              </VStack>

              <Card padding={3}>
                <VStack gap={1}>
                  <Text type="label" weight="semibold" color="secondary">Real-World Analogy</Text>
                  <Text type="supporting" color="secondary">{layer.analogy}</Text>
                </VStack>
              </Card>

              <Card padding={3}>
                <VStack gap={1}>
                  <HStack gap={1.5} vAlign="center">
                    <Icon icon={Box} size="sm" color="secondary" />
                    <Text type="label" weight="semibold" color="secondary">In Practice</Text>
                  </HStack>
                  <Text type="supporting" color="secondary">{layer.examples}</Text>
                </VStack>
              </Card>
            </VStack>
          </Card>
        </Grid>
      </VStack>
    </Card>
  );
}
