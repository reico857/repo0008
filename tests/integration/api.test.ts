import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { closeDb, resetDb } from '../../src/db/connection';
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

  it('POST /changes returns camelCase domain fields', async () => {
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
    expect(body.data.targetId).toBe(1);
    expect(body.data).not.toHaveProperty('change_type');
  });

  it('POST /impact/scan returns impact results with unified domain shape', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.totalAffected).toBeGreaterThan(0);
    expect(body.data.maxDepthReached).toBeGreaterThan(0);
    expect(Array.isArray(body.data.results)).toBe(true);
    expect(body.data.results[0]).toHaveProperty('affectedType');
    expect(body.data.results[0]).not.toHaveProperty('affected_type');
  });

  it('GET /impact/:changeId/results returns camelCase impact records', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 2, maxDepth: 5 },
    });

    const res = await app.inject({ method: 'GET', url: '/impact/2/results' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
    expect(body.data[0]).toHaveProperty('changeRequestId');
    expect(body.data[0]).toHaveProperty('impactDepth');
    expect(body.data[0]).not.toHaveProperty('change_request_id');
  });

  it('GET /impact/:changeId/risk-score returns risk score summary', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 3, maxDepth: 5 },
    });

    const res = await app.inject({ method: 'GET', url: '/impact/3/risk-score' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.riskScore).toBeGreaterThanOrEqual(0);
    expect(body.data.riskLevel).toBeDefined();
    expect(Array.isArray(body.data.factors)).toBe(true);
  });

  it('GET /confirmations returns mapped boolean fields', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });

    const res = await app.inject({ method: 'GET', url: '/confirmations' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
    expect(typeof body.data[0].confirmed).toBe('boolean');
  });

  it('PATCH /confirmations/:id updates confirmation with boolean response', async () => {
    const listRes = await app.inject({ method: 'GET', url: '/confirmations' });
    const listBody = JSON.parse(listRes.body);
    const id = listBody.data[0].id;

    const res = await app.inject({
      method: 'PATCH',
      url: `/confirmations/${id}`,
      payload: { confirmed: true, comment: '已确认' },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.confirmed).toBe(true);
    expect(body.data.comment).toBe('已确认');
  });

  it('POST /impact/scan validates request body with unified error format', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 'bad-id' },
    });

    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Invalid request body');
  });

  it('GET /impact/:changeId/risk-score returns 404 with unified error format', async () => {
    const res = await app.inject({ method: 'GET', url: '/impact/9999/risk-score' });
    expect(res.statusCode).toBe(404);
    const body = JSON.parse(res.body);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.error.message).toContain('Change request 9999 not found');
  });

  it('GET /lineage/downstream/:type/:id validates params', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/downstream/invalid/1' });
    expect(res.statusCode).toBe(400);
    const body = JSON.parse(res.body);
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.message).toBe('Invalid type');
  });
});
