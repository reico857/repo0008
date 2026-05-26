import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Fastify, { FastifyInstance } from 'fastify';
import { registerRoutes } from '../../src/routes';
import { closeDb, getDb, resetDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';
import { config } from '../../src/config';

let app: FastifyInstance;
let sequence = 0;

const TEST_DB_PATH = '/app/data/test-impact-api.sqlite';

async function buildTestApp() {
  process.env.DB_PATH = TEST_DB_PATH;
  (config as any).dbPath = TEST_DB_PATH;

  const db = resetDb();
  runMigrations(db);
  seedDatabase(db);

  const fastify = Fastify({ logger: false });
  await registerRoutes(fastify);
  return fastify;
}

function parseData<T>(body: string): { data: T } {
  return JSON.parse(body) as { data: T };
}

function insertMetric(owner: string, priority: 'core' | 'internal' | 'test' = 'internal') {
  sequence += 1;
  const result = getDb().prepare(
    'INSERT INTO metric_definition (name, business_domain, description, formula, owner, priority) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`自定义指标-${sequence}`, '测试域', `自定义指标描述-${sequence}`, `formula_${sequence}`, owner, priority);

  return Number(result.lastInsertRowid);
}

function insertDatasetField(owner: string) {
  sequence += 1;
  const result = getDb().prepare(
    'INSERT INTO dataset_field (dataset_name, field_name, field_type, description, owner, is_primary_key) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`custom_dataset_${sequence}`, `custom_field_${sequence}`, 'STRING', `自定义字段-${sequence}`, owner, 0);

  return Number(result.lastInsertRowid);
}

function insertReport(owner: string, priority: 'core' | 'internal' | 'test') {
  sequence += 1;
  const result = getDb().prepare(
    'INSERT INTO dashboard_report (name, business_domain, owner, priority, status) VALUES (?, ?, ?, ?, ?)'
  ).run(`自定义报表-${sequence}`, '测试域', owner, priority, 'active');

  return Number(result.lastInsertRowid);
}

function insertLineage(
  sourceType: 'metric' | 'dataset' | 'report',
  sourceId: number,
  targetType: 'metric' | 'dataset' | 'report',
  targetId: number,
  edgeType: 'depends_on' | 'derives_from' | 'contains' = 'contains'
) {
  getDb().prepare(
    'INSERT INTO lineage_edge (source_type, source_id, target_type, target_id, edge_type, depth) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(sourceType, sourceId, targetType, targetId, edgeType, 1);
}

function deleteLineage(
  sourceType: 'metric' | 'dataset' | 'report',
  sourceId: number,
  targetType: 'metric' | 'dataset' | 'report',
  targetId: number
) {
  getDb().prepare(
    'DELETE FROM lineage_edge WHERE source_type = ? AND source_id = ? AND target_type = ? AND target_id = ?'
  ).run(sourceType, sourceId, targetType, targetId);
}

function insertChangeRequest(
  changeType: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change',
  targetType: 'metric' | 'dataset' | 'report',
  targetId: number
) {
  const result = getDb().prepare(
    'INSERT INTO change_request (change_type, target_type, target_id, description, requester, status, risk_level) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(changeType, targetType, targetId, `测试变更-${changeType}-${targetId}`, 'tester', 'pending', 'medium');

  return Number(result.lastInsertRowid);
}

async function createChangeRequest(payload: {
  changeType: 'metric_update' | 'field_rename' | 'field_delete' | 'formula_change';
  targetType: 'metric' | 'dataset' | 'report';
  targetId: number;
  description: string;
  requester: string;
}) {
  const res = await app.inject({ method: 'POST', url: '/changes', payload });
  expect(res.statusCode).toBe(201);
  return parseData<any>(res.body).data;
}

async function scanImpact(changeRequestId: number, maxDepth = 5) {
  const res = await app.inject({
    method: 'POST',
    url: '/impact/scan',
    payload: { changeRequestId, maxDepth },
  });

  expect(res.statusCode).toBe(200);
  return parseData<any>(res.body).data;
}

async function getChange(changeId: number) {
  const res = await app.inject({ method: 'GET', url: `/changes/${changeId}` });
  expect(res.statusCode).toBe(200);
  return parseData<any>(res.body).data;
}

async function getImpactResults(changeId: number) {
  const res = await app.inject({ method: 'GET', url: `/impact/${changeId}/results` });
  expect(res.statusCode).toBe(200);
  return parseData<any[]>(res.body).data;
}

async function getRiskScore(changeId: number) {
  const res = await app.inject({ method: 'GET', url: `/impact/${changeId}/risk-score` });
  expect(res.statusCode).toBe(200);
  return parseData<any>(res.body).data;
}

async function getConfirmations(changeId: number) {
  const res = await app.inject({ method: 'GET', url: `/confirmations/change-request/${changeId}` });
  expect(res.statusCode).toBe(200);
  return parseData<any[]>(res.body).data;
}

async function updateConfirmation(id: number, confirmed: boolean, comment: string) {
  const res = await app.inject({
    method: 'PATCH',
    url: `/confirmations/${id}`,
    payload: { confirmed, comment },
  });

  expect(res.statusCode).toBe(200);
  return parseData<any>(res.body).data;
}

describe('Impact API Integration Tests', () => {
  beforeEach(async () => {
    app = await buildTestApp();
  });

  afterEach(async () => {
    await app.close();
    closeDb();
  });

  it('在没有任何下游血缘时返回空结果，并将变更自动收敛为低风险 confirmed', async () => {
    const change = await createChangeRequest({
      changeType: 'metric_update',
      targetType: 'metric',
      targetId: 12,
      description: '孤立指标变更',
      requester: 'tester',
    });

    expect(change).toMatchObject({
      changeType: 'metric_update',
      targetType: 'metric',
      targetId: 12,
      status: 'pending',
      riskLevel: 'medium',
    });
    expect(change).not.toHaveProperty('change_type');
    expect(change).not.toHaveProperty('target_type');

    const scan = await scanImpact(change.id);
    expect(scan).toMatchObject({
      changeRequestId: change.id,
      totalAffected: 0,
      metricsAffected: 0,
      datasetsAffected: 0,
      reportsAffected: 0,
      maxDepthReached: 0,
      results: [],
    });

    const risk = await getRiskScore(change.id);
    expect(risk).toMatchObject({
      changeRequestId: change.id,
      riskLevel: 'low',
      riskScore: 40,
      confirmedCount: 0,
      totalConfirmations: 0,
    });

    const scannedChange = await getChange(change.id);
    expect(scannedChange).toMatchObject({
      id: change.id,
      changeType: 'metric_update',
      status: 'confirmed',
      riskLevel: 'low',
    });
  });

  it('设置 maxDepth 后只返回深度范围内的节点', async () => {
    const scan = await scanImpact(1, 1);

    expect(scan).toMatchObject({
      changeRequestId: 1,
      totalAffected: 4,
      metricsAffected: 2,
      datasetsAffected: 0,
      reportsAffected: 2,
      maxDepthReached: 1,
    });

    const impactedNodes = scan.results
      .map((result: any) => `${result.affectedType}:${result.affectedId}`)
      .sort();

    expect(impactedNodes).toEqual(['metric:1', 'metric:12', 'report:1', 'report:5']);
    expect(scan.results.every((result: any) => result.impactDepth === 1)).toBe(true);

    const results = await getImpactResults(1);
    expect(results).toHaveLength(4);
    expect(results[0]).toHaveProperty('changeRequestId', 1);
    expect(results[0]).toHaveProperty('affectedType');
    expect(results[0]).toHaveProperty('impactDepth');
    expect(results[0]).not.toHaveProperty('change_request_id');
    expect(results[0]).not.toHaveProperty('affected_type');
    expect(results[0]).not.toHaveProperty('impact_depth');
  });

  it('同一变更多次扫描时会清理旧结果并按新血缘重新构建', async () => {
    const metricId = insertMetric('metric-owner');
    const reportAId = insertReport('alice', 'core');
    const reportBId = insertReport('bob', 'internal');

    insertLineage('metric', metricId, 'report', reportAId);
    insertLineage('metric', metricId, 'report', reportBId);

    const changeId = insertChangeRequest('formula_change', 'metric', metricId);

    await scanImpact(changeId);
    const firstConfirmations = await getConfirmations(changeId);
    expect(firstConfirmations).toHaveLength(2);

    await updateConfirmation(firstConfirmations[0].id, true, '第一次扫描先确认一条');

    deleteLineage('metric', metricId, 'report', reportBId);
    const reportCId = insertReport('charlie', 'internal');
    insertLineage('metric', metricId, 'report', reportCId);

    const rescanned = await scanImpact(changeId);
    expect(rescanned.totalAffected).toBe(2);

    const rebuiltResults = await getImpactResults(changeId);
    const rebuiltNodes = rebuiltResults
      .map(result => `${result.affectedType}:${result.affectedId}`)
      .sort();

    expect(rebuiltNodes).toEqual([`report:${reportAId}`, `report:${reportCId}`].sort());
    expect(rebuiltNodes).not.toContain(`report:${reportBId}`);

    const rebuiltConfirmations = await getConfirmations(changeId);
    const firstConfirmationIds = firstConfirmations.map(confirmation => confirmation.id);
    const rebuiltConfirmationIds = rebuiltConfirmations.map(confirmation => confirmation.id);

    expect(rebuiltConfirmations).toHaveLength(2);
    expect(rebuiltConfirmationIds.some(id => firstConfirmationIds.includes(id))).toBe(false);
    expect(rebuiltConfirmations.every(confirmation => confirmation.confirmed === false)).toBe(true);
    expect(rebuiltConfirmations.map(confirmation => confirmation.ownerName).sort()).toEqual(['alice', 'charlie']);

    const change = await getChange(changeId);
    expect(change.status).toBe('reviewing');
  });

  it('影响多个报表负责人时生成多条确认记录，并在全部确认后自动变为 confirmed', async () => {
    const metricId = insertMetric('metric-owner');
    const reportAId = insertReport('alice', 'core');
    const reportBId = insertReport('bob', 'internal');

    insertLineage('metric', metricId, 'report', reportAId);
    insertLineage('metric', metricId, 'report', reportBId);

    const changeId = insertChangeRequest('metric_update', 'metric', metricId);

    await scanImpact(changeId);

    const confirmations = await getConfirmations(changeId);
    expect(confirmations).toHaveLength(2);
    expect(confirmations.map(confirmation => confirmation.ownerName).sort()).toEqual(['alice', 'bob']);
    expect(confirmations.every(confirmation => confirmation.ownerType === 'report')).toBe(true);

    const firstUpdated = await updateConfirmation(confirmations[0].id, true, 'alice 已确认');
    expect(firstUpdated.confirmed).toBe(true);
    expect(firstUpdated.confirmedAt).toBeTruthy();
    expect(firstUpdated).not.toHaveProperty('confirmed_at');

    const reviewingChange = await getChange(changeId);
    expect(reviewingChange.status).toBe('reviewing');

    await updateConfirmation(confirmations[1].id, true, 'bob 已确认');

    const confirmedChange = await getChange(changeId);
    expect(confirmedChange.status).toBe('confirmed');

    const risk = await getRiskScore(changeId);
    expect(risk).toMatchObject({
      changeRequestId: changeId,
      confirmedCount: 2,
      totalConfirmations: 2,
    });
  });

  it('field_delete 命中核心报表时会产生明显更高的单点风险分', async () => {
    const datasetId = insertDatasetField('dataset-owner');
    const coreReportId = insertReport('alice', 'core');

    insertLineage('dataset', datasetId, 'report', coreReportId, 'depends_on');

    const renameChangeId = insertChangeRequest('field_rename', 'dataset', datasetId);
    const deleteChangeId = insertChangeRequest('field_delete', 'dataset', datasetId);

    await scanImpact(renameChangeId, 1);
    await scanImpact(deleteChangeId, 1);

    const renameResult = (await getImpactResults(renameChangeId))[0];
    const deleteResult = (await getImpactResults(deleteChangeId))[0];

    expect(renameResult).toMatchObject({
      affectedType: 'report',
      affectedId: coreReportId,
      riskScore: 55,
    });
    expect(deleteResult).toMatchObject({
      affectedType: 'report',
      affectedId: coreReportId,
      riskScore: 70,
    });
    expect(deleteResult.riskScore - renameResult.riskScore).toBeGreaterThanOrEqual(15);
  });

  it('严格校验 API 返回 camelCase，避免 snake_case 问题被宽松断言掩盖', async () => {
    const change = await getChange(1);
    expect(change).toHaveProperty('changeType', 'field_rename');
    expect(change).toHaveProperty('targetType', 'dataset');
    expect(change).toHaveProperty('riskLevel', 'medium');
    expect(change).not.toHaveProperty('change_type');
    expect(change).not.toHaveProperty('target_type');
    expect(change).not.toHaveProperty('risk_level');

    await scanImpact(1, 1);

    const results = await getImpactResults(1);
    expect(results[0]).toHaveProperty('changeRequestId', 1);
    expect(results[0]).toHaveProperty('affectedName');
    expect(results[0]).toHaveProperty('impactPath');
    expect(results[0]).not.toHaveProperty('change_request_id');
    expect(results[0]).not.toHaveProperty('affected_name');
    expect(results[0]).not.toHaveProperty('impact_path');

    const confirmations = await getConfirmations(1);
    expect(confirmations[0]).toHaveProperty('changeRequestId', 1);
    expect(confirmations[0]).toHaveProperty('ownerName');
    expect(typeof confirmations[0].confirmed).toBe('boolean');
    expect(confirmations[0]).not.toHaveProperty('change_request_id');
    expect(confirmations[0]).not.toHaveProperty('owner_name');
    expect(confirmations[0]).not.toHaveProperty('confirmed_at');
  });
});
