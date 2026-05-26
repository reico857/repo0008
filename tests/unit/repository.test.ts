import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import { resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ReportRepository } from '../../src/repositories/report.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { ChangeRepository } from '../../src/repositories/change.repository';
import { ImpactRepository } from '../../src/repositories/impact.repository';
import { ConfirmationRepository } from '../../src/repositories/confirmation.repository';

const testDbPath = '/app/data/test-repo.sqlite';

describe('Repository Tests', () => {
  beforeEach(() => {
    process.env.DB_PATH = testDbPath;
    const db = resetDb();
    runMigrations(db);
  });

  afterAll(() => {
    closeDb();
  });

  it('resetDb respects runtime DB_PATH changes', () => {
    const runtimeDbPath = '/app/data/test-repo-runtime.sqlite';
    process.env.DB_PATH = runtimeDbPath;

    const db = resetDb();
    runMigrations(db);

    const databaseList = db.prepare('PRAGMA database_list').all() as Array<{ name: string; file: string }>;
    expect(databaseList.find(row => row.name === 'main')?.file).toBe(runtimeDbPath);
  });

  it('MetricRepository returns camelCase metric fields', () => {
    const repo = new MetricRepository();
    const created = repo.create({
      name: '测试指标',
      businessDomain: '测试',
      description: 'desc',
      formula: '1',
      owner: 'tester',
      priority: 'test',
    });

    expect(created.businessDomain).toBe('测试');
    expect(created).not.toHaveProperty('business_domain');

    const found = repo.findById(created.id);
    expect(found).toMatchObject({
      id: created.id,
      name: '测试指标',
      businessDomain: '测试',
      priority: 'test',
    });
  });

  it('DatasetRepository returns camelCase dataset fields and boolean flags', () => {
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

    expect(found).toMatchObject({
      id: created.id,
      datasetName: 'test_ds',
      fieldName: 'f1',
      fieldType: 'INT',
      isPrimaryKey: false,
    });
    expect(found).not.toHaveProperty('field_name');
  });

  it('ReportRepository returns camelCase report fields', () => {
    const repo = new ReportRepository();
    const created = repo.create({
      name: '测试报表',
      businessDomain: '测试',
      owner: 'tester',
      priority: 'test',
      status: 'draft',
    });

    const found = repo.findById(created.id);

    expect(found).toMatchObject({
      id: created.id,
      name: '测试报表',
      businessDomain: '测试',
      status: 'draft',
    });
    expect(found).not.toHaveProperty('business_domain');
  });

  it('LineageRepository returns camelCase source and target identifiers', () => {
    const repo = new LineageRepository();
    const created = repo.create({
      sourceType: 'metric',
      sourceId: 1,
      targetType: 'report',
      targetId: 1,
      edgeType: 'contains',
      depth: 1,
    });

    const downstream = repo.findBySource('metric', 1);
    const matched = downstream.find(edge => edge.id === created.id);

    expect(matched).toMatchObject({
      sourceType: 'metric',
      sourceId: 1,
      targetType: 'report',
      targetId: 1,
      edgeType: 'contains',
    });
  });

  it('ChangeRepository returns camelCase target and risk fields', () => {
    const repo = new ChangeRepository();
    const created = repo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      description: 'test',
      requester: 'tester',
    });

    expect(created).toMatchObject({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 1,
      status: 'pending',
      riskLevel: 'medium',
    });
    expect(created).not.toHaveProperty('target_type');

    const updated = repo.update(created.id, { status: 'reviewing', riskLevel: 'high' });
    expect(updated).toMatchObject({ status: 'reviewing', riskLevel: 'high' });
  });

  it('ImpactRepository returns camelCase impact rows', () => {
    const changeRepo = new ChangeRepository();
    const change = changeRepo.create({
      changeType: 'field_delete',
      targetType: 'dataset',
      targetId: 2,
      description: 'delete',
      requester: 'tester',
    });

    const repo = new ImpactRepository();
    const created = repo.create({
      changeRequestId: change.id,
      affectedType: 'report',
      affectedId: 7,
      affectedName: '渠道质量分析',
      impactDepth: 2,
      impactPath: 'dataset:2 -> metric:11 -> report:7',
      riskScore: 72,
    });

    const found = repo.findByChangeRequestId(change.id);

    expect(found).toHaveLength(1);
    expect(created).toMatchObject({
      changeRequestId: change.id,
      affectedType: 'report',
      affectedId: 7,
      affectedName: '渠道质量分析',
      impactDepth: 2,
      impactPath: 'dataset:2 -> metric:11 -> report:7',
      riskScore: 72,
    });
  });

  it('ConfirmationRepository returns camelCase confirmation rows and boolean states', () => {
    const changeRepo = new ChangeRepository();
    const change = changeRepo.create({
      changeType: 'formula_change',
      targetType: 'metric',
      targetId: 3,
      description: 'formula',
      requester: 'tester',
    });

    const repo = new ConfirmationRepository();
    const created = repo.create({
      changeRequestId: change.id,
      ownerType: 'report',
      ownerId: 8,
      ownerName: 'zhaoliu',
      confirmed: false,
      comment: null,
    });

    expect(created).toMatchObject({
      changeRequestId: change.id,
      ownerType: 'report',
      ownerId: 8,
      ownerName: 'zhaoliu',
      confirmed: false,
      confirmedAt: null,
    });

    const updated = repo.update(created.id, { confirmed: true, comment: '已确认' });
    expect(updated).toMatchObject({
      confirmed: true,
      comment: '已确认',
    });
    expect(updated?.confirmedAt).toBeTruthy();
  });
});
