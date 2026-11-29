'use client';

import React, { useState } from "react";
import { Play, RotateCcw, Zap, Server, ChevronRight, Activity } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Item } from "@astryxdesign/core/Item";
import { List } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

type Algo = "round-robin" | "random" | "least-connections";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <HStack gap={2} hAlign="between">
      <Text size="xsm" color="secondary">{label}</Text>
      <Text type="code" size="xsm" weight="semibold">{value}</Text>
    </HStack>
  );
}

interface ServerNode {
  id: string;
  name: string;
  activeConnections: number;
  totalRequests: number;
  health: number;
  lastActive: boolean;
}

export function LoadBalancerSimulator() {
  const [algo, setAlgo] = useState<Algo>('round-robin');
  const [servers, setServers] = useState<ServerNode[]>([
    { id: "A", name: "Server Node A", activeConnections: 2, totalRequests: 0, health: 100, lastActive: false },
    { id: "B", name: "Server Node B", activeConnections: 5, totalRequests: 0, health: 98, lastActive: false },
    { id: "C", name: "Server Node C", activeConnections: 1, totalRequests: 0, health: 95, lastActive: false }
  ]);
  const [requestLog, setRequestLog] = useState<{ id: number; server: string; algo: string; time: string }[]>([]);
  const [nextIndex, setNextIndex] = useState(0);

  const resetStats = () => {
    setServers([
      { id: "A", name: "Server Node A", activeConnections: 2, totalRequests: 0, health: 100, lastActive: false },
      { id: "B", name: "Server Node B", activeConnections: 5, totalRequests: 0, health: 98, lastActive: false },
      { id: "C", name: "Server Node C", activeConnections: 1, totalRequests: 0, health: 95, lastActive: false }
    ]);
    setRequestLog([]);
    setNextIndex(0);
  };

  const handleRequest = (count = 1) => {
    let currentServers = [...servers];
    let currIndex = nextIndex;
    const newLogs: typeof requestLog = [];

    for (let k = 0; k < count; k++) {
      let targetServerId = "";

      if (algo === 'round-robin') {
        targetServerId = currentServers[currIndex].id;
        currIndex = (currIndex + 1) % currentServers.length;
      } else if (algo === 'random') {
        const randIdx = Math.floor(Math.random() * currentServers.length);
        targetServerId = currentServers[randIdx].id;
      } else if (algo === 'least-connections') {
        let minServer = currentServers[0];
        for (let i = 1; i < currentServers.length; i++) {
          if (currentServers[i].activeConnections < minServer.activeConnections) {
            minServer = currentServers[i];
          }
        }
        targetServerId = minServer.id;
      }

      currentServers = currentServers.map((srv) => {
        if (srv.id === targetServerId) {
          const newActive = count === 1 ? srv.activeConnections + 1 : srv.activeConnections;
          return {
            ...srv,
            totalRequests: srv.totalRequests + 1,
            activeConnections: newActive,
            lastActive: true
          };
        }
        return { ...srv, lastActive: false };
      });

      newLogs.unshift({
        id: Date.now() + Math.random(),
        server: `Server Node ${targetServerId}`,
        algo: algo === 'round-robin' ? 'Round Robin' : algo === 'random' ? 'Random' : 'Least Connections',
        time: new Date().toLocaleTimeString()
      });
    }

    setNextIndex(currIndex);
    setServers(currentServers);
    setRequestLog((prev) => [...newLogs, ...prev].slice(0, 5));

    if (count === 1) {
      setTimeout(() => {
        setServers((prevServers) =>
          prevServers.map((srv) => {
            if (srv.lastActive) {
              return {
                ...srv,
                activeConnections: Math.max(0, srv.activeConnections - 1),
                lastActive: false
              };
            }
            return srv;
          })
        );
      }, 800);
    }
  };

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={6}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={Activity} size="md" className="animate-pulse" />
            <Heading level={3}>Interactive Load Balancer Playground</Heading>
          </HStack>
          <Text type="supporting" color="secondary">
            Simulate how an API Gateway / Load Balancer routes traffic to target nodes using different scheduling algorithms.
          </Text>
        </VStack>

        {/* Algo selectors */}
        <SegmentedControl label="Scheduling algorithm" layout="fill" value={algo} onChange={(v) => setAlgo(v as Algo)}>
          <SegmentedControlItem value="round-robin" label="Round Robin" />
          <SegmentedControlItem value="least-connections" label="Least Connections" />
          <SegmentedControlItem value="random" label="Random Distribution" />
        </SegmentedControl>

        {/* Simulator Grid */}
        <Grid columns={{ minWidth: 240 }} gap={6}>
          {/* Client Request Control */}
          <Card padding={4} variant="muted">
            <VStack gap={4} vAlign="between" height="100%">
              <VStack gap={2}>
                <Text type="label" weight="semibold" color="secondary">Request Controller</Text>
                <Text type="supporting" color="secondary">
                  Generate simulated HTTP/HTTPS traffic. Watch how requests route based on the selected policy.
                </Text>
              </VStack>

              <VStack gap={2}>
                <Button label="Send 1 Request" variant="primary" width="100%" icon={<Icon icon={Zap} size="sm" />} onClick={() => handleRequest(1)} />
                <Button label="Flood 10 Requests" width="100%" icon={<Icon icon={Play} size="sm" />} onClick={() => handleRequest(10)} />
                <Button label="Reset Counter" variant="ghost" width="100%" icon={<Icon icon={RotateCcw} size="sm" />} onClick={resetStats} />
              </VStack>
            </VStack>
          </Card>

          {/* Backend Nodes View */}
          <VStack gap={4}>
            <Text type="label" weight="semibold" color="secondary">Backend Cluster Node Pool</Text>

            <Grid columns={{ minWidth: 180 }} gap={3}>
              {servers.map((srv) => (
                <div
                  key={srv.id}
                  className={`border rounded-xl p-4 transition-all duration-300 ${
                    srv.lastActive
                      ? "border-foreground bg-muted scale-[1.03]"
                      : "border-border bg-card"
                  }`}
                >
                  <VStack gap={2}>
                    <HStack gap={2} hAlign="between" vAlign="center">
                      <HStack gap={2} vAlign="center">
                        <Icon icon={Server} size="md" color={srv.lastActive ? "primary" : "secondary"} />
                        <Text size="sm" weight="bold">{srv.name}</Text>
                      </HStack>
                      <Token size="sm" label={`Node ${srv.id}`} />
                    </HStack>
                    <VStack gap={1}>
                      <Stat label="Connections:" value={srv.activeConnections} />
                      <Stat label="Total Requests:" value={srv.totalRequests} />
                      <Stat label="Health Check:" value={`${srv.health}%`} />
                    </VStack>
                  </VStack>
                </div>
              ))}
            </Grid>
          </VStack>
        </Grid>

        {/* Request Logs */}
        <Card padding={4} variant="muted">
          <VStack gap={3}>
            <Text type="label" weight="semibold" color="secondary">Gateway Routing Log (Recent 5)</Text>
            {requestLog.length === 0 ? (
              <EmptyState isCompact title="No active requests" description="Send a request to start the log." />
            ) : (
              <List hasDividers density="compact">
                {requestLog.map((log) => (
                  <Item
                    key={log.id}
                    layout="inline"
                    startContent={<Icon icon={ChevronRight} size="sm" />}
                    label={
                      <HStack gap={1.5} vAlign="center" wrap="wrap">
                        <Text size="xsm" color="secondary">Route request using</Text>
                        <Token size="sm" label={log.algo} />
                      </HStack>
                    }
                    endContent={
                      <HStack gap={3} vAlign="center">
                        <Text type="code" size="xsm" weight="semibold">{log.server}</Text>
                        <Text size="2xs" color="secondary">{log.time}</Text>
                      </HStack>
                    }
                  />
                ))}
              </List>
            )}
          </VStack>
        </Card>
      </VStack>
    </Card>
  );
}
