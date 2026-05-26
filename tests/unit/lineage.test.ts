import { describe, it, expect } from 'vitest';
import { buildLineagePath, findUpstreamEdges, findDownstreamEdges, buildGraph } from '../../src/utils/lineage';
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

  it('buildGraph generates full graph in downstream', () => {
    const graph = buildGraph(edges, 1, 'dataset', 'downstream', 5);
    expect(graph.nodes.length).toBe(4);
    expect(graph.edges.length).toBe(3);
    expect(graph.direction).toBe('downstream');
    expect(graph.cycleDetected).toBe(false);
    expect(graph.truncated).toBe(false);
  });

  it('buildGraph truncates at maxDepth', () => {
    const graph = buildGraph(edges, 1, 'dataset', 'downstream', 2);
    // depth 0: dataset:1
    // depth 1: metric:1
    // depth 2: report:1
    // depth 3 (truncated): report:2
    expect(graph.nodes.length).toBe(3);
    expect(graph.edges.length).toBe(2);
    expect(graph.truncated).toBe(true);
  });

  it('buildGraph detects cycles', () => {
    const cycleEdges: LineageEdge[] = [
      { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'dataset', targetId: 1, edgeType: 'depends_on', depth: 1, createdAt: '' },
    ];
    const graph = buildGraph(cycleEdges, 1, 'dataset', 'downstream', 5);
    expect(graph.cycleDetected).toBe(true);
    expect(graph.nodes.length).toBe(2);
  });

  it('buildGraph searches upstream', () => {
    const graph = buildGraph(edges, 2, 'report', 'upstream', 5);
    expect(graph.nodes.length).toBe(4);
    expect(graph.edges.length).toBe(3);
  });

  it('buildGraph searches both directions', () => {
    const complexEdges: LineageEdge[] = [
      { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
      { id: 3, sourceType: 'dataset', sourceId: 2, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    ];
    // Start from metric:1
    // Upstream: dataset:1, dataset:2
    // Downstream: report:1
    const graph = buildGraph(complexEdges, 1, 'metric', 'both', 5);
    expect(graph.nodes.length).toBe(4);
    expect(graph.edges.length).toBe(3);
  });
});
