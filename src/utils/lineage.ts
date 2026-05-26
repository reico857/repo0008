import { LineageEdge, EntityType, GraphDirection, LineageGraphEdge } from '../types';

export function buildLineagePath(edges: LineageEdge[], startId: number, startType: string): Map<string, { depth: number; path: string }> {
  const visited = new Map<string, { depth: number; path: string }>();
  const queue: Array<{ type: string; id: number; depth: number; path: string }> = [{ type: startType, id: startId, depth: 0, path: `${startType}:${startId}` }];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const key = `${current.type}:${current.id}`;

    if (visited.has(key)) continue;
    visited.set(key, { depth: current.depth, path: current.path });

    const downstream = edges.filter(
      e => e.sourceType === current.type && e.sourceId === current.id
    );

    for (const edge of downstream) {
      const targetKey = `${edge.targetType}:${edge.targetId}`;
      if (!visited.has(targetKey)) {
        queue.push({
          type: edge.targetType,
          id: edge.targetId,
          depth: current.depth + 1,
          path: `${current.path} -> ${edge.targetType}:${edge.targetId}`,
        });
      }
    }
  }

  return visited;
}

export function findUpstreamEdges(edges: LineageEdge[], targetType: string, targetId: number): LineageEdge[] {
  return edges.filter(e => e.targetType === targetType && e.targetId === targetId);
}

export function findDownstreamEdges(edges: LineageEdge[], sourceType: string, sourceId: number): LineageEdge[] {
  return edges.filter(e => e.sourceType === sourceType && e.sourceId === sourceId);
}

interface RawNode {
  type: EntityType;
  id: number;
  depth: number;
}

interface GraphBuildResult {
  rawNodes: RawNode[];
  graphEdges: LineageGraphEdge[];
  truncated: boolean;
  cycleDetected: boolean;
}

export function buildLineageGraph(
  edges: LineageEdge[],
  startType: EntityType,
  startId: number,
  direction: GraphDirection,
  maxDepth: number
): GraphBuildResult {
  const visited = new Map<string, number>();
  const collectedEdges: LineageGraphEdge[] = [];
  const edgeKeys = new Set<string>();
  let cycleDetected = false;
  let truncated = false;

  const collectEdge = (edge: LineageEdge) => {
    const edgeKey = `${edge.sourceType}:${edge.sourceId}->${edge.targetType}:${edge.targetId}:${edge.edgeType}`;
    if (!edgeKeys.has(edgeKey)) {
      edgeKeys.add(edgeKey);
      collectedEdges.push({
        sourceType: edge.sourceType,
        sourceId: edge.sourceId,
        targetType: edge.targetType,
        targetId: edge.targetId,
        edgeType: edge.edgeType,
      });
    }
  };

  const startKey = `${startType}:${startId}`;
  visited.set(startKey, 0);

  const queue: Array<{ type: EntityType; id: number; depth: number }> = [
    { type: startType, id: startId, depth: 0 },
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = `${current.type}:${current.id}`;

    if (current.depth > 0 && visited.get(currentKey) !== undefined && visited.get(currentKey)! < current.depth) {
      continue;
    }

    if (current.depth >= maxDepth) {
      const hasFurtherDownstream = direction !== 'upstream' &&
        edges.some(e => e.sourceType === current.type && e.sourceId === current.id);
      const hasFurtherUpstream = direction !== 'downstream' &&
        edges.some(e => e.targetType === current.type && e.targetId === current.id);
      if (hasFurtherDownstream || hasFurtherUpstream) {
        truncated = true;
      }
      continue;
    }

    if (direction === 'downstream' || direction === 'both') {
      const downstreamEdges = edges.filter(
        e => e.sourceType === current.type && e.sourceId === current.id
      );
      for (const edge of downstreamEdges) {
        collectEdge(edge);
        const targetKey = `${edge.targetType}:${edge.targetId}`;
        if (!visited.has(targetKey)) {
          visited.set(targetKey, current.depth + 1);
          queue.push({ type: edge.targetType, id: edge.targetId, depth: current.depth + 1 });
        } else {
          cycleDetected = true;
        }
      }
    }

    if (direction === 'upstream' || direction === 'both') {
      const upstreamEdges = edges.filter(
        e => e.targetType === current.type && e.targetId === current.id
      );
      for (const edge of upstreamEdges) {
        collectEdge(edge);
        const sourceKey = `${edge.sourceType}:${edge.sourceId}`;
        if (!visited.has(sourceKey)) {
          visited.set(sourceKey, current.depth + 1);
          queue.push({ type: edge.sourceType, id: edge.sourceId, depth: current.depth + 1 });
        } else {
          cycleDetected = true;
        }
      }
    }
  }

  const rawNodes: RawNode[] = Array.from(visited.entries()).map(([key, depth]) => {
    const [type, idStr] = key.split(':') as [EntityType, string];
    return { type, id: Number(idStr), depth };
  });

  return { rawNodes, graphEdges: collectedEdges, truncated, cycleDetected };
}
