import { roadmapNodeLayout, type KanjiRoadmapLevel, type OrbitPlacement, type RoadmapNodeLayout } from "@/features/web/kanji/kanji-roadmap";

const ROADMAP_BLOCK_HEIGHT = 652;
const ROADMAP_TOP_PADDING = 0;
const ROADMAP_BOTTOM_PADDING = 0;
const ROADMAP_STAGE_INSET = 22;


type RoadmapNode = KanjiRoadmapLevel["days"][number] & RoadmapNodeLayout;



export const buildConnectorPath = (
  start: { x: number; y: number },
  end: { x: number; y: number },
  index: number,
) => {
  const horizontalOffset = index % 2 === 0 ? -14 : 14;
  const controlX = (start.x + end.x) / 2 + horizontalOffset;
  const controlY = (start.y + end.y) / 2 - 4;

  return `M ${start.x} ${start.y} Q ${controlX} ${controlY} ${end.x} ${end.y}`;
};

// Hover ring: the day's kanji sit evenly on a full circle around the node, far enough
// apart (and from the scaled node) that the bubbles never overlap.
export const ORBIT_RING_RADIUS = 104;

export const getOrbitOffset = (index: number, total: number, _placement?: OrbitPlacement) => {
  const angle = ((-90 + (360 / Math.max(total, 1)) * index) * Math.PI) / 180;

  return {
    x: Math.cos(angle) * ORBIT_RING_RADIUS,
    y: Math.sin(angle) * ORBIT_RING_RADIUS,
  };
};

export const buildOrbitArcPath = (_placement?: OrbitPlacement) => {
  const cx = 140;
  const cy = 130;
  const r = ORBIT_RING_RADIUS;

  return `M ${cx - r} ${cy} A ${r} ${r} 0 1 1 ${cx + r} ${cy} A ${r} ${r} 0 1 1 ${cx - r} ${cy}`;
};


const getBlockLayoutY = (layout: RoadmapNodeLayout) =>
  (layout.y / 100) * ROADMAP_BLOCK_HEIGHT - ROADMAP_STAGE_INSET;

export const buildRoadmapNodes = (
  level: KanjiRoadmapLevel,
): { canvasHeight: number; nodes: RoadmapNode[] } => {
  const blockCount = Math.max(1, Math.ceil(level.days.length / roadmapNodeLayout.length));
  const innerCanvasHeight = Math.max(
    ROADMAP_BLOCK_HEIGHT,
    ROADMAP_TOP_PADDING + ROADMAP_BOTTOM_PADDING + blockCount * ROADMAP_BLOCK_HEIGHT,
  );

  const nodes = level.days.flatMap((day, index) => {
    const layoutIndex = roadmapNodeLayout.length - 1 - (index % roadmapNodeLayout.length);
    const blockIndex = Math.floor(index / roadmapNodeLayout.length);
    const layout = roadmapNodeLayout[layoutIndex];

    if (!layout) {
      return [];
    }

    const blockTop =
      innerCanvasHeight - ROADMAP_BOTTOM_PADDING - (blockIndex + 1) * ROADMAP_BLOCK_HEIGHT;

    return [
      {
        ...day,
        ...layout,
        y: blockTop + getBlockLayoutY(layout),
      },
    ];
  });

  const topBlockNodeCount =
    level.days.length % roadmapNodeLayout.length || roadmapNodeLayout.length;
  const topBlockNodes = nodes.slice(-topBlockNodeCount);
  const topBlockMinY = Math.min(...topBlockNodes.map((node) => node.y));
  const fullBlockTopY = getBlockLayoutY(
    roadmapNodeLayout[0] ?? roadmapNodeLayout[roadmapNodeLayout.length - 1]!,
  );
  const cropTop = Math.max(0, topBlockMinY - fullBlockTopY);

  if (cropTop === 0) {
    return { canvasHeight: innerCanvasHeight, nodes };
  }

  return {
    canvasHeight: innerCanvasHeight - cropTop,
    nodes: nodes.map((node) => ({
      ...node,
      y: node.y - cropTop,
    })),
  };
};
