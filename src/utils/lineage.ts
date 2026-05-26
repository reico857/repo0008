import { LineageEdge, LineageNode, LineageEdgeGraph } from '../types';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';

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

export interface BuildLineageGraphResult {
  nodes: LineageNode[];
  edges: LineageEdgeGraph[];
  truncated: boolean;
  cycleDetected: boolean;
}

export function buildLineageGraph(
  edges: LineageEdge[],
  startType: 'metric' | 'dataset' | 'report',
  startId: number,
  direction: 'upstream' | 'downstream' | 'both',
  maxDepth: number,
  metricRepo: MetricRepository,
  datasetRepo: DatasetRepository,
  reportRepo: ReportRepository
): BuildLineageGraphResult {
  const nodes: LineageNode[] = [];
  const edgeList: LineageEdgeGraph[] = [];
  const visited = new Map<string, number>();
  const nodeKeyToNode = new Map<string, LineageNode>();
  const edgeSet = new Set<string>();
  let truncated = false;
  let cycleDetected = false;

  function getNodeKey(type: string, id: number): string {
    return `${type}:${id}`;
  }

  function getNodeInfo(type: 'metric' | 'dataset' | 'report', id: number): { name: string; owner: string; priority?: 'core' | 'internal' | 'test' } | null {
    if (type === 'metric') {
      const metric = metricRepo.findById(id);
      if (metric) {
        return { name: metric.name, owner: metric.owner, priority: metric.priority };
      }
    } else if (type === 'dataset') {
      const dataset = datasetRepo.findById(id);
      if (dataset) {
        return { name: `${dataset.datasetName}.${dataset.fieldName}`, owner: dataset.owner };
      }
    } else if (type === 'report') {
      const report = reportRepo.findById(id);
      if (report) {
        return { name: report.name, owner: report.owner, priority: report.priority };
      }
    }
    return null;
  }

  function addNode(type: 'metric' | 'dataset' | 'report', id: number, depth: number): LineageNode | null {
    const key = getNodeKey(type, id);
    if (nodeKeyToNode.has(key)) {
      return nodeKeyToNode.get(key)!;
    }

    const nodeInfo = getNodeInfo(type, id);
    if (!nodeInfo) {
      return null;
    }

    const node: LineageNode = {
      id,
      type,
      name: nodeInfo.name,
      depth,
      owner: nodeInfo.owner,
      priority: nodeInfo.priority,
    };

    nodes.push(node);
    nodeKeyToNode.set(key, node);
    return node;
  }

  function addEdge(edge: LineageEdge) {
    const edgeKey = `${edge.sourceType}:${edge.sourceId}->${edge.targetType}:${edge.targetId}`;
    if (edgeSet.has(edgeKey)) {
      return;
    }
    edgeSet.add(edgeKey);
    edgeList.push({
      sourceType: edge.sourceType,
      sourceId: edge.sourceId,
      targetType: edge.targetType,
      targetId: edge.targetId,
      edgeType: edge.edgeType,
    });
  }

  const queue: Array<{ type: 'metric' | 'dataset' | 'report'; id: number; depth: number; path: Set<string> }> = [
    { type: startType, id: startId, depth: 0, path: new Set([getNodeKey(startType, startId)]) }
  ];

  addNode(startType, startId, 0);
  visited.set(getNodeKey(startType, startId), 0);

  while (queue.length > 0) {
    const current = queue.shift()!;

    if (current.depth >= maxDepth) {
      truncated = true;
      continue;
    }

    let relatedEdges: LineageEdge[] = [];

    if (direction === 'downstream' || direction === 'both') {
      relatedEdges = relatedEdges.concat(findDownstreamEdges(edges, current.type, current.id));
    }

    if (direction === 'upstream' || direction === 'both') {
      relatedEdges = relatedEdges.concat(findUpstreamEdges(edges, current.type, current.id));
    }

    for (const edge of relatedEdges) {
      addEdge(edge);

      let nextType: 'metric' | 'dataset' | 'report';
      let nextId: number;
      let isDownstream: boolean;

      if (edge.sourceType === current.type && edge.sourceId === current.id) {
        nextType = edge.targetType;
        nextId = edge.targetId;
        isDownstream = true;
      } else {
        nextType = edge.sourceType;
        nextId = edge.sourceId;
        isDownstream = false;
      }

      const nextKey = getNodeKey(nextType, nextId);

      if (current.path.has(nextKey)) {
        cycleDetected = true;
        continue;
      }

      const existingDepth = visited.get(nextKey);
      if (existingDepth !== undefined && existingDepth <= current.depth + 1) {
        continue;
      }

      const newPath = new Set(current.path);
      newPath.add(nextKey);

      const node = addNode(nextType, nextId, current.depth + 1);
      if (node) {
        visited.set(nextKey, current.depth + 1);
        queue.push({
          type: nextType,
          id: nextId,
          depth: current.depth + 1,
          path: newPath,
        });
      }
    }
  }

  return { nodes, edges: edgeList, truncated, cycleDetected };
}
