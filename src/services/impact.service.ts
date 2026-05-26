import { ImpactRepository } from '../repositories/impact.repository';
import { ChangeRepository } from '../repositories/change.repository';
import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { ImpactResult, ChangeRequest } from '../types';
import { calculateRiskScore } from '../utils/risk';
import { buildLineagePath } from '../utils/lineage';
import { logInfo } from '../utils/logger';

export class ImpactService {
  private impactRepo = new ImpactRepository();
  private changeRepo = new ChangeRepository();
  private lineageRepo = new LineageRepository();
  private metricRepo = new MetricRepository();
  private datasetRepo = new DatasetRepository();
  private reportRepo = new ReportRepository();
  private confirmationRepo = new ConfirmationRepository();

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
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new Error(`Change request ${changeRequestId} not found`);
    }

    this.changeRepo.update(changeRequestId, { status: 'scanning' });
    this.impactRepo.deleteByChangeRequestId(changeRequestId);
    this.confirmationRepo.deleteByChangeRequestId(changeRequestId);

    const allEdges = this.lineageRepo.findAll();
    const graph = buildLineagePath(allEdges, change.targetId, change.targetType);

    const results: ImpactResult[] = [];
    const confirmations: Array<{ ownerType: string; ownerId: number; ownerName: string }> = [];

    for (const [key, value] of graph.entries()) {
      if (value.depth === 0) continue;
      if (value.depth > maxDepth) continue;

      const [affectedType, idStr] = key.split(':');
      const affectedId = Number(idStr);
      let affectedName = '';
      let owner = '';
      let priority = 'internal';

      if (affectedType === 'metric') {
        const metric = this.metricRepo.findById(affectedId);
        if (metric) {
          affectedName = metric.name;
          owner = metric.owner;
          priority = metric.priority;
        }
      } else if (affectedType === 'dataset') {
        const dataset = this.datasetRepo.findById(affectedId);
        if (dataset) {
          affectedName = `${dataset.datasetName}.${dataset.fieldName}`;
          owner = dataset.owner;
          priority = 'internal';
        }
      } else if (affectedType === 'report') {
        const report = this.reportRepo.findById(affectedId);
        if (report) {
          affectedName = report.name;
          owner = report.owner;
          priority = report.priority;
        }
      }

      if (!affectedName) continue;

      const riskScore = this.calculateItemRiskScore(change.changeType, value.depth, priority);

      const impact = this.impactRepo.create({
        changeRequestId,
        affectedType: affectedType as 'metric' | 'dataset' | 'report',
        affectedId,
        affectedName,
        impactDepth: value.depth,
        impactPath: value.path,
        riskScore,
      });
      results.push(impact);

      if (owner) {
        const existing = confirmations.find(c => c.ownerType === affectedType && c.ownerId === affectedId);
        if (!existing) {
          confirmations.push({ ownerType: affectedType, ownerId: affectedId, ownerName: owner });
        }
      }
    }

    for (const confirmation of confirmations) {
      this.confirmationRepo.create({
        changeRequestId,
        ownerType: confirmation.ownerType as 'metric' | 'dataset' | 'report',
        ownerId: confirmation.ownerId,
        ownerName: confirmation.ownerName,
        confirmed: false,
        comment: null,
      });
    }

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);
    const allConfirmed = confirmations.length === 0;

    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      results.filter(result => {
        const report = result.affectedType === 'report' ? this.reportRepo.findById(result.affectedId) : null;
        return report?.priority === 'core';
      }).length,
      results.filter(result => {
        const report = result.affectedType === 'report' ? this.reportRepo.findById(result.affectedId) : null;
        return report?.priority === 'internal';
      }).length,
      results.filter(result => {
        const report = result.affectedType === 'report' ? this.reportRepo.findById(result.affectedId) : null;
        return report?.priority === 'test';
      }).length,
      allConfirmed
    );

    const nextStatus: ChangeRequest['status'] = allConfirmed ? 'confirmed' : 'reviewing';
    this.changeRepo.update(changeRequestId, { status: nextStatus, riskLevel: risk.level });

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
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new Error(`Change request ${changeRequestId} not found`);
    }

    const results = this.impactRepo.findByChangeRequestId(changeRequestId);
    const confirmations = this.confirmationRepo.findByChangeRequestId(changeRequestId);
    const confirmedCount = confirmations.filter(confirmation => confirmation.confirmed).length;
    const totalConfirmations = confirmations.length;
    const allConfirmed = totalConfirmations === 0 || confirmedCount === totalConfirmations;

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);

    const coreCount = results.filter(result => {
      if (result.affectedType !== 'report') return false;
      const report = this.reportRepo.findById(result.affectedId);
      return report?.priority === 'core';
    }).length;

    const internalCount = results.filter(result => {
      if (result.affectedType !== 'report') return false;
      const report = this.reportRepo.findById(result.affectedId);
      return report?.priority === 'internal';
    }).length;

    const testCount = results.filter(result => {
      if (result.affectedType !== 'report') return false;
      const report = this.reportRepo.findById(result.affectedId);
      return report?.priority === 'test';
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
