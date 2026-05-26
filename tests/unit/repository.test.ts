import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { closeDb, resetDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { ChangeRepository } from '../../src/repositories/change.repository';
import { ConfirmationRepository } from '../../src/repositories/confirmation.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ImpactRepository } from '../../src/repositories/impact.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { ReportRepository } from '../../src/repositories/report.repository';

describe('Repository Tests', () => {
  beforeAll(() => {
    process.env.DB_PATH = './data/test-repo.sqlite';
    const db = resetDb();
    runMigrations(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('MetricRepository maps database rows to domain fields', () => {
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
    expect(created).not.toHaveProperty('business_domain');

    const updated = repo.update(created.id, { name: '更新指标' });
    expect(updated?.name).toBe('更新指标');

    const deleted = repo.delete(created.id);
    expect(deleted).toBe(true);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('DatasetRepository returns camelCase and boolean fields', () => {
    const repo = new DatasetRepository();
    const created = repo.create({
      datasetName: 'test_ds',
      fieldName: 'f1',
      fieldType: 'INT',
      description: 'desc',
      owner: 'tester',
      isPrimaryKey: false,
    });

    const found = repo.findById(created.id);
    expect(found?.fieldName).toBe('f1');
    expect(found?.isPrimaryKey).toBe(false);
    expect(found).not.toHaveProperty('field_name');

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('ReportRepository maps businessDomain correctly', () => {
    const repo = new ReportRepository();
    const created = repo.create({
      name: '测试报表',
      businessDomain: '测试',
      owner: 'tester',
      priority: 'test',
      status: 'draft',
    });

    const found = repo.findById(created.id);
    expect(found?.name).toBe('测试报表');
    expect(found?.businessDomain).toBe('测试');

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('LineageRepository creates and finds typed edges', () => {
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

    const downstream = repo.findBySource('metric', 1);
    expect(downstream.length).toBeGreaterThanOrEqual(1);
    expect(downstream[0]).toHaveProperty('targetType');

    repo.delete(created.id);
  });

  it('ChangeRepository returns domain fields instead of raw database columns', () => {
    const repo = new ChangeRepository();
    const created = repo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      description: 'test',
      requester: 'tester',
    });

    expect(created.changeType).toBe('field_rename');
    expect(created.status).toBe('pending');
    expect(created).not.toHaveProperty('change_type');

    const updated = repo.update(created.id, { status: 'reviewing', riskLevel: 'high' });
    expect(updated?.status).toBe('reviewing');
    expect(updated?.riskLevel).toBe('high');
  });

  it('ConfirmationRepository maps integer flags to booleans', () => {
    const changeRepo = new ChangeRepository();
    const confirmationRepo = new ConfirmationRepository();
    const change = changeRepo.create({
      changeType: 'field_delete',
      targetType: 'dataset',
      targetId: 2,
      description: 'confirm test',
      requester: 'tester',
    });

    const created = confirmationRepo.create({
      changeRequestId: change.id,
      ownerType: 'report',
      ownerId: 1,
      ownerName: 'tester',
      confirmed: false,
      comment: null,
    });

    expect(created.confirmed).toBe(false);
    expect(created).not.toHaveProperty('confirmed_at');

    const updated = confirmationRepo.update(created.id, { confirmed: true, comment: 'ok' });
    expect(updated?.confirmed).toBe(true);
    expect(updated?.comment).toBe('ok');
    expect(updated?.confirmedAt).not.toBeNull();
  });

  it('ImpactRepository aggregates stats using mapped result records', () => {
    const changeRepo = new ChangeRepository();
    const impactRepo = new ImpactRepository();
    const change = changeRepo.create({
      changeType: 'formula_change',
      targetType: 'metric',
      targetId: 1,
      description: 'impact test',
      requester: 'tester',
    });

    impactRepo.create({
      changeRequestId: change.id,
      affectedType: 'metric',
      affectedId: 1,
      affectedName: 'GMV',
      impactDepth: 1,
      impactPath: 'metric:1',
      riskScore: 40,
    });
    impactRepo.create({
      changeRequestId: change.id,
      affectedType: 'report',
      affectedId: 1,
      affectedName: '电商大盘日报',
      impactDepth: 2,
      impactPath: 'metric:1 -> report:1',
      riskScore: 65,
    });

    const results = impactRepo.findByChangeRequestId(change.id);
    expect(results[0]).toHaveProperty('changeRequestId');
    expect(results[0]).toHaveProperty('impactDepth');

    const stats = impactRepo.getAggregatedStats(change.id);
    expect(stats.total).toBe(2);
    expect(stats.metrics).toBe(1);
    expect(stats.reports).toBe(1);
    expect(stats.maxDepth).toBe(2);
  });
});
