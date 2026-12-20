"use client";

import { ClientSideSuspense, LiveblocksProvider, RoomProvider, useStatus } from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import {
  Background, BackgroundVariant, ConnectionMode, MiniMap, ReactFlow, ReactFlowProvider, useReactFlow,
} from "@xyflow/react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { catchError } from "next/error";
import { useState, type DragEvent } from "react";
import { createCanvasNode, readShapePayload, SHAPE_DRAG_TYPE } from "@/lib/canvas-shapes";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import { CanvasNodeView } from "./canvas-node";
import { ShapePanel } from "./shape-panel";
import "@xyflow/react/dist/style.css";
import styles from "./editor.module.css";

interface WorkspaceCanvasProps {
  roomId: string;
}

export function WorkspaceCanvas({ roomId }: WorkspaceCanvasProps) {
  return (
    <section aria-label="Project canvas" className="h-full bg-base">
      <CanvasBoundary key={roomId}>
        <LiveblocksProvider authEndpoint="/api/liveblocks-auth">
          <RoomProvider id={roomId} initialPresence={{ cursor: null, isThinking: false }}>
            <RoomCanvas />
          </RoomProvider>
        </LiveblocksProvider>
      </CanvasBoundary>
    </section>
  );
}

function CanvasError() {
  return (
    <div
      role="alert"
      className="grid h-full place-content-center justify-items-center gap-2 px-6 text-center text-sm"
    >
      <WifiOff className="size-5 text-copy-muted" aria-hidden />
      <p>Couldn’t connect to the canvas.</p>
      <p className="text-copy-muted">Check your connection and reload the page.</p>
    </div>
  );
}

const CanvasBoundary = catchError(CanvasError);

function RoomCanvas() {
  const status = useStatus();
  if (status === "disconnected") return <CanvasError />;

  return (
    <ClientSideSuspense
      fallback={
        <p role="status" className="flex h-full items-center justify-center gap-2 text-sm text-copy-muted">
          <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden />
          Loading canvas…
        </p>
      }
    >
      <ReactFlowProvider>
        <CanvasFlow />
      </ReactFlowProvider>
    </ClientSideSuspense>
  );
}

const nodeTypes = { canvasNode: CanvasNodeView };

function handleDragOver(event: DragEvent<HTMLDivElement>) {
  if (!event.dataTransfer.types.includes(SHAPE_DRAG_TYPE)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
}

function CanvasFlow() {
  const { screenToFlowPosition } = useReactFlow<CanvasNode, CanvasEdge>();
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      suspense: true,
      nodes: { initial: [] },
      edges: { initial: [] },
    });

  // Fit an existing graph on entry without recentering the first drop into an empty room.
  const [fitOnOpen] = useState(nodes.length > 0);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.target instanceof Element && event.target.closest(".react-flow__panel")) return;
    const payload = readShapePayload(event.dataTransfer.getData(SHAPE_DRAG_TYPE));
    if (!payload) return;

    const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
    onNodesChange([{ type: "add", item: createCanvasNode(payload, position) }]);
  }

  return (
    <ReactFlow<CanvasNode, CanvasEdge>
      className={styles.canvas}
      colorMode="dark"
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onDelete={onDelete}
      connectionMode={ConnectionMode.Loose}
      attributionPosition="bottom-left"
      fitView={fitOnOpen}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} />
      <MiniMap position="top-right" />
      <ShapePanel />
    </ReactFlow>
  );
}
