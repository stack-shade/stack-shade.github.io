'use client';

import React, { useEffect, useState } from "react";
import { Play, Pause, RotateCcw, StepForward, ArrowDownUp, Package } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

interface Step {
  layer: string;
  action: string;
  pdu: string;
  desc: string;
}

const ENCAP_STEPS: Step[] = [
  {
    layer: "Layers 7–5 · Application / Presentation / Session",
    action: "Pure Data",
    pdu: "Data",
    desc: "Your browser creates an HTTP request. At the top three layers it is simply called Data.",
  },
  {
    layer: "Layer 4 · Transport",
    action: "+ TCP Header",
    pdu: "Segment",
    desc: "TCP wraps the data with source/destination ports (e.g. 443), sequence numbers and a checksum for reliable, ordered delivery.",
  },
  {
    layer: "Layer 3 · Network",
    action: "+ IP Header",
    pdu: "Packet",
    desc: "Source and destination IP addresses are added so routers can choose the best path across the Internet.",
  },
  {
    layer: "Layer 2 · Data Link",
    action: "+ MAC Header + FCS Trailer",
    pdu: "Frame",
    desc: "The NIC wraps the packet with source/destination MAC addresses and an FCS trailer for error detection on the local link.",
  },
  {
    layer: "Layer 1 · Physical",
    action: "Converted to Signals",
    pdu: "Bits",
    desc: "The frame becomes raw bits — electrical pulses in copper, light in fiber, or radio waves in Wi-Fi.",
  },
];

const DECAP_STEPS: Step[] = [
  {
    layer: "Layer 1 · Physical",
    action: "Signals Arrive",
    pdu: "Bits",
    desc: "The receiver's NIC reads raw signals off the wire and reconstructs the stream of bits.",
  },
  {
    layer: "Layer 2 · Data Link",
    action: "− MAC Header + FCS",
    pdu: "Frame",
    desc: "The frame is checked for errors (FCS) and the destination MAC is verified. The Ethernet header and trailer are stripped.",
  },
  {
    layer: "Layer 3 · Network",
    action: "− IP Header",
    pdu: "Packet",
    desc: "The destination IP is confirmed to be this machine. The IP header is removed.",
  },
  {
    layer: "Layer 4 · Transport",
    action: "− TCP Header",
    pdu: "Segment",
    desc: "Segments are reordered by sequence number, missing ones are retransmitted, and the stream is reassembled.",
  },
  {
    layer: "Layers 7–5 · Application",
    action: "Original Data Delivered",
    pdu: "Data",
    desc: "The web server receives your exact original HTTP request — ready to be processed.",
  },
];

// visible headers per encapsulation step index
const ENCAP_HEADERS = [
  { eth: false, ip: false, tcp: false, fcs: false, bits: false },
  { eth: false, ip: false, tcp: true, fcs: false, bits: false },
  { eth: false, ip: true, tcp: true, fcs: false, bits: false },
  { eth: true, ip: true, tcp: true, fcs: true, bits: false },
  { eth: true, ip: true, tcp: true, fcs: true, bits: true },
];

// visible headers per decapsulation step index
const DECAP_HEADERS = [
  { eth: true, ip: true, tcp: true, fcs: true, bits: true },
  { eth: true, ip: true, tcp: true, fcs: true, bits: false },
  { eth: false, ip: true, tcp: true, fcs: false, bits: false },
  { eth: false, ip: false, tcp: true, fcs: false, bits: false },
  { eth: false, ip: false, tcp: false, fcs: false, bits: false },
];

export function EncapsulationSimulator() {
  const [mode, setMode] = useState<"encap" | "decap">("encap");
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);

  const steps = mode === "encap" ? ENCAP_STEPS : DECAP_STEPS;
  const headers = mode === "encap" ? ENCAP_HEADERS[step] : DECAP_HEADERS[step];
  const current = steps[step];
  const isLast = step === steps.length - 1;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= steps.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 1800);
    return () => clearInterval(id);
  }, [playing, steps.length]);

  const switchMode = (m: "encap" | "decap") => {
    setMode(m);
    setStep(0);
    setPlaying(false);
  };

  const headerBlock = (label: string, sub: string, visible: boolean) => (
    <div
      className={`transition-all duration-500 overflow-hidden ${
        visible ? "max-w-28 opacity-100" : "max-w-0 opacity-0"
      }`}
    >
      <div className="border border-foreground/50 bg-muted/30 rounded-md px-2 py-3 text-center min-w-16">
        <div className="font-mono text-[10px] font-bold text-foreground whitespace-nowrap">{label}</div>
        <div className="font-mono text-[8px] text-muted-foreground whitespace-nowrap">{sub}</div>
      </div>
    </div>
  );

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={6}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={Package} size="md" />
            <Heading level={3}>Encapsulation & Decapsulation Simulator</Heading>
          </HStack>
          <Text type="supporting" color="secondary">
            Step through how each layer adds its own header on the sender — and strips it off on the receiver.
          </Text>
        </VStack>

        {/* Mode toggle */}
        <SegmentedControl
          label="Simulation direction"
          layout="fill"
          value={mode}
          onChange={(v) => switchMode(v as "encap" | "decap")}
        >
          <SegmentedControlItem value="encap" label="Sender: Encapsulation ↓" />
          <SegmentedControlItem value="decap" label="Receiver: Decapsulation ↑" />
        </SegmentedControl>

        {/* Packet Visual */}
        <Card padding={5} variant="muted">
          <VStack gap={4}>
            <div className="flex items-center justify-center gap-1 flex-wrap min-h-[76px]">
              {headers.bits ? (
                <div className="font-mono text-xs sm:text-sm text-foreground border border-dashed border-foreground/50 rounded-md px-4 py-3 bg-muted/20 animate-pulse">
                  01001000 01101001 00100001 ··· bits on the wire
                </div>
              ) : (
                <>
                  {headerBlock("ETH", "MAC hdr", headers.eth)}
                  {headerBlock("IP", "Net hdr", headers.ip)}
                  {headerBlock("TCP", "Trans hdr", headers.tcp)}
                  <div className="border border-foreground bg-foreground text-background rounded-md px-3 py-3 text-center">
                    <div className="font-mono text-[10px] font-bold whitespace-nowrap">HTTP DATA</div>
                    <div className="font-mono text-[8px] opacity-70 whitespace-nowrap">GET /</div>
                  </div>
                  {headerBlock("FCS", "trailer", headers.fcs)}
                </>
              )}
            </div>

            {/* Progress rail */}
            <div className="flex items-center gap-1.5">
              {steps.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { setStep(i); setPlaying(false); }}
                  aria-label={`Go to step ${i + 1}`}
                  className={`h-1.5 flex-1 rounded-full transition-all duration-300 cursor-pointer ${
                    i <= step ? "bg-foreground" : "bg-border"
                  }`}
                />
              ))}
            </div>

            <Divider />

            {/* Step description */}
            <VStack gap={1.5}>
              <HStack gap={2} wrap="wrap" vAlign="center">
                <Badge label={`Step ${step + 1}/${steps.length}`} />
                <Text type="code" size="xsm" color="secondary">{current.layer}</Text>
              </HStack>
              <HStack gap={2} wrap="wrap" vAlign="center">
                <Icon icon={ArrowDownUp} size="sm" />
                <Heading level={4}>{current.action}</Heading>
                <Token size="sm" color="blue" label={`PDU: ${current.pdu}`} />
              </HStack>
              <Text type="supporting" color="secondary">{current.desc}</Text>
            </VStack>
          </VStack>
        </Card>

        {/* Controls */}
        <HStack gap={2} wrap="wrap">
          <Button
            label={playing ? "Pause" : "Auto Play"}
            icon={<Icon icon={playing ? Pause : Play} size="sm" />}
            onClick={() => { if (isLast) { setStep(0); } setPlaying(!playing); }}
          />
          <Button
            label="Next Step"
            variant="primary"
            icon={<Icon icon={StepForward} size="sm" />}
            onClick={() => setStep((s) => Math.min(s + 1, steps.length - 1))}
            isDisabled={isLast}
          />
          <Button
            label="Reset"
            variant="ghost"
            icon={<Icon icon={RotateCcw} size="sm" />}
            onClick={() => { setStep(0); setPlaying(false); }}
          />
        </HStack>
      </VStack>
    </Card>
  );
}
