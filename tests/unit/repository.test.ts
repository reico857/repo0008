import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ReportRepository } from '../../src/repositories/report.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { ChangeRepository } from '../../src/repositories/change.repository';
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

    const found = repo.findById(created.id);
    expect(found?.name).toBe('测试指标');
    expect(found?.businessDomain).toBe('测试');

    const updated = repo.update(created.id, { name: '更新指标' });
    expect(updated?.name).toBe('更新指标');

    const deleted = repo.delete(created.id);
    expect(deleted).toBe(true);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('DatasetRepository CRUD', () => {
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

    const found = repo.findById(created.id);
    expect(found?.fieldName).toBe('f1');
    expect(found?.datasetName).toBe('test_ds');
    expect(found?.isPrimaryKey).toBe(false);

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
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

    const found = repo.findById(created.id);
    expect(found?.name).toBe('测试报表');
    expect(found?.status).toBe('draft');

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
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
    expect(created.sourceType).toBe('metric');

    const downstream = repo.findBySource('metric', 1);
    expect(downstream.length).toBeGreaterThanOrEqual(1);

    repo.delete(created.id);
  });

  it('ChangeRepository CRUD', () => {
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
    expect(created.riskLevel).toBe('medium');

    const updated = repo.update(created.id, { status: 'reviewing' });
    expect(updated?.status).toBe('reviewing');

    repo.delete(created.id);
  });

  it('ConfirmationRepository creates and updates confirmations', () => {
    const changeRepo = new ChangeRepository();
    const change = changeRepo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      description: 'test',
      requester: 'tester',
    });

    const repo = new ConfirmationRepository();
    const created = repo.create({
      changeRequestId: change.id,
      ownerType: 'dataset',
      ownerId: 1,
      ownerName: 'tester',
      confirmed: false,
      comment: null,
    });
    expect(created.id).toBeDefined();
    expect(created.confirmed).toBe(false);
    expect(created.changeRequestId).toBe(change.id);

    const updated = repo.update(created.id, { confirmed: true, comment: 'confirmed' });
    expect(updated?.confirmed).toBe(true);
    expect(updated?.comment).toBe('confirmed');

    changeRepo.delete(change.id);
  });
});