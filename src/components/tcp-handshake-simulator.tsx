'use client';

import React, { useEffect, useState } from "react";
import { Play, RotateCcw, StepForward, Monitor, Server, ArrowRight, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

interface HandshakeStep {
  label: string;
  flag: string;
  detail: string;
  direction: "none" | "c2s" | "s2c" | "both";
  desc: string;
}

const STEPS: HandshakeStep[] = [
  {
    label: "Idle",
    flag: "—",
    detail: "No connection",
    direction: "none",
    desc: "You typed https://google.com. Before any HTTP data can flow, TCP (Layer 4) must establish a reliable connection with the server on port 443.",
  },
  {
    label: "Step 1",
    flag: "SYN →",
    detail: "seq = 100",
    direction: "c2s",
    desc: "Client sends a SYN (synchronize) packet with its initial sequence number 100. Meaning: \"I want to connect, and I'll start numbering my bytes from 100.\"",
  },
  {
    label: "Step 2",
    flag: "← SYN + ACK",
    detail: "seq = 300, ack = 101",
    direction: "s2c",
    desc: "Server replies with its own SYN (seq = 300) plus an ACK acknowledging the client's SYN (ack = 101 = \"I expect byte 101 next\").",
  },
  {
    label: "Step 3",
    flag: "ACK →",
    detail: "ack = 301",
    direction: "c2s",
    desc: "Client acknowledges the server's SYN (ack = 301). Both sides have now agreed on sequence numbers — the three-way handshake is complete.",
  },
  {
    label: "Established",
    flag: "⇄ DATA",
    detail: "TLS + HTTP flow",
    direction: "both",
    desc: "The connection is open. The TLS handshake (Layer 6 encryption) and your HTTP request (Layer 7) now ride reliably inside TCP segments.",
  },
];

export function TcpHandshakeSimulator() {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= STEPS.length - 1) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 2200);
    return () => clearInterval(id);
  }, [playing]);

  const established = step === STEPS.length - 1;

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={6}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={ArrowRight} size="md" />
            <Heading level={3}>Animated TCP Three-Way Handshake</Heading>
          </HStack>
          <Text type="supporting" color="secondary">
            Watch the SYN → SYN-ACK → ACK exchange that opens every reliable TCP connection before a single byte of HTTP data flows.
          </Text>
        </VStack>

        {/* Sequence visual */}
        <Card padding={5} variant="muted">
          <VStack gap={4}>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
              {/* Client */}
              <div
                className={`border rounded-xl p-4 text-center transition-all duration-500 ${
                  current.direction === "c2s" || established
                    ? "border-foreground bg-card scale-[1.02]"
                    : "border-border bg-background/20"
                }`}
              >
                <VStack gap={1} hAlign="center">
                  <Icon icon={Monitor} size="lg" />
                  <Text size="sm" weight="bold">Client</Text>
                  <Text type="code" size="2xs" color="secondary">192.168.1.20:51514</Text>
                  {established && <Badge variant="success" label="ESTABLISHED" />}
                </VStack>
              </div>

              {/* Arrow lane */}
              <div className="w-28 sm:w-44 flex flex-col items-center gap-2">
                {current.direction === "c2s" && (
                  <div key={step} className="flex items-center gap-1 text-foreground">
                    <span className="h-0.5 w-10 sm:w-20 bg-foreground animate-pulse" />
                    <Icon icon={ArrowRight} size="sm" />
                  </div>
                )}
                {current.direction === "s2c" && (
                  <div key={step} className="flex items-center gap-1 text-foreground">
                    <Icon icon={ArrowLeft} size="sm" />
                    <span className="h-0.5 w-10 sm:w-20 bg-foreground animate-pulse" />
                  </div>
                )}
                {current.direction === "both" && (
                  <div key={step} className="flex flex-col gap-1.5 text-foreground">
                    <div className="flex items-center gap-1">
                      <span className="h-0.5 w-10 sm:w-20 bg-foreground animate-pulse" />
                      <Icon icon={ArrowRight} size="sm" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Icon icon={ArrowLeft} size="sm" />
                      <span className="h-0.5 w-10 sm:w-20 bg-foreground animate-pulse" />
                    </div>
                  </div>
                )}
                {current.direction === "none" && (
                  <span className="h-0.5 w-16 sm:w-28 border-t border-dashed border-border" />
                )}
                <Token size="sm" color={current.direction === "none" ? "default" : "blue"} label={current.flag} />
                <Text type="code" size="2xs" color="secondary" textWrap="nowrap">
                  {current.detail}
                </Text>
              </div>

              {/* Server */}
              <div
                className={`border rounded-xl p-4 text-center transition-all duration-500 ${
                  current.direction === "s2c" || established
                    ? "border-foreground bg-card scale-[1.02]"
                    : "border-border bg-background/20"
                }`}
              >
                <VStack gap={1} hAlign="center">
                  <Icon icon={Server} size="lg" />
                  <Text size="sm" weight="bold">Server</Text>
                  <Text type="code" size="2xs" color="secondary">142.250.x.x:443</Text>
                  {established && <Badge variant="success" label="ESTABLISHED" />}
                </VStack>
              </div>
            </div>

            {/* Progress rail */}
            <div className="flex items-center gap-1.5">
              {STEPS.map((_, i) => (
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

            {/* Step narration */}
            <HStack gap={2} vAlign="start">
              {established && <Icon icon={CheckCircle2} size="sm" color="success" />}
              <VStack gap={1}>
                <Heading level={4}>{current.label}</Heading>
                <Text type="supporting" color="secondary">{current.desc}</Text>
              </VStack>
            </HStack>
          </VStack>
        </Card>

        {/* Controls */}
        <HStack gap={2} wrap="wrap">
          <Button
            label={playing ? "Playing…" : isLast ? "Replay" : "Play Handshake"}
            icon={<Icon icon={Play} size="sm" />}
            onClick={() => { if (isLast) setStep(0); setPlaying(!playing); }}
          />
          <Button
            label="Next Step"
            variant="primary"
            icon={<Icon icon={StepForward} size="sm" />}
            onClick={() => setStep((s) => Math.min(s + 1, STEPS.length - 1))}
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
