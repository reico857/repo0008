import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';
import { LineageGraphResponseSchema } from '../../src/schemas/lineage.schema';

let app: ReturnType<typeof Fastify>;

describe('API Integration Tests', () => {
  beforeAll(async () => {
    process.env.DB_PATH = './data/test.sqlite';
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
    app = Fastify({ logger: false });
    app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));
    await registerRoutes(app);
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  it('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.status).toBe('ok');
  });

  it('GET /metrics returns seeded metrics', async () => {
    const res = await app.inject({ method: 'GET', url: '/metrics' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(15);
  });

  it('GET /metrics/:id returns a metric', async () => {
    const res = await app.inject({ method: 'GET', url: '/metrics/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.name).toBe('GMV');
  });

  it('POST /metrics creates a metric', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/metrics',
      payload: {
        name: '测试指标',
        businessDomain: '测试域',
        description: '测试描述',
        formula: '1+1',
        owner: 'tester',
        priority: 'test',
      },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.name).toBe('测试指标');
  });

  it('GET /reports returns seeded reports', async () => {
    const res = await app.inject({ method: 'GET', url: '/reports' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(10);
  });

  it('GET /lineage returns edges', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(30);
  });

  it('GET /lineage/graph defaults to downstream graph and preserves legacy data field', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/dataset/3' });
    expect(res.statusCode).toBe(200);

    const body = LineageGraphResponseSchema.parse(JSON.parse(res.body));
    expect(body.direction).toBe('downstream');
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.startNode).toMatchObject({ type: 'dataset', id: 3, name: 'orders.order_amount', owner: 'zhangsan', depth: 0 });
    expect(body.nodes.some(node => node.type === 'metric' && node.name === 'GMV')).toBe(true);
    expect(body.edges.some(edge => edge.sourceType === 'dataset' && edge.sourceId === 3)).toBe(true);
  });

  it('GET /lineage/graph supports upstream and maxDepth for frontend graph consumption', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/report/5?direction=upstream&maxDepth=2' });
    expect(res.statusCode).toBe(200);

    const body = LineageGraphResponseSchema.parse(JSON.parse(res.body));
    expect(body.direction).toBe('upstream');
    expect(body.maxDepth).toBe(2);
    expect(body.truncated).toBe(true);
    expect(body.startNode).toMatchObject({ type: 'report', id: 5, name: '运营活动效果分析', owner: 'zhangsan', priority: 'internal', depth: 0 });
    expect(body.nodes.some(node => node.type === 'metric' && node.name === 'GMV')).toBe(true);
    expect(body.nodes.some(node => node.type === 'dataset' && node.name === 'orders.order_amount')).toBe(true);
    expect(body.edges.some(edge => edge.sourceType === 'metric' && edge.targetType === 'report' && edge.targetId === 5)).toBe(true);
  });

  it('GET /lineage/graph rejects invalid query parameters', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/graph/dataset/3?direction=sideways' });
    expect(res.statusCode).toBe(400);
  });

  it('POST /changes creates a change request', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'field_rename',
        targetType: 'dataset',
        targetId: 1,
        description: '测试变更',
        requester: 'tester',
      },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.change_type || body.data.changeType).toBe('field_rename');
  });

  it('POST /impact/scan scans impact', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.totalAffected).toBeGreaterThanOrEqual(0);
  });

  it('GET /impact/:changeId/risk-score returns risk score', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 2, maxDepth: 5 },
    });
    const res = await app.inject({ method: 'GET', url: '/impact/2/risk-score' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.riskScore).toBeGreaterThanOrEqual(0);
    expect(body.data.riskLevel).toBeDefined();
  });

  it('GET /confirmations returns confirmations', async () => {
    const res = await app.inject({ method: 'GET', url: '/confirmations' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('PATCH /confirmations/:id updates confirmation', async () => {
    const listRes = await app.inject({ method: 'GET', url: '/confirmations' });
    const listBody = JSON.parse(listRes.body);
    if (listBody.data.length === 0) return;
    const id = listBody.data[0].id;
    const res = await app.inject({
      method: 'PATCH',
      url: `/confirmations/${id}`,
      payload: { confirmed: true, comment: '已确认' },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.confirmed).toBe(1);
  });
});
