'use client';

import React, { useState } from "react";
import { Plus, Database, RefreshCw } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { HStack, VStack } from "@astryxdesign/core/Stack";
import { Table, type TableColumn } from "@astryxdesign/core/Table";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";

type KeyRow = { id: string; name: string; angle: number; target: string };

const KEY_COLUMNS: TableColumn<KeyRow>[] = [
  {
    key: "name",
    header: "Data Key",
    renderCell: (row) => (
      <HStack gap={1} vAlign="center" wrap="wrap">
        <Text size="sm" weight="semibold">{row.name}</Text>
        <Text type="code" size="2xs" color="secondary">({row.id.toUpperCase()})</Text>
      </HStack>
    ),
  },
  { key: "angle", header: "Angle", renderCell: (row) => <Text type="code" size="xsm" color="secondary">{row.angle}°</Text> },
  { key: "target", header: "Target Server", align: "end", renderCell: (row) => <Text type="code" size="xsm" weight="bold">Node {row.target}</Text> },
];

interface ServerNode {
  id: string;
  name: string;
  angle: number; // 0 to 359
}

interface DataKey {
  id: string;
  name: string;
  angle: number; // 0 to 359
}

export function ConsistentHashingSimulator() {
  const [servers, setServers] = useState<ServerNode[]>([
    { id: "A", name: "Server Node A", angle: 60 },
    { id: "B", name: "Server Node B", angle: 180 },
    { id: "C", name: "Server Node C", angle: 300 },
  ]);

  const [keys, setKeys] = useState<DataKey[]>([
    { id: "k1", name: "Session Cache #1", angle: 10 },
    { id: "k2", name: "Product DB Key #42", angle: 120 },
    { id: "k3", name: "User Auth Session", angle: 250 },
  ]);

  const [keyCount, setKeyCount] = useState(4);
  const [nodeList] = useState(["D", "E", "F"]);
  const [addedNodeCount, setAddedNodeCount] = useState(0);

  const addServer = () => {
    if (addedNodeCount >= nodeList.length) return;
    const nextLetter = nodeList[addedNodeCount];
    const newAngle = Math.floor(Math.random() * 360);
    setServers((prev) => [...prev, { id: nextLetter, name: `Server Node ${nextLetter}`, angle: newAngle }]);
    setAddedNodeCount((prev) => prev + 1);
  };

  const removeServer = (id: string) => {
    if (servers.length <= 1) return;
    setServers((prev) => prev.filter((s) => s.id !== id));
    if (["D", "E", "F"].includes(id)) {
      setAddedNodeCount((prev) => Math.max(0, prev - 1));
    }
  };

  const addKey = () => {
    const newAngle = Math.floor(Math.random() * 360);
    setKeys((prev) => [
      ...prev,
      { id: `k${keyCount}`, name: `Dynamic Key #${keyCount}`, angle: newAngle },
    ]);
    setKeyCount((prev) => prev + 1);
  };

  const resetAll = () => {
    setServers([
      { id: "A", name: "Server Node A", angle: 60 },
      { id: "B", name: "Server Node B", angle: 180 },
      { id: "C", name: "Server Node C", angle: 300 },
    ]);
    setKeys([
      { id: "k1", name: "Session Cache #1", angle: 10 },
      { id: "k2", name: "Product DB Key #42", angle: 120 },
      { id: "k3", name: "User Auth Session", angle: 250 },
    ]);
    setKeyCount(4);
    setAddedNodeCount(0);
  };

  const getAssignedServer = (keyAngle: number): ServerNode => {
    if (servers.length === 0) return { id: "", name: "None", angle: 0 };
    const sorted = [...servers].sort((a, b) => a.angle - b.angle);
    const target = sorted.find((s) => s.angle >= keyAngle);
    return target || sorted[0];
  };

  const keyRows: KeyRow[] = keys.map((key) => ({ ...key, target: getAssignedServer(key.angle).id || "None" }));

  return (
    <Card padding={5} className="w-full my-8">
      <VStack gap={6}>
        <VStack gap={1}>
          <HStack gap={2} vAlign="center">
            <Icon icon={Database} size="md" />
            <Heading level={3}>Interactive Consistent Hashing Ring</Heading>
          </HStack>
          <Text type="supporting" color="secondary">
            Add/remove servers or add keys to see how keys are routed clockwise to the nearest server node. Adding or removing a node only moves the keys on the arc next to it.
          </Text>
        </VStack>

        {/* Controls */}
        <HStack gap={3} wrap="wrap">
          <Button label="Add Data Key" variant="primary" icon={<Icon icon={Plus} size="sm" />} onClick={addKey} />
          <Button
            label="Add Server Node"
            icon={<Icon icon={Plus} size="sm" />}
            onClick={addServer}
            isDisabled={addedNodeCount >= nodeList.length}
          />
          <Button label="Reset Ring" variant="ghost" icon={<Icon icon={RefreshCw} size="sm" />} onClick={resetAll} />
        </HStack>

        {/* Visual Hash Ring and Grid */}
        <Grid columns={{ minWidth: 280 }} gap={6} align="center">
          {/* SVG ring */}
          <div className="flex justify-center border border-border rounded-xl p-4 bg-muted/40 relative aspect-square w-full max-w-[320px] mx-auto">
            <svg viewBox="0 0 300 300" className="w-full h-full text-foreground fill-none stroke-current" strokeWidth="1.5">
              <circle cx="150" cy="150" r="100" strokeDasharray="3 3" className="stroke-muted-foreground/30" />
              
              {keys.map((key) => {
                const srv = getAssignedServer(key.angle);
                if (!srv.id) return null;
                const keyRad = (key.angle * Math.PI) / 180;
                const kx = 150 + 100 * Math.sin(keyRad);
                const ky = 150 - 100 * Math.cos(keyRad);
                
                const srvRad = (srv.angle * Math.PI) / 180;
                const sx = 150 + 100 * Math.sin(srvRad);
                const sy = 150 - 100 * Math.cos(srvRad);

                return (
                  <path 
                    key={key.id} 
                    d={`M ${kx} ${ky} Q 150 150 ${sx} ${sy}`} 
                    className="stroke-muted-foreground/30" 
                    strokeWidth="1"
                    strokeDasharray="2 2"
                  />
                );
              })}

              {keys.map((key) => {
                const rad = (key.angle * Math.PI) / 180;
                const x = 150 + 100 * Math.sin(rad);
                const y = 150 - 100 * Math.cos(rad);
                return (
                  <g key={key.id}>
                    <circle cx={x} cy={y} r="5" className="fill-foreground stroke-background" strokeWidth="1.5" />
                    <text 
                      x={x + (x > 150 ? 8 : -8)} 
                      y={y + 3} 
                      fontSize="7" 
                      textAnchor={x > 150 ? "start" : "end"} 
                      className="stroke-none fill-muted-foreground font-mono font-medium"
                    >
                      {key.id.toUpperCase()}
                    </text>
                  </g>
                );
              })}

              {servers.map((srv) => {
                const rad = (srv.angle * Math.PI) / 180;
                const x = 150 + 100 * Math.sin(rad);
                const y = 150 - 100 * Math.cos(rad);
                return (
                  <g key={srv.id}>
                    <circle cx={x} cy={y} r="9" className="fill-foreground stroke-background" strokeWidth="2" />
                    <text 
                      x={x} 
                      y={y + 3} 
                      fontSize="8" 
                      textAnchor="middle" 
                      className="stroke-none fill-background font-mono font-black"
                    >
                      {srv.id}
                    </text>
                    <text 
                      x={x + (x > 150 ? 12 : -12)} 
                      y={y + 3} 
                      fontSize="8" 
                      textAnchor={x > 150 ? "start" : "end"} 
                      className="stroke-none fill-foreground font-bold font-mono"
                    >
                      Node {srv.id}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="absolute bottom-2 left-2">
              <Text type="code" size="2xs" color="secondary">traversal: clockwise ↻</Text>
            </div>
          </div>

          {/* Mapping table and details */}
          <VStack gap={4}>
            <Text type="label" weight="semibold" color="secondary">Active Ring Maps</Text>

            <Card padding={0}>
              <VStack isScrollable className="max-h-56">
                <Table<KeyRow> data={keyRows} columns={KEY_COLUMNS} idKey="id" density="compact" hasHover />
              </VStack>
            </Card>

            <VStack gap={2}>
              <Text type="label" weight="semibold" color="secondary">Server Cluster Nodes ({servers.length})</Text>
              <HStack gap={2} wrap="wrap">
                {servers.map((srv) => (
                  <Token
                    key={srv.id}
                    label={`Node ${srv.id} (${srv.angle}°)`}
                    onRemove={servers.length > 1 ? () => removeServer(srv.id) : undefined}
                  />
                ))}
              </HStack>
            </VStack>
          </VStack>
        </Grid>
      </VStack>
    </Card>
  );
}
