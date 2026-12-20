import { MarkerType } from "@xyflow/react";
import { SHAPE_SIZES } from "@/lib/canvas-shapes";
import type { CanvasEdge, CanvasNode, NodeColor, NodeShape } from "@/types/canvas";

export interface CanvasTemplate {
  id: string;
  name: string;
  description: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

interface TemplateNodeInput {
  id: string;
  label: string;
  shape: NodeShape;
  color: NodeColor;
  x: number;
  y: number;
}

interface TemplateEdgeInput {
  id: string;
  source: string;
  target: string;
  sourceHandle: string;
  targetHandle: string;
  label?: string;
}

function createNode({ id, label, shape, color, x, y }: TemplateNodeInput): CanvasNode {
  const { width, height } = SHAPE_SIZES[shape];
  return {
    id,
    type: "canvasNode",
    position: { x, y },
    origin: [0.5, 0.5],
    width,
    height,
    data: { label, color, shape },
  };
}

function createEdge({ id, source, target, sourceHandle, targetHandle, label }: TemplateEdgeInput): CanvasEdge {
  return {
    id,
    type: "canvasEdge",
    source,
    target,
    sourceHandle,
    targetHandle,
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
    ...(label ? { data: { label } } : {}),
  };
}

export const CANVAS_TEMPLATES: CanvasTemplate[] = [
  {
    id: "microservices",
    name: "Microservices Architecture",
    description: "API gateway routing traffic across isolated domain services, caches, and databases.",
    nodes: [
      createNode({ id: "ms-client", label: "Client App", shape: "circle", color: "neutral", x: 0, y: 0 }),
      createNode({ id: "ms-gateway", label: "API Gateway", shape: "diamond", color: "blue", x: 240, y: 0 }),
      createNode({ id: "ms-auth", label: "Auth Service", shape: "pill", color: "purple", x: 510, y: -150 }),
      createNode({ id: "ms-orders", label: "Orders Service", shape: "pill", color: "teal", x: 510, y: 0 }),
      createNode({ id: "ms-billing", label: "Billing Service", shape: "pill", color: "orange", x: 510, y: 150 }),
      createNode({ id: "ms-cache", label: "Session Cache", shape: "cylinder", color: "green", x: 780, y: -150 }),
      createNode({ id: "ms-orders-db", label: "Orders DB", shape: "cylinder", color: "blue", x: 780, y: 0 }),
      createNode({ id: "ms-payments", label: "Payment Provider", shape: "hexagon", color: "pink", x: 780, y: 150 }),
    ],
    edges: [
      createEdge({ id: "ms-e1", source: "ms-client", target: "ms-gateway", sourceHandle: "right", targetHandle: "left", label: "HTTPS" }),
      createEdge({ id: "ms-e2", source: "ms-gateway", target: "ms-auth", sourceHandle: "top", targetHandle: "left", label: "JWT" }),
      createEdge({ id: "ms-e3", source: "ms-gateway", target: "ms-orders", sourceHandle: "right", targetHandle: "left", label: "REST" }),
      createEdge({ id: "ms-e4", source: "ms-gateway", target: "ms-billing", sourceHandle: "bottom", targetHandle: "left", label: "gRPC" }),
      createEdge({ id: "ms-e5", source: "ms-auth", target: "ms-cache", sourceHandle: "right", targetHandle: "left", label: "Redis" }),
      createEdge({ id: "ms-e6", source: "ms-orders", target: "ms-orders-db", sourceHandle: "right", targetHandle: "left", label: "SQL" }),
      createEdge({ id: "ms-e7", source: "ms-billing", target: "ms-payments", sourceHandle: "right", targetHandle: "upper-left", label: "Webhook" }),
    ],
  },
  {
    id: "cicd-pipeline",
    name: "CI/CD Pipeline",
    description: "Automated build, test, security verification, container registry, and deployment stages.",
    nodes: [
      createNode({ id: "ci-push", label: "Git Push", shape: "circle", color: "neutral", x: 0, y: 0 }),
      createNode({ id: "ci-build", label: "Build & Lint", shape: "rectangle", color: "blue", x: 230, y: 0 }),
      createNode({ id: "ci-test", label: "Test Suite", shape: "rectangle", color: "teal", x: 470, y: 0 }),
      createNode({ id: "ci-gate", label: "Security Gate", shape: "diamond", color: "orange", x: 720, y: 0 }),
      createNode({ id: "ci-registry", label: "Image Registry", shape: "cylinder", color: "purple", x: 720, y: 210 }),
      createNode({ id: "ci-staging", label: "Staging", shape: "pill", color: "green", x: 990, y: 0 }),
      createNode({ id: "ci-prod", label: "Production", shape: "pill", color: "teal", x: 1240, y: 0 }),
    ],
    edges: [
      createEdge({ id: "ci-e1", source: "ci-push", target: "ci-build", sourceHandle: "right", targetHandle: "left", label: "trigger" }),
      createEdge({ id: "ci-e2", source: "ci-build", target: "ci-test", sourceHandle: "right", targetHandle: "left", label: "artifact" }),
      createEdge({ id: "ci-e3", source: "ci-test", target: "ci-gate", sourceHandle: "right", targetHandle: "left", label: "pass" }),
      createEdge({ id: "ci-e4", source: "ci-gate", target: "ci-registry", sourceHandle: "bottom", targetHandle: "top", label: "push" }),
      createEdge({ id: "ci-e5", source: "ci-gate", target: "ci-staging", sourceHandle: "right", targetHandle: "left", label: "deploy" }),
      createEdge({ id: "ci-e6", source: "ci-staging", target: "ci-prod", sourceHandle: "right", targetHandle: "left", label: "promote" }),
    ],
  },
  {
    id: "event-driven",
    name: "Event-Driven System",
    description: "Producers publishing domain events through a broker to decoupled async workers.",
    nodes: [
      createNode({ id: "ev-web", label: "Web Client", shape: "circle", color: "neutral", x: 0, y: -90 }),
      createNode({ id: "ev-api", label: "Checkout API", shape: "pill", color: "blue", x: 0, y: 90 }),
      createNode({ id: "ev-broker", label: "Event Broker", shape: "hexagon", color: "purple", x: 270, y: 0 }),
      createNode({ id: "ev-inventory", label: "Inventory Worker", shape: "rectangle", color: "teal", x: 540, y: -150 }),
      createNode({ id: "ev-notify", label: "Notification Worker", shape: "rectangle", color: "orange", x: 540, y: 0 }),
      createNode({ id: "ev-analytics", label: "Analytics Stream", shape: "rectangle", color: "green", x: 540, y: 150 }),
      createNode({ id: "ev-warehouse", label: "Warehouse DB", shape: "cylinder", color: "blue", x: 800, y: 150 }),
    ],
    edges: [
      createEdge({ id: "ev-e1", source: "ev-web", target: "ev-broker", sourceHandle: "right", targetHandle: "upper-left", label: "click" }),
      createEdge({ id: "ev-e2", source: "ev-api", target: "ev-broker", sourceHandle: "right", targetHandle: "lower-left", label: "OrderPlaced" }),
      createEdge({ id: "ev-e3", source: "ev-broker", target: "ev-inventory", sourceHandle: "upper-right", targetHandle: "left", label: "reserve" }),
      createEdge({ id: "ev-e4", source: "ev-broker", target: "ev-notify", sourceHandle: "lower-right", targetHandle: "left", label: "email" }),
      createEdge({ id: "ev-e5", source: "ev-broker", target: "ev-analytics", sourceHandle: "bottom", targetHandle: "left", label: "stream" }),
      createEdge({ id: "ev-e6", source: "ev-analytics", target: "ev-warehouse", sourceHandle: "right", targetHandle: "left", label: "ingest" }),
    ],
  },
  {
    id: "serverless-web",
    name: "Serverless Web App",
    description: "Edge CDN fronting SSR routes, serverless functions, managed database, and object storage.",
    nodes: [
      createNode({ id: "sv-browser", label: "Browser", shape: "circle", color: "neutral", x: 0, y: 0 }),
      createNode({ id: "sv-cdn", label: "Edge CDN", shape: "hexagon", color: "teal", x: 240, y: 0 }),
      createNode({ id: "sv-ssr", label: "App SSR", shape: "rectangle", color: "blue", x: 500, y: -100 }),
      createNode({ id: "sv-api", label: "API Functions", shape: "pill", color: "purple", x: 500, y: 100 }),
      createNode({ id: "sv-auth", label: "Auth Gate", shape: "diamond", color: "orange", x: 760, y: -100 }),
      createNode({ id: "sv-db", label: "Postgres DB", shape: "cylinder", color: "green", x: 760, y: 110 }),
      createNode({ id: "sv-blob", label: "Object Storage", shape: "cylinder", color: "pink", x: 1000, y: 110 }),
    ],
    edges: [
      createEdge({ id: "sv-e1", source: "sv-browser", target: "sv-cdn", sourceHandle: "right", targetHandle: "upper-left", label: "HTTPS" }),
      createEdge({ id: "sv-e2", source: "sv-cdn", target: "sv-ssr", sourceHandle: "upper-right", targetHandle: "left", label: "page" }),
      createEdge({ id: "sv-e3", source: "sv-cdn", target: "sv-api", sourceHandle: "lower-right", targetHandle: "left", label: "API" }),
      createEdge({ id: "sv-e4", source: "sv-ssr", target: "sv-auth", sourceHandle: "right", targetHandle: "left", label: "session" }),
      createEdge({ id: "sv-e5", source: "sv-api", target: "sv-db", sourceHandle: "right", targetHandle: "left", label: "SQL" }),
      createEdge({ id: "sv-e6", source: "sv-db", target: "sv-blob", sourceHandle: "right", targetHandle: "left", label: "assets" }),
    ],
  },
];
