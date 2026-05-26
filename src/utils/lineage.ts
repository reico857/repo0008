import { LineageEdge } from '../types';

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
