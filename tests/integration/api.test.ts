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

  describe('Metrics API', () => {
    it('GET /metrics returns seeded metrics with camelCase fields', async () => {
      const res = await app.inject({ method: 'GET', url: '/metrics' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThanOrEqual(15);
      const first = body.data[0];
      expect(first.name).toBeDefined();
      expect(first.businessDomain).toBeDefined();
      expect(first.priority).toBeDefined();
      expect(first.createdAt).toBeDefined();
      expect(first.business_domain).toBeUndefined();
      expect(first.created_at).toBeUndefined();
    });

    it('GET /metrics/:id returns a metric by id', async () => {
      const res = await app.inject({ method: 'GET', url: '/metrics/1' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.name).toBe('GMV');
      expect(body.data.businessDomain).toBe('电商');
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
      expect(body.data.createdAt).toBeDefined();
    });
  });

  describe('Reports API', () => {
    it('GET /reports returns seeded reports with camelCase', async () => {
      const res = await app.inject({ method: 'GET', url: '/reports' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThanOrEqual(10);
      const first = body.data[0];
      expect(first.name).toBeDefined();
      expect(first.businessDomain).toBeDefined();
      expect(first.business_domain).toBeUndefined();
    });
  });

  describe('Lineage API', () => {
    it('GET /lineage returns edges with camelCase fields', async () => {
      const res = await app.inject({ method: 'GET', url: '/lineage' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThanOrEqual(30);
      const first = body.data[0];
      expect(first.sourceType).toBeDefined();
      expect(first.sourceId).toBeDefined();
      expect(first.targetType).toBeDefined();
      expect(first.targetId).toBeDefined();
      expect(first.edgeType).toBeDefined();
      expect(first.source_type).toBeUndefined();
      expect(first.target_type).toBeUndefined();
    });

    it('GET /lineage/downstream/:type/:id returns correct downstream edges', async () => {
      const res = await app.inject({ method: 'GET', url: '/lineage/downstream/dataset/3' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.length).toBeGreaterThan(0);
      const filtered = body.data.filter((e: any) => e.sourceType === 'dataset' && e.sourceId === 3);
      expect(filtered.length).toBe(body.data.length);
    });
  });

  describe('Changes API', () => {
    it('POST /changes creates a change with camelCase return', async () => {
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
      expect(body.data.riskLevel).toBe('medium');
      expect(body.data.change_type).toBeUndefined();
      expect(body.data.target_type).toBeUndefined();
      expect(body.data.risk_level).toBeUndefined();
    });
  });

  describe('Impact API', () => {
    it('POST /impact/scan scans impact and finds real downstream objects', async () => {
      const res = await app.inject({
        method: 'POST',
        url: '/impact/scan',
        payload: { changeRequestId: 1, maxDepth: 5 },
      });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.changeRequestId).toBe(1);
      expect(body.data.totalAffected).toBeGreaterThan(0);
      expect(body.data.maxDepthReached).toBeGreaterThan(0);
      expect(body.data.metricsAffected).toBeGreaterThanOrEqual(0);
      expect(body.data.datasetsAffected).toBeGreaterThanOrEqual(0);
      expect(body.data.reportsAffected).toBeGreaterThanOrEqual(0);

      expect(body.data.results.length).toBeGreaterThan(0);
      body.data.results.forEach((r: any) => {
        expect(r.affectedType).toBeDefined();
        expect(r.affectedId).toBeGreaterThan(0);
        expect(r.affectedName).toBeDefined();
        expect(r.affectedName.length).toBeGreaterThan(0);
        expect(r.impactDepth).toBeGreaterThan(0);
        expect(r.impactPath.length).toBeGreaterThan(0);
        expect(r.riskScore).toBeGreaterThan(0);
      });
    });

    it('GET /impact/:changeId/risk-score returns scores based on real data', async () => {
      await app.inject({
        method: 'POST',
        url: '/impact/scan',
        payload: { changeRequestId: 2, maxDepth: 5 },
      });
      const res = await app.inject({ method: 'GET', url: '/impact/2/risk-score' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(body.data.changeRequestId).toBe(2);
      expect(body.data.riskScore).toBeGreaterThan(0);
      expect(['low', 'medium', 'high', 'critical']).toContain(body.data.riskLevel);
      expect(body.data.factors.length).toBeGreaterThan(0);
      expect(body.data.totalConfirmations).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Confirmations API', () => {
    it('GET /confirmations returns confirmations with boolean confirmed', async () => {
      const res = await app.inject({ method: 'GET', url: '/confirmations' });
      expect(res.statusCode).toBe(200);
      const body = JSON.parse(res.body);
      expect(Array.isArray(body.data)).toBe(true);
      if (body.data.length > 0) {
        const first = body.data[0];
        expect(first.changeRequestId).toBeDefined();
        expect(first.ownerType).toBeDefined();
        expect(first.ownerName).toBeDefined();
        expect(typeof first.confirmed).toBe('boolean');
        expect(first.change_request_id).toBeUndefined();
      }
    });

    it('PATCH /confirmations/:id updates confirmation with boolean confirmed', async () => {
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
      expect(body.data.confirmedAt).toBeDefined();
    });
  });
});