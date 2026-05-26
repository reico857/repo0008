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
    expect(body.data.changeType).toBe('field_rename');
    expect(body.data.status).toBe('pending');
  });

  it('GET /changes/:id returns a change', async () => {
    const res = await app.inject({ method: 'GET', url: '/changes/1' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.changeType).toBeDefined();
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
    expect(body.data.confirmed).toBe(true);
  });

  it('GET /changes returns list of changes', async () => {
    const res = await app.inject({ method: 'GET', url: '/changes' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
  });

  it('DELETE /changes/:id deletes a change', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/changes',
      payload: {
        changeType: 'metric_update',
        targetType: 'metric',
        targetId: 1,
        description: 'to be deleted',
        requester: 'tester',
      },
    });
    const created = JSON.parse(createRes.body);
    const id = created.data.id;

    const deleteRes = await app.inject({ method: 'DELETE', url: `/changes/${id}` });
    expect(deleteRes.statusCode).toBe(204);

    const getRes = await app.inject({ method: 'GET', url: `/changes/${id}` });
    expect(getRes.statusCode).toBe(404);
  });
});