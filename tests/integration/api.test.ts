import fs from 'fs';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

let app: ReturnType<typeof Fastify>;

function parseBody<T>(body: string): T {
  return JSON.parse(body) as T;
}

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

  it('测试环境按 DB_PATH 初始化数据库', () => {
    expect(fs.existsSync('./data/test.sqlite')).toBe(true);
  });

  it('GET /health returns ok', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    const body = parseBody<{ status: string }>(res.body);
    expect(body.status).toBe('ok');
  });

  it('GET /metrics/:id 返回 camelCase 指标对象', async () => {
    const res = await app.inject({ method: 'GET', url: '/metrics/1' });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{ data: Record<string, unknown> }>(res.body);
    expect(body.data).toMatchObject({
      id: 1,
      name: 'GMV',
      businessDomain: '电商',
      owner: 'zhangsan',
      priority: 'core',
    });
    expect('business_domain' in body.data).toBe(false);
  });

  it('GET /lineage/downstream/dataset/3 基于真实 targetType 和 targetId 返回下游边', async () => {
    const res = await app.inject({ method: 'GET', url: '/lineage/downstream/dataset/3' });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{ data: Array<Record<string, unknown>> }>(res.body);
    const downstreamTargets = body.data
      .map(edge => `${edge.targetType}:${edge.targetId}`)
      .sort();

    expect(downstreamTargets).toEqual(['metric:1', 'metric:12', 'report:1', 'report:5']);
    expect(body.data[0]).toHaveProperty('sourceType', 'dataset');
    expect('source_type' in body.data[0]).toBe(false);
  });

  it('POST /changes 创建稳定的 camelCase 变更对象', async () => {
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

    const body = parseBody<{ data: Record<string, unknown> }>(res.body);
    expect(body.data).toMatchObject({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      status: 'pending',
      riskLevel: 'medium',
    });
    expect('change_type' in body.data).toBe(false);
  });

  it('POST /impact/scan 为变更 1 生成真实影响结果和风险状态', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId: 1, maxDepth: 5 },
    });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{
      data: {
        totalAffected: number;
        metricsAffected: number;
        datasetsAffected: number;
        reportsAffected: number;
        maxDepthReached: number;
        results: Array<{ affectedType: string; affectedId: number; affectedName: string }>;
      };
    }>(res.body);

    expect(body.data.totalAffected).toBe(5);
    expect(body.data.metricsAffected).toBe(3);
    expect(body.data.datasetsAffected).toBe(0);
    expect(body.data.reportsAffected).toBe(2);
    expect(body.data.maxDepthReached).toBe(2);
    expect(body.data.results.map(result => `${result.affectedType}:${result.affectedId}`).sort()).toEqual([
      'metric:1',
      'metric:12',
      'metric:3',
      'report:1',
      'report:5',
    ]);
    expect(body.data.results.map(result => result.affectedName).sort()).toEqual([
      'GMV',
      'LTV',
      '客单价',
      '电商大盘日报',
      '运营活动效果分析',
    ]);
  });

  it('GET /impact/1/results 返回可供 service 使用的稳定 camelCase 结果', async () => {
    const res = await app.inject({ method: 'GET', url: '/impact/1/results' });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{
      data: Array<{ affectedType: string; affectedId: number; impactDepth: number; riskScore: number }>;
    }>(res.body);

    expect(body.data.map(result => `${result.affectedType}:${result.affectedId}`).sort()).toEqual([
      'metric:1',
      'metric:12',
      'metric:3',
      'report:1',
      'report:5',
    ]);
    expect(body.data.find(result => result.affectedType === 'metric' && result.affectedId === 3)?.impactDepth).toBe(2);
    expect(body.data.every(result => result.riskScore > 0)).toBe(true);
  });

  it('GET /impact/1/risk-score 使用真实字段计算风险而不是回退默认值', async () => {
    const res = await app.inject({ method: 'GET', url: '/impact/1/risk-score' });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{
      data: {
        riskScore: number;
        riskLevel: string;
        confirmedCount: number;
        totalConfirmations: number;
        factors: Array<{ factor: string; weight: number; score: number }>;
      };
    }>(res.body);

    expect(body.data.riskScore).toBe(100);
    expect(body.data.riskLevel).toBe('critical');
    expect(body.data.confirmedCount).toBe(0);
    expect(body.data.totalConfirmations).toBe(5);
    expect(body.data.factors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ factor: 'core_reports', weight: 1, score: 15 }),
        expect.objectContaining({ factor: 'internal_reports', weight: 1, score: 6 }),
        expect.objectContaining({ factor: 'impact_depth', weight: 1, score: 16 }),
        expect.objectContaining({ factor: 'confirmation_status', weight: 1, score: 20 }),
      ])
    );
  });

  it('GET /confirmations/change-request/1 返回真实确认对象并保持 boolean confirmed', async () => {
    const res = await app.inject({ method: 'GET', url: '/confirmations/change-request/1' });
    expect(res.statusCode).toBe(200);

    const body = parseBody<{
      data: Array<{ ownerType: string; ownerId: number; confirmed: boolean; ownerName: string }>;
    }>(res.body);

    expect(body.data.map(item => `${item.ownerType}:${item.ownerId}`).sort()).toEqual([
      'metric:1',
      'metric:12',
      'metric:3',
      'report:1',
      'report:5',
    ]);
    expect(body.data.every(item => item.confirmed === false)).toBe(true);
    expect(body.data.every(item => typeof item.confirmed === 'boolean')).toBe(true);
  });

  it('PATCH /confirmations/:id 驱动确认状态和变更状态流转', async () => {
    const listRes = await app.inject({ method: 'GET', url: '/confirmations/change-request/1' });
    const listBody = parseBody<{
      data: Array<{ id: number; ownerType: string; ownerId: number; confirmed: boolean }>;
    }>(listRes.body);

    for (const confirmation of listBody.data) {
      const res = await app.inject({
        method: 'PATCH',
        url: `/confirmations/${confirmation.id}`,
        payload: { confirmed: true, comment: '已确认' },
      });
      expect(res.statusCode).toBe(200);
      const body = parseBody<{ data: { confirmed: boolean; comment: string; confirmedAt: string | null } }>(res.body);
      expect(body.data.confirmed).toBe(true);
      expect(body.data.comment).toBe('已确认');
      expect(body.data.confirmedAt).not.toBeNull();
    }

    const changeRes = await app.inject({ method: 'GET', url: '/changes/1' });
    const changeBody = parseBody<{ data: { status: string } }>(changeRes.body);
    expect(changeBody.data.status).toBe('confirmed');

    const riskRes = await app.inject({ method: 'GET', url: '/impact/1/risk-score' });
    const riskBody = parseBody<{ data: { confirmedCount: number; totalConfirmations: number } }>(riskRes.body);
    expect(riskBody.data.confirmedCount).toBe(5);
    expect(riskBody.data.totalConfirmations).toBe(5);

    const revertRes = await app.inject({
      method: 'PATCH',
      url: `/confirmations/${listBody.data[0].id}`,
      payload: { confirmed: false, comment: '撤回确认' },
    });
    expect(revertRes.statusCode).toBe(200);

    const revertedChangeRes = await app.inject({ method: 'GET', url: '/changes/1' });
    const revertedChangeBody = parseBody<{ data: { status: string } }>(revertedChangeRes.body);
    expect(revertedChangeBody.data.status).toBe('reviewing');
  });
});
