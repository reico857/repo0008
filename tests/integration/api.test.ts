import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

const testDbPath = '/app/data/test-api.sqlite';

let app: ReturnType<typeof Fastify>;

describe('API Integration Tests', () => {
  beforeEach(async () => {
    process.env.DB_PATH = testDbPath;
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);

    app = Fastify({ logger: false });
    app.get('/health', async () => ({ status: 'ok', timestamp: new Date().toISOString() }));
    await registerRoutes(app);
  });

  afterEach(async () => {
    await app.close();
    closeDb();
  });

  it('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body.status).toBe('ok');
    expect(body.timestamp).toBeTruthy();
  });

  it('GET /datasets/:id returns camelCase dataset fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/datasets/3' });
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body.data).toMatchObject({
      id: 3,
      datasetName: 'orders',
      fieldName: 'order_amount',
      fieldType: 'DECIMAL',
      isPrimaryKey: false,
    });
    expect(body.data).not.toHaveProperty('field_name');
  });

  it('GET /changes/:id returns camelCase change fields', async () => {
    const res = await app.inject({ method: 'GET', url: '/changes/1' });
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body.data).toMatchObject({
      id: 1,
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 3,
      status: 'pending',
      riskLevel: 'medium',
    });
    expect(body.data).not.toHaveProperty('target_type');
  });

  it('POST /impact/scan returns real downstream impact results', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });
    const body = JSON.parse(res.body);
    const affectedTargets = body.data.results.map((item: { affectedType: string; affectedId: number }) => `${item.affectedType}:${item.affectedId}`);

    expect(res.statusCode).toBe(200);
    expect(body.data).toMatchObject({
      changeRequestId: 1,
      totalAffected: 5,
      metricsAffected: 3,
      datasetsAffected: 0,
      reportsAffected: 2,
      maxDepthReached: 2,
    });
    expect(affectedTargets).toEqual(expect.arrayContaining([
      'metric:1',
      'metric:3',
      'metric:12',
      'report:1',
      'report:5',
    ]));
  });

  it('GET /impact/:changeId/risk-score reflects actual scan results instead of fallback defaults', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });

    const res = await app.inject({ method: 'GET', url: '/impact/1/risk-score' });
    const body = JSON.parse(res.body);

    expect(res.statusCode).toBe(200);
    expect(body.data).toMatchObject({
      changeRequestId: 1,
      riskLevel: 'critical',
      riskScore: 100,
      confirmedCount: 0,
      totalConfirmations: 5,
    });
    expect(body.data.factors.find((item: { factor: string; score: number }) => item.factor === 'confirmation_status')?.score).toBe(20);
  });

  it('PATCH /confirmations/:id drives change status from reviewing to confirmed', async () => {
    await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });

    const confirmationRes = await app.inject({ method: 'GET', url: '/confirmations/change-request/1' });
    const confirmationBody = JSON.parse(confirmationRes.body);

    expect(confirmationRes.statusCode).toBe(200);
    expect(confirmationBody.data).toHaveLength(5);
    expect(confirmationBody.data.every((item: { confirmed: boolean }) => item.confirmed === false)).toBe(true);

    for (const confirmation of confirmationBody.data as Array<{ id: number }>) {
      const patchRes = await app.inject({
        method: 'PATCH',
        url: `/confirmations/${confirmation.id}`,
        payload: { confirmed: true, comment: '已确认' },
      });
      const patchBody = JSON.parse(patchRes.body);

      expect(patchRes.statusCode).toBe(200);
      expect(patchBody.data).toMatchObject({ confirmed: true, comment: '已确认' });
      expect(patchBody.data.confirmedAt).toBeTruthy();
    }

    const changeRes = await app.inject({ method: 'GET', url: '/changes/1' });
    const changeBody = JSON.parse(changeRes.body);
    const riskRes = await app.inject({ method: 'GET', url: '/impact/1/risk-score' });
    const riskBody = JSON.parse(riskRes.body);

    expect(changeRes.statusCode).toBe(200);
    expect(changeBody.data).toMatchObject({ id: 1, status: 'confirmed' });
    expect(riskBody.data).toMatchObject({ confirmedCount: 5, totalConfirmations: 5 });
    expect(riskBody.data.factors.find((item: { factor: string; score: number }) => item.factor === 'confirmation_status')?.score).toBe(0);
  });
});
