"use client";

import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useCanRedo,
  useCanUndo,
  useRedo,
  useRoom,
  useStatus,
  useUndo,
} from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import {
  Background, BackgroundVariant, ConnectionLineType, ConnectionMode, MarkerType,
  ReactFlow, ReactFlowProvider, useNodesInitialized, useReactFlow, type DefaultEdgeOptions,
} from "@xyflow/react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { catchError } from "next/error";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import { useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { createCanvasNode, readShapePayload, SHAPE_DRAG_TYPE } from "@/lib/canvas-shapes";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import { CanvasControls } from "./canvas-controls";
import { CanvasEdgeView } from "./canvas-edge";
import { CanvasNodeView } from "./canvas-node";
import { useRegisterTemplateImporter } from "./canvas-template-context";
import { ShapePanel } from "./shape-panel";
import type { CanvasTemplate } from "./starter-templates";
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
const edgeTypes = { canvasEdge: CanvasEdgeView };
const defaultEdgeOptions: DefaultEdgeOptions = {
  type: "canvasEdge",
  style: {
    stroke: "var(--text-primary)",
    strokeWidth: 1.5,
    strokeLinecap: "round",
  },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 16,
    height: 16,
  },
};

function handleDragOver(event: DragEvent<HTMLDivElement>) {
  if (!event.dataTransfer.types.includes(SHAPE_DRAG_TYPE)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "copy";
}

function CanvasFlow() {
  const reactFlow = useReactFlow<CanvasNode, CanvasEdge>();
  const room = useRoom();
  const undo = useUndo();
  const redo = useRedo();
  const canUndo = useCanUndo();
  const canRedo = useCanRedo();
  const nodesInitialized = useNodesInitialized();
  const registerTemplateImporter = useRegisterTemplateImporter();

  useKeyboardShortcuts({ reactFlow, onUndo: undo, onRedo: redo });

  const { nodes, edges, onNodesChange, onEdgesChange, onConnect, onDelete } =
    useLiveblocksFlow<CanvasNode, CanvasEdge>({
      suspense: true,
      nodes: { initial: [] },
      edges: { initial: [] },
    });

  // Fit an existing graph on entry without recentering the first drop into an empty room.
  const [fitOnOpen] = useState(nodes.length > 0);
  const pendingImportRef = useRef<{ prevNodes: CanvasNode[] } | null>(null);

  const importTemplate = useCallback(
    (template: CanvasTemplate) => {
      pendingImportRef.current = { prevNodes: nodes };
      room.batch(() => {
        if (nodes.length > 0 || edges.length > 0) {
          onDelete({ nodes, edges });
        }
        if (template.nodes.length > 0) {
          onNodesChange(
            template.nodes.map((node) => ({
              type: "add",
              item: {
                ...node,
                position: { ...node.position },
                data: { ...node.data },
              },
            })),
          );
        }
        if (template.edges.length > 0) {
          onEdgesChange(
            template.edges.map((edge) => ({
              type: "add",
              item: {
                ...edge,
                ...(edge.style ? { style: { ...edge.style } } : {}),
                ...(edge.markerEnd && typeof edge.markerEnd === "object"
                  ? { markerEnd: { ...edge.markerEnd } }
                  : {}),
                ...(edge.data ? { data: { ...edge.data } } : {}),
              },
            })),
          );
        }
      });
    },
    [room, nodes, edges, onDelete, onNodesChange, onEdgesChange],
  );

  useEffect(() => {
    if (!registerTemplateImporter) return;
    registerTemplateImporter(importTemplate);
    return () => registerTemplateImporter(null);
  }, [registerTemplateImporter, importTemplate]);

  useEffect(() => {
    if (!pendingImportRef.current) return;
    if (nodes === pendingImportRef.current.prevNodes) return;
    if (!nodesInitialized || nodes.length === 0) return;
    pendingImportRef.current = null;
    void reactFlow.fitView({ duration: 250, padding: 0.15 });
  }, [nodes, nodesInitialized, reactFlow]);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.target instanceof Element && event.target.closest(".react-flow__panel")) return;
    const payload = readShapePayload(event.dataTransfer.getData(SHAPE_DRAG_TYPE));
    if (!payload) return;

    const position = reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY });
    onNodesChange([{ type: "add", item: createCanvasNode(payload, position) }]);
  }

  return (
    <ReactFlow<CanvasNode, CanvasEdge>
      className={styles.canvas}
      colorMode="dark"
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      edgeTypes={edgeTypes}
      defaultEdgeOptions={defaultEdgeOptions}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onDelete={onDelete}
      onConnect={onConnect}
      connectionMode={ConnectionMode.Loose}
      connectionLineType={ConnectionLineType.SmoothStep}
      isValidConnection={({ source, target }) => source !== target}
      attributionPosition="bottom-left"
      fitView={fitOnOpen}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} />
      <CanvasControls
        reactFlow={reactFlow}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
      />
      <ShapePanel />
    </ReactFlow>
  );
}
