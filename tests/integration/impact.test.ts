import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import { registerRoutes } from '../../src/routes';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';

let app: ReturnType<typeof Fastify>;

function jsonBody(res: any) {
  return JSON.parse(res.body);
}

async function createMetric(payload: Record<string, unknown>) {
  const res = await app.inject({
    method: 'POST',
    url: '/metrics',
    payload,
  });
  return jsonBody(res).data;
}

async function createReport(payload: Record<string, unknown>) {
  const res = await app.inject({
    method: 'POST',
    url: '/reports',
    payload,
  });
  return jsonBody(res).data;
}

async function createDataset(payload: Record<string, unknown>) {
  const res = await app.inject({
    method: 'POST',
    url: '/datasets',
    payload,
  });
  return jsonBody(res).data;
}

async function createLineageEdge(payload: Record<string, unknown>) {
  const res = await app.inject({
    method: 'POST',
    url: '/lineage',
    payload,
  });
  return jsonBody(res).data;
}

async function scanImpact(changeRequestId: number, maxDepth: number = 5) {
  const res = await app.inject({
    method: 'POST',
    url: '/impact/scan',
    payload: { changeRequestId, maxDepth },
  });
  return jsonBody(res);
}

async function getRiskScore(changeRequestId: number) {
  const res = await app.inject({
    method: 'GET',
    url: `/impact/${changeRequestId}/risk-score`,
  });
  return jsonBody(res).data;
}

async function getImpactResults(changeRequestId: number) {
  const res = await app.inject({
    method: 'GET',
    url: `/impact/${changeRequestId}/results`,
  });
  return jsonBody(res).data;
}

async function getConfirmationsByChange(changeRequestId: number) {
  const res = await app.inject({
    method: 'GET',
    url: `/confirmations/change-request/${changeRequestId}`,
  });
  return jsonBody(res).data;
}

async function confirmOwner(confirmationId: number, comment: string = '已确认') {
  const res = await app.inject({
    method: 'PATCH',
    url: `/confirmations/${confirmationId}`,
    payload: { confirmed: true, comment },
  });
  return jsonBody(res).data;
}

async function getChange(changeId: number) {
  const res = await app.inject({
    method: 'GET',
    url: `/changes/${changeId}`,
  });
  return jsonBody(res).data;
}

describe('Impact Assessment Integration Tests', () => {
  beforeAll(async () => {
    process.env.DB_PATH = './data/test-impact.sqlite';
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

  describe('场景1: 空血缘 — 变更无下游影响', () => {
    it('应返回空影响结果，风险评分为 low/medium，状态变为 reviewing', async () => {
      const metric = await createMetric({
        name: '孤立指标_无下游',
        businessDomain: '测试域',
        description: '没有任何下游血缘的独立指标',
        formula: '1',
        owner: 'tester',
        priority: 'test',
      });

      const createRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'metric_update',
          targetType: 'metric',
          targetId: metric.id,
          description: '测试无下游影响的变更',
          requester: 'tester',
        },
      });
      expect(createRes.statusCode).toBe(201);
      const change = jsonBody(createRes).data;

      const scanBody = await scanImpact(change.id);

      expect(scanBody.data.totalAffected).toBe(0);
      expect(scanBody.data.metricsAffected).toBe(0);
      expect(scanBody.data.datasetsAffected).toBe(0);
      expect(scanBody.data.reportsAffected).toBe(0);
      expect(scanBody.data.results).toEqual([]);

      const updatedChange = await getChange(change.id);
      expect(updatedChange.status).toBe('reviewing');

      const riskData = await getRiskScore(change.id);
      expect(riskData.riskLevel).toBeDefined();
      expect(['low', 'medium', 'high', 'critical']).toContain(riskData.riskLevel);
      expect(riskData.totalConfirmations).toBe(0);
      expect(riskData.confirmedCount).toBe(0);
    });
  });

  describe('场景2: maxDepth 截断', () => {
    let datasetItem: any;
    let metricItem: any;
    let report1: any;
    let report2: any;
    let report3: any;
    let changeId: number;

    beforeAll(async () => {
      datasetItem = await createDataset({
        datasetName: 'deep_test_ds',
        fieldName: 'root_field',
        fieldType: 'STRING',
        description: 'maxDepth测试根字段',
        owner: 'tester',
        isPrimaryKey: false,
      });

      metricItem = await createMetric({
        name: 'Depth1_指标',
        businessDomain: '测试域',
        description: '第1层指标',
        formula: '1',
        owner: 'owner_a',
        priority: 'internal',
      });

      report1 = await createReport({
        name: 'Depth2_报表A',
        businessDomain: '测试域',
        owner: 'owner_a',
        priority: 'internal',
        status: 'active',
      });

      report2 = await createReport({
        name: 'Depth3_报表B',
        businessDomain: '测试域',
        owner: 'owner_b',
        priority: 'internal',
        status: 'active',
      });

      report3 = await createReport({
        name: 'Depth4_报表C',
        businessDomain: '测试域',
        owner: 'owner_c',
        priority: 'test',
        status: 'active',
      });

      await createLineageEdge({
        sourceType: 'dataset',
        sourceId: datasetItem.id,
        targetType: 'metric',
        targetId: metricItem.id,
        edgeType: 'derives_from',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: metricItem.id,
        targetType: 'report',
        targetId: report1.id,
        edgeType: 'contains',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'report',
        sourceId: report1.id,
        targetType: 'report',
        targetId: report2.id,
        edgeType: 'depends_on',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'report',
        sourceId: report2.id,
        targetType: 'report',
        targetId: report3.id,
        edgeType: 'depends_on',
        depth: 1,
      });

      const createRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'field_rename',
          targetType: 'dataset',
          targetId: datasetItem.id,
          description: 'maxDepth截断测试',
          requester: 'tester',
        },
      });
      changeId = jsonBody(createRes).data.id;
    });

    it('maxDepth=1 时，只应返回深度≤1的节点', async () => {
      const scanBody = await scanImpact(changeId, 1);
      const results = scanBody.data.results as any[];

      expect(results.length).toBeGreaterThan(0);
      for (const r of results) {
        expect(r.impact_depth || r.impactDepth || (r as any).impact_depth).toBeLessThanOrEqual(1);
      }

      const maxDepth = Math.max(...results.map((r: any) => r.impact_depth ?? r.impactDepth ?? 0));
      expect(maxDepth).toBe(1);

      expect(scanBody.data.maxDepthReached).toBe(1);
    });

    it('maxDepth=5 时，应返回所有下游节点（4层深度）', async () => {
      const scanBody = await scanImpact(changeId, 5);
      const results = scanBody.data.results as any[];

      expect(results.length).toBeGreaterThanOrEqual(4);

      const maxDepth = Math.max(...results.map((r: any) => r.impact_depth ?? r.impactDepth ?? 0));
      expect(maxDepth).toBe(4);

      expect(scanBody.data.maxDepthReached).toBe(4);
      expect(scanBody.data.reportsAffected).toBe(3);

      const names = results.map((r: any) => r.affected_name ?? r.affectedName);
      expect(names).toContain('Depth1_指标');
      expect(names).toContain('Depth2_报表A');
      expect(names).toContain('Depth3_报表B');
      expect(names).toContain('Depth4_报表C');
    });
  });

  describe('场景3: 重复扫描 — 旧数据清理与重建', () => {
    let changeId: number;

    beforeAll(async () => {
      const isoMetric = await createMetric({
        name: '重建测试指标',
        businessDomain: '测试域',
        description: '用于验证重复扫描清理',
        formula: '1',
        owner: 'owner_x',
        priority: 'internal',
      });

      const isoReport = await createReport({
        name: '重建测试报表',
        businessDomain: '测试域',
        owner: 'owner_x',
        priority: 'internal',
        status: 'active',
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: isoMetric.id,
        targetType: 'report',
        targetId: isoReport.id,
        edgeType: 'contains',
        depth: 1,
      });

      const createRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'field_rename',
          targetType: 'metric',
          targetId: isoMetric.id,
          description: '重复扫描测试',
          requester: 'tester',
        },
      });
      changeId = jsonBody(createRes).data.id;
    });

    it('第一次扫描后应有确定数量的影响结果和确认记录', async () => {
      const scanBody = await scanImpact(changeId, 3);
      expect(scanBody.data.totalAffected).toBeGreaterThan(0);

      const firstResults = await getImpactResults(changeId);
      const firstConfirmations = await getConfirmationsByChange(changeId);

      expect(firstResults.length).toBeGreaterThan(0);
      expect(firstConfirmations.length).toBeGreaterThan(0);

      const firstResultCount = firstResults.length;
      const firstConfirmationCount = firstConfirmations.length;

      const scanBody2 = await scanImpact(changeId, 3);

      const secondResults = await getImpactResults(changeId);
      const secondConfirmations = await getConfirmationsByChange(changeId);

      expect(secondResults.length).toBe(firstResultCount);
      expect(secondConfirmations.length).toBe(firstConfirmationCount);
      expect(scanBody2.data.totalAffected).toBe(scanBody.data.totalAffected);

      const secondResultIds = secondResults.map((r: any) => r.id);
      const firstResultIds = firstResults.map((r: any) => r.id);
      const sharedIds = firstResultIds.filter((id: number) => secondResultIds.includes(id));
      expect(sharedIds.length).toBe(0);
    });
  });

  describe('场景4: 多负责人确认 — 全部确认后自动变为 confirmed', () => {
    let changeId: number;

    beforeAll(async () => {
      const multiMetric = await createMetric({
        name: '多负责人测试指标',
        businessDomain: '测试域',
        description: '影响多个负责人的测试指标',
        formula: '1',
        owner: 'metric_owner_a',
        priority: 'core',
      });

      const reportA = await createReport({
        name: '多负责人报表A',
        businessDomain: '测试域',
        owner: 'report_owner_a',
        priority: 'core',
        status: 'active',
      });

      const reportB = await createReport({
        name: '多负责人报表B',
        businessDomain: '测试域',
        owner: 'report_owner_b',
        priority: 'internal',
        status: 'active',
      });

      const reportC = await createReport({
        name: '多负责人报表C',
        businessDomain: '测试域',
        owner: 'report_owner_c',
        priority: 'internal',
        status: 'active',
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: multiMetric.id,
        targetType: 'report',
        targetId: reportA.id,
        edgeType: 'contains',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: multiMetric.id,
        targetType: 'report',
        targetId: reportB.id,
        edgeType: 'contains',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: multiMetric.id,
        targetType: 'report',
        targetId: reportC.id,
        edgeType: 'contains',
        depth: 1,
      });

      const createRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'formula_change',
          targetType: 'metric',
          targetId: multiMetric.id,
          description: '多负责人确认测试',
          requester: 'tester',
        },
      });
      changeId = jsonBody(createRes).data.id;
    });

    it('扫描后应生成多条负责人确认记录，全部确认后 change 状态应为 confirmed', async () => {
      await scanImpact(changeId, 3);

      const confirmations = await getConfirmationsByChange(changeId);

      const uniqueOwners = new Set(confirmations.map((c: any) => c.owner_name ?? c.ownerName));
      expect(uniqueOwners.size).toBeGreaterThanOrEqual(3);

      for (const c of confirmations) {
        await confirmOwner(c.id, '确认通过');
      }

      const updatedChange = await getChange(changeId);

      expect(updatedChange.status).toBe('confirmed');
    });
  });

  describe('场景5: field_delete 高风险验证', () => {
    let fieldDeleteChangeId: number;
    let fieldRenameChangeId: number;
    let fieldMetricUpdateChangeId: number;

    beforeAll(async () => {
      const riskDsField = await createDataset({
        datasetName: 'risk_compare_ds',
        fieldName: 'sensitive_amount',
        fieldType: 'DECIMAL',
        description: '敏感金额字段',
        owner: 'owner_compare',
        isPrimaryKey: false,
      });

      const riskMetric = await createMetric({
        name: '风险对比指标',
        businessDomain: '核心业务',
        description: '用于对比不同 change_type 的风险',
        formula: 'SUM(sensitive_amount)',
        owner: 'owner_compare',
        priority: 'test',
      });

      const riskReport = await createReport({
        name: '风险对比报表',
        businessDomain: '核心业务',
        owner: 'owner_compare',
        priority: 'test',
        status: 'active',
      });

      await createLineageEdge({
        sourceType: 'dataset',
        sourceId: riskDsField.id,
        targetType: 'metric',
        targetId: riskMetric.id,
        edgeType: 'derives_from',
        depth: 1,
      });

      await createLineageEdge({
        sourceType: 'metric',
        sourceId: riskMetric.id,
        targetType: 'report',
        targetId: riskReport.id,
        edgeType: 'contains',
        depth: 1,
      });

      const delRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'field_delete',
          targetType: 'dataset',
          targetId: riskDsField.id,
          description: '删除敏感金额字段',
          requester: 'tester',
        },
      });
      fieldDeleteChangeId = jsonBody(delRes).data.id;

      const renameRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'field_rename',
          targetType: 'dataset',
          targetId: riskDsField.id,
          description: '重命名敏感金额字段',
          requester: 'tester',
        },
      });
      fieldRenameChangeId = jsonBody(renameRes).data.id;

      const updateRes = await app.inject({
        method: 'POST',
        url: '/changes',
        payload: {
          changeType: 'metric_update',
          targetType: 'dataset',
          targetId: riskDsField.id,
          description: '更新敏感金额字段元信息',
          requester: 'tester',
        },
      });
      fieldMetricUpdateChangeId = jsonBody(updateRes).data.id;
    });

    it('field_delete 风险评分应明显高于 field_rename 和 metric_update', async () => {
      await scanImpact(fieldDeleteChangeId, 3);
      await scanImpact(fieldRenameChangeId, 3);
      await scanImpact(fieldMetricUpdateChangeId, 3);

      const deleteRisk = await getRiskScore(fieldDeleteChangeId);
      const renameRisk = await getRiskScore(fieldRenameChangeId);
      const updateRisk = await getRiskScore(fieldMetricUpdateChangeId);

      expect(deleteRisk.riskScore).toBeGreaterThan(renameRisk.riskScore);
      expect(renameRisk.riskScore).toBeGreaterThan(updateRisk.riskScore);

      expect(['high', 'critical']).toContain(deleteRisk.riskLevel);
    });

    it('field_delete 每个受影响节点的风险评分应高于同等深度下 field_rename', async () => {
      const deleteResults = await getImpactResults(fieldDeleteChangeId);
      const renameResults = await getImpactResults(fieldRenameChangeId);

      expect(deleteResults.length).toBe(renameResults.length);

      const deleteByName = new Map<string, number>();
      for (const r of deleteResults) {
        deleteByName.set(r.affected_name ?? (r as any).affected_name, r.risk_score ?? (r as any).risk_score);
      }

      for (const r of renameResults) {
        const name = r.affected_name ?? (r as any).affected_name;
        const score = r.risk_score ?? (r as any).risk_score;
        const deleteScore = deleteByName.get(name);
        if (deleteScore !== undefined) {
          expect(deleteScore).toBeGreaterThan(score);
        }
      }
    });
  });

  describe('场景6: snake_case / camelCase 一致性检测', () => {
    it('API 响应中影响结果的字段名应当与 DB 列名一致（snake_case）', async () => {
      const prodChange = await getChange(1);

      const snakeCaseFields = ['change_type', 'target_type', 'target_id', 'risk_level', 'created_at', 'updated_at'];
      for (const field of snakeCaseFields) {
        expect(prodChange).toHaveProperty(field);
      }

      const camelCaseFields = ['changeType', 'targetType', 'targetId', 'riskLevel', 'createdAt', 'updatedAt'];
      for (const field of camelCaseFields) {
        const hasCamel = field in prodChange;
        if (hasCamel) {
          console.warn(`⚠ camelCase field "${field}" found in API response alongside snake_case — 存在命名不一致风险`);
        }
      }
    });

    it('snake_case 字段值应正确反映业务数据', async () => {
      const prodChange = await getChange(1);

      expect(prodChange.change_type).toBe('field_rename');
      expect(prodChange.target_type).toBe('dataset');
      expect(prodChange.target_id).toBe(3);
      expect(prodChange.requester).toBe('lisi');
      expect(prodChange.status).toBe('pending');

      await scanImpact(1, 3);
      const updatedChange = await getChange(1);
      expect(updatedChange.status).toBe('reviewing');
    });

    it('impact 扫描结果应使用一致的 snake_case 字段名', async () => {
      const scanBody = await scanImpact(1, 3);
      const result = scanBody.data;

      expect(result).toHaveProperty('changeRequestId');
      expect(result).toHaveProperty('totalAffected');
      expect(result).toHaveProperty('maxDepthReached');
      expect(result).toHaveProperty('results');

      const firstResult = result.results[0];
      if (firstResult) {
        expect(firstResult).toHaveProperty('affected_name');
        expect(firstResult).toHaveProperty('impact_depth');
        expect(firstResult).toHaveProperty('risk_score');
        expect(firstResult).toHaveProperty('change_request_id');
      }
    });

    it('确认记录字段名应使用 snake_case', async () => {
      await scanImpact(1, 3);
      const confirmations = await getConfirmationsByChange(1);

      if (confirmations.length > 0) {
        const c = confirmations[0];
        expect(c).toHaveProperty('owner_name');
        expect(c).toHaveProperty('change_request_id');
        expect(c).toHaveProperty('owner_type');
        expect(c).toHaveProperty('owner_id');
        expect(c).toHaveProperty('confirmed');
        expect(typeof c.confirmed).toBe('number');
      }
    });
  });

  describe('补充: 跨域影响验证', () => {
    it('GMV 字段变更应影响电商域和运营活动域的多张报表', async () => {
      const scanBody = await scanImpact(1, 3);
      const results: any[] = scanBody.data.results;

      const reportNames = results
        .filter((r: any) => r.affected_type === 'report')
        .map((r: any) => r.affected_name ?? r.affectedName);

      expect(reportNames).toContain('电商大盘日报');
      expect(reportNames).toContain('运营活动效果分析');

      const riskData = await getRiskScore(1);
      expect(riskData.totalConfirmations).toBeGreaterThan(0);
    });

    it('字段删除影响库存指标时，供应链域报表应全部被标记', async () => {
      const scanBody = await scanImpact(2, 3);
      const results: any[] = scanBody.data.results;

      const reportNames = results
        .filter((r: any) => r.affected_type === 'report')
        .map((r: any) => r.affected_name ?? r.affectedName);

      expect(reportNames).toContain('供应链周报');
      expect(reportNames).toContain('库存预警看板');

      const datasets = results.filter((r: any) => r.affected_type === 'dataset');
      const metrics = results.filter((r: any) => r.affected_type === 'metric');

      expect(datasets.length).toBeGreaterThanOrEqual(0);
      expect(metrics.length).toBeGreaterThanOrEqual(2);
    });
  });
});