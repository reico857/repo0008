import { ImpactRepository } from '../repositories/impact.repository';
import { ChangeRepository } from '../repositories/change.repository';
import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { ImpactResult, ChangeRequest, LineageEdge } from '../types';
import { calculateRiskScore } from '../utils/risk';
import { buildLineagePath } from '../utils/lineage';
import { logInfo } from '../utils/logger';

interface EntityInfo {
  name: string;
  owner: string;
  priority: string;
}

export class ImpactService {
  private impactRepo = new ImpactRepository();
  private changeRepo = new ChangeRepository();
  private lineageRepo = new LineageRepository();
  private metricRepo = new MetricRepository();
  private datasetRepo = new DatasetRepository();
  private reportRepo = new ReportRepository();
  private confirmationRepo = new ConfirmationRepository();

  private resolveEntity(type: string, id: number): EntityInfo | null {
    if (type === 'metric') {
      const m = this.metricRepo.getById(id);
      return m ? { name: m.name, owner: m.owner, priority: m.priority } : null;
    }
    if (type === 'dataset') {
      const d = this.datasetRepo.getById(id);
      return d ? { name: `${d.datasetName}.${d.fieldName}`, owner: d.owner, priority: 'internal' } : null;
    }
    if (type === 'report') {
      const r = this.reportRepo.getById(id);
      return r ? { name: r.name, owner: r.owner, priority: r.priority } : null;
    }
    return null;
  }

  private getReportPriority(reportId: number): string | null {
    const r = this.reportRepo.getById(reportId);
    return r ? r.priority : null;
  }

  async scanImpact(changeRequestId: number, maxDepth: number = 5): Promise<{
    changeRequestId: number;
    scannedAt: string;
    totalAffected: number;
    metricsAffected: number;
    datasetsAffected: number;
    reportsAffected: number;
    maxDepthReached: number;
    results: ImpactResult[];
  }> {
    const change = this.changeRepo.getById(changeRequestId);
    if (!change) {
      throw new Error(`Change request ${changeRequestId} not found`);
    }

    this.changeRepo.update(changeRequestId, { status: 'scanning' });
    this.impactRepo.deleteByChangeRequestId(changeRequestId);
    this.confirmationRepo.deleteByChangeRequestId(changeRequestId);

    const allEdges = this.lineageRepo.listAll();
    const graph = buildLineagePath(allEdges, change.targetId, change.targetType);

    const results: ImpactResult[] = [];
    const confirmations: Array<{ ownerType: string; ownerId: number; ownerName: string }> = [];

    for (const [key, value] of graph.entries()) {
      if (value.depth === 0) continue;
      if (value.depth > maxDepth) continue;

      const [affectedType, idStr] = key.split(':');
      const affectedId = Number(idStr);
      const entity = this.resolveEntity(affectedType, affectedId);
      if (!entity) continue;

      const riskScore = this.calculateItemRiskScore(change.changeType, value.depth, entity.priority);

      const impact = this.impactRepo.create({
        changeRequestId,
        affectedType: affectedType as 'metric' | 'dataset' | 'report',
        affectedId,
        affectedName: entity.name,
        impactDepth: value.depth,
        impactPath: value.path,
        riskScore,
      });
      results.push(impact);

      if (entity.owner) {
        const existing = confirmations.find(c => c.ownerType === affectedType && c.ownerId === affectedId);
        if (!existing) {
          confirmations.push({ ownerType: affectedType, ownerId: affectedId, ownerName: entity.owner });
        }
      }
    }

    for (const c of confirmations) {
      this.confirmationRepo.create({
        changeRequestId,
        ownerType: c.ownerType as 'metric' | 'dataset' | 'report',
        ownerId: c.ownerId,
        ownerName: c.ownerName,
        confirmed: false,
        comment: null,
      });
    }

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);

    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      results.filter(r => r.affectedType === 'report' && this.getReportPriority(r.affectedId) === 'core').length,
      results.filter(r => r.affectedType === 'report' && this.getReportPriority(r.affectedId) === 'internal').length,
      results.filter(r => r.affectedType === 'report' && this.getReportPriority(r.affectedId) === 'test').length,
      false
    );

    this.changeRepo.update(changeRequestId, { status: 'reviewing', riskLevel: risk.level });

    logInfo('Impact scan completed', { changeRequestId, totalAffected: stats.total, riskLevel: risk.level });

    return {
      changeRequestId,
      scannedAt: new Date().toISOString(),
      totalAffected: stats.total,
      metricsAffected: stats.metrics,
      datasetsAffected: stats.datasets,
      reportsAffected: stats.reports,
      maxDepthReached: stats.maxDepth,
      results,
    };
  }

  calculateItemRiskScore(changeType: string, depth: number, priority: string): number {
    let score = 0;
    if (changeType === 'field_delete') score += 40;
    else if (changeType === 'field_rename') score += 25;
    else if (changeType === 'formula_change') score += 30;
    else score += 15;

    score += depth * 10;

    if (priority === 'core') score += 20;
    else if (priority === 'internal') score += 10;
    else score += 2;

    return Math.min(100, score);
  }

  getImpactResults(changeRequestId: number): ImpactResult[] {
    return this.impactRepo.findByChangeRequestId(changeRequestId);
  }

  getRiskScore(changeRequestId: number): {
    changeRequestId: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    riskScore: number;
    factors: Array<{ factor: string; weight: number; score: number }>;
    confirmedCount: number;
    totalConfirmations: number;
  } {
    const change = this.changeRepo.getById(changeRequestId);
    if (!change) {
      throw new Error(`Change request ${changeRequestId} not found`);
    }

    const results = this.impactRepo.findByChangeRequestId(changeRequestId);
    const confirmations = this.confirmationRepo.findByChangeRequestId(changeRequestId);
    const confirmedCount = confirmations.filter(c => c.confirmed).length;
    const totalConfirmations = confirmations.length;
    const allConfirmed = totalConfirmations > 0 && confirmedCount === totalConfirmations;

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);

    const coreCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      return this.getReportPriority(r.affectedId) === 'core';
    }).length;

    const internalCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      return this.getReportPriority(r.affectedId) === 'internal';
    }).length;

    const testCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      return this.getReportPriority(r.affectedId) === 'test';
    }).length;

    const risk = calculateRiskScore(change.changeType, stats.maxDepth, coreCount, internalCount, testCount, allConfirmed);

    const factors = [
      { factor: 'change_type', weight: 1, score: risk.score * 0.3 },
      { factor: 'impact_depth', weight: 1, score: stats.maxDepth * 8 },
      { factor: 'core_reports', weight: coreCount, score: coreCount * 15 },
      { factor: 'internal_reports', weight: internalCount, score: internalCount * 6 },
      { factor: 'test_reports', weight: testCount, score: testCount * 1 },
      { factor: 'confirmation_status', weight: 1, score: allConfirmed ? 0 : 20 },
    ];

    return {
      changeRequestId,
      riskLevel: risk.level,
      riskScore: risk.score,
      factors,
      confirmedCount,
      totalConfirmations,
    };
  }
}