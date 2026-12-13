/** Shared position & wiring primitives for visual DAG node canvases. */
export interface DagNodePosition {
  id: string;
  x: number;
  y: number;
}

export interface DagEdgeRef {
  id: string;
  fromNodeId: string;
  toNodeId: string;
}

export interface DagTopoResult {
  order: string[];
  hasCycle: boolean;
  cycleNodes: string[];
}

export interface DagWireGeometry {
  path: string;
  midX: number;
  midY: number;
}

/** Runs Kahn's topological sort and detects nodes belonging to dependency cycles. */
export function topologicalSortDag(
  nodes: readonly Pick<DagNodePosition, 'id'>[],
  edges: readonly DagEdgeRef[]
): DagTopoResult {
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();
  const nodeIds = new Set(nodes.map(n => n.id));

  for (const n of nodes) {
    inDegree.set(n.id, 0);
    adj.set(n.id, []);
  }

  for (const e of edges) {
    if (!nodeIds.has(e.fromNodeId) || !nodeIds.has(e.toNodeId)) continue;
    adj.get(e.fromNodeId)!.push(e.toNodeId);
    inDegree.set(e.toNodeId, (inDegree.get(e.toNodeId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const order: string[] = [];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    order.push(cur);
    for (const nxt of adj.get(cur) ?? []) {
      const d = (inDegree.get(nxt) ?? 0) - 1;
      inDegree.set(nxt, d);
      if (d === 0) queue.push(nxt);
    }
  }

  const cycleNodes = nodes.filter(n => !order.includes(n.id)).map(n => n.id);
  return { order, hasCycle: cycleNodes.length > 0, cycleNodes };
}

/** Returns true if adding `fromId -> toId` introduces a cycle into the DAG. */
export function wouldDagEdgeCreateCycle(
  nodes: readonly Pick<DagNodePosition, 'id'>[],
  edges: readonly DagEdgeRef[],
  fromId: string,
  toId: string,
  replaceExistingIncoming = false
): boolean {
  if (fromId === toId) return true;
  const baseEdges = replaceExistingIncoming ? edges.filter(e => e.toNodeId !== toId) : edges;
  return topologicalSortDag(nodes, [...baseEdges, { id: '__test__', fromNodeId: fromId, toNodeId: toId }]).hasCycle;
}

/** Builds a smooth cubic Bezier curve string and midpoint from `(x1, y1)` to `(x2, y2)`. */
export function buildDagWireGeometry(x1: number, y1: number, x2: number, y2: number): DagWireGeometry {
  const dx = Math.max(48, Math.abs(x2 - x1) * 0.45);
  return {
    path: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
    midX: (x1 + x2) / 2,
    midY: (y1 + y2) / 2,
  };
}

/** Computes stage bounding box width & height covering all placed nodes. */
export function computeDagStageBounds(
  nodes: readonly DagNodePosition[],
  nodeWidth: number,
  options?: { minWidth?: number; minHeight?: number; padX?: number; padY?: number }
): { width: number; height: number } {
  let maxX = options?.minWidth ?? 1120;
  let maxY = options?.minHeight ?? 440;
  const padX = options?.padX ?? 60;
  const padY = options?.padY ?? 180;
  for (const n of nodes) {
    if (n.x + nodeWidth + padX > maxX) maxX = n.x + nodeWidth + padX;
    if (n.y + padY > maxY) maxY = n.y + padY;
  }
  return { width: maxX, height: maxY };
}

/**
 * Arranges DAG nodes cleanly left-to-right by longest-path topological layer,
 * preserving relative vertical ordering inside each column.
 */
export function computeDagAutoLayout<T extends DagNodePosition>(
  nodes: readonly T[],
  edges: readonly DagEdgeRef[],
  options?: { colGap?: number; rowGap?: number; startX?: number; startY?: number; fixedLayerFn?: (node: T) => number | undefined }
): T[] {
  const colGap = options?.colGap ?? 265;
  const rowGap = options?.rowGap ?? 145;
  const startX = options?.startX ?? 24;
  const startY = options?.startY ?? 24;

  const depth = new Map<string, number>();
  for (const n of nodes) {
    depth.set(n.id, options?.fixedLayerFn?.(n) ?? 0);
  }

  for (let pass = 0; pass < nodes.length; pass++) {
    for (const e of edges) {
      const targetNode = nodes.find(n => n.id === e.toNodeId);
      const forcedLayer = targetNode ? options?.fixedLayerFn?.(targetNode) : undefined;
      if (forcedLayer !== undefined) continue;
      const d = (depth.get(e.fromNodeId) ?? 0) + 1;
      if (d > (depth.get(e.toNodeId) ?? 0)) depth.set(e.toNodeId, d);
    }
  }

  const lanes = new Map<number, T[]>();
  for (const n of nodes) {
    const col = depth.get(n.id) ?? 0;
    const list = lanes.get(col) ?? [];
    list.push(n);
    lanes.set(col, list);
  }

  const pos = new Map<string, { x: number; y: number }>();
  for (const [col, items] of lanes.entries()) {
    items.sort((a, b) => a.y - b.y);
    items.forEach((n, idx) => {
      pos.set(n.id, { x: startX + col * colGap, y: startY + idx * rowGap });
    });
  }

  return nodes.map(n => ({ ...n, ...(pos.get(n.id) ?? { x: n.x, y: n.y }) }));
}
