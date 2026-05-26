import { ChangeRepository } from '../repositories/change.repository';
import { ConfirmationRepository } from '../repositories/confirmation.repository';
import { DatasetRepository } from '../repositories/dataset.repository';
import { ImpactRepository } from '../repositories/impact.repository';
import { LineageRepository } from '../repositories/lineage.repository';
import { MetricRepository } from '../repositories/metric.repository';
import { ReportRepository } from '../repositories/report.repository';
import {
  ChangeRequest,
  ChangeType,
  EntityType,
  ImpactResult,
  ImpactScanSummary,
  Priority,
  ResolvedEntity,
  RiskFactor,
  RiskScoreSummary,
} from '../types';
import { calculateRiskScore } from '../utils/risk';
import { buildLineagePath } from '../utils/lineage';
import { logInfo } from '../utils/logger';
import { NotFoundError } from '../errors/app-error';

interface GraphImpactEntry {
  entity: ResolvedEntity;
  depth: number;
  path: string;
}

interface ReportPriorityCounts {
  core: number;
  internal: number;
  test: number;
}

const ENTITY_TYPES: EntityType[] = ['metric', 'dataset', 'report'];

export class ImpactService {
  private impactRepo = new ImpactRepository();
  private changeRepo = new ChangeRepository();
  private lineageRepo = new LineageRepository();
  private metricRepo = new MetricRepository();
  private datasetRepo = new DatasetRepository();
  private reportRepo = new ReportRepository();
  private confirmationRepo = new ConfirmationRepository();

  async scanImpact(changeRequestId: number, maxDepth: number = 5): Promise<ImpactScanSummary> {
    const change = this.requireChangeRequest(changeRequestId);

    this.changeRepo.update(changeRequestId, { status: 'scanning' });
    this.impactRepo.deleteByChangeRequestId(changeRequestId);
    this.confirmationRepo.deleteByChangeRequestId(changeRequestId);

    const graph = buildLineagePath(this.lineageRepo.findAll(), change.targetId, change.targetType);
    const impactedEntries = this.collectImpactedEntries(graph, maxDepth);

    const results = impactedEntries.map(entry =>
      this.impactRepo.create({
        changeRequestId,
        affectedType: entry.entity.type,
        affectedId: entry.entity.id,
        affectedName: entry.entity.displayName,
        impactDepth: entry.depth,
        impactPath: entry.path,
        riskScore: this.calculateItemRiskScore(change.changeType, entry.depth, entry.entity.priority),
      }),
    );

    const confirmationOwners = this.createConfirmationOwners(changeRequestId, impactedEntries);
    const stats = this.impactRepo.getAggregatedStats(changeRequestId);
    const reportCounts = this.countReportPriorities(impactedEntries.map(entry => entry.entity));
    const allConfirmed = confirmationOwners.length === 0;
    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      reportCounts.core,
      reportCounts.internal,
      reportCounts.test,
      allConfirmed,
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

  calculateItemRiskScore(changeType: ChangeType, depth: number, priority: Priority): number {
    let score = 0;
    if (changeType === 'field_delete') {
      score += 40;
    } else if (changeType === 'field_rename') {
      score += 25;
    } else if (changeType === 'formula_change') {
      score += 30;
    } else {
      score += 15;
    }

    score += depth * 10;

    if (priority === 'core') {
      score += 20;
    } else if (priority === 'internal') {
      score += 10;
    } else {
      score += 2;
    }

    return Math.min(100, score);
  }

  getImpactResults(changeRequestId: number): ImpactResult[] {
    this.requireChangeRequest(changeRequestId);
    return this.impactRepo.findByChangeRequestId(changeRequestId);
  }

  getRiskScore(changeRequestId: number): RiskScoreSummary {
    const change = this.requireChangeRequest(changeRequestId);
    const results = this.impactRepo.findByChangeRequestId(changeRequestId);
    const confirmations = this.confirmationRepo.findByChangeRequestId(changeRequestId);
    const confirmedCount = confirmations.filter(confirmation => confirmation.confirmed).length;
    const totalConfirmations = confirmations.length;
    const allConfirmed = totalConfirmations > 0 && confirmedCount === totalConfirmations;
    const stats = this.impactRepo.getAggregatedStats(changeRequestId);
    const reportCounts = this.countReportPrioritiesFromResults(results);
    const risk = calculateRiskScore(
      change.changeType,
      stats.maxDepth,
      reportCounts.core,
      reportCounts.internal,
      reportCounts.test,
      allConfirmed,
    );

    return {
      changeRequestId,
      riskLevel: risk.level,
      riskScore: risk.score,
      factors: this.buildRiskFactors(risk.score, stats.maxDepth, reportCounts, allConfirmed),
      confirmedCount,
      totalConfirmations,
    };
  }

  private requireChangeRequest(changeRequestId: number): ChangeRequest {
    const change = this.changeRepo.findById(changeRequestId);
    if (!change) {
      throw new NotFoundError(`Change request ${changeRequestId} not found`);
    }
    return change;
  }

  private collectImpactedEntries(
    graph: Map<string, { depth: number; path: string }>,
    maxDepth: number,
  ): GraphImpactEntry[] {
    const entries: GraphImpactEntry[] = [];

    for (const [key, value] of graph.entries()) {
      if (value.depth === 0 || value.depth > maxDepth) {
        continue;
      }

      const parsed = this.parseGraphKey(key);
      if (!parsed) {
        continue;
      }

      const entity = this.resolveEntity(parsed.type, parsed.id);
      if (!entity) {
        continue;
      }

      entries.push({
        entity,
        depth: value.depth,
        path: value.path,
      });
    }

    return entries;
  }

  private parseGraphKey(key: string): { type: EntityType; id: number } | undefined {
    const [type, rawId] = key.split(':');
    const id = Number(rawId);

    if (!this.isEntityType(type) || !Number.isInteger(id) || id <= 0) {
      return undefined;
    }

    return { type, id };
  }

  private isEntityType(value: string): value is EntityType {
    return ENTITY_TYPES.includes(value as EntityType);
  }

  private resolveEntity(type: EntityType, id: number): ResolvedEntity | undefined {
    if (type === 'metric') {
      const metric = this.metricRepo.findById(id);
      if (!metric) {
        return undefined;
      }
      return {
        type,
        id,
        displayName: metric.name,
        ownerName: metric.owner,
        priority: metric.priority,
      };
    }

    if (type === 'dataset') {
      const dataset = this.datasetRepo.findById(id);
      if (!dataset) {
        return undefined;
      }
      return {
        type,
        id,
        displayName: `${dataset.datasetName}.${dataset.fieldName}`,
        ownerName: dataset.owner,
        priority: 'internal',
      };
    }

    const report = this.reportRepo.findById(id);
    if (!report) {
      return undefined;
    }
    return {
      type,
      id,
      displayName: report.name,
      ownerName: report.owner,
      priority: report.priority,
    };
  }

  private createConfirmationOwners(changeRequestId: number, impactedEntries: GraphImpactEntry[]) {
    const uniqueOwners = new Map<string, { ownerType: EntityType; ownerId: number; ownerName: string }>();

    for (const entry of impactedEntries) {
      const ownerKey = `${entry.entity.type}:${entry.entity.id}`;
      if (uniqueOwners.has(ownerKey)) {
        continue;
      }

      uniqueOwners.set(ownerKey, {
        ownerType: entry.entity.type,
        ownerId: entry.entity.id,
        ownerName: entry.entity.ownerName,
      });
    }

    for (const owner of uniqueOwners.values()) {
      this.confirmationRepo.create({
        changeRequestId,
        ownerType: owner.ownerType,
        ownerId: owner.ownerId,
        ownerName: owner.ownerName,
        confirmed: false,
        comment: null,
      });
    }

    return Array.from(uniqueOwners.values());
  }

  private countReportPriorities(entities: ResolvedEntity[]): ReportPriorityCounts {
    const counts: ReportPriorityCounts = { core: 0, internal: 0, test: 0 };

    for (const entity of entities) {
      if (entity.type === 'report') {
        counts[entity.priority] += 1;
      }
    }

    return counts;
  }

  private countReportPrioritiesFromResults(results: ImpactResult[]): ReportPriorityCounts {
    const counts: ReportPriorityCounts = { core: 0, internal: 0, test: 0 };

    for (const result of results) {
      if (result.affectedType !== 'report') {
        continue;
      }

      const report = this.reportRepo.findById(result.affectedId);
      if (report) {
        counts[report.priority] += 1;
      }
    }

    return counts;
  }

  private buildRiskFactors(
    riskScore: number,
    maxDepth: number,
    reportCounts: ReportPriorityCounts,
    allConfirmed: boolean,
  ): RiskFactor[] {
    return [
      { factor: 'change_type', weight: 1, score: riskScore * 0.3 },
      { factor: 'impact_depth', weight: 1, score: maxDepth * 8 },
      { factor: 'core_reports', weight: reportCounts.core, score: reportCounts.core * 15 },
      { factor: 'internal_reports', weight: reportCounts.internal, score: reportCounts.internal * 6 },
      { factor: 'test_reports', weight: reportCounts.test, score: reportCounts.test * 1 },
      { factor: 'confirmation_status', weight: 1, score: allConfirmed ? 0 : 20 },
    ];
  }
}
