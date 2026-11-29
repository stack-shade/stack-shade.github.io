'use client';

import React, { useState } from "react";
import { BrainCircuit, CheckCircle2, XCircle, RotateCcw, Trophy, ArrowRight } from "lucide-react";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

interface Question {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
  tag: string;
}

const QUESTIONS: Question[] = [
  {
    q: "Which layer uses IP addresses?",
    options: ["Data Link", "Network", "Transport", "Application"],
    answer: 1,
    explanation: "The Network layer (L3) adds logical IP addresses and routes packets across networks.",
    tag: "Addressing",
  },
  {
    q: "Which layer uses MAC addresses?",
    options: ["Physical", "Network", "Data Link", "Session"],
    answer: 2,
    explanation: "The Data Link layer (L2) delivers frames hop-to-hop using burned-in MAC addresses like 00:1A:2B:3C:4D:5E.",
    tag: "Addressing",
  },
  {
    q: "Which layer uses port numbers like 80 and 443?",
    options: ["Transport", "Network", "Application", "Data Link"],
    answer: 0,
    explanation: "The Transport layer (L4) multiplexes applications using ports — HTTP:80, HTTPS:443, SSH:22, DNS:53.",
    tag: "Addressing",
  },
  {
    q: "Which layer handles encryption and compression?",
    options: ["Application", "Session", "Transport", "Presentation"],
    answer: 3,
    explanation: "The Presentation layer (L6) is the translator — it encrypts (TLS), decrypts, compresses and formats data.",
    tag: "Functions",
  },
  {
    q: "A router operates primarily at which layer?",
    options: ["Layer 2", "Layer 3", "Layer 4", "Layer 7"],
    answer: 1,
    explanation: "Routers forward packets based on destination IP addresses — a Layer 3 (Network) job.",
    tag: "Devices",
  },
  {
    q: "A switch forwards traffic using MAC addresses. Which layer?",
    options: ["Layer 1", "Layer 2", "Layer 3", "Layer 4"],
    answer: 1,
    explanation: "Switches and bridges live at Layer 2 (Data Link), forwarding frames by MAC address.",
    tag: "Devices",
  },
  {
    q: "What is the PDU (Protocol Data Unit) at the Transport layer with TCP?",
    options: ["Packet", "Frame", "Bits", "Segment"],
    answer: 3,
    explanation: "Data → Segment (L4) → Packet (L3) → Frame (L2) → Bits (L1).",
    tag: "PDU",
  },
  {
    q: "You're live-streaming a cricket match and can tolerate a few dropped frames, but not delay. TCP or UDP?",
    options: ["TCP — reliability first", "UDP — speed first", "TCP with retries", "Neither works"],
    answer: 1,
    explanation: "UDP is connectionless with no retransmission, a good fit for live streams, gaming and DNS where latency beats perfection.",
    tag: "TCP vs UDP",
  },
  {
    q: "Troubleshooting: the Ethernet cable is unplugged and there's no signal at all. Which layer do you check FIRST?",
    options: ["Layer 7 · Application", "Layer 3 · Network", "Layer 1 · Physical", "Layer 5 · Session"],
    answer: 2,
    explanation: "Always troubleshoot bottom-up. No signal = a Physical layer problem: cables, connectors, NIC, radio.",
    tag: "Troubleshooting",
  },
  {
    q: "Troubleshooting: ping 8.8.8.8 works, but google.com doesn't resolve. Which layer/service is broken?",
    options: ["Physical — cabling", "Application — DNS", "Data Link — MAC", "Transport — TCP"],
    answer: 1,
    explanation: "IP connectivity works (L1–L3 fine), but name resolution fails. DNS is an Application layer (L7) service.",
    tag: "Troubleshooting",
  },
];

export function OSIQuiz() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const question = QUESTIONS[index];

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === question.answer) setScore((s) => s + 1);
  };

  const next = () => {
    if (index === QUESTIONS.length - 1) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setPicked(null);
    }
  };

  const restart = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setFinished(false);
  };

  const grade =
    score >= 9 ? "Excellent. You know your layers." :
    score >= 7 ? "Strong networking fundamentals." :
    score >= 5 ? "Good start — review the weak spots above." :
    "Re-read the layers and try again — it will click.";

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={5}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={BrainCircuit} size="md" />
            <Heading level={3}>OSI Practice Quiz — Instant Feedback</Heading>
          </HStack>
          <Text type="supporting" color="secondary">
            10 questions modeled on CCNA, GATE and university exam patterns, including troubleshooting scenarios.
          </Text>
        </VStack>

        {finished ? (
          <Card padding={8} variant="muted">
            <VStack gap={4} hAlign="center">
              <Icon icon={Trophy} size="lg" />
              <VStack gap={2} hAlign="center">
                <Text type="display-2" hasTabularNumbers>
                  {score}/{QUESTIONS.length}
                </Text>
                <Text type="supporting" color="secondary">{grade}</Text>
              </VStack>
              <VStack width="100%" maxWidth={320}>
                <ProgressBar label="Final score" isLabelHidden value={score} max={QUESTIONS.length} />
              </VStack>
              <Button label="Retake Quiz" icon={<Icon icon={RotateCcw} size="sm" />} onClick={restart} />
            </VStack>
          </Card>
        ) : (
          <VStack gap={5}>
            {/* Progress */}
            <HStack gap={4} vAlign="center" hAlign="between">
              <Badge label={`Question ${index + 1}/${QUESTIONS.length}`} />
              <VStack width="100%" maxWidth={192}>
                <ProgressBar label="Quiz progress" isLabelHidden value={index} max={QUESTIONS.length} />
              </VStack>
              <Badge variant="info" label={`Score ${score}`} />
            </HStack>

            {/* Question */}
            <Card padding={5} variant="muted">
              <VStack gap={4}>
                <HStack gap={3} vAlign="start" hAlign="between">
                  <Heading level={4}>{question.q}</Heading>
                  <Token size="sm" label={question.tag} />
                </HStack>

                <Grid columns={{ minWidth: 220 }} gap={2}>
                  {question.options.map((opt, i) => {
                    const isCorrect = picked !== null && i === question.answer;
                    const isWrongPick = picked === i && i !== question.answer;
                    return (
                      <Button
                        key={i}
                        label={opt}
                        width="100%"
                        variant={isCorrect ? "primary" : isWrongPick ? "destructive" : "secondary"}
                        isDisabled={picked !== null && !isCorrect && !isWrongPick}
                        aria-disabled={picked !== null}
                        endContent={
                          isCorrect ? <Icon icon={CheckCircle2} size="sm" /> : isWrongPick ? <Icon icon={XCircle} size="sm" /> : undefined
                        }
                        onClick={() => pick(i)}
                      />
                    );
                  })}
                </Grid>

                {picked !== null && (
                  <Banner
                    status={picked === question.answer ? "success" : "error"}
                    title={picked === question.answer ? "Correct." : "Not quite."}
                    description={question.explanation}
                  />
                )}
              </VStack>
            </Card>

            <Button
              label={index === QUESTIONS.length - 1 ? "See Results" : "Next Question"}
              variant="primary"
              width="100%"
              endContent={<Icon icon={ArrowRight} size="sm" />}
              isDisabled={picked === null}
              onClick={next}
            />
          </VStack>
        )}
      </VStack>
    </Card>
  );
}
