import { describe, it, expect } from 'vitest';
import { buildLineagePath, findUpstreamEdges, findDownstreamEdges, buildLineageGraph } from '../../src/utils/lineage';
import { LineageEdge, MetricDefinition, DatasetField, DashboardReport } from '../../src/types';

class MockMetricRepository {
  findById(id: number): MetricDefinition | undefined {
    return {
      id,
      name: `Metric ${id}`,
      businessDomain: 'test',
      description: 'test',
      formula: 'test',
      owner: 'owner@test.com',
      priority: 'core',
      createdAt: '',
      updatedAt: '',
    };
  }
}

class MockDatasetRepository {
  findById(id: number): DatasetField | undefined {
    return {
      id,
      datasetName: `dataset_${id}`,
      fieldName: `field_${id}`,
      fieldType: 'string',
      description: 'test',
      owner: 'owner@test.com',
      isPrimaryKey: false,
      createdAt: '',
      updatedAt: '',
    };
  }
}

class MockReportRepository {
  findById(id: number): DashboardReport | undefined {
    return {
      id,
      name: `Report ${id}`,
      businessDomain: 'test',
      owner: 'owner@test.com',
      priority: 'internal',
      status: 'active',
      createdAt: '',
      updatedAt: '',
    };
  }
}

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
  const metricRepo = new MockMetricRepository();
  const datasetRepo = new MockDatasetRepository();
  const reportRepo = new MockReportRepository();

  const edges: LineageEdge[] = [
    { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    { id: 2, sourceType: 'metric', sourceId: 1, targetType: 'report', targetId: 1, edgeType: 'contains', depth: 1, createdAt: '' },
    { id: 3, sourceType: 'report', sourceId: 1, targetType: 'report', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
  ];

  it('builds graph with both directions', () => {
    const result = buildLineageGraph(edges, 'metric', 1, 'both', 10, metricRepo, datasetRepo, reportRepo);
    
    expect(result.nodes.length).toBeGreaterThan(0);
    expect(result.edges.length).toBeGreaterThan(0);
    expect(result.truncated).toBe(false);
    expect(result.cycleDetected).toBe(false);
    
    const nodeTypes = result.nodes.map(n => n.type);
    expect(nodeTypes).toContain('dataset');
    expect(nodeTypes).toContain('metric');
    expect(nodeTypes).toContain('report');
  });

  it('builds graph with only downstream direction', () => {
    const result = buildLineageGraph(edges, 'metric', 1, 'downstream', 10, metricRepo, datasetRepo, reportRepo);
    
    const nodeTypes = result.nodes.map(n => n.type);
    expect(nodeTypes).not.toContain('dataset');
    expect(nodeTypes).toContain('metric');
    expect(nodeTypes).toContain('report');
  });

  it('builds graph with only upstream direction', () => {
    const result = buildLineageGraph(edges, 'metric', 1, 'upstream', 10, metricRepo, datasetRepo, reportRepo);
    
    const nodeTypes = result.nodes.map(n => n.type);
    expect(nodeTypes).toContain('dataset');
    expect(nodeTypes).toContain('metric');
    expect(nodeTypes).not.toContain('report');
  });

  it('truncates graph when max depth is reached', () => {
    const result = buildLineageGraph(edges, 'dataset', 1, 'both', 1, metricRepo, datasetRepo, reportRepo);
    
    expect(result.truncated).toBe(true);
  });

  it('detects cycles in the graph', () => {
    const cycleEdges: LineageEdge[] = [
      { id: 1, sourceType: 'metric', sourceId: 1, targetType: 'metric', targetId: 2, edgeType: 'depends_on', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'metric', sourceId: 2, targetType: 'metric', targetId: 1, edgeType: 'depends_on', depth: 1, createdAt: '' },
    ];
    
    const result = buildLineageGraph(cycleEdges, 'metric', 1, 'both', 10, metricRepo, datasetRepo, reportRepo);
    
    expect(result.cycleDetected).toBe(true);
  });

  it('deduplicates nodes and edges', () => {
    const duplicateEdges: LineageEdge[] = [
      { id: 1, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
      { id: 2, sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from', depth: 1, createdAt: '' },
    ];
    
    const result = buildLineageGraph(duplicateEdges, 'dataset', 1, 'both', 10, metricRepo, datasetRepo, reportRepo);
    
    expect(result.nodes.length).toBe(2);
    expect(result.edges.length).toBe(1);
  });
});
