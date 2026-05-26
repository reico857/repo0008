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
import { NotFoundError } from '../utils/response';

export interface ImpactScanResult {
  changeRequestId: number;
  scannedAt: string;
  totalAffected: number;
  metricsAffected: number;
  datasetsAffected: number;
  reportsAffected: number;
  maxDepthReached: number;
  results: ImpactResult[];
}

export interface RiskScoreResult {
  changeRequestId: number;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  riskScore: number;
  factors: Array<{ factor: string; weight: number; score: number }>;
  confirmedCount: number;
  totalConfirmations: number;
}

export class ImpactService {
  private impactRepo = new ImpactRepository();
  private changeRepo = new ChangeRepository();
  private lineageRepo = new LineageRepository();
  private metricRepo = new MetricRepository();
  private datasetRepo = new DatasetRepository();
  private reportRepo = new ReportRepository();
  private confirmationRepo = new ConfirmationRepository();

  async scanImpact(changeRequestId: number, maxDepth: number = 5): Promise<ImpactScanResult> {
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new NotFoundError('Change request', changeRequestId);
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
        const m = this.metricRepo.findById(affectedId);
        if (m) { affectedName = m.name; owner = m.owner; priority = m.priority; }
      } else if (affectedType === 'dataset') {
        const d = this.datasetRepo.findById(affectedId);
        if (d) { affectedName = `${d.datasetName}.${d.fieldName}`; owner = d.owner; priority = 'internal'; }
      } else if (affectedType === 'report') {
        const r = this.reportRepo.findById(affectedId);
        if (r) { affectedName = r.name; owner = r.owner; priority = r.priority; }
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

    const risk = this.calculateRisk(change, stats.maxDepth, results);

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

  private calculateRisk(change: ChangeRequest, maxDepth: number, results: ImpactResult[]): { score: number; level: 'low' | 'medium' | 'high' | 'critical' } {
    const coreCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'core';
    }).length;

    const internalCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'internal';
    }).length;

    const testCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'test';
    }).length;

    const confirmations = this.confirmationRepo.findByChangeRequestId(change.id);
    const confirmedCount = confirmations.filter(c => c.confirmed).length;
    const allConfirmed = confirmations.length > 0 && confirmedCount === confirmations.length;

    return calculateRiskScore(change.changeType, maxDepth, coreCount, internalCount, testCount, allConfirmed);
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

  getRiskScore(changeRequestId: number): RiskScoreResult {
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new NotFoundError('Change request', changeRequestId);
    }

    const results = this.impactRepo.findByChangeRequestId(changeRequestId);
    const confirmations = this.confirmationRepo.findByChangeRequestId(changeRequestId);
    const confirmedCount = confirmations.filter(c => c.confirmed).length;
    const totalConfirmations = confirmations.length;
    const allConfirmed = totalConfirmations > 0 && confirmedCount === totalConfirmations;

    const stats = this.impactRepo.getAggregatedStats(changeRequestId);

    const coreCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'core';
    }).length;

    const internalCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'internal';
    }).length;

    const testCount = results.filter(r => {
      if (r.affectedType !== 'report') return false;
      const rep = this.reportRepo.findById(r.affectedId);
      return rep?.priority === 'test';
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