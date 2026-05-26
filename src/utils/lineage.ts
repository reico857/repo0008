import {
  LineageDirection,
  LineageEdge,
  LineageEdgeType,
  LineageEntityType,
  LineageGraphEdge,
  LineageGraphNode,
  LineageGraphResult,
  LineagePriority,
  LineageTraversalEntry,
} from '../types';

type RawLineageEdge = LineageEdge & {
  source_type?: LineageEntityType;
  source_id?: number;
  target_type?: LineageEntityType;
  target_id?: number;
  edge_type?: LineageEdgeType;
  created_at?: string;
};

type QueueItem = {
  type: LineageEntityType;
  id: number;
  depth: number;
  path: string;
  visitedKeys: Set<string>;
};

type Neighbor = {
  edge: LineageGraphEdge;
  nodeType: LineageEntityType;
  nodeId: number;
};

type BuildLineageGraphOptions = {
  direction?: LineageDirection;
  maxDepth?: number;
  resolveNode?: (type: LineageEntityType, id: number, depth: number) => Omit<LineageGraphNode, 'id' | 'type' | 'depth'> | undefined;
};

type TraversalState = {
  nodes: Map<string, { type: LineageEntityType; id: number; depth: number; path: string }>;
  edges: Map<string, LineageGraphEdge>;
  truncated: boolean;
  cycleDetected: boolean;
};

const DEFAULT_DIRECTION: LineageDirection = 'downstream';

function toNodeKey(type: LineageEntityType, id: number): string {
  return `${type}:${id}`;
}

function toEdgeKey(edge: LineageGraphEdge): string {
  return `${edge.sourceType}:${edge.sourceId}->${edge.targetType}:${edge.targetId}:${edge.edgeType}`;
}

function normalizeEdge(edge: RawLineageEdge): LineageEdge {
  return {
    id: Number(edge.id),
    sourceType: edge.sourceType ?? edge.source_type!,
    sourceId: Number(edge.sourceId ?? edge.source_id),
    targetType: edge.targetType ?? edge.target_type!,
    targetId: Number(edge.targetId ?? edge.target_id),
    edgeType: edge.edgeType ?? edge.edge_type!,
    depth: Number(edge.depth),
    createdAt: edge.createdAt ?? edge.created_at ?? '',
  };
}

function buildIndexes(edges: LineageEdge[]) {
  const downstream = new Map<string, LineageEdge[]>();
  const upstream = new Map<string, LineageEdge[]>();

  for (const rawEdge of edges) {
    const edge = normalizeEdge(rawEdge as RawLineageEdge);
    const sourceKey = toNodeKey(edge.sourceType, edge.sourceId);
    const targetKey = toNodeKey(edge.targetType, edge.targetId);

    if (!downstream.has(sourceKey)) {
      downstream.set(sourceKey, []);
    }
    downstream.get(sourceKey)!.push(edge);

    if (!upstream.has(targetKey)) {
      upstream.set(targetKey, []);
    }
    upstream.get(targetKey)!.push(edge);
  }

  return { downstream, upstream };
}

function sortNodes(nodes: LineageGraphNode[]): LineageGraphNode[] {
  return [...nodes].sort((left, right) => {
    if (left.depth !== right.depth) return left.depth - right.depth;
    if (left.type !== right.type) return left.type.localeCompare(right.type);
    return left.id - right.id;
  });
}

function sortEdges(edges: LineageGraphEdge[]): LineageGraphEdge[] {
  return [...edges].sort((left, right) => {
    if (left.sourceType !== right.sourceType) return left.sourceType.localeCompare(right.sourceType);
    if (left.sourceId !== right.sourceId) return left.sourceId - right.sourceId;
    if (left.targetType !== right.targetType) return left.targetType.localeCompare(right.targetType);
    if (left.targetId !== right.targetId) return left.targetId - right.targetId;
    return left.edgeType.localeCompare(right.edgeType);
  });
}

function sortTraversalEntries(entries: LineageTraversalEntry[]): LineageTraversalEntry[] {
  return [...entries].sort((left, right) => {
    if (left.depth !== right.depth) return left.depth - right.depth;
    return left.key.localeCompare(right.key);
  });
}

function createFallbackNode(type: LineageEntityType, id: number, depth: number): LineageGraphNode {
  return {
    id,
    type,
    depth,
    name: `${type}:${id}`,
    owner: '',
  };
}

function traverseGraph(
  edges: LineageEdge[],
  startId: number,
  startType: LineageEntityType,
  direction: LineageDirection,
  maxDepth?: number,
): TraversalState {
  const { downstream, upstream } = buildIndexes(edges);
  const startKey = toNodeKey(startType, startId);
  const queue: QueueItem[] = [{
    type: startType,
    id: startId,
    depth: 0,
    path: startKey,
    visitedKeys: new Set([startKey]),
  }];

  const nodes = new Map<string, { type: LineageEntityType; id: number; depth: number; path: string }>([
    [startKey, { type: startType, id: startId, depth: 0, path: startKey }],
  ]);
  const graphEdges = new Map<string, LineageGraphEdge>();
  let truncated = false;
  let cycleDetected = false;

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentKey = toNodeKey(current.type, current.id);

    const neighbors: Neighbor[] = [];

    if (direction === 'downstream' || direction === 'both') {
      for (const edge of downstream.get(currentKey) ?? []) {
        neighbors.push({
          edge: {
            sourceType: edge.sourceType,
            sourceId: edge.sourceId,
            targetType: edge.targetType,
            targetId: edge.targetId,
            edgeType: edge.edgeType,
          },
          nodeType: edge.targetType,
          nodeId: edge.targetId,
        });
      }
    }

    if (direction === 'upstream' || direction === 'both') {
      for (const edge of upstream.get(currentKey) ?? []) {
        neighbors.push({
          edge: {
            sourceType: edge.sourceType,
            sourceId: edge.sourceId,
            targetType: edge.targetType,
            targetId: edge.targetId,
            edgeType: edge.edgeType,
          },
          nodeType: edge.sourceType,
          nodeId: edge.sourceId,
        });
      }
    }

    if (maxDepth !== undefined && current.depth >= maxDepth) {
      if (neighbors.length > 0) {
        truncated = true;
      }
      continue;
    }

    for (const neighbor of neighbors) {
      graphEdges.set(toEdgeKey(neighbor.edge), neighbor.edge);

      const nextKey = toNodeKey(neighbor.nodeType, neighbor.nodeId);
      const nextDepth = current.depth + 1;
      const nextPath = `${current.path} -> ${nextKey}`;

      if (current.visitedKeys.has(nextKey)) {
        cycleDetected = true;
        if (!nodes.has(nextKey)) {
          nodes.set(nextKey, {
            type: neighbor.nodeType,
            id: neighbor.nodeId,
            depth: nextDepth,
            path: nextPath,
          });
        }
        continue;
      }

      const existing = nodes.get(nextKey);
      if (!existing || nextDepth < existing.depth) {
        nodes.set(nextKey, {
          type: neighbor.nodeType,
          id: neighbor.nodeId,
          depth: nextDepth,
          path: nextPath,
        });
      }

      if (!existing) {
        queue.push({
          type: neighbor.nodeType,
          id: neighbor.nodeId,
          depth: nextDepth,
          path: nextPath,
          visitedKeys: new Set([...current.visitedKeys, nextKey]),
        });
      }
    }
  }

  return { nodes, edges: graphEdges, truncated, cycleDetected };
}

export function buildLineagePath(edges: LineageEdge[], startId: number, startType: LineageEntityType): Map<string, { depth: number; path: string }> {
  const traversal = traverseGraph(edges, startId, startType, DEFAULT_DIRECTION);
  return new Map(
    Array.from(traversal.nodes.entries()).map(([key, value]) => [key, { depth: value.depth, path: value.path }])
  );
}

export function buildLineageGraph(
  edges: LineageEdge[],
  startId: number,
  startType: LineageEntityType,
  options: BuildLineageGraphOptions = {},
): LineageGraphResult {
  const direction = options.direction ?? DEFAULT_DIRECTION;
  const maxDepth = options.maxDepth;
  const traversal = traverseGraph(edges, startId, startType, direction, maxDepth);

  const nodes = sortNodes(
    Array.from(traversal.nodes.values()).map(node => {
      const resolvedNode = options.resolveNode?.(node.type, node.id, node.depth);
      const fallbackNode = createFallbackNode(node.type, node.id, node.depth);
      return {
        ...fallbackNode,
        ...resolvedNode,
        id: node.id,
        type: node.type,
        depth: node.depth,
      };
    })
  );

  const startNode = nodes.find(node => node.type === startType && node.id === startId) ?? createFallbackNode(startType, startId, 0);
  const data = sortTraversalEntries(
    Array.from(traversal.nodes.entries()).map(([key, value]) => ({
      key,
      depth: value.depth,
      path: value.path,
    }))
  );

  return {
    nodes,
    edges: sortEdges(Array.from(traversal.edges.values())),
    startNode,
    direction,
    maxDepth: maxDepth ?? null,
    truncated: traversal.truncated,
    cycleDetected: traversal.cycleDetected,
    data,
  };
}

export function findUpstreamEdges(edges: LineageEdge[], targetType: LineageEntityType, targetId: number): LineageEdge[] {
  return edges
    .map(edge => normalizeEdge(edge as RawLineageEdge))
    .filter(edge => edge.targetType === targetType && edge.targetId === targetId);
}

export function findDownstreamEdges(edges: LineageEdge[], sourceType: LineageEntityType, sourceId: number): LineageEdge[] {
  return edges
    .map(edge => normalizeEdge(edge as RawLineageEdge))
    .filter(edge => edge.sourceType === sourceType && edge.sourceId === sourceId);
}

export function buildNodeMetadata(input: {
  type: LineageEntityType;
  id: number;
  depth: number;
  name?: string;
  owner?: string;
  priority?: LineagePriority;
}): LineageGraphNode {
  return {
    id: input.id,
    type: input.type,
    depth: input.depth,
    name: input.name ?? `${input.type}:${input.id}`,
    owner: input.owner ?? '',
    priority: input.priority,
  };
}
