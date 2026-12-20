import { LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SHAPE_SIZES } from "@/lib/canvas-shapes";
import { getNodeColorPair, type CanvasNode, type NodeShape } from "@/types/canvas";
import { CANVAS_TEMPLATES, type CanvasTemplate } from "./starter-templates";

interface StarterTemplatesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImport: (template: CanvasTemplate) => void;
}

const PREVIEW_WIDTH = 280;
const PREVIEW_HEIGHT = 150;
const PREVIEW_PADDING = 18;

interface PreviewNode {
  id: string;
  cx: number;
  cy: number;
  w: number;
  h: number;
  shape: NodeShape;
  fill: string;
  stroke: string;
}

function buildPreviewGeometry(nodes: CanvasNode[]) {
  if (nodes.length === 0) {
    return { items: new Map<string, PreviewNode>(), ordered: [] as PreviewNode[] };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  const raw = nodes.map((node) => {
    const shape = node.data.shape ?? "rectangle";
    const fallbackSize = SHAPE_SIZES[shape];
    const width = node.width ?? fallbackSize.width;
    const height = node.height ?? fallbackSize.height;
    const halfW = width / 2;
    const halfH = height / 2;
    minX = Math.min(minX, node.position.x - halfW);
    maxX = Math.max(maxX, node.position.x + halfW);
    minY = Math.min(minY, node.position.y - halfH);
    maxY = Math.max(maxY, node.position.y + halfH);
    return { node, shape, width, height };
  });

  const boundsW = Math.max(maxX - minX, 1);
  const boundsH = Math.max(maxY - minY, 1);
  const innerW = PREVIEW_WIDTH - PREVIEW_PADDING * 2;
  const innerH = PREVIEW_HEIGHT - PREVIEW_PADDING * 2;
  const scale = Math.min(innerW / boundsW, innerH / boundsH);
  const offsetX = (PREVIEW_WIDTH - boundsW * scale) / 2 - minX * scale;
  const offsetY = (PREVIEW_HEIGHT - boundsH * scale) / 2 - minY * scale;

  const items = new Map<string, PreviewNode>();
  const ordered: PreviewNode[] = [];

  for (const { node, shape, width, height } of raw) {
    const pair = getNodeColorPair(node.data.color);
    const item: PreviewNode = {
      id: node.id,
      cx: node.position.x * scale + offsetX,
      cy: node.position.y * scale + offsetY,
      w: Math.max(width * scale, 10),
      h: Math.max(height * scale, 8),
      shape,
      fill: pair.background,
      stroke: pair.text,
    };
    items.set(node.id, item);
    ordered.push(item);
  }

  return { items, ordered };
}

function PreviewShape({ node }: { node: PreviewNode }) {
  const { cx, cy, w, h, shape, fill, stroke } = node;
  const x = cx - w / 2;
  const y = cy - h / 2;

  switch (shape) {
    case "circle":
      return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} fill={fill} stroke={stroke} strokeWidth={1.25} />;
    case "pill":
      return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} stroke={stroke} strokeWidth={1.25} />;
    case "diamond": {
      const points = `${cx},${y} ${x + w},${cy} ${cx},${y + h} ${x},${cy}`;
      return <polygon points={points} fill={fill} stroke={stroke} strokeWidth={1.25} strokeLinejoin="round" />;
    }
    case "hexagon": {
      const x1 = x + w * 0.2;
      const x2 = x + w * 0.8;
      const points = `${x1},${y} ${x2},${y} ${x + w},${cy} ${x2},${y + h} ${x1},${y + h} ${x},${cy}`;
      return <polygon points={points} fill={fill} stroke={stroke} strokeWidth={1.25} strokeLinejoin="round" />;
    }
    case "cylinder": {
      const ry = Math.max(h * 0.12, 1.5);
      const bodyTop = y + ry;
      const bodyBottom = y + h - ry;
      const path = `M${x} ${bodyTop}V${bodyBottom}A${w / 2} ${ry} 0 0 0 ${x + w} ${bodyBottom}V${bodyTop}`;
      return (
        <g fill={fill} stroke={stroke} strokeWidth={1.25} strokeLinejoin="round">
          <path d={path} />
          <ellipse cx={cx} cy={bodyTop} rx={w / 2} ry={ry} />
        </g>
      );
    }
    default:
      return <rect x={x} y={y} width={w} height={h} rx={3} fill={fill} stroke={stroke} strokeWidth={1.25} />;
  }
}

function TemplatePreview({ template }: { template: CanvasTemplate }) {
  const { items, ordered } = buildPreviewGeometry(template.nodes);

  return (
    <div className="overflow-hidden rounded-xl border border-surface-border bg-base">
      <svg
        aria-hidden
        viewBox={`0 0 ${PREVIEW_WIDTH} ${PREVIEW_HEIGHT}`}
        className="block h-36 w-full"
      >
        {template.edges.map((edge) => {
          const source = items.get(edge.source);
          const target = items.get(edge.target);
          if (!source || !target) return null;
          return (
            <line
              key={edge.id}
              x1={source.cx}
              y1={source.cy}
              x2={target.cx}
              y2={target.cy}
              stroke="var(--text-muted)"
              strokeOpacity={0.6}
              strokeWidth={1.25}
              strokeLinecap="round"
            />
          );
        })}
        {ordered.map((node) => (
          <PreviewShape key={node.id} node={node} />
        ))}
      </svg>
    </div>
  );
}

export function StarterTemplatesModal({
  open,
  onOpenChange,
  onImport,
}: StarterTemplatesModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col border-surface-border bg-elevated text-copy-primary sm:max-w-3xl">
        <DialogHeader className="pr-6">
          <DialogTitle className="flex items-center gap-2">
            <LayoutTemplate className="size-5 text-brand" aria-hidden />
            Starter templates
          </DialogTitle>
          <DialogDescription className="text-copy-secondary">
            Choose a starter architecture to replace the current canvas.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="-mx-1 min-h-0 flex-1 pr-2">
          <div className="grid gap-4 p-1 sm:grid-cols-2">
            {CANVAS_TEMPLATES.map((template) => (
              <article
                key={template.id}
                className="flex flex-col gap-3 rounded-2xl border border-surface-border bg-surface p-4"
              >
                <TemplatePreview template={template} />
                <div className="flex-1 space-y-1">
                  <h3 className="text-sm font-semibold text-copy-primary">{template.name}</h3>
                  <p className="text-xs leading-relaxed text-copy-secondary">{template.description}</p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  aria-label={`Import ${template.name}`}
                  onClick={() => {
                    onImport(template);
                    onOpenChange(false);
                  }}
                >
                  Import template
                </Button>
              </article>
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
