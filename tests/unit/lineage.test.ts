import { describe, it, expect } from 'vitest';
import { buildLineageGraph, buildLineagePath, findUpstreamEdges, findDownstreamEdges } from '../../src/utils/lineage';
import { LineageEdge } from '../../src/types';

describe('Lineage utils', () => {
  const edges: LineageEdge[] = [
    { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'report', sourceId: 1, targetType: 'report', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
  ];

  it('buildLineagePath calculates depth correctly', () => {
    const graph = buildLineagePath(edges, 1, 'dataset');
    expect(graph.get('dataset:1')?.depth).toBe(0);
    expect(graph.get('metric:1')?.depth).toBe(1);
    expect(graph.get('report:1')?.depth).toBe(2);
    expect(graph.get('report:2')?.depth).toBe(3);
  });

  it('buildLineagePath builds correct path string', () => {
    const graph = buildLineagePath(edges, 1, 'dataset');
    expect(graph.get('report:2')?.path).toBe('dataset:1 -> metric:1 -> report:1 -> report:2');
  });

  it('findUpstreamEdges returns correct edges', () => {
    const upstream = findUpstreamEdges(edges, 'metric', 1);
    expect(upstream.length).toBe(1);
    expect(upstream[0].sourceType).toBe('dataset');
  });

  it('findDownstreamEdges returns correct edges', () => {
    const downstream = findDownstreamEdges(edges, 'metric', 1);
    expect(downstream.length).toBe(1);
    expect(downstream[0].targetType).toBe('report');
  });

  it('buildLineageGraph supports upstream traversal with node metadata', () => {
    const graph = buildLineageGraph(edges, 2, 'report', {
      direction: 'upstream',
      resolveNode: (type, id, depth) => ({
        name: `${type}-${id}`,
        owner: `${type}-owner`,
        priority: type === 'dataset' ? undefined : 'core',
      }),
    });

    expect(graph.direction).toBe('upstream');
    expect(graph.startNode).toMatchObject({ id: 2, type: 'report', depth: 0, name: 'report-2' });
    expect(graph.nodes.map(node => `${node.type}:${node.id}`)).toEqual(['report:2', 'report:1', 'metric:1', 'dataset:1']);
    expect(graph.edges).toEqual([
      { sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from' },
      { sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains' },
      { sourceType: 'report', sourceId: 1, targetType: 'report', targetId: 2, edgeType: 'depends_on' },
    ]);
  });

  it('buildLineageGraph handles maxDepth truncation, deduplication, and cycle detection', () => {
    const graphWithCycle = buildLineageGraph([
      ...edges,
      { id: 4, sourceType: 'report', sourceId: 2, targetType: 'dataset', targetId: 1, edgeType: 'depends_on', depth: 1, createdAt: '' },
      { id: 5, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    ], 1, 'dataset', {
      direction: 'downstream',
      maxDepth: 2,
    });

    expect(graphWithCycle.maxDepth).toBe(2);
    expect(graphWithCycle.truncated).toBe(true);
    expect(graphWithCycle.cycleDetected).toBe(false);
    expect(graphWithCycle.nodes.map(node => `${node.type}:${node.id}`)).toEqual(['dataset:1', 'metric:1', 'report:1']);
    expect(graphWithCycle.edges.filter(edge => edge.sourceType === 'metric' && edge.targetType === 'report')).toHaveLength(1);

    const cycleGraph = buildLineageGraph([
      ...edges,
      { id: 4, sourceType: 'report', sourceId: 2, targetType: 'dataset', targetId: 1, edgeType: 'depends_on', depth: 1, createdAt: '' },
    ], 1, 'dataset');

    expect(cycleGraph.cycleDetected).toBe(true);
    expect(cycleGraph.truncated).toBe(false);
  });
});
