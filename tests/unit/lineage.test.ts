import { describe, it, expect } from 'vitest';
import { buildLineagePath, findUpstreamEdges, findDownstreamEdges, buildLineageGraph } from '../../src/utils/lineage';
import { LineageEdge, EntityType } from '../../src/types';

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

const mockNodeMeta = (type: EntityType, id: number) => {
  const names: Record<string, Record<number, string>> = {
    metric: { 1: 'GMV', 2: 'DAU', 3: 'Retention' },
    dataset: { 1: 'orders.order_id', 2: 'users.user_id', 3: 'events.event_id' },
    report: { 1: 'Daily Dashboard', 2: 'Weekly Report', 3: 'Exec Summary' },
  };
  const owners: Record<string, Record<number, string>> = {
    metric: { 1: 'alice', 2: 'bob', 3: 'carol' },
    dataset: { 1: 'data-team', 2: 'data-team', 3: 'data-team' },
    report: { 1: 'alice', 2: 'bob', 3: 'carol' },
  };
  const priorities: Record<string, Record<number, string>> = {
    metric: { 1: 'core', 2: 'internal', 3: 'test' },
    report: { 1: 'core', 2: 'internal', 3: 'test' },
  };

  return {
    name: names[type]?.[id] || `${type}:${id}`,
    owner: owners[type]?.[id] || 'unknown',
    priority: priorities[type]?.[id],
  };
};

describe('buildLineageGraph', () => {
  const linearEdges: LineageEdge[] = [
    { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'report', sourceId: 1, targetType: 'report', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
  ];

  it('builds downstream graph from dataset', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);

    expect(result.nodes).toHaveLength(4);
    expect(result.edges).toHaveLength(3);
    expect(result.startNode.type).toBe('dataset');
    expect(result.startNode.id).toBe(1);
    expect(result.startNode.depth).toBe(0);
    expect(result.direction).toBe('downstream');
    expect(result.maxDepth).toBe(10);
    expect(result.truncated).toBe(false);
    expect(result.cycleDetected).toBe(false);

    const nodeDepths = result.nodes.map(n => n.depth);
    expect(nodeDepths.sort()).toEqual([0, 1, 2, 3]);
  });

  it('builds upstream graph from report', () => {
    const result = buildLineageGraph(linearEdges, 'report', 2, 'upstream', 10, mockNodeMeta);

    expect(result.nodes).toHaveLength(4);
    expect(result.edges).toHaveLength(3);
    expect(result.startNode.type).toBe('report');
    expect(result.startNode.id).toBe(2);
    expect(result.startNode.depth).toBe(0);
    expect(result.direction).toBe('upstream');
  });

  it('builds both-directions graph from metric', () => {
    const result = buildLineageGraph(linearEdges, 'metric', 1, 'both', 10, mockNodeMeta);

    expect(result.nodes).toHaveLength(4);
    expect(result.edges).toHaveLength(3);
    expect(result.direction).toBe('both');

    const nodeKeys = result.nodes.map(n => `${n.type}:${n.id}`);
    expect(nodeKeys).toContain('dataset:1');
    expect(nodeKeys).toContain('metric:1');
    expect(nodeKeys).toContain('report:1');
    expect(nodeKeys).toContain('report:2');
  });

  it('truncates at maxDepth', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 1, mockNodeMeta);

    expect(result.truncated).toBe(true);
    const depths = result.nodes.map(n => n.depth);
    expect(Math.max(...depths)).toBeLessThanOrEqual(1);
  });

  it('handles maxDepth large enough to avoid truncation', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 5, mockNodeMeta);

    expect(result.truncated).toBe(false);
    expect(result.nodes).toHaveLength(4);
  });

  it('enriches nodes with metadata', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);

    const metricNode = result.nodes.find(n => n.type === 'metric' && n.id === 1);
    expect(metricNode?.name).toBe('GMV');
    expect(metricNode?.owner).toBe('alice');
    expect(metricNode?.priority).toBe('core');

    const reportNode = result.nodes.find(n => n.type === 'report' && n.id === 1);
    expect(reportNode?.name).toBe('Daily Dashboard');
    expect(reportNode?.owner).toBe('alice');
    expect(reportNode?.priority).toBe('core');
  });

  it('returns startNode with correct metadata', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);

    expect(result.startNode.name).toBe('orders.order_id');
    expect(result.startNode.owner).toBe('data-team');
    expect(result.startNode.depth).toBe(0);
  });

  it('edges contain correct sourceType/sourceId/targetType/targetId/edgeType', () => {
    const result = buildLineageGraph(linearEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);

    expect(result.edges).toHaveLength(3);
    for (const edge of result.edges) {
      expect(edge).toHaveProperty('sourceType');
      expect(edge).toHaveProperty('sourceId');
      expect(edge).toHaveProperty('targetType');
      expect(edge).toHaveProperty('targetId');
      expect(edge).toHaveProperty('edgeType');
      expect(['depends_on', 'derives_from', 'contains']).toContain(edge.edgeType);
    }
  });
});

describe('buildLineageGraph - cycle detection', () => {
  const cycleEdges: LineageEdge[] = [
    { id: 1, sourceType: 'metric', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'metric', sourceId: 2, targetType: 'metric', targetId: 3, edgeType: 'depends_on', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'metric', sourceId: 3, targetType: 'metric', targetId: 1, edgeType: 'depends_on', depth: 1, createdAt: '' },
  ];

  it('detects cycles in a circular metric dependency', () => {
    const result = buildLineageGraph(cycleEdges, 'metric', 1, 'downstream', 10, mockNodeMeta);

    expect(result.cycleDetected).toBe(true);
    expect(result.nodes.length).toBeGreaterThanOrEqual(3);
  });

  it('does not falsely detect cycles in linear graph', () => {
    const linearEdges: LineageEdge[] = [
      { id: 1, sourceType: 'metric', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'metric', sourceId: 2, targetType: 'metric', targetId: 3, edgeType: 'depends_on', depth: 1, createdAt: '' },
    ];

    const result = buildLineageGraph(linearEdges, 'metric', 1, 'downstream', 10, mockNodeMeta);
    expect(result.cycleDetected).toBe(false);
  });
});

describe('buildLineageGraph - diamond pattern (dedup)', () => {
  const diamondEdges: LineageEdge[] = [
    { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    { id: 4, sourceType: 'metric', sourceId: 2, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
  ];

  it('deduplicates nodes when reached via multiple paths', () => {
    const result = buildLineageGraph(diamondEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);

    const reportNodes = result.nodes.filter(n => n.type === 'report' && n.id === 1);
    expect(reportNodes).toHaveLength(1);
  });

  it('includes all edges in diamond pattern', () => {
    const result = buildLineageGraph(diamondEdges, 'dataset', 1, 'downstream', 10, mockNodeMeta);
    expect(result.edges).toHaveLength(4);
  });
});

describe('buildLineageGraph - empty / missing metadata', () => {
  it('handles node with missing metadata gracefully', () => {
    const edges: LineageEdge[] = [
      { id: 1, sourceType: 'metric', sourceId: 1, targetType: 'metric', targetId: 99, edgeType: 'depends_on', depth: 1, createdAt: '' },
    ];

    const result = buildLineageGraph(edges, 'metric', 1, 'downstream', 10, mockNodeMeta);

    const missingNode = result.nodes.find(n => n.id === 99);
    expect(missingNode).toBeDefined();
    expect(missingNode?.name).toBe('metric:99');
    expect(missingNode?.owner).toBe('unknown');
  });

  it('handles empty edge list', () => {
    const result = buildLineageGraph([], 'metric', 1, 'downstream', 10, mockNodeMeta);

    expect(result.nodes).toHaveLength(1);
    expect(result.edges).toHaveLength(0);
    expect(result.startNode.id).toBe(1);
    expect(result.truncated).toBe(false);
    expect(result.cycleDetected).toBe(false);
  });
});
