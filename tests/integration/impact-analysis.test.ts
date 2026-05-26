import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

let app: ReturnType<typeof Fastify>;

describe('报表血缘影响评估 API - 核心业务场景', () => {
  beforeAll(async () => {
    process.env.DB_PATH = './data/impact-test.sqlite';
    app = Fastify({ logger: false });
    await registerRoutes(app);
  });

  beforeEach(async () => {
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
  });

  afterAll(async () => {
    await app.close();
    closeDb();
  });

  async function createChangeRequest(payload: any) {
    const res = await app.inject({
      method: 'POST',
      url: '/changes',
      payload
    });
    expect(res.statusCode).toBe(201);
    return JSON.parse(res.body).data;
  }

  async function scanImpact(changeRequestId: number, maxDepth: number = 5) {
    const res = await app.inject({
      method: 'POST',
      url: '/impact/scan',
      payload: { changeRequestId, maxDepth }
    });
    expect(res.statusCode).toBe(200);
    return JSON.parse(res.body).data;
  }

  async function getRiskScore(changeRequestId: number) {
    const res = await app.inject({
      method: 'GET',
      url: `/impact/${changeRequestId}/risk-score`
    });
    expect(res.statusCode).toBe(200);
    return JSON.parse(res.body).data;
  }

  async function getChangeRequest(changeRequestId: number) {
    const res = await app.inject({
      method: 'GET',
      url: `/changes/${changeRequestId}`
    });
    expect(res.statusCode).toBe(200);
    return JSON.parse(res.body).data;
  }

  async function getConfirmations(changeRequestId: number) {
    const allRes = await app.inject({ method: 'GET', url: '/confirmations' });
    const all = JSON.parse(allRes.body).data;
    return all.filter((c: any) => c.changeRequestId === changeRequestId);
  }

  async function updateConfirmation(id: number, confirmed: boolean, comment?: string) {
    const res = await app.inject({
      method: 'PATCH',
      url: `/confirmations/${id}`,
      payload: { confirmed, comment }
    });
    expect(res.statusCode).toBe(200);
    return JSON.parse(res.body).data;
  }

  it('场景 1: 没有下游血缘时，影响结果为空，风险评分和状态符合预期', async () => {
    // 创建一个不影响任何内容的变更 - 使用一个没有下游血缘的报表
    const change = await createChangeRequest({
      changeType: 'metric_update',
      targetType: 'report',
      targetId: 10, // 测试报表，没有下游血缘
      description: '测试无下游血缘的变更',
      requester: 'tester'
    });

    // 执行扫描
    const scanResult = await scanImpact(change.id);

    // 验证结果为空
    expect(scanResult.totalAffected).toBe(0);
    expect(scanResult.metricsAffected).toBe(0);
    expect(scanResult.datasetsAffected).toBe(0);
    expect(scanResult.reportsAffected).toBe(0);
    expect(scanResult.results).toHaveLength(0);

    // 验证状态和风险
    const updatedChange = await getChangeRequest(change.id);
    expect(updatedChange.status).toBe('reviewing');
    expect(updatedChange.riskLevel).toBeDefined();

    // 验证风险评分
    const risk = await getRiskScore(change.id);
    expect(risk.riskScore).toBeGreaterThanOrEqual(0);
    expect(risk.totalConfirmations).toBe(0); // 没有需要确认的负责人
  });

  it('场景 2: 设置 maxDepth 截断时，返回结果仅包含深度范围内的节点', async () => {
    // 创建一个会影响多个层级的变更 - 使用 dataset 3 (order_amount)，
    // 它有 metric 1 (GMV) -> metric 3 (客单价) -> report 1 (电商大盘日报)
    const change = await createChangeRequest({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 3,
      description: '测试深度截断',
      requester: 'tester'
    });

    // 第一次扫描: maxDepth = 1
    const result1 = await scanImpact(change.id, 1);
    const depths1 = result1.results.map((r: any) => r.impactDepth);
    expect(Math.max(...depths1)).toBeLessThanOrEqual(1);

    // 验证第一个深度包含的内容
    const affectedTypes1 = result1.results.map((r: any) => r.affectedType);
    expect(affectedTypes1).toContain('metric'); // 应该包含直接依赖的 metric

    // 第二次扫描: maxDepth = 2
    const result2 = await scanImpact(change.id, 2);
    const depths2 = result2.results.map((r: any) => r.impactDepth);
    expect(Math.max(...depths2)).toBeLessThanOrEqual(2);
    expect(result2.totalAffected).toBeGreaterThanOrEqual(result1.totalAffected);

    // 验证第二个深度包含更多内容
    const affectedTypes2 = result2.results.map((r: any) => r.affectedType);
    expect(affectedTypes2).toContain('report'); // 应该包含 report
  });

  it('场景 3: 同一变更多次执行扫描时，旧结果被正确清理重建', async () => {
    const change = await createChangeRequest({
      changeType: 'field_delete',
      targetType: 'dataset',
      targetId: 3,
      description: '测试多次扫描',
      requester: 'tester'
    });

    // 第一次扫描
    const result1 = await scanImpact(change.id);
    const confirmations1 = await getConfirmations(change.id);

    // 第二次扫描
    const result2 = await scanImpact(change.id);
    const confirmations2 = await getConfirmations(change.id);

    // 验证两次扫描的结果数量一致（说明旧的被清理了）
    expect(result2.totalAffected).toBe(result1.totalAffected);
    expect(confirmations2.length).toBe(confirmations1.length);

    // 验证结果都是新创建的（id 不同）
    const ids1 = result1.results.map((r: any) => r.id);
    const ids2 = result2.results.map((r: any) => r.id);
    for (const id1 of ids1) {
      expect(ids2).not.toContain(id1); // 旧的 id 不应该出现在新结果中
    }
  });

  it('场景 4: 影响多个报表负责人时，生成多条确认记录，全部确认后状态变为 confirmed', async () => {
    // 创建一个影响多个负责人的变更 - 使用 dataset 3，它影响多个报表
    const change = await createChangeRequest({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 3,
      description: '测试多负责人确认',
      requester: 'tester'
    });

    // 执行扫描
    await scanImpact(change.id);

    // 获取确认记录
    let confirmations = await getConfirmations(change.id);
    expect(confirmations.length).toBeGreaterThan(1); // 应该有多个确认记录

    // 验证每个确认的初始状态
    for (const conf of confirmations) {
      expect(conf.confirmed).toBe(false); // 未确认
    }

    // 验证变更状态
    let currentChange = await getChangeRequest(change.id);
    expect(currentChange.status).toBe('reviewing');

    // 逐个确认
    for (const conf of confirmations) {
      await updateConfirmation(conf.id, true, '已确认');
    }

    // 验证最终状态
    currentChange = await getChangeRequest(change.id);
    expect(currentChange.status).toBe('confirmed');

    // 验证确认状态
    confirmations = await getConfirmations(change.id);
    for (const conf of confirmations) {
      expect(conf.confirmed).toBe(true);
    }
  });

  it('场景 5: field_delete 命中核心报表时，产生明显更高的风险等级', async () => {
    // 1. 创建一个 field_delete 变更，影响核心报表
    const deleteChange = await createChangeRequest({
      changeType: 'field_delete',
      targetType: 'dataset',
      targetId: 3, // order_amount，影响核心报表
      description: '删除关键字段',
      requester: 'tester'
    });
    await scanImpact(deleteChange.id);
    const deleteRisk = await getRiskScore(deleteChange.id);

    // 2. 创建一个安全的变更 (metric_update) 做对比
    const safeChange = await createChangeRequest({
      changeType: 'metric_update',
      targetType: 'report',
      targetId: 10, // 测试报表
      description: '安全的更新',
      requester: 'tester'
    });
    await scanImpact(safeChange.id);
    const safeRisk = await getRiskScore(safeChange.id);

    // 3. 验证 field_delete 风险更高
    expect(deleteRisk.riskScore).toBeGreaterThan(safeRisk.riskScore);

    // 4. 验证 field_delete 命中核心报表时风险等级高
    expect(deleteRisk.riskLevel).toBeDefined();
    const riskLevels = ['low', 'medium', 'high', 'critical'];
    expect(riskLevels.indexOf(deleteRisk.riskLevel)).toBeGreaterThanOrEqual(
      riskLevels.indexOf('high')
    );
  });

  it('场景 6: 正确处理 snake_case 和 camelCase 转换，确保业务数据一致性', async () => {
    // 创建变更
    const change = await createChangeRequest({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 3,
      description: '测试字段名转换',
      requester: 'tester'
    });

    // 扫描
    await scanImpact(change.id);

    // 获取变更 - 验证返回的是 camelCase
    const changeResult = await getChangeRequest(change.id);
    expect(changeResult.changeType).toBe('field_rename'); // 字符串值保持原样
    expect(changeResult.targetType).toBe('dataset');
    expect(changeResult.status).toBe('reviewing');
    // 验证没有 snake_case 字段
    expect(changeResult).not.toHaveProperty('change_type');
    expect(changeResult).not.toHaveProperty('target_type');
    expect(changeResult).not.toHaveProperty('created_at');

    // 获取影响结果 - 验证也是 camelCase
    const impactRes = await app.inject({
      method: 'GET',
      url: `/impact/${change.id}/results`
    });
    const impacts = JSON.parse(impactRes.body).data;
    if (impacts.length > 0) {
      expect(impacts[0]).not.toHaveProperty('affected_type');
      expect(impacts[0]).not.toHaveProperty('impact_depth');
      expect(impacts[0]).toHaveProperty('affectedType');
      expect(impacts[0]).toHaveProperty('impactDepth');
    }
  });
});
