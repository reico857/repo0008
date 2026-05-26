import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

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

  it('GET /metrics returns seeded metrics with camelCase fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/metrics' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(15);
    const first = body.data[0];
    expect(first.businessDomain).toBeDefined();
    expect(first.name).toBeDefined();
    expect(first.business_domain).toBeUndefined();
  });

  it('GET /metrics/:id returns a metric with correct camelCase', async () => {
    const res = await app.inject({ method: 'GET', url: '/metrics/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.name).toBe('GMV');
    expect(body.data.businessDomain).toBe('电商');
    expect(body.data.owner).toBe('zhangsan');
    expect(body.data.priority).toBe('core');
  });

  it('POST /metrics creates a metric and returns camelCase', async () => {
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
    expect(body.data.businessDomain).toBe('测试域');
  });

  it('GET /reports returns seeded reports with camelCase fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/reports' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(10);
    const first = body.data[0];
    expect(first.businessDomain).toBeDefined();
    expect(first.business_domain).toBeUndefined();
  });

  it('GET /lineage returns edges with camelCase fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThanOrEqual(30);
    const first = body.data[0];
    expect(first.sourceType).toBeDefined();
    expect(first.targetType).toBeDefined();
    expect(first.sourceId).toBeDefined();
    expect(first.targetId).toBeDefined();
    expect(first.source_type).toBeUndefined();
  });

  it('POST /changes creates a change request with camelCase response', async () => {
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
    expect(body.data.changeType).toBe('field_rename');
    expect(body.data.targetType).toBe('dataset');
    expect(body.data.targetId).toBe(1);
    expect(body.data.status).toBe('pending');
  });

  it('POST /impact/scan finds downstream objects based on targetType/targetId', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.totalAffected).toBeGreaterThan(0);
    expect(body.data.results.length).toBeGreaterThan(0);

    const firstResult = body.data.results[0];
    expect(firstResult.affectedType).toBeDefined();
    expect(firstResult.affectedId).toBeDefined();
    expect(firstResult.affectedName).toBeDefined();
    expect(firstResult.riskScore).toBeGreaterThan(0);
    expect(firstResult.impactDepth).toBeGreaterThan(0);
    expect(firstResult.affected_type).toBeUndefined();
  });

  it('GET /impact/:changeId/risk-score returns valid risk score based on real data', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 2, maxDepth: 5 },
    });
    const res = await app.inject({ method: 'GET', url: '/impact/2/risk-score' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.riskScore).toBeGreaterThan(0);
    expect(body.data.riskLevel).toBeDefined();
    expect(['low', 'medium', 'high', 'critical']).toContain(body.data.riskLevel);
    expect(body.data.factors.length).toBeGreaterThan(0);
  });

  it('GET /confirmations returns confirmations with camelCase and boolean confirmed', async () => {
    const res = await app.inject({ method: 'GET', url: '/confirmations' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
    if (body.data.length > 0) {
      const first = body.data[0];
      expect(first.changeRequestId).toBeDefined();
      expect(first.ownerType).toBeDefined();
      expect(first.ownerId).toBeDefined();
      expect(typeof first.confirmed).toBe('boolean');
      expect(first.change_request_id).toBeUndefined();
    }
  });

  it('PATCH /confirmations/:id updates confirmation and returns boolean confirmed', async () => {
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
    expect(body.data.confirmed).toBe(true);
    expect(typeof body.data.confirmed).toBe('boolean');
    expect(body.data.comment).toBe('已确认');
  });

  it('Impact scan creates confirmations for affected owners', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 3, maxDepth: 5 },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.totalAffected).toBeGreaterThan(0);

    const confirmRes = await app.inject({ method: 'GET', url: '/confirmations' });
    const confirmBody = JSON.parse(confirmRes.body);
    const changeConfirmations = confirmBody.data.filter(
      (c: any) => c.changeRequestId === 3
    );
    expect(changeConfirmations.length).toBeGreaterThan(0);
    expect(changeConfirmations[0].ownerName).toBeDefined();
    expect(changeConfirmations[0].confirmed).toBe(false);
  });
});
