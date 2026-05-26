import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

let app: ReturnType<typeof Fastify>;

describe('Lineage Graph API Integration Tests', () => {
  beforeAll(async () => {
    process.env.DB_PATH = './data/test-graph.sqlite';
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
    app = Fastify({ logger: false });
    await registerRoutes(app);
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  it('GET /lineage/graph/metric/1 returns graph with default params', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    expect(graph.nodes).toBeDefined();
    expect(graph.edges).toBeDefined();
    expect(graph.startNode).toBe('metric:1');
    expect(graph.direction).toBe('downstream');
    expect(graph.maxDepth).toBe(10);
    expect(graph.truncated).toBe(false);
    expect(typeof graph.cycleDetected).toBe('boolean');
  });

  it('GET /lineage/graph/metric/1 with direction=upstream', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=upstream' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    expect(graph.direction).toBe('upstream');
    expect(graph.startNode).toBe('metric:1');
    const upstreamNodeTypes = graph.nodes.map((n: any) => n.type);
    expect(upstreamNodeTypes).toContain('dataset');
  });

  it('GET /lineage/graph/metric/1 with direction=both', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=both' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    expect(graph.direction).toBe('both');
    const nodeTypes = graph.nodes.map((n: any) => n.type);
    expect(nodeTypes).toContain('dataset');
    expect(nodeTypes).toContain('report');
  });

  it('GET /lineage/graph/dataset/1 with maxDepth=1', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/dataset/1?maxDepth=1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    expect(graph.maxDepth).toBe(1);
    const maxNodeDepth = Math.max(...graph.nodes.map((n: any) => n.depth));
    expect(maxNodeDepth).toBeLessThanOrEqual(1);
  });

  it('GET /lineage/graph/metric/1 nodes have required fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=both' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    for (const node of graph.nodes) {
      expect(node).toHaveProperty('id');
      expect(node).toHaveProperty('type');
      expect(node).toHaveProperty('entityId');
      expect(node).toHaveProperty('name');
      expect(node).toHaveProperty('depth');
      expect(node).toHaveProperty('owner');
      expect(node).toHaveProperty('priority');
      expect(['metric', 'dataset', 'report']).toContain(node.type);
    }
  });

  it('GET /lineage/graph/metric/1 edges have required fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=both' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    for (const edge of graph.edges) {
      expect(edge).toHaveProperty('sourceType');
      expect(edge).toHaveProperty('sourceId');
      expect(edge).toHaveProperty('targetType');
      expect(edge).toHaveProperty('targetId');
      expect(edge).toHaveProperty('edgeType');
      expect(['depends_on', 'derives_from', 'contains']).toContain(edge.edgeType);
    }
  });

  it('GET /lineage/graph/metric/1 with maxDepth=1 truncates graph', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=downstream&maxDepth=1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    expect(graph.truncated).toBe(true);
  });

  it('GET /lineage/graph with invalid direction returns 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?direction=invalid' });
    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.error).toBeDefined();
  });

  it('GET /lineage/graph with invalid maxDepth returns 400', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/metric/1?maxDepth=0' });
    expect(res.statusCode).toBe(400);
  });

  it('GET /lineage/graph/report/1 resolves node metadata', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/report/1?direction=upstream' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    const graph = body.data;
    const reportNode = graph.nodes.find((n: any) => n.id === 'report:1');
    expect(reportNode).toBeDefined();
    expect(reportNode.name).toBe('电商大盘日报');
    expect(reportNode.owner).toBe('zhangsan');
    expect(reportNode.priority).toBe('core');
  });

  it('existing downstream endpoint still works', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/downstream/metric/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('existing upstream endpoint still works', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/upstream/metric/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
  });
});
