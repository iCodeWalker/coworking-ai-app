"use client";

import { ClientSideSuspense, LiveblocksProvider, RoomProvider, useStatus } from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import { Background, BackgroundVariant, ConnectionMode, MiniMap, ReactFlow } from "@xyflow/react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { catchError } from "next/error";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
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
      <CanvasFlow />
    </ClientSideSuspense>
  );
}

function CanvasFlow() {
  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      suspense: true,
      nodes: { initial: [] },
      edges: { initial: [] },
    });

  return (
    <ReactFlow<CanvasNode, CanvasEdge>
      className={styles.canvas}
      colorMode="dark"
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onDelete={onDelete}
      connectionMode={ConnectionMode.Loose}
      attributionPosition="bottom-left"
      fitView
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} />
      <MiniMap position="top-right" />
    </ReactFlow>
  );
}
