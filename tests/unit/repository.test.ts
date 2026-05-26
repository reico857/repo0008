import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ReportRepository } from '../../src/repositories/report.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { ChangeRepository } from '../../src/repositories/change.repository';
import { ImpactRepository } from '../../src/repositories/impact.repository';
import { ConfirmationRepository } from '../../src/repositories/confirmation.repository';

describe('Repository Tests', () => {
  beforeAll(() => {
    process.env.DB_PATH = './data/test-repo.sqlite';
    const db = resetDb();
    runMigrations(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('MetricRepository CRUD', () => {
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

    const found = repo.getById(created.id);
    expect(found?.name).toBe('测试指标');

    const updated = repo.update(created.id, { name: '更新指标' });
    expect(updated?.name).toBe('更新指标');

    const deleted = repo.remove(created.id);
    expect(deleted).toBe(true);
    expect(repo.getById(created.id)).toBeUndefined();
  });

  it('DatasetRepository returns domain model with camelCase fields', () => {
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
    expect(created.fieldName).toBe('f1');
    expect(created.datasetName).toBe('test_ds');
    expect(created.isPrimaryKey).toBe(false);

    repo.remove(created.id);
    expect(repo.getById(created.id)).toBeUndefined();
  });

  it('ReportRepository CRUD', () => {
    const repo = new ReportRepository();
    const created = repo.create({
      name: '测试报表',
      businessDomain: '测试',
      owner: 'tester',
      priority: 'test',
      status: 'draft',
    });
    expect(created.id).toBeDefined();
    expect(created.name).toBe('测试报表');

    repo.remove(created.id);
    expect(repo.getById(created.id)).toBeUndefined();
  });

  it('LineageRepository creates and finds edges', () => {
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

    const downstream = repo.findBySource('metric', 1);
    expect(downstream.length).toBeGreaterThanOrEqual(1);

    repo.remove(created.id);
  });

  it('ChangeRepository CRUD with domain model fields', () => {
    const repo = new ChangeRepository();
    const created = repo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      description: 'test',
      requester: 'tester',
    });
    expect(created.id).toBeDefined();
    expect(created.status).toBe('pending');
    expect(created.changeType).toBe('field_rename');

    const updated = repo.update(created.id, { status: 'reviewing' });
    expect(updated?.status).toBe('reviewing');

    repo.remove(created.id);
  });

  it('ImpactRepository creates and aggregates', () => {
    const repo = new ImpactRepository();
    const created = repo.create({
      changeRequestId: 1,
      affectedType: 'report',
      affectedId: 1,
      affectedName: '测试报表',
      impactDepth: 2,
      impactPath: 'metric:1 -> report:1',
      riskScore: 60,
    });
    expect(created.id).toBeDefined();
    expect(created.affectedName).toBe('测试报表');

    const stats = repo.getAggregatedStats(1);
    expect(stats.total).toBeGreaterThanOrEqual(1);
    expect(stats.maxDepth).toBeGreaterThanOrEqual(2);

    repo.deleteByChangeRequestId(1);
    expect(repo.findByChangeRequestId(1).length).toBe(0);
  });

  it('ConfirmationRepository CRUD with domain model fields', () => {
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
    expect(created.confirmed).toBe(false);
    expect(created.ownerType).toBe('metric');

    const updated = repo.update(created.id, { confirmed: true });
    expect(updated?.confirmed).toBe(true);

    repo.remove(created.id);
    expect(repo.getById(created.id)).toBeUndefined();
  });
});