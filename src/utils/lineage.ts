import { LineageEdge } from '../types';

export interface GraphNode {
  id: number;
  type: string;
  name: string;
  depth: number;
  owner: string;
  priority?: string;
}

export interface GraphResult {
  nodes: Omit<GraphNode, 'name' | 'owner' | 'priority'>[];
  edges: LineageEdge[];
  startNode: { id: number; type: string };
  direction: 'upstream' | 'downstream' | 'both';
  maxDepth: number;
  truncated: boolean;
  cycleDetected: boolean;
  legacyPaths: Map<string, { depth: number; path: string }>;
}

export function buildGraph(
  edges: LineageEdge[],
  startId: number,
  startType: string,
  direction: 'upstream' | 'downstream' | 'both',
  maxDepth: number
): GraphResult {
  const visitedNodes = new Map<string, { id: number; type: string; depth: number }>();
  const visitedEdges = new Set<number>();
  const enqueuedNodes = new Set<string>();
  const resultEdges: LineageEdge[] = [];
  let truncated = false;
  let cycleDetected = false;
  
  const legacyPaths = new Map<string, { depth: number; path: string }>();

  const startKey = `${startType}:${startId}`;
  enqueuedNodes.add(startKey);

  const queue: Array<{ type: string; id: number; depth: number; path: string; pathNodes: Set<string> }> = [
    { type: startType, id: startId, depth: 0, path: startKey, pathNodes: new Set([startKey]) }
  ];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const key = `${current.type}:${current.id}`;

    // Handle Depth Truncation
    if (current.depth > maxDepth) {
      truncated = true;
      continue;
    }

    if (!visitedNodes.has(key)) {
      visitedNodes.set(key, { id: current.id, type: current.type, depth: current.depth });
      legacyPaths.set(key, { depth: current.depth, path: current.path });
    }

    // Find neighbors based on direction
    let neighbors: Array<{ edge: LineageEdge; nextType: string; nextId: number; dir: string }> = [];

    if (direction === 'downstream' || direction === 'both') {
      const downstream = edges.filter(e => e.sourceType === current.type && e.sourceId === current.id);
      for (const e of downstream) {
        neighbors.push({ edge: e, nextType: e.targetType, nextId: e.targetId, dir: 'downstream' });
      }
    }

    if (direction === 'upstream' || direction === 'both') {
      const upstream = edges.filter(e => e.targetType === current.type && e.targetId === current.id);
      for (const e of upstream) {
        neighbors.push({ edge: e, nextType: e.sourceType, nextId: e.sourceId, dir: 'upstream' });
      }
    }

    for (const { edge, nextType, nextId, dir } of neighbors) {
      if (!visitedEdges.has(edge.id)) {
        visitedEdges.add(edge.id);
        resultEdges.push(edge);
      }
      
      const nextKey = `${nextType}:${nextId}`;
      if (current.pathNodes.has(nextKey)) {
        cycleDetected = true;
      } else if (!enqueuedNodes.has(nextKey)) {
        enqueuedNodes.add(nextKey);
        const nextPathNodes = new Set(current.pathNodes);
        nextPathNodes.add(nextKey);
        queue.push({
          type: nextType,
          id: nextId,
          depth: current.depth + 1,
          path: dir === 'downstream' ? `${current.path} -> ${nextKey}` : `${nextKey} -> ${current.path}`,
          pathNodes: nextPathNodes
        });
      }
    }
  }

  return {
    nodes: Array.from(visitedNodes.values()),
    edges: resultEdges,
    startNode: { id: startId, type: startType },
    direction,
    maxDepth,
    truncated,
    cycleDetected,
    legacyPaths
  };
}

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
