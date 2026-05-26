import { LineageEdge, GraphNode, GraphEdge, LineageGraph, Direction, EntityType } from '../types';

function makeKey(type: string, id: number): string {
  return `${type}:${id}`;
}

function makeEdgeKey(sourceType: string, sourceId: number, targetType: string, targetId: number): string {
  return `${sourceType}:${sourceId}->${targetType}:${targetId}`;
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

interface TraversalState {
  key: string;
  type: EntityType;
  id: number;
  depth: number;
  ancestors: Set<string>;
}

export function buildLineageGraph(
  allEdges: LineageEdge[],
  startType: EntityType,
  startId: number,
  direction: Direction,
  maxDepth: number,
  nodeMetaResolver: (type: EntityType, id: number) => { name: string; owner: string; priority?: string } | null
): LineageGraph {
  const downstreamAdj = new Map<string, LineageEdge[]>();
  const upstreamAdj = new Map<string, LineageEdge[]>();

  for (const edge of allEdges) {
    const srcKey = makeKey(edge.sourceType, edge.sourceId);
    const tgtKey = makeKey(edge.targetType, edge.targetId);

    if (!downstreamAdj.has(srcKey)) downstreamAdj.set(srcKey, []);
    downstreamAdj.get(srcKey)!.push(edge);

    if (!upstreamAdj.has(tgtKey)) upstreamAdj.set(tgtKey, []);
    upstreamAdj.get(tgtKey)!.push(edge);
  }

  const visitedNodes = new Map<string, number>();
  const visitedEdges = new Set<string>();
  let cycleDetected = false;
  let truncated = false;

  const startKey = makeKey(startType, startId);
  const startMeta = nodeMetaResolver(startType, startId);

  const queue: TraversalState[] = [{
    key: startKey,
    type: startType,
    id: startId,
    depth: 0,
    ancestors: new Set<string>(),
  }];
  visitedNodes.set(startKey, 0);

  while (queue.length > 0) {
    const current = queue.shift()!;

    const neighbors: Array<{ edge: LineageEdge; neighborType: EntityType; neighborId: number }> = [];

    if (direction === 'downstream' || direction === 'both') {
      const downstream = downstreamAdj.get(current.key) || [];
      for (const edge of downstream) {
        neighbors.push({ edge, neighborType: edge.targetType as EntityType, neighborId: edge.targetId });
      }
    }

    if (direction === 'upstream' || direction === 'both') {
      const upstream = upstreamAdj.get(current.key) || [];
      for (const edge of upstream) {
        neighbors.push({ edge, neighborType: edge.sourceType as EntityType, neighborId: edge.sourceId });
      }
    }

    for (const { edge, neighborType, neighborId } of neighbors) {
      const neighborKey = makeKey(neighborType, neighborId);
      const edgeKey = makeEdgeKey(edge.sourceType, edge.sourceId, edge.targetType, edge.targetId);

      if (visitedEdges.has(edgeKey)) continue;
      visitedEdges.add(edgeKey);

      const nextDepth = current.depth + 1;

      if (nextDepth > maxDepth) {
        truncated = true;
        continue;
      }

      if (current.ancestors.has(neighborKey)) {
        cycleDetected = true;
        continue;
      }

      const existingDepth = visitedNodes.get(neighborKey);
      if (existingDepth !== undefined) {
        if (nextDepth < existingDepth) {
          visitedNodes.set(neighborKey, nextDepth);
        }
        continue;
      }

      visitedNodes.set(neighborKey, nextDepth);
      const newAncestors = new Set(current.ancestors);
      newAncestors.add(current.key);

      queue.push({
        key: neighborKey,
        type: neighborType,
        id: neighborId,
        depth: nextDepth,
        ancestors: newAncestors,
      });
    }
  }

  const nodeMap = new Map<string, GraphNode>();

  for (const [key, depth] of visitedNodes) {
    const [type, idStr] = key.split(':') as [EntityType, string];
    const id = Number(idStr);
    const meta = nodeMetaResolver(type, id);

    nodeMap.set(key, {
      id,
      type,
      name: meta?.name || `${type}:${id}`,
      depth,
      owner: meta?.owner || 'unknown',
      priority: meta?.priority,
    });
  }

  const nodes = Array.from(nodeMap.values());
  const edges: GraphEdge[] = Array.from(visitedEdges).map(edgeKey => {
    const [srcPart, tgtPart] = edgeKey.split('->');
    const [srcType, srcIdStr] = srcPart.split(':');
    const [tgtType, tgtIdStr] = tgtPart.split(':');
    const originalEdge = allEdges.find(
      e => e.sourceType === srcType && e.sourceId === Number(srcIdStr) &&
           e.targetType === tgtType && e.targetId === Number(tgtIdStr)
    );

    return {
      sourceType: srcType as EntityType,
      sourceId: Number(srcIdStr),
      targetType: tgtType as EntityType,
      targetId: Number(tgtIdStr),
      edgeType: originalEdge?.edgeType || 'unknown',
    };
  });

  const startNode: GraphNode = {
    id: startId,
    type: startType,
    name: startMeta?.name || `${startType}:${startId}`,
    depth: 0,
    owner: startMeta?.owner || 'unknown',
    priority: startMeta?.priority,
  };

  return {
    nodes,
    edges,
    startNode,
    direction,
    maxDepth,
    truncated,
    cycleDetected,
  };
}
