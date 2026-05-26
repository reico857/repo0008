import { describe, it, expect } from 'vitest';
import { LineageGraphQuerySchema, LineageGraphResultSchema, LineageGraphNodeSchema, LineageGraphEdgeSchema } from '../../src/schemas/lineage.schema';

describe('LineageGraphQuerySchema', () => {
  it('applies defaults for empty input', () => {
    const result = LineageGraphQuerySchema.parse({});
    expect(result.direction).toBe('downstream');
    expect(result.maxDepth).toBe(10);
  });

  it('parses valid direction and maxDepth', () => {
    const result = LineageGraphQuerySchema.parse({ direction: 'upstream', maxDepth: '5' });
    expect(result.direction).toBe('upstream');
    expect(result.maxDepth).toBe(5);
  });

  it('accepts both direction', () => {
    const result = LineageGraphQuerySchema.parse({ direction: 'both' });
    expect(result.direction).toBe('both');
  });

  it('rejects invalid direction', () => {
    const result = LineageGraphQuerySchema.safeParse({ direction: 'invalid' });
    expect(result.success).toBe(false);
  });

  it('rejects maxDepth below 1', () => {
    const result = LineageGraphQuerySchema.safeParse({ maxDepth: '0' });
    expect(result.success).toBe(false);
  });

  it('rejects maxDepth above 20', () => {
    const result = LineageGraphQuerySchema.safeParse({ maxDepth: '21' });
    expect(result.success).toBe(false);
  });

  it('coerces string maxDepth to number', () => {
    const result = LineageGraphQuerySchema.parse({ maxDepth: '3' });
    expect(result.maxDepth).toBe(3);
    expect(typeof result.maxDepth).toBe('number');
  });
});

describe('LineageGraphNodeSchema', () => {
  it('validates a correct node with priority', () => {
    const node = {
      id: 'metric:1',
      type: 'metric',
      entityId: 1,
      name: 'GMV',
      depth: 0,
      owner: 'zhangsan',
      priority: 'core',
    };
    const result = LineageGraphNodeSchema.safeParse(node);
    expect(result.success).toBe(true);
  });

  it('validates a node with null priority', () => {
    const node = {
      id: 'dataset:1',
      type: 'dataset',
      entityId: 1,
      name: 'orders.order_id',
      depth: 1,
      owner: 'zhangsan',
      priority: null,
    };
    const result = LineageGraphNodeSchema.safeParse(node);
    expect(result.success).toBe(true);
  });

  it('rejects invalid type', () => {
    const node = {
      id: 'foo:1',
      type: 'foo',
      entityId: 1,
      name: 'test',
      depth: 0,
      owner: 'test',
      priority: null,
    };
    const result = LineageGraphNodeSchema.safeParse(node);
    expect(result.success).toBe(false);
  });
});

describe('LineageGraphEdgeSchema', () => {
  it('validates a correct edge', () => {
    const edge = {
      sourceType: 'dataset',
      sourceId: 1,
      targetType: 'metric',
      targetId: 1,
      edgeType: 'derives_from',
    };
    const result = LineageGraphEdgeSchema.safeParse(edge);
    expect(result.success).toBe(true);
  });

  it('rejects invalid edgeType', () => {
    const edge = {
      sourceType: 'dataset',
      sourceId: 1,
      targetType: 'metric',
      targetId: 1,
      edgeType: 'invalid',
    };
    const result = LineageGraphEdgeSchema.safeParse(edge);
    expect(result.success).toBe(false);
  });
});

describe('LineageGraphResultSchema', () => {
  it('validates a complete graph result', () => {
    const result = {
      nodes: [
        { id: 'metric:1', type: 'metric', entityId: 1, name: 'GMV', depth: 0, owner: 'zhangsan', priority: 'core' },
        { id: 'dataset:1', type: 'dataset', entityId: 1, name: 'orders.order_amount', depth: 1, owner: 'zhangsan', priority: null },
      ],
      edges: [
        { sourceType: 'dataset', sourceId: 1, targetType: 'metric', targetId: 1, edgeType: 'derives_from' },
      ],
      startNode: 'metric:1',
      direction: 'upstream',
      maxDepth: 10,
      truncated: false,
      cycleDetected: false,
    };
    const parsed = LineageGraphResultSchema.safeParse(result);
    expect(parsed.success).toBe(true);
  });

  it('rejects result missing required fields', () => {
    const result = {
      nodes: [],
      edges: [],
    };
    const parsed = LineageGraphResultSchema.safeParse(result);
    expect(parsed.success).toBe(false);
  });
});
