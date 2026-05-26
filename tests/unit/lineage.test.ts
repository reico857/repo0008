import { describe, it, expect } from 'vitest';
import { buildLineagePath, buildLineageGraph, findUpstreamEdges, findDownstreamEdges } from '../../src/utils/lineage';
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
});

describe('buildLineageGraph', () => {
  const simpleEdges: LineageEdge[] = [
    { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'report', sourceId: 1, targetType: 'report', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
  ];

  it('returns correct nodes for downstream traversal', () => {
    const result = buildLineageGraph(simpleEdges, 'dataset', 1, 'downstream', 10);
    expect(result.rawNodes.length).toBe(4);
    const nodeMap = new Map(result.rawNodes.map(n => [`${n.type}:${n.id}`, n]));
    expect(nodeMap.get('dataset:1')?.depth).toBe(0);
    expect(nodeMap.get('metric:1')?.depth).toBe(1);
    expect(nodeMap.get('report:1')?.depth).toBe(2);
    expect(nodeMap.get('report:2')?.depth).toBe(3);
  });

  it('returns correct edges for downstream traversal', () => {
    const result = buildLineageGraph(simpleEdges, 'dataset', 1, 'downstream', 10);
    expect(result.graphEdges.length).toBe(3);
    expect(result.graphEdges[0]).toEqual({
      sourceType: 'dataset', sourceId: 1,
      targetType: 'metric', targetId: 1,
      edgeType: 'derives_from',
    });
  });

  it('returns correct nodes for upstream traversal', () => {
    const result = buildLineageGraph(simpleEdges, 'report', 2, 'upstream', 10);
    expect(result.rawNodes.length).toBe(4);
    const nodeMap = new Map(result.rawNodes.map(n => [`${n.type}:${n.id}`, n]));
    expect(nodeMap.get('report:2')?.depth).toBe(0);
    expect(nodeMap.get('report:1')?.depth).toBe(1);
    expect(nodeMap.get('metric:1')?.depth).toBe(2);
    expect(nodeMap.get('dataset:1')?.depth).toBe(3);
  });

  it('returns correct nodes for both direction traversal', () => {
    const result = buildLineageGraph(simpleEdges, 'metric', 1, 'both', 10);
    expect(result.rawNodes.length).toBe(4);
    const nodeMap = new Map(result.rawNodes.map(n => [`${n.type}:${n.id}`, n]));
    expect(nodeMap.get('metric:1')?.depth).toBe(0);
    expect(nodeMap.get('dataset:1')?.depth).toBe(1);
    expect(nodeMap.get('report:1')?.depth).toBe(1);
    expect(nodeMap.get('report:2')?.depth).toBe(2);
  });

  it('respects maxDepth and sets truncated flag', () => {
    const result = buildLineageGraph(simpleEdges, 'dataset', 1, 'downstream', 2);
    expect(result.truncated).toBe(true);
    const nodeMap = new Map(result.rawNodes.map(n => [`${n.type}:${n.id}`, n]));
    expect(nodeMap.has('dataset:1')).toBe(true);
    expect(nodeMap.has('metric:1')).toBe(true);
    expect(nodeMap.has('report:1')).toBe(true);
    expect(nodeMap.has('report:2')).toBe(false);
  });

  it('does not set truncated when maxDepth is sufficient', () => {
    const result = buildLineageGraph(simpleEdges, 'dataset', 1, 'downstream', 10);
    expect(result.truncated).toBe(false);
  });

  it('detects cycles', () => {
    const cyclicEdges: LineageEdge[] = [
      { id: 1, sourceType: 'metric', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'metric', sourceId: 2, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    ];
    const result = buildLineageGraph(cyclicEdges, 'metric', 1, 'downstream', 10);
    expect(result.cycleDetected).toBe(true);
    expect(result.rawNodes.length).toBe(2);
  });

  it('deduplicates edges', () => {
    const duplicateEdges: LineageEdge[] = [
      { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    ];
    const result = buildLineageGraph(duplicateEdges, 'dataset', 1, 'downstream', 10);
    expect(result.graphEdges.length).toBe(1);
  });

  it('handles isolated start node', () => {
    const result = buildLineageGraph(simpleEdges, 'dataset', 999, 'downstream', 10);
    expect(result.rawNodes.length).toBe(1);
    expect(result.graphEdges.length).toBe(0);
    expect(result.truncated).toBe(false);
    expect(result.cycleDetected).toBe(false);
  });

  it('handles both direction with maxDepth truncation', () => {
    const result = buildLineageGraph(simpleEdges, 'metric', 1, 'both', 1);
    expect(result.truncated).toBe(true);
    const nodeMap = new Map(result.rawNodes.map(n => [`${n.type}:${n.id}`, n]));
    expect(nodeMap.has('metric:1')).toBe(true);
    expect(nodeMap.has('dataset:1')).toBe(true);
    expect(nodeMap.has('report:1')).toBe(true);
    expect(nodeMap.has('report:2')).toBe(false);
  });

  it('handles diamond-shaped graph without duplicate nodes', () => {
    const diamondEdges: LineageEdge[] = [
      { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 3, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
      { id: 4, sourceType: 'metric', sourceId: 2, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    ];
    const result = buildLineageGraph(diamondEdges, 'dataset', 1, 'downstream', 10);
    expect(result.rawNodes.length).toBe(4);
    expect(result.graphEdges.length).toBe(4);
    expect(result.cycleDetected).toBe(false);
  });
});
