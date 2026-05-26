import fs from 'fs';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { resetDb, closeDb } from '../../src/db/connection';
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

  it('config 在测试中使用 DB_PATH 初始化数据库', () => {
    expect(fs.existsSync('./data/test-repo.sqlite')).toBe(true);
  });

  it('MetricRepository 返回 camelCase 字段', () => {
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
    expect('business_domain' in created).toBe(false);

    const found = repo.findById(created.id);
    expect(found).toMatchObject({
      id: created.id,
      name: '测试指标',
      businessDomain: '测试',
      owner: 'tester',
      priority: 'test',
    });

    const updated = repo.update(created.id, { name: '更新指标' });
    expect(updated?.name).toBe('更新指标');

    expect(repo.delete(created.id)).toBe(true);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('DatasetRepository 返回 camelCase 和 boolean 字段', () => {
    const repo = new DatasetRepository();
    const created = repo.create({
      datasetName: 'test_ds',
      fieldName: 'f1',
      fieldType: 'INT',
      description: 'desc',
      owner: 'tester',
      isPrimaryKey: true,
    });

    const found = repo.findById(created.id);
    expect(found).toMatchObject({
      datasetName: 'test_ds',
      fieldName: 'f1',
      fieldType: 'INT',
      isPrimaryKey: true,
    });
    expect('field_name' in (found as object)).toBe(false);

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('ReportRepository 返回 camelCase 字段', () => {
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
      name: '测试报表',
      businessDomain: '测试',
      status: 'draft',
    });
    expect('business_domain' in (found as object)).toBe(false);

    repo.delete(created.id);
    expect(repo.findById(created.id)).toBeUndefined();
  });

  it('LineageRepository 返回可用于 service 的 camelCase 血缘字段', () => {
    const repo = new LineageRepository();
    const created = repo.create({
      sourceType: 'metric',
      sourceId: 11,
      targetType: 'report',
      targetId: 21,
      edgeType: 'contains',
      depth: 1,
    });

    const downstream = repo.findBySource('metric', 11);
    expect(downstream).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: created.id,
          sourceType: 'metric',
          sourceId: 11,
          targetType: 'report',
          targetId: 21,
          edgeType: 'contains',
        }),
      ])
    );
    expect('source_type' in downstream[0]).toBe(false);

    repo.delete(created.id);
  });

  it('ChangeRepository 返回稳定的 camelCase 变更对象', () => {
    const repo = new ChangeRepository();
    const created = repo.create({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 101,
      description: 'rename dataset field',
      requester: 'tester',
    });

    expect(created).toMatchObject({
      changeType: 'field_rename',
      targetType: 'dataset',
      targetId: 101,
      status: 'pending',
      riskLevel: 'medium',
    });
    expect('target_type' in created).toBe(false);

    const foundByTarget = repo.findByTarget('dataset', 101);
    expect(foundByTarget[0]).toMatchObject({ id: created.id, requester: 'tester' });

    const updated = repo.update(created.id, { status: 'reviewing', riskLevel: 'high' });
    expect(updated).toMatchObject({ status: 'reviewing', riskLevel: 'high' });

    repo.delete(created.id);
  });

  it('ImpactRepository 返回 camelCase 影响结果字段', () => {
    const changeRepo = new ChangeRepository();
    const impactRepo = new ImpactRepository();
    const change = changeRepo.create({
      changeType: 'field_delete',
      targetType: 'dataset',
      targetId: 202,
      description: 'impact test',
      requester: 'tester',
    });

    const created = impactRepo.create({
      changeRequestId: change.id,
      affectedType: 'report',
      affectedId: 99,
      affectedName: '测试报表',
      impactDepth: 2,
      impactPath: 'dataset:202 -> report:99',
      riskScore: 88,
    });

    expect(created).toMatchObject({
      changeRequestId: change.id,
      affectedType: 'report',
      affectedId: 99,
      affectedName: '测试报表',
      impactDepth: 2,
      impactPath: 'dataset:202 -> report:99',
      riskScore: 88,
    });
    expect('change_request_id' in created).toBe(false);

    const stats = impactRepo.getAggregatedStats(change.id);
    expect(stats).toEqual({ total: 1, metrics: 0, datasets: 0, reports: 1, maxDepth: 2 });

    impactRepo.deleteByChangeRequestId(change.id);
    changeRepo.delete(change.id);
  });

  it('ConfirmationRepository 返回 boolean confirmed 和 camelCase 字段', () => {
    const changeRepo = new ChangeRepository();
    const confirmationRepo = new ConfirmationRepository();
    const change = changeRepo.create({
      changeType: 'formula_change',
      targetType: 'metric',
      targetId: 303,
      description: 'confirmation test',
      requester: 'tester',
    });

    const created = confirmationRepo.create({
      changeRequestId: change.id,
      ownerType: 'report',
      ownerId: 88,
      ownerName: 'alice',
      confirmed: false,
      comment: null,
    });

    expect(created).toMatchObject({
      changeRequestId: change.id,
      ownerType: 'report',
      ownerId: 88,
      ownerName: 'alice',
      confirmed: false,
      confirmedAt: null,
    });
    expect('owner_type' in created).toBe(false);

    const updated = confirmationRepo.update(created.id, { confirmed: true, comment: 'ok' });
    expect(updated).toMatchObject({ confirmed: true, comment: 'ok' });
    expect(updated?.confirmedAt).not.toBeNull();

    const reset = confirmationRepo.update(created.id, { confirmed: false });
    expect(reset?.confirmed).toBe(false);
    expect(reset?.confirmedAt).toBeNull();

    confirmationRepo.delete(created.id);
    changeRepo.delete(change.id);
  });
});
