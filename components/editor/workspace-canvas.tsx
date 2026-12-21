"use client";

import {
  ClientSideSuspense,
  LiveblocksProvider,
  RoomProvider,
  useCanRedo,
  useCanUndo,
  useIsInsideRoom,
  useRedo,
  useRoom,
  useStatus,
  useUndo,
  useUpdateMyPresence,
} from "@liveblocks/react";
import { useLiveblocksFlow } from "@liveblocks/react-flow";
import { LiveMap, LiveObject } from "@liveblocks/client";
import {
  Background, BackgroundVariant, ConnectionLineType, ConnectionMode, MarkerType,
  ReactFlow, ReactFlowProvider, useEdges, useNodes, useNodesInitialized, useReactFlow, type DefaultEdgeOptions,
} from "@xyflow/react";
import { LoaderCircle, WifiOff } from "lucide-react";
import { catchError } from "next/error";
import { useCallback, useEffect, useRef, type DragEvent } from "react";
import { isEditableTarget, useKeyboardShortcuts } from "@/hooks/useKeyboardShortcuts";
import { useCanvasAutosave } from "@/hooks/use-canvas-autosave";
import type { CanvasSnapshot } from "@/lib/canvas-snapshot";
import { createCanvasNode, readShapePayload, SHAPE_DRAG_TYPE } from "@/lib/canvas-shapes";
import type { CanvasEdge, CanvasNode } from "@/types/canvas";
import { CanvasControls } from "./canvas-controls";
import { CanvasEdgeView } from "./canvas-edge";
import { CanvasNodeView } from "./canvas-node";
import { CanvasPresence } from "./canvas-presence";
import { useRegisterTemplateImporter } from "./canvas-template-context";
import { ShapePanel } from "./shape-panel";
import "@xyflow/react/dist/style.css";
import styles from "./editor.module.css";

interface WorkspaceCanvasProps {
  roomId: string;
}

export function WorkspaceCanvas({ roomId }: WorkspaceCanvasProps) {
  const insideRoom = useIsInsideRoom();

  return (
    <section aria-label="Project canvas" className="h-full bg-base">
      <CanvasBoundary key={roomId}>
        {insideRoom ? (
          <RoomCanvas />
        ) : (
          <LiveblocksProvider authEndpoint="/api/liveblocks-auth">
            <RoomProvider id={roomId} initialPresence={{ cursor: null, thinking: false }}>
              <RoomCanvas />
            </RoomProvider>
          </LiveblocksProvider>
        )}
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
const flowStorageKey = "flow";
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

function CanvasDeletion({ onDelete }: { onDelete: (selection: CanvasSnapshot) => void }) {
  const nodes = useNodes<CanvasNode>();
  const edges = useEdges<CanvasEdge>();

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Delete" && event.key !== "Backspace") return;
      if (event.defaultPrevented || event.isComposing || isEditableTarget(event.target)) return;

      const selected = nodes.filter((node) => node.selected);
      const ids = new Set(selected.map((node) => node.id));
      const removedEdges = edges.filter((edge) =>
        edge.selected || ids.has(edge.source) || ids.has(edge.target),
      );
      if (!selected.length && !removedEdges.length) return;
      event.preventDefault();
      onDelete({ nodes: selected, edges: removedEdges });
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nodes, edges, onDelete]);

  return null;
}

function CanvasFlow() {
  const reactFlow = useReactFlow<CanvasNode, CanvasEdge>();
  const room = useRoom();
  const updatePresence = useUpdateMyPresence();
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
      storageKey: flowStorageKey,
      nodes: { initial: [] },
      edges: { initial: [] },
    });

  // Fit an existing graph on entry without recentering the first drop into an empty room.
  const fitOnOpen = useRef(nodes.length > 0);
  const pendingImportRef = useRef<{ prevNodes: CanvasNode[] } | null>(null);

  const importTemplate = useCallback(
    (template: CanvasSnapshot) => {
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

  const restoreSnapshot = useCallback((snapshot: CanvasSnapshot) => {
    // A remote mutation may already be in Storage before React renders it.
    const flow = room.getStorageSnapshot()?.get(flowStorageKey);
    if (!(flow instanceof LiveObject)) throw new Error("Canvas storage unavailable");
    const liveNodes = flow.get("nodes");
    const liveEdges = flow.get("edges");
    if (!(liveNodes instanceof LiveMap) || !(liveEdges instanceof LiveMap)) {
      throw new Error("Canvas storage unavailable");
    }
    if (!liveNodes.size && !liveEdges.size) importTemplate(snapshot);
  }, [room, importTemplate]);

  useCanvasAutosave(room.id, { nodes, edges }, restoreSnapshot);

  useEffect(() => {
    if (!registerTemplateImporter) return;
    registerTemplateImporter(importTemplate);
    return () => registerTemplateImporter(null);
  }, [registerTemplateImporter, importTemplate]);

  useEffect(() => {
    const pending = pendingImportRef.current;
    if (!pending && !fitOnOpen.current) return;
    if (nodes === pending?.prevNodes) return;
    if (nodes.length && !nodesInitialized) return;
    fitOnOpen.current = false;
    pendingImportRef.current = null;
    if (nodes.length) void reactFlow.fitView(pending ? { duration: 250, padding: 0.15 } : {});
  }, [nodes, nodesInitialized, reactFlow]);

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.target instanceof Element && event.target.closest(".react-flow__panel")) return;
    const payload = readShapePayload(event.dataTransfer.getData(SHAPE_DRAG_TYPE));
    if (!payload) return;

    fitOnOpen.current = false;
    pendingImportRef.current = null;
    // Client coordinates track the pointer regardless of where the toolbar icon was grabbed.
    // React Flow removes the canvas offset, pan and zoom. New nodes use a centered origin.
    const center = reactFlow.screenToFlowPosition(
      { x: event.clientX, y: event.clientY },
      { snapToGrid: false },
    );
    onNodesChange([{ type: "add", item: createCanvasNode(payload, center) }]);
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
      onMouseMove={({ clientX, clientY }) => {
        updatePresence({ cursor: reactFlow.screenToFlowPosition({ x: clientX, y: clientY }) });
      }}
      onMouseLeave={() => updatePresence({ cursor: null })}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      deleteKeyCode={null}
      onConnect={onConnect}
      connectionMode={ConnectionMode.Loose}
      connectionLineType={ConnectionLineType.SmoothStep}
      isValidConnection={({ source, target }) => source !== target}
      attributionPosition="bottom-left"
    >
      <CanvasDeletion onDelete={onDelete} />
      <Background variant={BackgroundVariant.Dots} gap={22} size={1.5} />
      <CanvasPresence />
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
