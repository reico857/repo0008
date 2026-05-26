import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb, resetDb, closeDb } from '../../src/db/connection';
import { runMigrations } from '../../src/db/migrations';
import { seedDatabase } from '../../src/seed';
import { MetricRepository } from '../../src/repositories/metric.repository';
import { DatasetRepository } from '../../src/repositories/dataset.repository';
import { ReportRepository } from '../../src/repositories/report.repository';
import { LineageRepository } from '../../src/repositories/lineage.repository';
import { ChangeRepository } from '../../src/repositories/change.repository';
import { ImpactRepository } from '../../src/repositories/impact.repository';
import { ConfirmationRepository } from '../../src/repositories/confirmation.repository';
import { ChangeService } from '../../src/services/change.service';
import { ImpactService } from '../../src/services/impact.service';
import { LineageService } from '../../src/services/lineage.service';
import { ConfirmationService } from '../../src/services/confirmation.service';

describe('Repository Tests', () => {
  beforeAll(() => {
    process.env.DB_PATH = './data/test-repo.sqlite';
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
  });

  afterAll(() => {
    closeDb();
  });

  describe('MetricRepository', () => {
    it('returns camelCase fields from SELECT', () => {
      const repo = new MetricRepository();
      const metric = repo.findById(1)!;
      expect(metric.name).toBe('GMV');
      expect(metric.businessDomain).toBe('电商');
      expect(metric.priority).toBe('core');
      expect(metric.createdAt).toBeDefined();
      expect(metric.updatedAt).toBeDefined();
      expect((metric as any).business_domain).toBeUndefined();
      expect((metric as any).created_at).toBeUndefined();
    });

    it('CRUD round-trips correctly', () => {
      const repo = new MetricRepository();
      const created = repo.create({
        name: '测试指标',
        businessDomain: '测试域',
        description: 'desc',
        formula: '1',
        owner: 'tester',
        priority: 'test',
      });
      expect(created.id).toBeGreaterThan(0);
      expect(created.businessDomain).toBe('测试域');

      const found = repo.findById(created.id);
      expect(found?.name).toBe('测试指标');
      expect(found?.businessDomain).toBe('测试域');
      expect(found?.createdAt).toBeDefined();

      const updated = repo.update(created.id, { name: '更新指标' });
      expect(updated?.name).toBe('更新指标');
      expect(updated?.businessDomain).toBe('测试域');

      const deleted = repo.delete(created.id);
      expect(deleted).toBe(true);
      expect(repo.findById(created.id)).toBeUndefined();
    });
  });

  describe('DatasetRepository', () => {
    it('returns camelCase fields from SELECT', () => {
      const repo = new DatasetRepository();
      const field = repo.findById(1)!;
      expect(field.datasetName).toBe('orders');
      expect(field.fieldName).toBe('order_id');
      expect(field.fieldType).toBe('STRING');
      expect(field.isPrimaryKey).toBe(true);
      expect(field.createdAt).toBeDefined();
      expect((field as any).dataset_name).toBeUndefined();
      expect((field as any).field_name).toBeUndefined();
      expect((field as any).field_type).toBeUndefined();
    });
  });

  describe('ReportRepository', () => {
    it('returns camelCase fields from SELECT', () => {
      const repo = new ReportRepository();
      const report = repo.findById(1)!;
      expect(report.name).toBe('电商大盘日报');
      expect(report.businessDomain).toBe('电商');
      expect(report.priority).toBe('core');
      expect((report as any).business_domain).toBeUndefined();
    });
  });

  describe('LineageRepository', () => {
    it('returns camelCase fields and finds downstream by source', () => {
      const repo = new LineageRepository();
      const allEdges = repo.findAll();
      expect(allEdges.length).toBeGreaterThanOrEqual(40);

      const first = allEdges[0];
      expect(first.sourceType).toBeDefined();
      expect(first.sourceId).toBeDefined();
      expect(first.targetType).toBeDefined();
      expect(first.targetId).toBeDefined();
      expect(first.edgeType).toBeDefined();
      expect(first.depth).toBeGreaterThanOrEqual(1);
      expect(first.createdAt).toBeDefined();
      expect((first as any).source_type).toBeUndefined();
      expect((first as any).target_type).toBeUndefined();

      const downstream = repo.findBySource('dataset', 3);
      expect(downstream.length).toBeGreaterThan(0);
      expect(downstream.every(e => e.sourceType === 'dataset' && e.sourceId === 3)).toBe(true);
    });

    it('finds upstream by target', () => {
      const repo = new LineageRepository();
      const upstream = repo.findByTarget('report', 1);
      expect(upstream.length).toBeGreaterThan(0);
      expect(upstream.every(e => e.targetType === 'report' && e.targetId === 1)).toBe(true);
    });
  });

  describe('ChangeRepository', () => {
    it('returns seeded changes with camelCase fields', () => {
      const repo = new ChangeRepository();
      const changes = repo.findAll();
      expect(changes.length).toBeGreaterThanOrEqual(3);

      const change = repo.findById(1)!;
      expect(change.changeType).toBe('field_rename');
      expect(change.targetType).toBe('dataset');
      expect(change.targetId).toBe(3);
      expect(change.status).toBe('pending');
      expect(change.riskLevel).toBe('medium');
      expect((change as any).change_type).toBeUndefined();
      expect((change as any).target_type).toBeUndefined();
      expect((change as any).risk_level).toBeUndefined();
    });

    it('updates status and riskLevel with camelCase return', () => {
      const repo = new ChangeRepository();
      const updated = repo.update(1, { status: 'scanning', riskLevel: 'high' });
      expect(updated?.status).toBe('scanning');
      expect(updated?.riskLevel).toBe('high');

      repo.update(1, { status: 'pending', riskLevel: 'medium' });
    });
  });

  describe('ConfirmationRepository', () => {
    it('returns boolean confirmed and camelCase fields', () => {
      const repo = new ConfirmationRepository();
      const created = repo.create({
        changeRequestId: 1,
        ownerType: 'metric',
        ownerId: 1,
        ownerName: 'zhangsan',
        confirmed: false,
        comment: null,
      });
      expect(created.changeRequestId).toBe(1);
      expect(created.ownerType).toBe('metric');
      expect(created.ownerId).toBe(1);
      expect(created.ownerName).toBe('zhangsan');
      expect(created.confirmed).toBe(false);
      expect(created.confirmedAt).toBeNull();
      expect(created.createdAt).toBeDefined();
      expect((created as any).change_request_id).toBeUndefined();
      expect((created as any).owner_type).toBeUndefined();

      const updated = repo.update(created.id, { confirmed: true });
      expect(updated?.confirmed).toBe(true);
      expect(updated?.confirmedAt).toBeDefined();

      repo.delete(created.id);
    });
  });

  describe('ImpactRepository', () => {
    it('returns camelCase fields for impact results', () => {
      const repo = new ImpactRepository();
      const created = repo.create({
        changeRequestId: 1,
        affectedType: 'metric',
        affectedId: 2,
        affectedName: '订单转化率',
        impactDepth: 1,
        impactPath: 'dataset:3 -> metric:2',
        riskScore: 45,
      });
      expect(created.changeRequestId).toBe(1);
      expect(created.affectedType).toBe('metric');
      expect(created.affectedId).toBe(2);
      expect(created.affectedName).toBe('订单转化率');
      expect(created.impactDepth).toBe(1);
      expect(created.impactPath).toBe('dataset:3 -> metric:2');
      expect(created.riskScore).toBe(45);
      expect((created as any).change_request_id).toBeUndefined();
      expect((created as any).affected_type).toBeUndefined();

      repo.deleteByChangeRequestId(1);
    });

    it('getAggregatedStats returns correct counts', () => {
      const repo = new ImpactRepository();
      repo.create({ changeRequestId: 1, affectedType: 'metric', affectedId: 1, affectedName: 'm1', impactDepth: 1, impactPath: '', riskScore: 50 });
      repo.create({ changeRequestId: 1, affectedType: 'dataset', affectedId: 1, affectedName: 'd1', impactDepth: 2, impactPath: '', riskScore: 30 });
      const stats = repo.getAggregatedStats(1);
      expect(stats.total).toBe(2);
      expect(stats.metrics).toBe(1);
      expect(stats.datasets).toBe(1);
      expect(stats.reports).toBe(0);
      expect(stats.maxDepth).toBe(2);
      repo.deleteByChangeRequestId(1);
    });
  });
});

describe('Service Tests', () => {
  beforeAll(() => {
    process.env.DB_PATH = './data/test-service.sqlite';
    const db = resetDb();
    runMigrations(db);
    seedDatabase(db);
  });

  afterAll(() => {
    closeDb();
  });

  describe('ImpactService scanImpact', () => {
    it('finds downstream objects based on targetType and targetId', async () => {
      const impactService = new ImpactService();

      const result = await impactService.scanImpact(1, 5);

      expect(result.changeRequestId).toBe(1);
      expect(result.totalAffected).toBeGreaterThan(0);
      expect(result.maxDepthReached).toBeGreaterThan(0);

      expect(result.results.some(r => r.affectedType === 'metric')).toBe(true);
      expect(result.results.some(r => r.affectedType === 'report')).toBe(true);
      expect(result.results.some(r => r.affectedType === 'dataset')).toBe(true);

      const metricsAffected = result.results.filter(r => r.affectedType === 'metric');
      expect(metricsAffected.length).toBeGreaterThan(0);
    });

    it('change status transitions from pending to scanning to reviewing', async () => {
      const changeRepo = new ChangeRepository();
      const created = changeRepo.create({
        changeType: 'formula_change',
        targetType: 'metric',
        targetId: 1,
        description: 'test',
        requester: 'tester',
      });
      expect(created.status).toBe('pending');

      const impactService = new ImpactService();
      await impactService.scanImpact(created.id, 5);

      const updated = changeRepo.findById(created.id)!;
      expect(updated.status).toBe('reviewing');

      changeRepo.delete(created.id);
    });

    it('risk score is non-zero for actual impact paths', async () => {
      const impactService = new ImpactService();

      const result = await impactService.scanImpact(1, 5);

      const riskResult = impactService.getRiskScore(1);
      expect(riskResult.riskScore).toBeGreaterThan(0);
      expect(riskResult.riskLevel).toBeDefined();
      expect(['low', 'medium', 'high', 'critical']).toContain(riskResult.riskLevel);
    });

    it('creates confirmations for affected owners', async () => {
      const confirmationRepo = new ConfirmationRepository();
      const confirmations = confirmationRepo.findByChangeRequestId(1);
      expect(confirmations.length).toBeGreaterThan(0);
      confirmations.forEach(c => {
        expect(c.ownerName).toBeDefined();
        expect(c.ownerName.length).toBeGreaterThan(0);
        expect(typeof c.confirmed).toBe('boolean');
      });
    });
  });

  describe('LineageService', () => {
    it('getImpactGraph traverses downstream with correct depths', () => {
      const lineageService = new LineageService();
      const graph = lineageService.getImpactGraph('dataset', 3);

      expect(graph.size).toBeGreaterThan(1);

      const selfNode = graph.get('dataset:3');
      expect(selfNode?.depth).toBe(0);

      const downstreamNodes = Array.from(graph.entries()).filter(([, v]) => v.depth > 0);
      expect(downstreamNodes.length).toBeGreaterThan(0);
    });
  });

  describe('ConfirmationService', () => {
    it('confirms and transitions change status', async () => {
      const changeRepo = new ChangeRepository();
      const created = changeRepo.create({
        changeType: 'field_rename',
        targetType: 'dataset',
        targetId: 1,
        description: 'test',
        requester: 'tester',
      });

      const impactService = new ImpactService();
      await impactService.scanImpact(created.id, 5);

      const confirmationService = new ConfirmationService();
      const confirmations = confirmationService.getConfirmationsByChangeRequest(created.id);

      for (const c of confirmations) {
        confirmationService.updateConfirmation(c.id, { confirmed: true });
      }

      const updated = changeRepo.findById(created.id)!;
      expect(updated.status).toBe('confirmed');

      changeRepo.delete(created.id);
    });
  });
});