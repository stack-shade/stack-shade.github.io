'use client';

import React, { useState } from "react";
import { GitCompareArrows, MousePointerClick } from "lucide-react";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

const OSI_LAYERS = [
  { n: 7, name: "Application" },
  { n: 6, name: "Presentation" },
  { n: 5, name: "Session" },
  { n: 4, name: "Transport" },
  { n: 3, name: "Network" },
  { n: 2, name: "Data Link" },
  { n: 1, name: "Physical" },
];

const TCPIP_LAYERS = [
  { name: "Application", maps: [7, 6, 5], protocols: "HTTP, DNS, SMTP, FTP" },
  { name: "Transport", maps: [4], protocols: "TCP, UDP" },
  { name: "Internet", maps: [3], protocols: "IP, ICMP" },
  { name: "Network Access", maps: [2, 1], protocols: "Ethernet, Wi-Fi" },
];

export function OSIvsTCPIP() {
  // selected: either an OSI layer number or a TCP/IP layer name
  const [selectedOsi, setSelectedOsi] = useState<number | null>(7);
  const [selectedTcpip, setSelectedTcpip] = useState<string | null>(null);

  const activeTcpip = selectedTcpip
    ? selectedTcpip
    : TCPIP_LAYERS.find((t) => t.maps.includes(selectedOsi ?? -1))?.name ?? null;

  const activeOsiLayers = selectedTcpip
    ? TCPIP_LAYERS.find((t) => t.name === selectedTcpip)?.maps ?? []
    : selectedOsi !== null
      ? [selectedOsi]
      : [];

  const handleOsiClick = (n: number) => {
    setSelectedOsi(n);
    setSelectedTcpip(null);
  };

  const handleTcpipClick = (name: string) => {
    setSelectedTcpip(name);
    setSelectedOsi(null);
  };

  const description = (() => {
    if (selectedTcpip) {
      const t = TCPIP_LAYERS.find((x) => x.name === selectedTcpip)!;
      const names = t.maps.map((n) => OSI_LAYERS.find((o) => o.n === n)!.name).join(" + ");
      return `The TCP/IP ${t.name} layer absorbs the OSI ${names} layer${t.maps.length > 1 ? "s" : ""}. Common protocols: ${t.protocols}.`;
    }
    if (selectedOsi !== null) {
      const osi = OSI_LAYERS.find((o) => o.n === selectedOsi)!;
      const t = TCPIP_LAYERS.find((x) => x.maps.includes(selectedOsi))!;
      return `The OSI ${osi.name} layer (L${selectedOsi}) maps onto the TCP/IP ${t.name} layer. Protocols there: ${t.protocols}.`;
    }
    return "Click a layer to see the mapping.";
  })();

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={5}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={GitCompareArrows} size="md" />
            <Heading level={3}>OSI vs TCP/IP — Interactive Mapping</Heading>
          </HStack>
          <HStack gap={1.5} vAlign="center">
            <Icon icon={MousePointerClick} size="sm" color="secondary" />
            <Text type="supporting" color="secondary">Click any layer on either model to see where it lives in the other.</Text>
          </HStack>
        </VStack>

        <div className="grid grid-cols-[1fr_auto_1fr] gap-3 sm:gap-6 items-start">
          {/* OSI column */}
          <VStack gap={1.5}>
            <HStack hAlign="center" className="mb-2">
              <Token size="sm" label="OSI · 7 Layers · Theory" />
            </HStack>
            {OSI_LAYERS.map((l) => (
              <button
                key={l.n}
                type="button"
                onClick={() => handleOsiClick(l.n)}
                aria-pressed={activeOsiLayers.includes(l.n)}
                className={`w-full border rounded-lg px-3 py-2.5 text-left transition-all duration-300 cursor-pointer flex items-center justify-between ${
                  activeOsiLayers.includes(l.n)
                    ? "bg-foreground text-background border-foreground scale-[1.02]"
                    : "bg-background/40 border-border hover:border-foreground/40"
                }`}
              >
                <Text size="sm" weight="bold" color="inherit">{l.name}</Text>
                <Text type="code" size="2xs" color={activeOsiLayers.includes(l.n) ? "inherit" : "secondary"}>L{l.n}</Text>
              </button>
            ))}
          </VStack>

          {/* Middle arrows */}
          <div className="flex flex-col justify-around self-stretch py-8 text-muted-foreground" aria-hidden="true">
            {TCPIP_LAYERS.map((t) => (
              <div key={t.name} className="flex items-center gap-0.5">
                <span className={`h-px w-3 sm:w-6 ${activeTcpip === t.name ? "bg-foreground" : "bg-border"}`} />
                <span className={`text-[10px] ${activeTcpip === t.name ? "text-foreground" : ""}`}>⇄</span>
                <span className={`h-px w-3 sm:w-6 ${activeTcpip === t.name ? "bg-foreground" : "bg-border"}`} />
              </div>
            ))}
          </div>

          {/* TCP/IP column */}
          <VStack gap={1.5}>
            <HStack hAlign="center" className="mb-2">
              <Token size="sm" label="TCP/IP · 4 Layers · Practice" />
            </HStack>
            {TCPIP_LAYERS.map((t) => (
              <button
                key={t.name}
                type="button"
                onClick={() => handleTcpipClick(t.name)}
                aria-pressed={activeTcpip === t.name}
                style={{ minHeight: `${t.maps.length * 46}px` }}
                className={`w-full border rounded-lg px-3 py-2.5 transition-all duration-300 cursor-pointer flex flex-col items-center justify-center ${
                  activeTcpip === t.name
                    ? "bg-foreground text-background border-foreground scale-[1.02]"
                    : "bg-background/40 border-border hover:border-foreground/40"
                }`}
              >
                <Text size="sm" weight="bold" color="inherit">{t.name}</Text>
                <Text type="code" size="2xs" color={activeTcpip === t.name ? "inherit" : "secondary"}>{t.protocols}</Text>
              </button>
            ))}
          </VStack>
        </div>

        <Card padding={3} variant="muted">
          <Text type="supporting" color="secondary">{description}</Text>
        </Card>
      </VStack>
    </Card>
  );
}
