import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ReportRepository } from '../../src/repositories/report.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { ChangeRepository } from '../../src/repositories/change.repository';
import { ConfirmationRepository } from '../../src/repositories/confirmation.repository';
import { ImpactRepository } from '../../src/repositories/impact.repository';

describe('Repository Tests', () => {
  beforeAll(() => {
    process.env.DB_PATH = './data/test-repo.sqlite';
    const db = resetDb();
    runMigrations(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('MetricRepository CRUD returns camelCase fields', () => {
    const repo = new MetricRepository();
    const created = repo.create({
      name: '测试指标',
      businessDomain: '测试',
      description: 'desc',
      formula: '1',
      owner: 'tester',
      priority: 'test',
    });
    expect(created.id).toBeDefined();
    expect(created.businessDomain).toBe('测试');
    expect(created.name).toBe('测试指标');

    const found = repo.findById(created.id);
    expect(found?.name).toBe('测试指标');
    expect(found?.businessDomain).toBe('测试');

    const updated = repo.update(created.id, { name: '更新指标' });
    expect(updated?.name).toBe('更新指标');

    const deleted = repo.delete(created.id);
    expect(deleted).toBe(true);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('DatasetRepository CRUD returns camelCase fields', () => {
    const repo = new DatasetRepository();
    const created = repo.create({
      datasetName: 'test_ds',
      fieldName: 'f1',
      fieldType: 'INT',
      description: 'desc',
      owner: 'tester',
      isPrimaryKey: false,
    });
    expect(created.id).toBeDefined();
    expect(created.datasetName).toBe('test_ds');
    expect(created.fieldName).toBe('f1');
    expect(created.isPrimaryKey).toBe(false);

    const found = repo.findById(created.id);
    expect(found?.fieldName).toBe('f1');
    expect(found?.datasetName).toBe('test_ds');

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('ReportRepository CRUD returns camelCase fields', () => {
    const repo = new ReportRepository();
    const created = repo.create({
      name: '测试报表',
      businessDomain: '测试',
      owner: 'tester',
      priority: 'test',
      status: 'draft',
    });
    expect(created.id).toBeDefined();
    expect(created.businessDomain).toBe('测试');

    const found = repo.findById(created.id);
    expect(found?.name).toBe('测试报表');
    expect(found?.businessDomain).toBe('测试');

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('LineageRepository creates and finds edges with camelCase', () => {
    const repo = new LineageRepository();
    const created = repo.create({
      sourceType: 'metric',
      sourceId: 1,
      targetType: 'report',
      targetId: 1,
      edgeType: 'contains',
      depth: 1,
    });
    expect(created.id).toBeDefined();
    expect(created.sourceType).toBe('metric');
    expect(created.sourceId).toBe(1);
    expect(created.targetType).toBe('report');
    expect(created.targetId).toBe(1);

    const downstream = repo.findBySource('metric', 1);
    expect(downstream.length).toBeGreaterThanOrEqual(1);
    expect(downstream[0].sourceType).toBe('metric');
    expect(downstream[0].targetType).toBe('report');

    const upstream = repo.findByTarget('report', 1);
    expect(upstream.length).toBeGreaterThanOrEqual(1);
    expect(upstream[0].targetType).toBe('report');

    repo.delete(created.id);
  });

  it('ChangeRepository CRUD returns camelCase fields', () => {
    const repo = new ChangeRepository();
    const created = repo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      description: 'test',
      requester: 'tester',
    });
    expect(created.id).toBeDefined();
    expect(created.changeType).toBe('field_rename');
    expect(created.targetType).toBe('dataset');
    expect(created.targetId).toBe(1);
    expect(created.status).toBe('pending');
    expect(created.riskLevel).toBe('medium');

    const updated = repo.update(created.id, { status: 'reviewing' });
    expect(updated?.status).toBe('reviewing');
    expect(updated?.changeType).toBe('field_rename');
    expect(updated?.targetId).toBe(1);

    const byTarget = repo.findByTarget('dataset', 1);
    expect(byTarget.length).toBeGreaterThanOrEqual(1);
    expect(byTarget[0].targetType).toBe('dataset');
    expect(byTarget[0].targetId).toBe(1);

    repo.delete(created.id);
  });

  it('ConfirmationRepository returns camelCase with boolean confirmed', () => {
    const repo = new ConfirmationRepository();
    const created = repo.create({
      changeRequestId: 1,
      ownerType: 'metric',
      ownerId: 1,
      ownerName: 'tester',
      confirmed: false,
      comment: null,
    });
    expect(created.id).toBeDefined();
    expect(created.changeRequestId).toBe(1);
    expect(created.ownerType).toBe('metric');
    expect(created.ownerId).toBe(1);
    expect(created.confirmed).toBe(false);
    expect(typeof created.confirmed).toBe('boolean');

    const updated = repo.update(created.id, { confirmed: true, comment: 'approved' });
    expect(updated?.confirmed).toBe(true);
    expect(updated?.comment).toBe('approved');

    const found = repo.findByChangeRequestId(1);
    expect(found.length).toBeGreaterThanOrEqual(1);
    expect(found[0].confirmed).toBe(true);

    repo.delete(created.id);
  });

  it('ImpactRepository returns camelCase fields', () => {
    const repo = new ImpactRepository();
    const created = repo.create({
      changeRequestId: 1,
      affectedType: 'metric',
      affectedId: 1,
      affectedName: 'GMV',
      impactDepth: 1,
      impactPath: 'dataset:3 -> metric:1',
      riskScore: 45,
    });
    expect(created.id).toBeDefined();
    expect(created.changeRequestId).toBe(1);
    expect(created.affectedType).toBe('metric');
    expect(created.affectedId).toBe(1);
    expect(created.riskScore).toBe(45);

    const found = repo.findByChangeRequestId(1);
    expect(found.length).toBeGreaterThanOrEqual(1);
    expect(found[0].affectedType).toBe('metric');
    expect(found[0].riskScore).toBe(45);

    const stats = repo.getAggregatedStats(1);
    expect(stats.total).toBeGreaterThanOrEqual(1);
    expect(stats.metrics).toBeGreaterThanOrEqual(1);

    repo.deleteByChangeRequestId(1);
  });
});
