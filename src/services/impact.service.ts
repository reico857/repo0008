import { ImpactRepository } from '../repositories/impact.repository';
import { ChangeRepository } from '../repositories/change.repository';
import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ReportRepository } from '../repositories/report.repository';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { ImpactResult } from '../types';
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

    const graph = buildLineagePath(this.lineageRepo.findAll(), change.targetId, change.targetType);
    const results: ImpactResult[] = [];
    const confirmations: Array<{ ownerType: 'metric' | 'dataset' | 'report'; ownerId: number; ownerName: string }> = [];

    for (const [key, value] of graph.entries()) {
      if (value.depth === 0 || value.depth > maxDepth) {
        continue;
      }

      const [affectedType, idStr] = key.split(':') as ['metric' | 'dataset' | 'report', string];
      const affectedId = Number(idStr);
      const affectedObject = this.resolveAffectedObject(affectedType, affectedId);

      if (!affectedObject) {
        continue;
      }

      const impact = this.impactRepo.create({
        changeRequestId,
        affectedType,
        affectedId,
        affectedName: affectedObject.name,
        impactDepth: value.depth,
        impactPath: value.path,
        riskScore: this.calculateItemRiskScore(change.changeType, value.depth, affectedObject.priority),
      });
      results.push(impact);

      if (affectedObject.owner) {
        const existing = confirmations.find(
          confirmation => confirmation.ownerType === affectedType && confirmation.ownerId === affectedId
        );
        if (!existing) {
          confirmations.push({
            ownerType: affectedType,
            ownerId: affectedId,
            ownerName: affectedObject.owner,
          });
        }
      }
    }

    for (const confirmation of confirmations) {
      this.confirmationRepo.create({
        changeRequestId,
        ownerType: confirmation.ownerType,
        ownerId: confirmation.ownerId,
        ownerName: confirmation.ownerName,
        confirmed: false,
        comment: null,
      });
    }

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);
    const reportCounts = this.countReportsByPriority(results);
    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      reportCounts.core,
      reportCounts.internal,
      reportCounts.test,
      confirmations.length === 0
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
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new Error(`Change request ${changeRequestId} not found`);
    }

    const results = this.impactRepo.findByChangeRequestId(changeRequestId);
    const confirmations = this.confirmationRepo.findByChangeRequestId(changeRequestId);
    const confirmedCount = confirmations.filter(confirmation => confirmation.confirmed).length;
    const totalConfirmations = confirmations.length;
    const allConfirmed = totalConfirmations > 0 && confirmedCount === totalConfirmations;
    const stats = this.impactRepo.getAggregatedStats(changeRequestId);
    const reportCounts = this.countReportsByPriority(results);

    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      reportCounts.core,
      reportCounts.internal,
      reportCounts.test,
      allConfirmed
    );

    const factors = [
      { factor: 'change_type', weight: 1, score: risk.score * 0.3 },
      { factor: 'impact_depth', weight: 1, score: stats.maxDepth * 8 },
      { factor: 'core_reports', weight: reportCounts.core, score: reportCounts.core * 15 },
      { factor: 'internal_reports', weight: reportCounts.internal, score: reportCounts.internal * 6 },
      { factor: 'test_reports', weight: reportCounts.test, score: reportCounts.test * 1 },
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

  private resolveAffectedObject(type: 'metric' | 'dataset' | 'report', id: number): {
    name: string;
    owner: string;
    priority: 'core' | 'internal' | 'test';
  } | null {
    if (type === 'metric') {
      const metric = this.metricRepo.findById(id);
      if (!metric) {
        return null;
      }

      return {
        name: metric.name,
        owner: metric.owner,
        priority: metric.priority,
      };
    }

    if (type === 'dataset') {
      const dataset = this.datasetRepo.findById(id);
      if (!dataset) {
        return null;
      }

      return {
        name: `${dataset.datasetName}.${dataset.fieldName}`,
        owner: dataset.owner,
        priority: 'internal',
      };
    }

    const report = this.reportRepo.findById(id);
    if (!report) {
      return null;
    }

    return {
      name: report.name,
      owner: report.owner,
      priority: report.priority,
    };
  }

  private countReportsByPriority(results: ImpactResult[]): { core: number; internal: number; test: number } {
    return results.reduce(
      (counts, result) => {
        if (result.affectedType !== 'report') {
          return counts;
        }

        const report = this.reportRepo.findById(result.affectedId);
        if (!report) {
          return counts;
        }

        counts[report.priority] += 1;
        return counts;
      },
      { core: 0, internal: 0, test: 0 }
    );
  }
}
